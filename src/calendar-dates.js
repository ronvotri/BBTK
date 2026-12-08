/* Fictional Living World calendar v1. No real-world clock or event grants.
 * Four seasonal months of 30 days each, 120-day year. All dates derive from existing day index.
 * Keep this policy in one place, not separate save fields.
 */
(function(root){
 'use strict';
 const MONTHS=4,DAYS=30,YEAR=MONTHS*DAYS,MAX_DAY=1000000000;
 const weekdays=Object.freeze(['Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy','Chủ nhật']);
 const seasons=Object.freeze(['Xuân','Hạ','Thu','Đông']);
 const isInt=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
 function date(index){
  if(!isInt(index,1,MAX_DAY))throw RangeError('Invalid world day');
  const n=index-1,within=n%YEAR,month=Math.floor(within/DAYS)+1;
  return {index,year:Math.floor(n/YEAR)+1,month,day:within%DAYS+1,weekday:n%7,season:month-1};
 }
 function indexOf(year,month,day){
  if(!isInt(year,1,MAX_DAY)||!isInt(month,1,MONTHS)||!isInt(day,1,DAYS))return null;
  const n=(year-1)*YEAR+(month-1)*DAYS+day;
  return isInt(n,1,MAX_DAY)?n:null;
 }
 function shiftMonth(index,delta){
  if(!isInt(delta,-MONTHS,MONTHS))return null;
  const d=date(index),n=(d.year-1)*MONTHS+d.month-1+delta;
  return n<0?null:indexOf(Math.floor(n/MONTHS)+1,n%MONTHS+1,d.day);
 }
 function shortLabel(i){const d=date(i);return d.day+' '+seasons[d.season]+' · '+weekdays[d.weekday];}
 function label(i){const d=date(i);return weekdays[d.weekday]+', ngày '+d.day+' mùa '+seasons[d.season]+' · Năm '+d.year;}
 // Only matches dates. This registry is deliberately empty until real events
 // are designed and approved. No quest/spawn/reward writes or trigger replay.
 const events=Object.freeze([]);
 function matches(rule,d){
  if(!rule||!d)return false;
  switch(rule.kind){
   case 'weekly':return isInt(rule.weekday,0,6)&&rule.weekday===d.weekday;
   case 'eachSeason':
   case 'monthly':return isInt(rule.day,1,DAYS)&&rule.day===d.day;
   case 'annual':return isInt(rule.month,1,MONTHS)&&isInt(rule.day,1,DAYS)&&rule.month===d.month&&rule.day===d.day;
   case 'once':return isInt(rule.year,1,MAX_DAY)&&isInt(rule.month,1,MONTHS)&&isInt(rule.day,1,DAYS)&&rule.year===d.year&&rule.month===d.month&&rule.day===d.day;
   default:return false;
  }
 }
 function eventsFor(index,list=events){const d=date(index);return list.filter(e=>e&&typeof e.id==='string'&&typeof e.title==='string'&&matches(e.rule,d));}
 const api={MONTHS,DAYS,YEAR,MAX_DAY,weekdays,seasons,date,indexOf,shiftMonth,shortLabel,label,events,eventsFor,matches};
 root.BBTKCalendarDates=api;if(typeof module!=='undefined')module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
