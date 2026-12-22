'use strict';
const {parseHighlights}=require('./highlights.cjs');

// Print coordinates are 0.25 mm units on the A4 page. Keep the original
// 768 x 726 approved portrait untouched; the calendar has 768 x 378 units.
const kai='"Kaiti SC",STKaiti,KaiTi,"Songti SC",serif';
const brush='"Xingkai SC",STXingkai,'+kai;
const song='"Songti SC","STSong","SimSun",serif';
const round='"Yuanti SC","PingFang SC",sans-serif';
const roman='"Times New Roman",serif';
const sans='"Helvetica Neue",Arial,sans-serif';
const condensed='"Avenir Next Condensed","Arial Narrow",Arial,sans-serif';
const soft='"Arial Rounded MT Bold","Avenir Next",Arial,sans-serif';
const months='一 二 三 四 五 六 七 八 九 十 十一 十二'.split(' ');
const short='JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
const week='日一二三四五六';
const rect=(x,y,w,h,color,r=0,edge='none',weight=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}" stroke="${edge}" stroke-width="${weight}"/>`;
const path=(d,fill,edge='none',weight=1)=>`<path d="${d}" fill="${fill}" stroke="${edge}" stroke-width="${weight}"/>`;
const line=(x,y,x1,y1,c,w=1)=>path(`M${x} ${y}L${x1} ${y1}`,'none',c,w);
const disc=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const ellipse=(x,y,rx,ry,c)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`;
const g=(transform,content)=>`<g transform="${transform}">${content}</g>`;
const put=(x,y,body,s=1)=>g(`translate(${x} ${y}) scale(${s})`,body);
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const label=(x,y,v,size,color,face,weight=500,extra='')=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${size}" font-weight="${weight}" style='font-family:${face};font-variant-numeric:tabular-nums lining-nums' ${extra}>${v}</text>`;
const diamond=(x,y,r,c)=>path(`M${x-r} ${y}l${r} ${-r} ${r} ${r} ${-r} ${r}Z`,c);
const sparkle=(x,y,r,c)=>put(x,y,path('M0 -10 Q1 -1 8 0 Q1 1 0 10 Q-1 1 -8 0 Q-1 -1 0 -10Z',c),r/10);
const blossom=(x,y,r,body,core,n=5)=>put(x,y,repeat(n,i=>g('rotate('+(i*360/n)+')',ellipse(0,-5.4,3.7,4.8,body)))+disc(0,0,2.8,core),r/10);
const ribbon=(y,c)=>repeat(32,i=>path(`M${i*24} ${y}q6 -5 12 0t12 0`,'none',c,1.8));
const serial=m=>String(m+1).padStart(2,'0');
function gregorian(year){
 if(!Number.isInteger(year)||year<1000||year>9999)throw Error('请指定四位公历年份。');
 return months.map((name,m)=>{
  const days=new Date(Date.UTC(year,m+1,0)).getUTCDate();
  const start=new Date(Date.UTC(year,m,1)).getUTCDay();
  return {name:name+'月',m,start,days,weeks:Math.ceil((start+days)/7)};
 });
}

