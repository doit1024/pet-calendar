'use strict';
// Plan the artwork BEFORE generating it. Preview and PDF rendering never roll a new plan.
const fs=require('node:fs'), path=require('node:path');
const {randomInt}=require('node:crypto');

// The empty areas in each composition are paired with editable preview options.
function frame(scene,titleFlow,titleBox,descriptionFlow,descriptionBox,extra={}){
 return {scene,layout:{titleFlow,titleBox,descriptionFlow,descriptionBox,titleAngle:0,descriptionAngle:0,...extra}};
}
const designs={
 '影楼写真':{
  frames:[
   frame('居中胸像，头顶留气口。左边和右上各留一片干净底色。','vertical',[2,6,14,55],'columns',[82,6,16,39]),
   frame('偏左近景，突出眼神与毛尖，右边三成留完整背景纸。','vertical',[82,6,15,54],'columns',[67,16,14,39]),
   frame('靠右取到肩背，左上留三成多的连续纯色，视线有延伸空间。','stack',[3,8,29,29],'lines',[3,38,29,18]),
   frame('稍拉远，按原照可见范围展现体态，主体重心靠下，上方四分之一留底色。','line',[5,3,58,17],'lines',[64,4,32,16])
  ],
  tones:['清亮湖蓝','鲜亮玫粉','通透薄荷青','明快杏橙'],
  accents:['逆光从左后方掠过，右侧轻柔补光','右后上方发丝光，眼神光清晰','后上方短窄亮边，正面柔光均匀','侧后逆光擦亮近侧毛尖，远侧留自然层次']
 },
 '明星挂历':{
  frames:[
   frame('右侧大特写，灯束掠过右上，左侧三成留平静深色。','stack',[3,9,29,31],'lines',[3,41,29,21],{titleAngle:-9,descriptionAngle:-7}),
   frame('偏左半身，弧形舞台灯从左下升起，右侧三成留暗面。','vertical',[82,6,15,54],'columns',[67,20,14,41],{titleAngle:4}),
   frame('舞台正中略低，追光自两边汇入，头顶四分之一留夜色。','line',[5,3,55,19],'lines',[62,4,34,18],{titleAngle:-5,descriptionAngle:-5}),
   frame('肩部大近景，脸在中央，光从下方斜穿。左缘和右上留暗部。','vertical',[2,5,17,53],'columns',[81,6,17,34],{titleAngle:-6})
  ],
  tones:['靛蓝与玫红','孔雀蓝与香槟金','葡萄紫与冰蓝','深蓝与樱桃红'],
  accents:['一簇羽毛边缘的十字星芒','亮片幕布上的碎光','镜球反射的稀疏光点','舞台丝绒帷幕的亮褶']
 },
 '老式糖纸':{
  frames:[
   frame('右侧波浪圆章包住宠物，左边三成留素净奶油纸。','stack',[3,19,27,32],'lines',[3,52,27,19],{titleAngle:-7,descriptionAngle:-7}),
   frame('左边椭圆果标里画半身像，右侧三成留浅色纸。','vertical',[81,14,15,56],'columns',[65,23,15,39]),
   frame('宠物从偏下的扇形花边探出，顶上一带四分之一高度是连续浅色纸。','line',[5,4,54,18],'lines',[60,5,36,16],{titleAngle:-4}),
   frame('不加圆章，宠物特写占左下，包装纸对角纹从左上向右下收束，右上三分之一留浅底。','stack',[64,8,32,30],'lines',[65,39,31,21],{titleAngle:6,descriptionAngle:6})
  ],
  tones:['奶油黄、湖蓝与橘红','牛奶白、草莓红与薄荷绿','杏黄、樱桃红与靛蓝','浅柠黄、松石绿与朱红'],
  accents:['细波浪与扭结糖','双色棋盘格和小花','斜条边饰与果片','半调圆点与折扇纹']
 },
 '中式剪纸':{
  frames:[
   frame('完整圆形团花居中偏下，顶端留纸白两成，左右各留一成多。','diamonds',[18,2,64,15],'couplet',[88,24,10,56],{descriptionBox2:[2,24,10,56]}),
   frame('左侧八角窗花，右侧三分之一保留纸白。','vertical',[81,8,15,56],'columns',[65,24,15,43]),
   frame('右侧连枝拱窗，左侧三成多完整留白。','stack',[4,14,27,30],'lines',[3,46,29,20]),
   frame('双侧花枝向下合抱宠物，顶部中央和两侧中段留净纸。','line',[22,3,56,15],'couplet',[88,23,10,54],{descriptionBox2:[2,23,10,54]})
  ],
  tones:['朱红剪纸与象牙纸白','正红剪纸与暖米白','胭脂红剪纸与淡牙白','石榴红剪纸与宣纸白'],
  accents:['莲叶和鲤鱼','喜鹊和梅枝','缠枝石榴纹','对称双蝶与葫芦藤']
 },
 '东北大花布':{
  frames:[
   frame('胸像居中，花簇压住上下角，两侧各留约一成七暗纹红布。','rosettes',[2,17,14,56],'columns',[82,15,16,43]),
   frame('主体偏左，沿左侧斜铺大花枝，右边三成多留深红暗花。','rosettes',[82,16,15,59],'columns',[66,23,15,43]),
   frame('低处半身像，花布从下角向上包围，上方四分之一留素红布。','line',[4,4,56,17],'lines',[62,4,34,17]),
   frame('右侧近景，花枝从右上搭到肩后，左边三成留红色暗纹。','stack',[3,12,27,27],'lines',[3,41,27,19])
  ],
  tones:['正红底配翠绿和嫩黄','绯红底配孔雀蓝和桃粉','石榴红底配墨绿和象牙白','大红底配湖蓝和金黄'],
  accents:['层层盛放的大牡丹','朵朵相连的大丽花','喜鹊穿过富贵花枝','饱满的芍药与蝴蝶']
 },
 '儿童画报':{
  frames:[
   frame('主体在右下角，小故事沿对角线展开，左上三分之一留一片净色。','stack',[3,4,31,28],'line',[3,33,35,13],{titleAngle:-6,descriptionAngle:5}),
   frame('近景宠物靠左，故事发生在它视线尽头，右上三成留平静色块。','stack',[65,5,31,29],'lines',[66,35,31,18],{titleAngle:5,descriptionAngle:4}),
   frame('横向展开环境，宠物位于下半部中央，顶端四分之一保持干净。','line',[4,4,57,18],'lines',[63,4,33,17],{titleAngle:-3}),
   frame('贴近地面取景，宠物在中右，左边留一道向上延伸的干净背景。','vertical',[3,7,16,55],'columns',[19,15,15,40])
  ],
  tones:['天蓝、草绿和柠黄','浅杏、橘红和湖绿','鹅黄、浅蓝和西瓜红','薄荷绿、靛蓝和橙黄'],
  accents:['草坡上的微风','洒着阳光的窗台','雨后有倒影的小路','花园里忽高忽低的花丛']
 },
 '水墨':{
  frames:[
   frame('主体偏左，右侧约三分之一留出自上而下的宣纸白。','vertical',[80,6,16,57],'columns',[65,24,14,39]),
   frame('宠物落在右下，左上和左侧留白，题款从右向左读。','vertical',[19,6,16,56],'columns',[4,21,14,42]),
   frame('取半身局部靠下，眉间上方留足纸白，横题在上、短款在左。','line',[32,4,61,16],'columns',[8,5,17,38]),
   frame('放远取景，宠物靠左下，斜向留白至右上，款字向下错开。','vertical',[78,5,17,51],'columns',[64,42,13,43])
  ],
  tones:['水墨配一点淡赭','花青与淡墨','藤黄与浅墨','淡草绿与浓淡墨'],
  accents:['一枝疏花','几笔竹影','一角水纹与浮叶','细草和远山']
 }
};

