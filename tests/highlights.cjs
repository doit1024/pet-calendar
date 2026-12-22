'use strict';
const assert=require('node:assert/strict');
const {parseHighlights:parse,highlightInput:input}=require('../scripts/highlights.cjs');
const {renderCalendar:render}=require('../scripts/almanac.cjs');

for(const spec of [
 '5 月 1 日、20 日和 29 日至 31 日',
 '2027-05-01,05-20,05-29..05-31',
 ['５月１日','5/20','5月29日～31日','05-30']
])assert.deepEqual([...parse(2027,spec)],[501,520,529,530,531]);
assert.deepEqual([...parse(2028,'2月28日至3月1日')],[228,229,301]);
assert.deepEqual([...parse(2027,'02-28..03-01')],[228,301]);
assert.throws(()=>parse(2100,'02-29'));
assert.equal(parse(2000,'02-29').size,1);
for(const bad of ['2月29日','2028-03-01','04-31','12-31..01-01','05-10..05-08','05-01..','05-01..05-10..05-31','20日',null,42]){
 assert.throws(()=>parse(2027,bad),String(bad));
}

const saved=['02-21'];
assert.deepEqual(input([],saved),saved);
assert.deepEqual(input(['--highlight=05-20','--highlight','01-01'],saved),['05-20','01-01']);
assert.deepEqual(input(['--clear-highlights'],saved),[]);
assert.throws(()=>input(['--highlight','--confirmed']));
assert.throws(()=>input(['--highlight','05-20','--clear-highlights']));

for(const style of '影楼写真 明星挂历 老式糖纸 中式剪纸 东北大花布 儿童画报 水墨'.split(' ')){
 const plain=render(2027,style);
 assert.equal(plain,render(2027,style,[]));
 assert(!plain.includes('data-highlight'));
 const svg=render(2027,style,'5月1日、20日和29日至31日');
 const dates=code=>[...code.matchAll(/data-day="(\d+)" data-row="(\d+)" data-col="(\d+)"/g)].map(m=>m[0]);
 assert.deepEqual(dates(svg),dates(plain));
 const marks=[...svg.matchAll(/data-month="(\d+)"|data-highlight="true" data-day="(\d+)"/g)];
 let month;
 const days=[];
 for(const [,m,d] of marks){
  if(m)month=m;
  else days.push(month+'-'+d);
 }
 assert.deepEqual(days,['5-1','5-20','5-29','5-30','5-31'],style);
 assert.equal(render(2028,style,'01-01..12-31').match(/data-highlight="true"/g).length,366);
}
console.log('日期解析、覆盖、清除、闰年和七款高亮位置检查通过。');