function marker(style,x,y,step,dy,isWeekend){
 // Leave a visible gap between adjacent days, even in a six-week month.
 const w=step-1.15,h=Math.min(dy-1.15,17.8);
 let width=w*.76,maxSize=Infinity,shape,color='#fffef3';
 switch(style){
  case '影楼写真':
   shape=ellipse(0,0,w/2,h/2,isWeekend?'#ab291d':'#0b5946');
   break;
  case '明星挂历':
   shape=rect(-w/2,-h/2,w,h,isWeekend?'#ffafd7':'#ffe68b',3.2);
   color='#201346';
   break;
  case '老式糖纸':
   shape=rect(-w/2,-h/2,w,h,isWeekend?'#bf2d1c':'#00707a',5);
   break;
  case '中式剪纸':{
   const u=w/2,v=h/2,k=2.7;
   shape=path(`M${-u+k} ${-v}H${u-k}L${u} ${-v+k}V${v-k}L${u-k} ${v}H${-u+k}L${-u} ${v-k}V${-v+k}Z`,isWeekend?'#ba0c15':'#821721');
   break;
  }
  case '东北大花布':
   shape=rect(-w/2+.2,-h/2+.05,w-.4,h-.1,isWeekend?'#a20e1e':'#005737',2.4,'#e3a414',.48);
   width=w*.71;maxSize=12.85;
   color='#ffed99';
   break;
  case '儿童画报':
   shape=ellipse(0,0,w/2,h/2,'#ffcd39');
   color=isWeekend?'#89200d':'#0a3864';
   break;
  case '水墨':{
   const u=w/2-.44,v=h/2-.43;
   width=w*.645;maxSize=12.95;
   const rim=`M${u} 0 C${u} ${v*.88} ${u*.5} ${v} 0 ${v} S${-u} ${v*.76} ${-u} 0 S${-u*.55} ${-v} 0 ${-v} S${u} ${-v*.82} ${u} 0Z`;
   shape=path(rim,'#ffdbad','#ab341a',.85);
   color=isWeekend?'#8a2013':'#281e15';
   break;
  }
  default:throw Error('没有可用的日期高亮样式。');
 }
 return {svg:put(x,y,shape),color,width,maxSize};
}

// Each style places its own month titles, weekdays, date centres and ornaments.
// Only weekday arithmetic, text measurement conventions and validation are shared.
function renderCalendar(year,style,highlights=[]){
 const selected=parseHighlights(year,highlights);
 const data=gregorian(year);
 let svg='',total=0,expected=data[0].start;
 const add=code=>{svg+=code};
 function dates({m,days,start,weeks},cfg){
  const {x,step,weekY,first,last,ink,weekend,font,size,weight=500,weekday=kai,
    titleInk=ink,titleEnd=weekend,headSize=12.5,width=step*.79,headWeight=700,
    baseline=.34,highlightWeight=Math.max(600,weight)}=cfg;
  if(step<14||width>step-1||(last-first)/(weeks-1)<size*.86)
   throw Error('日期间隔太窄，请调整该款月历。');
  add(`<g data-month="${m+1}">`);
  for(let j=0;j<7;j++){
   add(label(x+(j-3)*step,weekY+headSize*.34,week[j],headSize,j%6?titleInk:titleEnd,weekday,headWeight,`data-weekday="${j}"`));
  }
  const nrows=Math.max(weeks,5),dy=(last-first)/(nrows-1);
  for(let day=1;day<=days;day++){
   const k=start+day-1,j=k%7,row=Math.floor(k/7);
   const px=x+(j-3)*step,py=first+(row+(nrows-weeks)/2)*dy;
   if(j!==expected||row>5||px<width/2||px>768-width/2||py<size/2||py>378-size/2)
    throw Error(`日期或位置不正确，${m+1} 月 ${day} 日。`);
   const mark=selected.has((m+1)*100+day)?marker(style,px,py,step,dy,j%6===0):null;
   if(mark)add(mark.svg);
   const daySize=mark?Math.min(size,mark.maxSize):size;
   const span=mark?Math.min(width,mark.width):width;
   const attrs=`${mark?'data-highlight="true" ':''}data-day="${day}" data-row="${row}" data-col="${j}" textLength="${day>9?span:span/2}" lengthAdjust="spacingAndGlyphs"`;
   add(label(px,py+daySize*baseline,day,daySize,mark?mark.color:(j%6?ink:weekend),font,mark?highlightWeight:weight,attrs));
   total++;expected=(expected+1)%7;
  }
  add('</g>');
 }
 const layout=designs[style];
 if(!layout)throw Error('年历画风名称无效。');
 layout({year,data,add,dates});
 const leap=year%4===0&&(year%100!==0||year%400===0);
 if(total!==(leap?366:365))throw Error('全年天数错误。');
 return `<g id="almanac" transform="translate(36 774)">${svg}</g>`;
}

