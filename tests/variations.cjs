'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const {designs,draw}=require('../scripts/variations.cjs');
const names='影楼写真 明星挂历 老式糖纸 中式剪纸 东北大花布 儿童画报 水墨'.split(' ');
assert.deepEqual(Object.keys(designs),names);
function checkSeries(choices){
 for(const [i,p] of choices.entries()){
  for(const q of choices.slice(Math.max(0,i-2),i)){
   assert.notEqual(q.scene,p.scene);
   assert.notEqual(q.accent,p.accent);
   assert.notDeepEqual(q.layout,p.layout);
  }
  assert.notEqual(choices[i-1]?.palette,p.palette);
  for(const q of choices.slice(Math.max(0,i-10),i))assert.notDeepEqual(p,q);
 }
}
for(const name of names){
 const history=[];
 checkSeries(Array.from({length:200},()=>draw(name,history)));
 assert.equal(history.length,10);
 for(const {layout} of designs[name].frames){
  const boxes=[layout.titleBox,layout.descriptionBox,layout.descriptionBox2].filter(Boolean);
  for(const [i,[x,y,w,h]] of boxes.entries()){
   assert(x>0&&y>0&&w>0&&h>0&&x+w<100&&y+h<100);
   for(const [a,b,c,d] of boxes.slice(0,i))assert(x+w<=a||a+c<=x||y+h<=b||b+d<=y);
  }
 }
}
const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'calendar-variants-'));
try{
 const file=path.join(cwd,'work','pet-calendar-variations.json');
 const run=(...args)=>JSON.parse(execFileSync(process.execPath,[require.resolve('../scripts/variations.cjs'),...args],{cwd,stdio:'pipe'}));
 const first=run('影楼写真');
 assert.equal(first.length,1);
 run('水墨','4');
 const next=run('影楼写真','30');
 assert.equal(next.length,30);
 checkSeries([...first,...next]);
 const state=JSON.parse(fs.readFileSync(file));
 assert.equal(state.styles['影楼写真'].length,10);
 assert.equal(state.styles['水墨'].length,4);
 for(const keys of Object.values(state.styles))assert(keys.every(key=>/^[0-3]{3}$/.test(key)));
 assert.throws(()=>run('不存在'));
 assert.throws(()=>run('老式糖纸','0'));
 fs.writeFileSync(file,'{"other":true}');
 assert.throws(()=>run('影楼写真'));
 assert.equal(fs.readFileSync(file,'utf8'),'{"other":true}');
}finally{fs.rmSync(cwd,{recursive:true,force:true})}
console.log('七种画风、连续抽取、分批记录、版位边界与异常输入测试通过。');
