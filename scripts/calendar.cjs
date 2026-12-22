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
const styles={
 '影楼写真':['left','#ffe47b','#af3022','#10553f','#fffaf0'],
 '明星挂历':['left','#ffef8e','#992456','#281657','#fff1fc'],
 '老式糖纸':['band','#fff2bd','#c72818','#005e72','#fff5db'],
 '中式剪纸':['band','#fff3de','#bf1217','#4a2820','#fff3de'],
 '东北大花布':['band','#ffed7d','#ac131e','#00683d','#fff5df'],
 '儿童画报':['square','#ef4331','#bc321e','#125484','#fff8df'],
 '水墨':['right','#34291f','#aa361e','#40382e','#fff4e2']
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
 check(Object.hasOwn(styles,c.style),'请指定已有版式，画面可以自定义。');
 const [position,ink,red,dark,paper]=styles[c.style];
 return {position,ink,red,dark,paper};
}
function previewHTML(c,art){
 const theme=getStyle(c),pos=c.position||theme.position,tint=c.ink||theme.ink;
 check(/^#[0-9a-f]{6}$/i.test(tint),'颜色应为 #RRGGBB。');
 const options={
  left:'top:6%;left:2.3%;width:14%;height:84%;writing-mode:vertical-rl;text-shadow:2px 3px 0 #30251990',
  right:'top:8%;right:4.5%;width:14%;height:82%;writing-mode:vertical-rl',
  square:'top:4%;left:3%;width:29%;height:30%',
  plaque:'top:1.7%;left:27%;width:46%;height:12%;letter-spacing:0.13em',
  band:'left:2%;top:0;width:36%;height:100%;letter-spacing:0.035em'
 };
 check(Object.hasOwn(options,pos),'未知标题位置。');
 const numeric=(x,min,max,d)=>Number.isFinite(x)?Math.min(max,Math.max(min,x)):d;
 const scale=numeric(c.scale,.35,1.6,1),band=pos==='band',sky=pos==='square';
 const tailored=pos===theme.position?c.style:'';
 const sizes={left:90,right:84,plaque:62,band:44,square:78};
 const letters=Array.from(c.title),title=escapeText(c.title),middle=Math.ceil(letters.length/2);
 const line=a=>a.map(m=>'<span>'+escapeText(m)+'</span>').join('');
 const description=escapeText(c.description);
 const long=Array.from(c.description).length>(band?22:24)||c.description.includes('\n');
 const descHeight=long?Math.min(124,Math.max(76,Math.ceil(Array.from(c.description).length/(band?25:38))*23+13,c.description.split('\n').length*23+10)):54;
 const light=sky||pos==='right';
 let size=sizes[pos],headline=title,css='',ornament='';
 if(sky&&letters.length>2&&!title.includes('\n'))headline=line(letters.slice(0,middle))+'<br>'+line(letters.slice(middle));
 const paired=s=>'<i>'+s+'</i><i>'+s+'</i>';
 switch(tailored){
  case '明星挂历':
   size=108;ornament=paired('✦');
   css=`
   #title{transform:rotate(-3deg);-webkit-text-stroke:1px #fff6c5;text-shadow:1px 2px #ee4a90,3px 5px #a2196a,4px 7px #500c7a;line-height:1.1}
   footer{color:#ffefb0;border:none;border-top:3px solid #ff99ca}
   footer i{color:#fea4e8;left:12%}footer i+i{left:auto;right:12%}
   footer:before,footer:after{content:"";position:absolute;top:50%;width:9%;height:2px;left:3%;background:linear-gradient(90deg,transparent,#fcacd5)}
   footer:after{left:auto;right:3%;transform:rotate(180deg)}
   .desc{left:17%;right:17%}#description{font-size:27px;letter-spacing:${long?1:6}px}`;
   break;
  case '老式糖纸':
   size=32;ornament=paired('✿');
   css=`
   footer{background:#ffedb7;color:#005e72;border-top:3px solid #e63b1d;border-bottom:4px solid #048ca6}
   footer i{color:#d92815;font-size:16px}
   footer .label{left:7%!important;width:29%!important}
   #title{background:#dc2d15;border-radius:50px;font-family:"Yuanti SC","PingFang SC",sans-serif;font-weight:900;line-height:1.15;letter-spacing:.17em;padding:0 12px 1px 18px;box-shadow:0 0 0 2px #ffedb7,0 0 0 3px #dc2d15}
   .desc{left:37%;right:7%}#description{font-family:"Yuanti SC","Kaiti SC",sans-serif;font-size:25px;letter-spacing:2px}`;
   break;
  case '中式剪纸':
   size=26;
   const diamonds=letters.length<=6&&letters.every(m=>/^[\p{L}\p{N}]$/u.test(m));
   if(diamonds)headline=letters.map(m=>'<span><b>'+escapeText(m)+'</b></span>').join('');
   css=`
   footer{background:#fff3de;color:#bf1217;border-block:1.5px solid #c61214}
   footer .label{left:4%!important;width:34%!important}
   #title{display:flex;align-items:center;justify-content:center;font-family:${kai};letter-spacing:0;line-height:1}
   #title span{display:grid;place-items:center;flex:none;width:1.82em;height:1.82em;background:#c71416;clip-path:polygon(50% 0,100% 50%,50% 100%,0 50%)}
   #title b{font-weight:700}
   ${diamonds?'':'#title{background:#c71416;line-height:1.3;padding:0 .6em;box-shadow:0 0 0 2px #fff3de,0 0 0 3px #c71416}'}
   #description{font-size:24px;letter-spacing:3px}`;
   break;
  case '东北大花布':
   size=43;ornament=paired('✿');
   css=`
   footer{background:#9c0f18;border-block:3px solid #fab746;color:#ffedbe}
   footer i{color:#ffe581;font-size:24px;background:#00683d;border:1.5px solid #ffde76;border-radius:100%}
   footer .label{left:7%!important;width:30%!important}
   #title{letter-spacing:.11em;text-shadow:2px 2px #4a2504}
   .desc{right:7%;left:41%}.desc:before{content:"";position:absolute;left:-4%;height:65%;border-left:1px solid #efba5b}
   #description{letter-spacing:2px;font-size:25px}`;
   break;
  case '儿童画报':
   size=92;ornament=paired('✦');
   css=`
   #title{font-family:"Yuanti SC","PingFang SC",sans-serif;font-weight:900;line-height:1.06;letter-spacing:.06em;transform:rotate(-6deg);paint-order:stroke fill;-webkit-text-stroke:.083em #fff8d1;filter:drop-shadow(1.5px 4px #1c62a2)}
   #title span{display:inline-block;transform:rotate(-5deg)}
   #title span:nth-of-type(2){transform:rotate(10deg);color:${c.ink||'#ffaf0d'}}
   #title span:nth-of-type(3){transform:rotate(6deg);color:${c.ink||'#138863'}}
   #title span:nth-of-type(4){transform:rotate(2deg)}
   footer{background:#fff4c3;border:0;border-top:3px solid #298ac6}
   footer i{color:#e13b21;left:14%}footer i+i{color:#e78918;left:auto;right:14%}
   .desc{left:19%;right:19%}#description{font-family:"Yuanti SC",sans-serif;letter-spacing:3px;font-size:25px}`;
   break;
 }
 const titleTag='<div class="label" style="'+options[pos]+'"><div id="title">'+headline+'</div></div>';
 const inset=(descHeight-54)*4/7;
 return `<!doctype html><meta charset="utf-8"><style>
 *{margin:0;box-sizing:border-box}
 body{width:768px;height:726px;overflow:hidden;background:${theme.paper}}
 main{position:relative;overflow:hidden;width:${768-2*inset}px;margin:auto;height:${726-descHeight}px}
 img{width:100%;height:100%;object-fit:cover;object-position:${numeric(c.focusX,0,100,50)}% ${numeric(c.focusY,0,100,50)}%;display:block}
 .label{display:grid;place-items:center;position:absolute;line-height:1.075;text-align:center;white-space:pre}
 #title{font-family:${font};font-size:${size*scale}px;font-weight:bold;color:${tint}}
 footer{height:${descHeight}px;position:relative;background:${light?theme.paper:band?theme.red:theme.dark};color:${light?theme.dark:theme.paper};border-block:1.5px solid ${sky?theme.dark:'#ceaa69'}}
 footer i{display:grid;place-items:center;position:absolute;left:1.85%;width:32px;height:32px;top:50%;transform:translateY(-50%);font:19px/1 Georgia,serif}
 footer i+i{left:auto;right:1.85%}
 .desc{position:absolute;left:${band?39:4}%;right:4%;top:6%;height:88%;display:flex;align-items:center;justify-content:center;text-align:center}
 #description{font:600 ${band?23:26}px/1.24 ${kai};white-space:pre-wrap;line-break:strict;overflow-wrap:anywhere;text-wrap:balance;max-width:100%}
 ${css}
 ${long?'#description{letter-spacing:.02em}main{box-shadow:0 0 0 1px '+theme.dark+'}':''}
 </style><main><img src="${imageURI(art)}">${band?'':titleTag}</main><footer>${ornament}${band?titleTag:''}<div class="desc"><div id="description">${description}</div></div></footer>`;
}
async function preview(browser){
 check(/\.png$/i.test(dest),'预览文件应使用 .png。');
 const c=readJson(src);
 check(typeof c.title==='string'&&c.title.trim()&&typeof c.description==='string'&&c.description.trim(),'请先确定标题和描述。');
 const art=fs.readFileSync(path.resolve(path.dirname(src),c.image));
 const page=await browser.newPage({viewport:{width:768,height:726},deviceScaleFactor:3});
 await page.setContent(previewHTML(c,art));
 await page.evaluate(async()=>{
   await document.images[0].decode();await document.fonts.ready;
   for(const id of ['title','description']){
    const el=document.getElementById(id),wrap=el.parentElement;
    let size=parseFloat(getComputedStyle(el).fontSize);
    const over=()=>Math.max(el.offsetWidth,el.scrollWidth)>wrap.clientWidth+1||Math.max(el.offsetHeight,el.scrollHeight)>wrap.clientHeight+1;
    while(over()&&size>13){el.style.fontSize=(--size)+'px'}
    if(over())throw new Error('文字需要更宽的版面，请调整布局并完整保留文案。');
   }
 });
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