// A pair of silk lanterns, red letterpress hairlines and overprinted numerals.
function studio({year,data,add,dates}){
 const red='#ab291d',pine='#104d3e',black='#26312b',gold='#be873c',ivory='#fffaf0';
 const lantern=ellipse(0,0,13,9.3,'#be3723')+rect(-4.5,-11.5,9,2.6,gold,1)+rect(-4,-1+10,8,2.2,gold,1)+
  path('M0 -9Q-15 0 0 9M0 -9Q15 0 0 9M0 -9V9','none','#ffdb80',.8)+line(0,11,0,14,red,1.5)+path('M-1 13H1L2 18H-2Z',red);
 add(rect(0,0,768,378,ivory)+rect(0,0,768,3,pine)+rect(0,4,768,1.3,gold));
 for(const sign of [-1,1]){
  const a=384+sign*105,b=384+sign*368;
  add(line(a,22,b,22,pine,1.2)+line(a,25,b,25,gold,.75)+diamond(a,23.5,4,gold)+put(384+sign*76,21,lantern));
 }
 add(label(384,33,year+' 年',31,red,brush,700));
 const start=44,h=163;
 for(const k of [0,1,2])add(line(6,start+k*h,762,start+k*h,red,k===1?1:.8));
 for(let k=1;k<6;k++)add(line(6+k*126,start,6+k*126,370,'#b75d47',.85));
 for(const o of data){
  const {m,name}=o,x=69+m%6*126,y=start+Math.floor(m/6)*h;
  add(label(x,y+19,name,19,pine,kai,700)+disc(x-36,y+13,1.7,gold)+disc(x+36,y+13,1.7,gold));
  add(label(x,y+130,m+1,104,'#eedfcd',condensed,700,'font-style="italic"'));
  dates(o,{x,step:16.55,weekY:y+33,first:y+54,last:y+149,ink:black,weekend:red,font:roman,size:15.1,weight:600,width:13.9,headSize:13.4});
 }
}

// Midnight concert poster. The month number is a left-aligned marquee.
function star({year,data,add,dates}){
 const night='#20164b',orchid='#ffaed2',pearl='#fffbec',lilac='#dbc7ff',sun='#ffe596',rule='#8668a5';
 add(rect(0,0,768,378,night));
 for(const dir of [-1,1]){
  add(put(384,0,g(`scale(${dir} 1)`,repeat(3,i=>line(72+i*20,18+i*4,368-i*18,18+i*4,[orchid,lilac,rule][i],1.25))+sparkle(60,22,13,orchid)+sparkle(79,11,5,sun)+sparkle(360,11,5,lilac))));
 }
 for(const [dy,fill] of [[2,'#b03b87'],[0,sun]])add(label(384,34+dy,year,36,fill,'Georgia,'+roman,800,'font-style="italic" letter-spacing="3"'));
 for(let j=1;j<3;j++)add(line(10,43+j*110,758,43+j*110,rule,.85));
 for(const o of data){
  const x=6+o.m%4*189,y=43+Math.floor(o.m/4)*110;
  const a=x+23,b=y+57;
  add(sparkle(a-6,b-33,8,sun)+sparkle(a+5,b-39,4,orchid));
  add(label(a-1,b,serial(o.m),30,orchid,condensed,800,'font-style="italic"'));
  add(label(a,b+17,short[o.m],11.6,lilac,sans,700,'letter-spacing=".8"')+line(a-11,b+23,a+11,b+23,orchid,.9));
  if(o.m%4!==0)add(line(x,y+8,x,y+102,rule,.65));
  if(o.m%4&&o.m>=4)add(sparkle(x,y,4,sun));
  dates(o,{x:x+114,step:19.7,weekY:y+11,first:y+27,last:y+99,ink:pearl,weekend:orchid,
   titleInk:lilac,titleEnd:orchid,weekday:round,headSize:11.9,font:condensed,weight:600,size:14.2,width:14});
 }
}

