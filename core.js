// 純邏輯：不碰畫面、不碰網路，方便測試
export const MODELS=[['ecmwf_ifs','歐洲 ECMWF'],['gfs_seamless','美國 GFS'],['icon_seamless','德國 ICON'],['jma_seamless','日本 JMA'],['ukmo_seamless','英國 UKMO'],['cma_grapes_global','中國 CMA']];
export const WET=0.3; // 每小時 0.3 毫米以上才算「會濕」
const WD='日一二三四五六';
export const taipei=(d=new Date())=>{const s=d.toLocaleString('sv-SE',{timeZone:'Asia/Taipei'});return{date:s.slice(0,10),hour:+s.slice(11,13)}};
export const addDays=(iso,n)=>{const d=new Date(iso+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
export const weekday=iso=>WD[new Date(iso+'T00:00:00Z').getUTCDay()];
export const dayName=(iso,today)=>iso===today?'今天':iso===addDays(today,1)?'明天':iso===addDays(today,2)?'後天':'週'+weekday(iso);
export const span=w=>`${w.from}–${w.to} 時`;

// 一個地點某天 24 小時：幾個模型說會下雨、雨量中位數
export function dayHours(h,date){
 const off=h.time.indexOf(date+'T00:00'); if(off<0)return null;
 return Array.from({length:24},(_,i)=>{
  const all=MODELS.map(([m])=>h['precipitation_'+m]?.[off+i]),v=all.filter(x=>x!=null);
  const wet=v.filter(x=>x>=WET).sort((a,b)=>a-b);
  return{n:wet.length,of:v.length,share:v.length?wet.length/v.length:null,mm:wet.length?wet[wet.length>>1]:0,who:all.flatMap((x,k)=>x>=WET?[k]:[])};
 });
}
// 連續下雨時段，中間只停 1 小時視為同一段
export function windows(hours,min,from=0,to=24){
 const out=[];
 for(let i=from;i<to;i++){const x=hours[i]; if(x.share==null||x.share<min)continue;
  const l=out.at(-1); if(l&&i-l.to<=1){l.to=i+1;l.peak=Math.max(l.peak,x.share);l.mm=Math.max(l.mm,x.mm)}
  else out.push({from:i,to:i+1,peak:x.share,mm:x.mm})}
 return out;
}
export const strength=mm=>mm>=10?'大雨':mm>=2.5?'中雨':'小雨';
// level: rain / maybe / dry / none
export function judge(hours,from=0,to=24){
 if(!hours||!hours.slice(from,to).some(x=>x.of>=2))return{level:'none',win:[]};
 const a=windows(hours,.5,from,to); if(a.length)return{level:'rain',win:a};
 const b=windows(hours,.3,from,to); if(b.length)return{level:'maybe',win:b};
 return{level:'dry',win:[]};
}
// 逐時看不出雨、但整段累積會濕（毛毛雨，或各模型時間對不上）：不能說成無雨
export const anyWet=(hours,from=0,to=24)=>new Set((hours||[]).slice(from,to).flatMap(x=>x.who||[])).size;
export function blend(j,hours,pct,from=0,to=24){
 if(j.level!=='dry')return j;
 if(pct>=70)return{level:'rain',win:[]};
 const of=Math.max(0,...(hours||[]).slice(from,to).map(x=>x.of));
 return pct>=30||(of&&anyWet(hours,from,to)/of>=.5)?{level:'maybe',win:[]}:j;
}
export function bestWindow(hours,from=6,to=18){
 let best=null,s=null;
 for(let i=from;i<=to;i++){const ok=i<to&&hours[i].share!=null&&hours[i].share<.25;
  if(ok&&s==null)s=i; if(!ok&&s!=null){if(!best||i-s>best.to-best.from)best={from:s,to:i};s=null}}
 return best&&best.to-best.from>=2?best:null;
}
// 一定表態「會／不會」，不確定的程度另外用 conf 表示
export function verdict(j,hours,pct,lead,from=0,to=24){
 if(j.level==='none')return{rain:null,conf:'',umbrella:''};
 const of=Math.max(0,...hours.slice(from,to).map(x=>x.of)),m=of?anyWet(hours,from,to)/of:0;
 const rain=j.level==='rain'||(j.level==='maybe'&&(pct==null?m>=.5:pct>=50));
 // 說會下雨時看兩種來源的平均；說不會時只要有一種來源不同意就降低把握
 const e=pct==null?m:rain?(m+pct/100)/2:Math.max(m,pct/100);
 let conf=pct==null&&!rain?'低':rain?(e>=.7?'高':e>=.4?'中':'低'):(e<=.1?'高':e<=.3?'中':'低');
 if(conf==='高'&&(lead>=4||pct==null))conf='中';
 return{rain,conf,umbrella:rain?'要帶傘':conf!=='低'&&e<.2?'不用帶傘':'帶把傘比較保險'};
}
// 畫面用的天氣種類；cloud 是白天平均雲量，可以沒有
export function skyKind(v,j,cloud,night=false){
 if(v.rain==null)return'none';
 if(v.rain){const mm=Math.max(0,...j.win.map(x=>x.mm));return mm>=10?'heavy':mm>=2.5?'rain':'drizzle'}
 return cloud==null?'partly':cloud>75?'cloudy':cloud>35?'partly':night?'night':'clear';
}
export function headline(name,label,j,v,lead,part=''){
 const when=label+part;
 if(v.rain==null)return`${when}的資料不足，現在無法判斷`;
 if(!v.rain)return`${when}${name}不會下雨`;
 if(lead>=4)return`${when}${name}會下雨`;
 if(!j.win.length)return`${when}${name}會飄毛毛雨`;
 const w=j.win.slice(0,2).map(span).join('、')+(j.win.length>2?' 等時段':'');
 return`${when}${name} ${w}會下${strength(Math.max(...j.win.map(x=>x.mm)))}`;
}
// 哪些區會下雨，依把握程度排序
export function wetAreas(list,min=.5){
 return list.map(a=>{const w=a.hours?windows(a.hours,min,a.from,a.to):[];return{...a,win:w,score:w.reduce((s,x)=>s+x.peak*(x.to-x.from),0)}}).filter(a=>a.win.length).sort((a,b)=>b.score-a.score);
}
export function memberChance(h,date,from=0,to=24){
 const off=h?.time.indexOf(date+'T00:00')??-1; if(off<0)return null;
 const ks=Object.keys(h).filter(k=>/^precipitation(_member\d+)?$/.test(k)); let wet=0,n=0;
 for(const k of ks){const v=h[k].slice(off+from,off+to).filter(x=>x!=null); if(!v.length)continue; n++; if(v.reduce((a,b)=>a+b,0)>=1)wet++}
 return n>=10?{pct:Math.round(wet/n*100),n}:null;
}
const PARTS=[[/清晨|凌晨/,'清晨',3,7],[/早上|上午/,'上午',6,12],[/中午/,'中午',11,14],[/下午|午後/,'下午',12,18],[/傍晚|黃昏/,'傍晚',16,19],[/晚上|夜/,'晚上',18,24]];
export function parseQuestion(q,cities,city,today){
 const r={city,area:null,date:null,part:null,week:false}; q=q.replace(/臺/g,'台').trim();
 for(const c of Object.keys(cities))if(q.includes(c.slice(0,2))){r.city=c;q=q.replace(c,' ').replace(c.slice(0,2),' ');break}
 const find=c=>cities[c].areas.map(a=>a[0]).sort((a,b)=>b.length-a.length).find(n=>q.includes(n)||(n.length>2&&q.includes(n.slice(0,-1))));
 r.area=find(r.city)||null;
 if(!r.area&&r.city===city)for(const c of Object.keys(cities)){const a=find(c);if(a){r.city=c;r.area=a;break}}
 let m;
 if(/大後天/.test(q))r.date=addDays(today,3);else if(/後天/.test(q))r.date=addDays(today,2);else if(/明天|明日|明早|明晚/.test(q))r.date=addDays(today,1);else if(/今天|今日|今晚|現在/.test(q))r.date=today;
 else if(m=q.match(/(\d{1,2})[\/月](\d{1,2})/)){const y=+today.slice(0,4),f=n=>`${n}-${m[1].padStart(2,'0')}-${m[2].padStart(2,'0')}`;r.date=f(y)<today?f(y+1):f(y)}
 else if(m=q.match(/(下)?(?:週|周|星期|禮拜)([一二三四五六日天])/)){const t=WD.indexOf(m[2]==='天'?'日':m[2]),c=WD.indexOf(weekday(today));
  let n=(t-c+7)%7; if(m[1])n=((8-c)%7||7)+((t+6)%7); r.date=addDays(today,n)}
 else if(/一[週周]|這[週周]|七天|7天|星期天氣/.test(q))r.week=true;
 if(/早/.test(q)&&!/早上/.test(q))r.part=['上午',6,12]; if(/[今明]晚/.test(q))r.part=['晚上',18,24];
 for(const[re,n,a,b]of PARTS)if(re.test(q)){r.part=[n,a,b];break}
 return r;
}
