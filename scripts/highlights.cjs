'use strict';

// Calendar dates are civil dates in one Gregorian year. A month/day without
// a year follows the selected year, while an explicit year stays pinned.
function parseHighlights(year,input=[]){
 if(!Number.isInteger(year)||year<1000||year>9999)throw Error('请先指定四位公历年份。');
 const keys=new Set();
 const values=Array.isArray(input)?input:[input];
 function parseDate(s,month){
  const full=s.match(/^(?:(\d{4})[-./年])?(\d{1,2})[-./月](\d{1,2})[日号]?$/u);
  const short=month&&s.match(/^(\d{1,2})[日号]?$/u);
  if(!full&&!short)throw Error('无法识别高亮日期「'+s+'」，请写成 5月20日、05-20 或 05-20..05-22。');
  if(full&&full[1]&&Number(full[1])!==year)throw Error('高亮日期「'+s+'」不在 '+year+' 年内，请核对年份。');
  const m=full?Number(full[2]):month,d=full?Number(full[3]):Number(short[1]);
  if(m<1||m>12||d<1||d>new Date(Date.UTC(year,m,0)).getUTCDate())
   throw Error(year+' 年没有 '+m+' 月 '+d+' 日，请核对高亮日期。');
  return {m,d,time:Date.UTC(year,m-1,d)};
 }
 for(const raw of values){
  if(typeof raw!=='string'||!raw.trim())throw Error('高亮日期应为日期字符串。用空数组或 --clear-highlights 清除。');
  const entries=raw.normalize('NFKC').trim().split(/[,、;\n和及]+/u);
  // "5月1日、20日和29日至31日" shares a month within one list only.
  let month;
  for(const entry of entries){
   const v=entry.replace(/\s+/gu,'').replace(/－/gu,'-').replace(/(月\d{1,2}[日号]?)-/u,'$1至');
   const parts=v.split(/\.\.|[~至到–—]/u);
   if(parts.length>2||parts.some(t=>!t))throw Error('高亮日期区间格式有误，请核对「'+entry+'」。');
   const start=parseDate(parts[0],month),end=parts.length===1?start:parseDate(parts[1],start.m);
   month=end.m;
   if(start.time>end.time)throw Error('高亮日期区间「'+entry+'」的结束日期早于起始日期，请核对。');
   for(let t=start.time;t<=end.time;t+=86400000){
    const date=new Date(t);
    keys.add((date.getUTCMonth()+1)*100+date.getUTCDate());
   }
  }
 }
 return keys;
}

// Explicit final-stage dates replace the saved set. Repeated flags combine.
// Keep the preview and its metadata read-only when changing dates.
function highlightInput(flags,saved){
 const items=[];
 for(const [i,flag] of flags.entries()){
  if(flag==='--highlight'){
   const item=flags[i+1];
   if(!item||item.startsWith('--'))throw Error('--highlight 后请填写高亮日期。');
   items.push(item);
  }else if(flag.startsWith('--highlight='))items.push(flag.slice(12));
  else if(flag.startsWith('--high'))throw Error('请用 --highlight 指定日期。');
 }
 if(flags.includes('--clear-highlights')){
  if(items.length)throw Error('指定高亮日期和清除高亮不能同时使用。');
  return [];
 }
 return items.length?items:saved;
}
module.exports={parseHighlights,highlightInput};