// Twisted sweets are the month heads; a wrapper stripe divides the two rolls.
function candy({year,data,add,dates}){
 const base='#fff3c8',cherry='#b82919',aqua='#006a74',blue='#008b98',cream='#fffadc',orange='#ef9a14';
 add(rect(0,0,768,378,base));
 for(const y of [1,367]){
  add(rect(0,y,768,10,cream));
  add(repeat(48,i=>path(`M${i*16} ${y+10}l9 -10h7l-9 10Z`,blue)));
 }
 add(rect(0,11,768,2,cherry)+rect(0,365,768,2,cherry));
 add(rect(0,177,768,24,blue)+ribbon(183,cream)+ribbon(195,cream));
 add(rect(323,172,122,34,cherry,17,cream,3)+rect(326,175,116,28,'none',14,'#ffcf69',.8));
 add(label(384,198,year,27,cream,soft,800,'letter-spacing="3"'));
 for(const x of [303,465])add(blossom(x,189,9,cream,orange,6));
 for(const o of data){
  const m=o.m,x=69+m%6*126,y=m<6?15:202,accent=m%2===0?cherry:aqua;
  if(m%6)add(path(`M${x-63} ${y+6}v149`,'none','#be8650',.82).replace('/>',' stroke-dasharray="2 3"/>'));
  const twist=path('M19 0L37 -10L36 -4L39 0L36 4L37 10Z',accent)+path('M22 0L34 -5M22 0L34 5','none',cream,.9);
  add(put(x,y+15,twist+g('scale(-1 1)',twist)+rect(-21,-11.3,42,22.6,accent,11,cream,1.2)+
   label(0,6.3,(m+1)+'月',16.5,cream,round,900,'letter-spacing=".45"')));
  for(const a of [-1,1])add(disc(x+a*48,y+15,2.2,orange));
  dates(o,{x,step:16.55,weekY:y+38,first:y+55,last:y+150,ink:'#124953',weekend:cherry,titleInk:aqua,
   font:soft,weight:500,weekday:round,size:13.7,headSize:12,width:13.6});
 }
}

function cut({year,data,add,dates}){
 const red='#bc1119',ink='#40211b',cream='#fff1da',light='#fbd6bd';
 add(rect(0,0,768,378,cream));
 for(const y of [0,370]){
  add(rect(0,y,768,8,red));
  add(repeat(64,i=>diamond(6+i*12,y+4,2.8,cream)));
 }
 // A papercut spine in the gap between the two sets of three months.
 for(const s of [-1,1]){
  const x=384+s*27;
  add(line(x,8,x,370,red,.85));
  add(repeat(14,k=>diamond(x,20+k*26,2.5,red)));
 }
 const knot=repeat(6,i=>g(`rotate(${60*i})`,path('M0 -22C-15 -16 -7 -7 0 -2C7 -7 15 -16 0 -22Z',red)+path('M0 -18Q-5 -13 0 -9Q5 -13 0 -18Z',cream)))+disc(0,0,6,cream)+disc(0,0,4,red);
 for(const y of [45,333])add(put(384,y,knot,.95));
 Array.from(String(year)).forEach((v,i)=>{
  const y=108+i*54;
  add(diamond(384,y,25.5,red)+diamond(384,y,23,cream)+diamond(384,y,21.6,red)+label(384,y+9,v,26,cream,roman,700));
 });
 for(const x of [5,414])add(line(x,189,x+349,189,red,1.1));
 for(const o of data){
  const i=o.m%6,x=(i<3?5:414)+(i%3+.5)*349/3,y=o.m<6?10:190;
  add(label(x,y+22,o.name,19,red,song,900));
  for(const dir of [-1,1])add(blossom(x+dir*39,y+16,5.7,red,cream,5));
  add(rect(x-55,y+29,110,17,red,0));
  for(const dir of [-1,1])add(rect(x+dir*46.65-7.6,y+46,15.2,126,light));
  dates(o,{x,step:15.55,weekY:y+37.2,first:y+60,last:y+161,ink,weekend:red,
    titleInk:cream,titleEnd:cream,font:roman,size:14.9,weight:700,width:13,weekday:song,headSize:12.6});
 }
}

