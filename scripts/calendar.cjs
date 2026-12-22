#!/usr/bin/env node
'use strict';
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const {createHash}=require('node:crypto');
const [cmd,src,dest,...flags]=process.argv.slice(2);
const check=(ok,why)=>{if(!ok)throw new Error(why)};
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const readJson=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const font='"Xingkai SC",STXingkai,"Kaiti SC",KaiTi,serif';
const kai='"Kaiti SC",STKaiti,KaiTi,"Songti SC",serif';
// Boxes are percentages of the full artwork: x, y, width, height.
// The first two colours also keep the calendar below the art in the same palette.
const styles={
 '影楼写真':{id:'studio',red:'#af3022',dark:'#10553f',paper:'#fffaf0',
   title:[[2,6,14,61],'vertical',89,'#ffe36a'],
   description:[[82,6,15.5,38],'columns',36,'#ffe989']},
 '明星挂历':{id:'star',red:'#992456',dark:'#281657',paper:'#fff1fc',
   title:[[1.9,3,20.3,50],'vertical',95,'#ffe976',-5],
   description:[[2.2,53,25,21],'lines',32,'#fff6d9',-10]},
 '老式糖纸':{id:'candy',red:'#c72818',dark:'#005e72',paper:'#fff5db',
   title:[[4.7,17.5,26,35],'stack',103,'#d92718',-8],
   description:[[5,52,26,17],'lines',32,'#006476',-8]},
 '中式剪纸':{id:'cut',red:'#bf1217',dark:'#4a2820',paper:'#fff3de',
   title:[[19,1.8,62,15],'diamonds',55,'#fff7de'],
   description:[[89,28,9.7,54],'couplet',44,'#bc1319'],second:[1.3,28,9.7,54]},
 '东北大花布':{id:'cloth',red:'#ac131e',dark:'#00683d',paper:'#fff5df',
   title:[[2,14,15,58],'rosettes',75,'#fff49d'],
   description:[[83,16,15,49],'columns',39,'#ffef8a']},
 '儿童画报':{id:'child',red:'#bc321e',dark:'#125484',paper:'#fff8df',
   title:[[3.7,2,31,26],'stack',86,'#ef4331',-7],
   description:[[2.6,27.5,36,12],'line',25,'#174581',7]},
 '水墨':{id:'ink',red:'#aa361e',dark:'#40382e',paper:'#fff4e2',
   title:[[79,6,17,60],'vertical',93,'#2a211b'],
   description:[[66,34,13,43],'columns',33,'#443127']}
};
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function dependency(mod){
 const common=path.join(os.homedir(),'.cache/codex-runtimes/codex-primary-runtime/dependencies/node');
 return require(require.resolve(mod,{paths:[process.cwd(),__dirname,common]}));
}
function imageURI(bytes){
 const type=bytes[0]===137?'png':bytes[0]===255?'jpeg':bytes.slice(8,12).toString()==='WEBP'?'webp':'';
 check(type,'主图需为 PNG、JPEG 或 WebP。');
 return 'data:image/'+type+';base64,'+bytes.toString('base64');
}
async function openBrowser(){
 const {chromium}=dependency('playwright');
 const executablePath=[process.env.CHROME_PATH,chromium.executablePath(),'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome','/usr/bin/google-chrome','/usr/bin/chromium'].find(v=>v&&fs.existsSync(v));
 return chromium.launch({headless:true,...(executablePath?{executablePath}:{channel:'chrome'})});
}
function getStyle(c){
 check(Object.hasOwn(styles,c.style),'请选择支持的画风名称。');
 return styles[c.style];
}
const numeric=(x,min,max,d)=>Number.isFinite(x)?Math.min(max,Math.max(min,x)):d;
function boxCSS(b){
 check(Array.isArray(b)&&b.length===4&&b.every(Number.isFinite),'文字区域需为四个百分数。');
 const [x,y,w,h]=b;
 check(x>=0&&y>=0&&w>0&&h>0&&x+w<=100&&y+h<=100,'文字区域超出画面。');
 return `left:${x}%;top:${y}%;width:${w}%;height:${h}%`;
}
// Split at a phrase boundary when possible. Joining the chunks recovers the original copy.
function phrases(s,count){
 if(s.includes('\n'))return s.split('\n');
 const letters=Array.from(s),result=[];
 for(let i=count;i>1&&letters.length>1;i--){
  const k=Math.ceil(letters.length/i);
  let cut=k;
  for(let d=0;d<=Math.min(3,k/2);d++){
   const near=[k+d,k-d].find(v=>v>0&&v<letters.length&&/[，。！？、；,!.? ]/u.test(letters[v-1]));
   if(near){cut=near;break}
  }
  if(/^[，。！？、；,!.?]/u.test(letters[cut]||''))cut++;
  result.push(letters.splice(0,cut).join(''));
 }
 if(letters.length)result.push(letters.join(''));
 return result;
}
function alternatives(source){
 // Preserve each intentional line break. Try additional breaks within long phrases.
 const lines=source.split('\n');
 const choices=[lines];
 for(let width=3;width<=Math.min(Array.from(source).length,32);width++){
  const trial=lines.flatMap(s=>phrases(s,Math.ceil(Array.from(s).length/width)));
  if(trial.length<=12)choices.push(trial);
 }
 return encodeURIComponent(JSON.stringify(choices));
}
function previewHTML(c,art){
 const t=getStyle(c);
 if(c.avoid!==undefined){check(Array.isArray(c.avoid),'保护区应为数组。');c.avoid.forEach(boxCSS)}
 const text=(role)=>{
  const [def,mode,base,color,tilt=0]=t[role],isTitle=role==='title';
  let flow=c[role+'Flow']||mode;
  const area=c[role+'Box']||def,source=c[role].replace(/\r\n?/g,'\n');
  const size=base*numeric(isTitle?c.scale:c.descriptionScale,.35,1.8,1);
  const angle=numeric(c[role+'Angle'],-45,45,!isTitle&&source.length>15?0:tilt);
  if(isTitle&&!c.titleFlow&&['diamonds','rosettes'].includes(flow)&&/[\p{P}\s]/u.test(source)){
   flow=flow==='diamonds'?'line':'vertical';
  }
  let ink=(isTitle?c.ink:c.descriptionInk)||color;
  if(isTitle&&!c.ink&&t.id==='cut'&&flow!=='diamonds')ink=t.red;
  check(/^#[0-9a-f]{6}$/i.test(ink),'颜色应为 #RRGGBB。');
  check((isTitle?['vertical','line','stack','diamonds','rosettes']:['vertical','columns','lines','line','couplet']).includes(flow),'不支持这种文字方向。');
  const count=Array.from(source).length;
  if(flow==='line'&&!isTitle&&count>15&&!c.descriptionFlow)flow='lines';
  if(flow==='couplet'&&!c.descriptionFlow&&count<4)flow='vertical';
  const pair=flow==='couplet';
  let parts=pair?phrases(source,2):[source];
  if(parts.length>2)parts=[parts[0],parts.slice(1).join('\n')];
  return parts.map((part,i)=>{
   let place=i?(c.descriptionBox2||t.second||[2,22,12,60]):area;
   if(t.id==='child'&&c.description.length>15&&!c[role+'Box'])place=isTitle?[3,2,31,21]:[2.6,23.5,36,15];
   const len=Array.from(part).length;
   const vertical=['columns','vertical','couplet'].includes(flow);
   const amount=flow==='stack'?2:flow==='columns'?Math.max(2,Math.ceil(len/14)):flow==='lines'?Math.max(2,Math.ceil(len/10)):pair?Math.ceil(len/14):1;
   const adaptive=!isTitle&&len>14&&flow!=='vertical'&&flow!=='line';
   const spans=s=>Array.from(s).map(m=>`<span>${escapeText(m)}</span>`).join('');
   let markup;
   if(flow==='diamonds'||flow==='rosettes'){
    markup=spans(part);
   }else{
    const lines=phrases(part,amount);
    markup=lines.map(s=>`<div class="phrase">${isTitle&&(flow==='stack'||t.id==='star'&&flow==='vertical')?spans(s):escapeText(s)}</div>`).join('');
   }
   const rotation=`transform:rotate(${angle}deg)`;
   return `<div class="zone ${role} ${flow}" style="${boxCSS(place)}" data-choices="${adaptive?alternatives(part):''}"><div class="type ${vertical?'v':'h'}" style="font-size:${size}px;color:${ink};${rotation}">${markup}</div></div>`;
  }).join('');
 };
 const fx=numeric(c.focusX,0,100,t.id==='ink'?8:50),fy=numeric(c.focusY,0,100,t.id==='cloth'?20:50);
 return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>
 *{box-sizing:border-box;margin:0}
 body,main{width:768px;height:726px;overflow:hidden}
 main{position:relative;background:${t.paper}}
 img{display:block;width:100%;height:100%;object-fit:cover;object-position:${fx}% ${fy}%}
 .zone{position:absolute;display:grid;place-items:center;grid-template-columns:100%;grid-template-rows:100%}
 .type{flex:none;display:flex;width:max-content;height:max-content;white-space:pre;align-items:center;justify-content:center;line-height:1.06;font-family:${font};font-weight:700;paint-order:stroke fill}
 .h{flex-direction:column}.v{flex-direction:row-reverse;align-items:flex-start}
 .v>.phrase{writing-mode:vertical-rl;text-orientation:mixed}
 .description .type{font-family:${kai};line-height:1.26;letter-spacing:.075em}
 .columns .phrase+.phrase{margin-top:.74em}
 .stack span{display:inline-block}
 .studio .title .type{letter-spacing:.06em;text-shadow:2px 3px #603413,0 2px 7px #102e25a8}
 .studio .description .type{font-weight:700;text-shadow:1.2px 1.5px 1px #48270d}
 .star .title .type{line-height:.98;letter-spacing:-.055em;-webkit-text-stroke:.015em #fff3b4;filter:drop-shadow(0 2px #f859a8) drop-shadow(2px 3px #9f135f) drop-shadow(1px 1px 4px #311265)}
 .star .stack .phrase:first-child{margin-right:.32em}.star .stack .phrase+.phrase{margin-left:.32em}
 .star .title .v span{display:inline-block;transform:translateX(-.06em) rotate(-5deg)}
 .star .title .v span:nth-child(even){transform:translateX(.08em) rotate(3deg)}
 .star .stack span:nth-child(2){transform:translateY(-.09em) rotate(4deg)}
 .star .description .type{font-family:"Songti SC",${kai};font-weight:900;line-height:1.38;letter-spacing:.09em;-webkit-text-stroke:.09em #490f66;text-shadow:1px 2px 2px #460653,0 0 8px #330453}
 .star .description .phrase:nth-child(2):last-child{margin-left:.6em}
 .star .description .type:before,.star .description .type:after{content:"";width:92%;height:1.5px;margin:.18em 0;background:linear-gradient(to right,transparent,#ffd7ee 24%,#fff6bd 80%,transparent)}
 .candy .title .type,.child .title .type{font-family:"Yuanti SC","PingFang SC",sans-serif;font-weight:900}
 .candy .title .type{line-height:1.03;letter-spacing:.015em;-webkit-text-stroke:.1em #fff7d2;filter:drop-shadow(2px 4px #078489) drop-shadow(1px 1px #035e6b)}
 .candy .description .type{font-family:"Yuanti SC","PingFang SC",sans-serif;font-weight:700;-webkit-text-stroke:.12em #fff4cf;filter:drop-shadow(0 1px #fff4cf);line-height:1.35}
 .diamonds .type{flex-direction:row;gap:.045em;font-family:${kai}}
 .diamonds span,.rosettes span{display:grid;place-items:center;position:relative;isolation:isolate;flex:none}
 .diamonds span{width:1.86em;height:1.86em}
 .diamonds span:before,.rosettes span:before{content:'';position:absolute;z-index:-1}
 .diamonds span:before{width:66%;height:66%;transform:rotate(45deg);background:#c61518;border:.035em solid #fff3de;outline:.03em solid #c61518}
 .cut img{object-fit:contain} .cut{background:#ffeed0}
 .cut .description .type{letter-spacing:.17em}
 .cloth .title .type,.cloth .description .type{filter:drop-shadow(1px 2px 1px #740d0d)}
 .rosettes .type{gap:.06em}
 .rosettes span{width:1.49em;height:1.49em;text-shadow:1px 2px #502310}
 .rosettes span:before{inset:3%;background:#036740;border:.037em solid #ffdf78;box-shadow:0 0 0 .035em #9d1615,inset 0 0 0 .04em #036740,inset 0 0 0 .053em #ffdf78;border-radius:42% 42% 42% 42%;transform:rotate(45deg)}
 .cloth .description .type{font-weight:900;-webkit-text-stroke:.09em #920909;text-shadow:0 2px 2px #76090b}
 .child .title .type{line-height:1.06;letter-spacing:.065em;-webkit-text-stroke:.095em #fff8d6;filter:drop-shadow(2px 4px #195d9b)}
 .child .stack span:first-child{transform:rotate(-6deg)}
 .child .stack span:nth-child(2){color:${c.ink||'#ffb000'};transform:rotate(8deg)}
 .child .stack .phrase+.phrase span:first-child{color:${c.ink||'#128665'};transform:rotate(6deg)}
 .child .stack .phrase+.phrase span:nth-child(2){color:${c.ink||'#e94335'};transform:rotate(-2deg)}
 .child .description .type{font-family:"Yuanti SC","PingFang SC",sans-serif;font-weight:800;letter-spacing:.025em;-webkit-text-stroke:.15em #fff8d7;filter:drop-shadow(1px 1.5px #4679a6)}
 .ink .title .type{letter-spacing:.04em;font-weight:500}
 .ink .description .type{letter-spacing:.115em;font-weight:500}
 .ink .description .v .phrase:last-child:after{content:"";display:inline-block;vertical-align:middle;width:.9em;height:.9em;margin-top:.48em;border:.07em solid #b23b23;outline:.018em solid #b23b23;outline-offset:.04em;border-radius:15%;transform:rotate(-5deg);background:radial-gradient(ellipse 29% 24% at 50% 64%,#b23b23 95%,transparent),radial-gradient(ellipse 9% 14% at 21% 39%,#b23b23 95%,transparent),radial-gradient(ellipse 9% 14% at 40% 25%,#b23b23 95%,transparent),radial-gradient(ellipse 9% 14% at 60% 25%,#b23b23 95%,transparent),radial-gradient(ellipse 9% 14% at 79% 39%,#b23b23 95%,transparent)}
 </style><main class="${t.id}"><img src="${imageURI(art)}">${text('title')}${text('description')}</main></html>`;
}
// Runs in Chromium. Measure transformed glyph blocks, preserving all user text.
async function fitOverlay(avoid){
 await document.images[0].decode();await document.fonts.ready;
 const areas=[...document.querySelectorAll('.zone')];
 const rect=el=>el.getBoundingClientRect();
 const reserved=avoid.map(([x,y,w,h])=>({left:x*7.68,top:y*7.26,right:(x+w)*7.68,bottom:(y+h)*7.26}));
 const overlap=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
 for(const wrap of areas){
  const el=wrap.firstElementChild,box=rect(wrap);
  let size=parseFloat(getComputedStyle(el).fontSize);
  if(wrap.dataset.choices){
   const show=lines=>el.replaceChildren(...lines.map(text=>{
     const div=document.createElement('div');div.className='phrase';div.textContent=text;return div;
   }));
   const choices=JSON.parse(decodeURIComponent(wrap.dataset.choices));
   let best=0,selected=choices[0];
   for(const variant of choices){
    show(variant);
    const bounds=rect(el),score=Math.min(1,box.width/bounds.width,box.height/bounds.height);
    if(score>best){best=score;selected=variant}
   }
   show(selected);
  }
  const tooLarge=()=>rect(el).width>box.width+1||rect(el).height>box.height+1;
  while(tooLarge()&&size>14){size=Math.max(14,size-1);el.style.fontSize=size+'px'}
  if(tooLarge())throw new Error('题字空间不足，请扩大画内留白或调整分栏，保留完整原文。');
 }
 const captions=[...document.querySelectorAll('.description .type')];
 if(captions.length>1){
  const size=Math.min(...captions.map(x=>parseFloat(getComputedStyle(x).fontSize)));
  captions.forEach(x=>x.style.fontSize=size+'px');
 }
 for(const wrap of areas){
  const r=rect(wrap.firstElementChild);
  if(r.left<1||r.top<1||r.right>767||r.bottom>725||reserved.some(b=>overlap(r,b)))throw new Error('题字相互重叠、出界或压住保护区，请移动画内题字位置。');
  reserved.push(r);
 }
}


async function preview(browser){
 check(/\.png$/i.test(dest),'预览文件应使用 .png。');
 const c=readJson(src);
 check(typeof c.title==='string'&&c.title.trim()&&typeof c.description==='string'&&c.description.trim(),'请先确定标题和描述。');
 const art=fs.readFileSync(path.resolve(path.dirname(src),c.image));
 const page=await browser.newPage({viewport:{width:768,height:726},deviceScaleFactor:3});
 await page.setContent(previewHTML(c,art));
 await page.evaluate(fitOverlay,c.avoid||[]);
 const png=await page.screenshot({type:'png'});
 fs.writeFileSync(dest,png);
 fs.writeFileSync(dest+'.json',JSON.stringify({style:c.style,year:c.year,digest:digest(png)},null,2));
 console.log('预览已生成。请用户确认这一版，再拼接日期。');
}
function grid(y,style){
 const {red,dark,paper}=getStyle({style});
 const line=(x,y,a,b,color,width=1)=>`<path fill="none" stroke="${color}" stroke-width="${width}" d="M${x} ${y}L${a} ${b}"/>`;
 const word=(x,y,v,sz,c,face,extra='')=>`<text x="${x}" y="${y}" fill="${c}" style='font-family:${face}' font-size="${sz}" font-weight="${face===kai?700:500}" text-anchor="middle" ${extra}>${v}</text>`;
 let s='<rect x="36" y="774" width="768" height="378" fill="'+paper+'"/>';
 s+=line(64,791,341,791,dark,.8)+line(499,791,776,791,dark,.8)+word(420,800,y+' 年',25,red,kai);
 const week='日一二三四五六',months='一 二 三 四 五 六 七 八 九 十 十一 十二'.split(' ');
 let count=0,weekday=new Date(Date.UTC(y,0,1)).getUTCDay();
 for(let m=0;m<12;m++){
  const x=42+m%6*126,t=808+Math.floor(m/6)*168;
  const first=new Date(Date.UTC(y,m,1)).getUTCDay(),days=new Date(Date.UTC(y,m+1,0)).getUTCDate();
  if(m%6)s+=line(x,t,x,t+168,dark,.62);
  s+=word(x+63,t+23,months[m]+'月',20,red,kai);
  for(let j=0;j<7;j++)s+=word(x+13.5+j*16.5,t+43,week[j],12,j%6?dark:red,kai);
  for(let d=1;d<=days;d++){
   const index=first+d-1,col=index%7,row=Math.floor(index/7);
   check(row<=5&&col===weekday,'日期或星期不连续。');
   s+=word(x+13.5+col*16.5,t+63+row*18.7,d,14.2,col%6?'#242b26':red,'Arial,sans-serif','textLength="'+(d>9?12.3:6.15)+'" lengthAdjust="spacingAndGlyphs"');
   weekday=(weekday+1)%7;count++;
  }
 }
 check(count===((y%4===0&&y%100!==0)||y%400===0?366:365),'全年天数不正确。');
 for(const y of [808,976,1144])s+=line(42,y,798,y,dark,.9);
 return s;
}
async function finish(browser){
 const png=fs.readFileSync(src),meta=readJson(src+'.json');
 check(digest(png)===meta.digest,'预览文件已改变，请检查当前版本并重新确认。');
 const y=flags.includes('--year')?Number(flags[flags.indexOf('--year')+1]):meta.year;
 check(Number.isInteger(y)&&y>=1000&&y<=9999,'请确认四位公历年份。');
 check(/\.pdf$/i.test(dest),'最终文件应使用 .pdf。');
 const page=await browser.newPage();
 const html=`<!doctype html><meta charset="utf-8"><title>${y} 宠物全年挂历</title>
 <style>@page{size:A4 portrait;margin:0}*{margin:0;padding:0}svg{display:block;width:210mm;height:296.9mm}</style>
 <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 840 1188"><image x="36" y="48" width="768" height="726" href="${imageURI(png)}"/>${grid(y,meta.style)}</svg>`;
 await page.setContent(html,{waitUntil:'load'});
 await page.evaluate(async()=>{await document.fonts.ready;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))});
 const pdf=await page.pdf({preferCSSPageSize:true,format:'A4',printBackground:true,displayHeaderFooter:false});
 const {PDFDocument}=dependency('pdf-lib'),doc=await PDFDocument.load(pdf);
 const size=doc.getPage(0).getSize();
 check(doc.getPageCount()===1&&Math.abs(size.width-595.28)<1&&Math.abs(size.height-841.89)<1,'PDF 不是单页 A4。');
 fs.writeFileSync(dest,pdf);console.log('已输出 '+y+' 年单页 A4 挂历 PDF。');
}
(async()=>{
 check(['preview','final'].includes(cmd)&&src&&dest,'preview 输入.json 预览.png | final 已确认.png 成品.pdf --confirmed [--year 年份]');
 check(cmd==='preview'||flags.includes('--confirmed'),'主图尚未确认，停止合成。');
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 const browser=await openBrowser();
 try{await (cmd==='preview'?preview:finish)(browser)}finally{await browser.close()}
})().catch(err=>{console.error(err.message);process.exitCode=1});
