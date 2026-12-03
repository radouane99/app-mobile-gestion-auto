(function(root){'use strict';
function summary(d,period){const L=root.AutoLogic,annual=/^\d{4}$/.test(period);if(!annual&&!/^\d{4}-(0[1-9]|1[0-2])$/.test(period))throw Error('Invalid period');const start=period+(annual?'-01-01':'-01'),next=L.addMonths(start,annual?12:1),end=new Date(Date.parse(next+'T00:00:00Z')-86400000).toISOString().slice(0,10),docs=['insurance','vignette','inspection'],rows=new Map(),get=t=>{if(!rows.has(t))rows.set(t,{type:t,paid:0,allocated:0,entries:[],sources:[]});return rows.get(t);};let missingDates=0;for(const e of L.sorted(d)){const inside=e.date>=start&&e.date<next;if(inside){const row=get(e.type);row.paid+=e.cost;row.entries.push(e.id);if(!docs.includes(e.type)&&e.type!=='oil')row.allocated+=e.cost;if(docs.includes(e.type)&&(!e.coverageStart||!e.coverageEnd))missingDates++;}if(docs.includes(e.type)&&e.coverageStart&&e.coverageEnd){const a=e.coverageStart>start?e.coverageStart:start,b=e.coverageEnd<end?e.coverageEnd:end;if(a<=b){get(e.type).allocated+=e.cost*L.days(a,b)/L.days(e.coverageStart,e.coverageEnd);get(e.type).sources.push(e.id);}}}
let oil=0,partial=false,unknown=false,km=0;const segments=[];for(let i=0;i<(annual?12:1);i++){const m=L.addMonths(start,i).slice(0,7),x=root.WorkflowLogic.oilMonth(d,m);oil+=x.amount||0;km+=x.km;partial=partial||x.partial;unknown=unknown||x.unknown;segments.push({month:m,...x});}if(d.entries.some(e=>e.type==='oil'&&e.date<next)||oil){get('oil').allocated=oil;get('oil').sources=d.entries.filter(e=>e.type==='oil'&&e.date<next).map(e=>e.id);}const list=[...rows.values()].filter(x=>x.paid||x.allocated||x.entries.length);return {period,start,end,next,rows:list,paid:list.reduce((s,r)=>s+r.paid,0),allocated:list.reduce((s,r)=>s+r.allocated,0),missingDates,partial,unknown,km,segments};}
function review(d,month){const start=month+'-01',next=root.AutoLogic.addMonths(start,1),points=[...(d.vehicle.baselineKm>0?[{date:d.vehicle.baselineDate}]:[]),...d.entries.filter(e=>e.hasKm!==false)],entries=d.entries.filter(e=>e.date>=start&&e.date<next),missing=[];for(const e of entries){if(e.type==='fuel'&&(e.liters===null||e.hasKm===false))missing.push({id:e.id,reason:'Litres ou compteur manquants'});if(['insurance','vignette','inspection'].includes(e.type)&&(!e.coverageStart||!e.coverageEnd))missing.push({id:e.id,reason:'Dates de validité manquantes'});}return {start,next,startKnown:points.some(e=>e.date===start),endKnown:points.some(e=>e.date===next),paid:entries.reduce((s,e)=>s+e.cost,0),missing};}
function range(d,start,end){
 const L=root.AutoLogic;
 if(!L.isDate(start)||!L.isDate(end)||end<start)throw Error('Invalid date range');
 const docs=['insurance','vignette','inspection'],rows=new Map(),get=t=>{if(!rows.has(t))rows.set(t,{type:t,paid:0,allocated:0,entries:[],sources:[]});return rows.get(t);};
 let missingDates=0;
 for(const e of L.sorted(d)){
  const inside=e.date>=start&&e.date<=end;
  if(inside){
   const row=get(e.type);row.paid+=e.cost;row.entries.push(e.id);
   if(!docs.includes(e.type)&&e.type!=='oil')row.allocated+=e.cost;
   if(docs.includes(e.type)&&(!e.coverageStart||!e.coverageEnd))missingDates++;
  }
  if(docs.includes(e.type)&&e.coverageStart&&e.coverageEnd){
   const a=e.coverageStart>start?e.coverageStart:start,b=e.coverageEnd<end?e.coverageEnd:end;
   if(a<=b){get(e.type).allocated+=e.cost*L.days(a,b)/L.days(e.coverageStart,e.coverageEnd);get(e.type).sources.push(e.id);}
  }
 }
 // Compute exact odometer distance inside [start, end]
 const pts=[...(d.vehicle.baselineKm>0?[{date:d.vehicle.baselineDate,km:d.vehicle.baselineKm}]:[]),...L.sorted(d).filter(e=>e.hasKm!==false)].sort((a,b)=>a.date.localeCompare(b.date)||a.km-b.km);
 const inRange=pts.filter(p=>p.date>=start&&p.date<=end),before=pts.filter(p=>p.date<start).at(-1);
 const km=inRange.length?Math.max(0,inRange.at(-1).km-(before?before.km:inRange[0].km)):0;
 // Prorate oil cost over months overlapping [start, end]
 let oil=0,partial=!before&&inRange.length>0,unknown=false;
 const startM=start.slice(0,7),endM=end.slice(0,7);
 let cur=startM+'-01',guard=0;
 while(cur.slice(0,7)<=endM&&guard++<240){
  const m=cur.slice(0,7),mStart=m+'-01',mNext=L.addMonths(mStart,1),mEnd=new Date(Date.parse(mNext+'T00:00:00Z')-86400000).toISOString().slice(0,10);
  const ovStart=mStart>start?mStart:start,ovEnd=mEnd<end?mEnd:end;
  if(ovStart<=ovEnd&&typeof root.WorkflowLogic!=='undefined'){
   const x=root.WorkflowLogic.oilMonth(d,m);
   const ratio=L.days(ovStart,ovEnd)/L.days(mStart,mEnd);
   oil+=(x.amount||0)*ratio;
   if(x.partial)partial=true;if(x.unknown)unknown=true;
  }
  cur=mNext;
 }
 if(oil>0||d.entries.some(e=>e.type==='oil'&&e.date<=end)){get('oil').allocated=oil;get('oil').sources=d.entries.filter(e=>e.type==='oil'&&e.date<=end).map(e=>e.id);}
 const list=[...rows.values()].filter(x=>x.paid||x.allocated||x.entries.length);
 const totalDays=Math.max(1,L.days(start,end)),paid=list.reduce((s,r)=>s+r.paid,0),allocated=list.reduce((s,r)=>s+r.allocated,0);
 return {period:start+'..'+end,start,end,days:totalDays,months:totalDays/30.4375,rows:list,paid,allocated,missingDates,partial,unknown,km,perDay:allocated/totalDays,perMonth:allocated/(totalDays/30.4375),paidPerMonth:paid/(totalDays/30.4375),perKm:km>0?allocated/km:null,paidPerKm:km>0?paid/km:null};
}
const api={summary,review,range};root.FinanceLogic=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