// Embroidered flowers and connected red edging in the cotton-print palette.
function cloth({year,data,add,dates}){
 const fabric='#a20e1e',green='#005737',gold='#ffdb68',ivory='#fff8dd',red='#ae1223';
 add(rect(0,0,768,378,fabric));
 const leaves=path('M-10 0Q-30 -17 -40 -6Q-33 2 -10 0M-10 2Q-22 16 -33 8Q-28 0 -10 2','#25814c','#f8b839',.7)+
  path('M-16 -1L-32 -6M-14 2L-26 7','none','#a8cd50',.9);
 const peony=leaves+g('scale(-1 1)',leaves)+blossom(0,0,16,'#ffb0a5','#f67b7e',8)+
   g('rotate(22)',blossom(0,0,13,'#e62655','#c40528',8))+blossom(0,0,8,'#ff8991',gold,6)+disc(0,0,3.8,gold);
 for(let i=0;i<8;i++)add(put(45+97*i,19,peony,i===3||i===4?.7:.86));
 add(rect(303,3,162,32,green,16,gold,1.5)+label(384,28,year+' 年',27,gold,brush,700));
 // Continuous strips with woven dividers, each month on a green flower button.
 for(let r=0;r<3;r++){
  const y=39+r*112;
  add(rect(6,y,756,106,ivory,12,gold,1.65)+rect(9,y+3,750,100,'none',9,'#ca7936',.75));
  for(let j=1;j<4;j++){
   const x=6+j*189;
   add(line(x,y+7,x,y+99,'#c88850',.9)+diamond(x,y+52,3.1,green));
  }
 }
 for(const o of data){
  const left=6+(o.m%4)*189,y=39+Math.floor(o.m/4)*112,x=left+25;
  const flower=blossom(0,0,19.5,green,green,8)+disc(0,0,15.4,gold)+disc(0,0,14.3,green);
  add(put(x,y+48,flower)+label(x,y+55,o.m+1,20,gold,soft,700));
  add(label(x,y+82,'月',15.2,green,kai,700)+blossom(x,y+19,5.2,red,gold));
  dates(o,{x:left+114,step:18.55,weekY:y+12.7,first:y+28,last:y+94,ink:'#163c30',weekend:red,
   font:sans,weight:650,width:14.2,size:13.35,headSize:11.6,weekday:kai,titleInk:green});
 }
 add(line(12,374,756,374,gold,1));
}

// Children's almanac: coloured tabs, a flight path and rounded, airy date blocks.
function child({year,data,add,dates}){
 const sky='#bfe5ef',blue='#16486a',red='#ba371e',paper='#fffef5';
 const colors=['#d6402b','#126ca4','#117953','#c86711'];
 add(rect(0,0,768,378,sky));
 const cloud=disc(-16,1,10,paper)+disc(0,-3,15,paper)+disc(16,0,12,paper)+rect(-27,0,56,12,paper,6);
 for(const x of [33,731])add(put(x,22,cloud,.91));
 const arc='M53 26Q95 3 132 20T218 21T301 22M467 26Q536 -1 603 23Q645 39 680 12';
 add(`<path d="${arc}" fill="none" stroke="#3988aa" stroke-width="1.65" stroke-dasharray="5 4"/>`);
 const plane=path('M0 0L-36 -5L-25 5L-22 13L-16 8L-9 12Z','#fffdf1','#17486d',1)+path('M0 0L-25 5L-22 13L-19 6Z','#fa925f','#17486d',.8);
 add(put(703,10,plane,1.1));
 const star5=path('M0 -10L3 -3L10 -3L5 2L6 9L0 5L-6 9L-5 2L-10 -3L-3 -3Z','#ffcd39','#d47e13',.9);
 add(put(309,18,star5)+put(453,18,star5,.9));
 Array.from(String(year)).forEach((c,i)=>{
  const x=342+i*27,y=[30,33,29,32][i];
  const word=label(0,0,c,36,colors[i],soft,800,'stroke="#fffdf2" stroke-width="4.5" paint-order="stroke fill"');
  add(put(x,y,g(`rotate(${[-9,5,-5,8][i]})`,word)));
 });
 for(const o of data){
  const x=69+(o.m%6)*126,y=43+Math.floor(o.m/6)*166,accent=colors[(o.m+Math.floor(o.m/6))%4];
  add(rect(x-60,y+10,120,150,'#7dbbcf',10)+rect(x-60,y+8,120,150,paper,10));
  add(rect(x-27,y,54,23,accent,11,paper,1.8)+label(x,y+17,(o.m+1)+'月',16,paper,round,900));
  add(disc(x-42,y+18,2.8,accent)+disc(x+42,y+18,2.8,accent));
  for(let j=0;j<7;j++)add(disc(x+(j-3)*16.25,y+35,7.15,j%6?'#daeff6':'#ffe3d3'));
  dates(o,{x,step:16.25,weekY:y+35,first:y+54,last:y+145,ink:blue,weekend:red,titleInk:blue,
   font:soft,weekday:round,size:14.2,headSize:11.2,weight:600,width:13.8});
 }
}