// Keep only anonymous indices. With four options per axis, ruling out the
// last two scenes, two accents and one tone leaves 2 x 2 x 3 combinations.
function draw(style,recent){
 const {frames,tones,accents}=designs[style];
 const choices=[];
 for(const i of frames.keys())for(const j of accents.keys())for(const k of tones.keys()){
  const key=''+i+j+k;
  if(recent.slice(-2).some(v=>v[0]===key[0]||v[1]===key[1]))continue;
  if(recent.at(-1)?.[2]===key[2]||recent.includes(key))continue;
  choices.push(key);
 }
 const key=choices[randomInt(choices.length)];
 recent.push(key);
 if(recent.length>10)recent.shift();
 const [i,j,k]=[...key].map(Number);
 return {style,scene:frames[i].scene,accent:accents[j],palette:tones[k],layout:frames[i].layout};
}
function plan(style,count=1){
 if(!Object.hasOwn(designs,style))throw Error('请指定七种画风中的一种。');
 if(!Number.isSafeInteger(count)||count<1)throw Error('请用正整数指定方案数。');
 const dir=path.resolve('work'),file=path.join(dir,'pet-calendar-variations.json');
 const state=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{version:1,styles:{}};
 if(state?.version!==1||!state.styles||typeof state.styles!=='object'||Array.isArray(state.styles)
    ||Object.entries(state.styles).some(([s,v])=>!Object.hasOwn(designs,s)||!Array.isArray(v)||v.length>10||v.some(x=>typeof x!=='string'||!/^[0-3]{3}$/.test(x)))){
  throw Error('画风记录格式无效，已保留原文件。');
 }
 const recent=state.styles[style]??=[];
 const result=Array.from({length:count},()=>draw(style,recent));
 fs.mkdirSync(dir,{recursive:true});
 const temp=file+'.'+process.pid+'.tmp';
 fs.writeFileSync(temp,JSON.stringify(state)+'\n',{flag:'wx'});
 fs.renameSync(temp,file);
 return result;
}
if(require.main===module){
 try{
  const [style,n]=process.argv.slice(2);
  console.log(JSON.stringify(plan(style,n===undefined?1:Number(n)),null,2));
 }catch(e){console.error(e.message);process.exitCode=1}
}
module.exports={designs,draw};