// A quiet page of calligraphy, read left to right by month with a scroll at the right edge.
function ink({year,data,add,dates}){
 const pen='PetInkBrush,'+brush;
 const paper='#fbf2df',black='#322e27',vermilion='#a6371d',thin='#c8b497';
 add(rect(0,0,768,378,paper));
 add(line(700,12,700,366,thin,.95)+line(703,12,703,366,thin,.45));
 Array.from(String(year)).forEach((digit,i)=>{
  add(label(735,68+i*40,digit,41,'#322a24',pen,400));
 });
 add(label(735,231,'年',30,'#322a24',pen,400));
 // A small cinnabar seal below the date.
 add(rect(723,246,24,24,'none',3,vermilion,1.5)+rect(725.5,248.5,19,19,'none',2,vermilion,.8));
 for(const [x,y] of [[730,257],[733.6,253.6],[737,253.6],[740.5,257]])add(ellipse(x,y,1.35,1.9,vermilion));
 add(ellipse(735,261.6,4.6,3.2,vermilion));
 // Spare leaves follow the inscription instead of a rectangular frame.
 add(path('M766 368Q751 335 716 316Q748 330 768 359Z M739 330Q727 316 724 297Q733 313 739 330Z','#564f3d'));
 add(path('M745 334Q726 349 709 329Q727 316 745 334M729 311Q716 291 738 287Q738 305 729 311','#73735b'));
 add(path('M752 349Q724 346 720 364Q743 366 752 349M755 347Q747 322 762 306Q766 329 755 347','#495446'));
 for(const y of [126,252])add(line(10,y,689,y,thin,.65));
 for(const o of data){
  const left=4+o.m%4*173,y=Math.floor(o.m/4)*126;
  const num=months[o.m];
  const chars=Array.from(num+'月');
  chars.forEach((c,i)=>add(label(left+16,y+70+(i-(chars.length-1)/2)*23,c,24,'#312b21',pen,400)));
  add(disc(left+16,y+78+chars.length*11.5,2.25,vermilion));
  const x=left+101;
  add(line(x-64,y+25,x+64,y+25,thin,.6));
  dates(o,{x,step:18.5,weekY:y+15,first:y+37,last:y+112,ink:black,weekend:vermilion,
   font:pen,weekday:pen,weight:400,headWeight:400,headSize:13.2,size:14.8,width:13.85,
   baseline:.42,highlightWeight:400});
 }
}
const designs={'影楼写真':studio,'明星挂历':star,'老式糖纸':candy,'中式剪纸':cut,'东北大花布':cloth,'儿童画报':child,'水墨':ink};
module.exports={renderCalendar};
