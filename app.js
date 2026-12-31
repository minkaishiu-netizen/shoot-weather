import{CITIES}from'./places.js';
import*as C from'./core.js';
const $=i=>document.getElementById(i),store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const API='https://api.open-meteo.com/v1/forecast',ENS='https://ensemble-api.open-meteo.com/v1/ensemble',CWA='https://opendata.cwa.gov.tw/api/v1/rest/datastore/';
const MS=C.MODELS.map(m=>m[0]).join(',');
const saved=store.get('sel')||{};
const S={city:CITIES[saved.city]?saved.city:'台中市',date:C.addDays(C.taipei().date,1),rain:null,site:null,ens:null,cwa:null,at:0,seq:0};
S.area=CITIES[S.city].areas.some(a=>a[0]===saved.area)?saved.area:CITIES[S.city].home;

async function get(u,again=true){const r=await fetch(u,{signal:AbortSignal.timeout(20000)});
 if(r.status===429&&again){await new Promise(f=>setTimeout(f,Math.min(+r.headers.get('retry-after')||8,30)*1000+500));return get(u,false)}
 if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
const q=(b,o)=>b+'?'+new URLSearchParams(o);
const base={timezone:'Asia/Taipei',forecast_days:7};
const pt=()=>CITIES[S.city].areas.find(a=>a[0]===S.area);

async function load(force){
 const seq=++S.seq,city=S.city,area=S.area,ck='c:'+city+':'+area,old=store.get(ck);
 S.rain=S.site=S.ens=S.cwa=null;S.at=0;$('msg').textContent='';
 if(old){Object.assign(S,old);render()}else{$('h').textContent='正在抓取最新預報…';for(const i of['where','sure'])$(i).textContent='';for(const i of['bars','facts','grid','wk'])$(i).replaceChildren();$('top').dataset.l='none'}
 if(old&&!old.part&&!force&&Date.now()-old.at<30*60e3){loadCwa(seq);return}
 const as=CITIES[city].areas,p=pt();
 const main=get(q(API,{...base,latitude:as.map(a=>a[1]),longitude:as.map(a=>a[2]),hourly:'precipitation',models:MS}));
 const extra=Promise.allSettled([
  get(q(API,{...base,latitude:p[1],longitude:p[2],hourly:'temperature_2m,cloud_cover,wind_gusts_10m',daily:'sunrise,sunset'})),
  get(q(ENS,{...base,latitude:p[1],longitude:p[2],hourly:'precipitation',models:'ecmwf_ifs025'}))]);
 let rain;try{rain=[await main].flat().map(x=>x.hourly)}catch{
  if(seq!==S.seq)return;
  $('msg').textContent=old?'連不上資料站，畫面是上次抓到的預報。':'連不上資料站，請確認網路，一分鐘後按「更新」。';if(!old)$('h').textContent='還沒有預報資料';
  loadCwa(seq);return}
 if(seq!==S.seq)return;
 S.rain=rain;S.site=S.ens=null;S.at=Date.now();$('msg').textContent='正在核對歐洲 51 組模擬…';render();
 const[b,c]=await extra;if(seq!==S.seq)return;
 if(b.status==='fulfilled')S.site=b.value;if(c.status==='fulfilled')S.ens=c.value.hourly;
 store.set(ck,{rain,site:S.site,ens:S.ens,at:S.at,part:!S.site||!S.ens});
 $('msg').textContent=c.status==='rejected'?'歐洲 51 組模擬這次沒抓到，毛毛雨可能漏判，請稍後按「更新」。':b.status==='rejected'?'氣溫、風和日出日落這次沒抓到，降雨判斷不受影響。':'';
 render();
 loadCwa(seq);
}
async function loadCwa(seq){
 const key=store.get('key');S.cwa=null;if(!key)return;
 try{const d=await get(q(CWA+CITIES[S.city].cwa,{Authorization:key,format:'JSON',LocationName:S.area,ElementName:'3小時降雨機率'}));
  if(seq!==S.seq)return;
  const t=d.records.Locations[0].Location.find(l=>l.LocationName===S.area).WeatherElement.find(e=>e.ElementName==='3小時降雨機率').Time;
  S.cwa=t.map(x=>({s:x.StartTime,e:x.EndTime,p:parseInt(x.ElementValue[0].ProbabilityOfPrecipitation,10)})).filter(x=>x.p>=0);
  $('ks').textContent='已接上氣象署預報。';if(S.rain)render();
 }catch(e){if(seq===S.seq)$('ks').textContent=/40[13]/.test(e.message)?'授權碼無效，請重新確認。':'沒有讀到氣象署資料，請先確認授權碼。其他預報不受影響。'}
}
const idx=n=>CITIES[S.city].areas.findIndex(a=>a[0]===n);
const lead=d=>Math.round((Date.parse(d)-Date.parse(C.taipei().date))/864e5);
const start=d=>{const t=C.taipei();return d===t.date?t.hour:0};
const hours=(n,d)=>C.dayHours(S.rain[idx(n)],d);
const J=(d,from,to=24)=>{const h=hours(S.area,d);return C.blend(C.judge(h,from,to),h,C.memberChance(S.ens,d,from,to)?.pct,from,to)};
const areasFor=(d,from,to)=>CITIES[S.city].areas.map(a=>({name:a[0],hours:hours(a[0],d),from,to}));
function whereText(d,from,to){
 const all=areasFor(d,from,to); if(!all.some(a=>a.hours))return'';
 let w=C.wetAreas(all),word='把握較高的雨區'; if(!w.length){w=C.wetAreas(all,.3);word='可能的雨區'}
 if(!w.length)return`${S.city}各區都沒有明顯的降雨時段。`;
 if(w.length===all.length)return`${word}涵蓋整個${S.city}，沒有明顯可以避開的區。`;
 return`${word}在${w.slice(0,5).map(a=>a.name).join('、')}${w.length>5?` 等 ${w.length} 區`:''}。`;
}
function sureText(d,j,from,to){
 const l=lead(d);if(j.level==='none')return'';
 const n=C.anyWet(hours(S.area,d),from,to);
 const max=Math.max(...hours(S.area,d).slice(from,to).map(x=>x.of));
 const c=C.memberChance(S.ens,d,from,to);
 return(n?`${max} 個模型有 ${n} 個報出雨`:`${max} 個模型都沒報出明顯的雨`)+(c?`；歐洲 ${c.n} 組模擬中 ${c.pct}% 會累積 1 毫米以上`:'')+'。'+(l>=4?'這天還遠，請前兩天再確認。':'');
}
const LV={rain:'有雨',maybe:'可能有雨',dry:'大致無雨',none:'資料不足'};
const el=(t,o={},...k)=>{const e=document.createElement(t);for(const[a,v]of Object.entries(o))a==='on'?e.onclick=v:a in e?e[a]=v:e.setAttribute(a,v);e.append(...k);return e};
const pick=d=>{S.date=d;render()};
function setArea(a){S.area=a;store.set('sel',{city:S.city,area:a});selects();return load()}
function render(){
 const today=C.taipei().date;if(S.date<today)S.date=today;
 if(!S.rain)return;
 const d=S.date,f=start(d),h=hours(S.area,d),j=J(d,f),l=lead(d),nm=C.dayName(d,today);
 $('top').dataset.l=j.level;document.querySelector('meta[name=theme-color]').content=getComputedStyle($('top')).backgroundColor;
 $('h').textContent=C.headline(S.area,nm,j,l);$('where').textContent=whereText(d,f,24);$('sure').textContent=sureText(d,j,f,24);
 const ds=Array.from({length:7},(_,i)=>C.addDays(today,i));
 $('days').replaceChildren(...ds.map(x=>el('button',{on:()=>pick(x),'aria-pressed':String(x===d)},el('b',{textContent:C.dayName(x,today)}),`${+x.slice(5,7)}/${+x.slice(8)}`)));
 $('t1').textContent=`${nm}${S.area}逐時降雨`;$('t2').textContent=`${nm}哪一區、幾點下雨`;
 $('bars').replaceChildren(...(h||[]).map((x,i)=>{const e=el('i',{title:x.of?`${i} 時：${x.of} 個模型有 ${x.n} 個說會下雨`:`${i} 時：無資料`,className:i<f?'p':''});e.style.height=(x.share||0)*100+'%';return e}));
 $('bars').setAttribute('role','img');$('bars').setAttribute('aria-label',$('h').textContent);
 facts(d,h,j,f);
 let last='';$('grid').replaceChildren(...CITIES[S.city].areas.flatMap(a=>{
  const hs=hours(a[0],d)||[],c=el('span',{className:'cells'},...hs.map(x=>{const e=el('i');if(x.share)e.style.background=`color-mix(in srgb,var(--rain) ${Math.round(15+x.share*85)}%,var(--bg))`;return e}));
  const w=C.windows(hs,.5,f,hs.length);
  const r=el('button',{className:'row',on:()=>{setArea(a[0]);scrollTo({top:0})},'aria-current':String(a[0]===S.area),'aria-label':`${a[0]}，${w.length?w.map(C.span).join('、')+'很可能下雨':'沒有明顯降雨時段'}`},a[0],c);
  const out=a[3]!==last?[el('h3',{textContent:a[3]}),r]:[r];last=a[3];return out}));
 $('wn').textContent=weekText(ds);
 $('wk').replaceChildren(...ds.map(x=>{const s=start(x),k=J(x,s),t=C.dayName(x,today),L=lead(x),m=C.memberChance(S.ens,x,s),T=temps(x);
  const txt=k.win.length?(L>=4?LV[k.level]+'，時段未定':k.win.slice(0,2).map(C.span).join('、')+LV[k.level]):LV[k.level]+(k.level==='rain'||k.level==='maybe'?'，時段未定':'');
  return el('button',{on:()=>{pick(x);scrollTo({top:0})}},el('b',{textContent:t}),el('span',{},el('span',{textContent:txt}),el('small',{textContent:T||''})),el('em',{textContent:m?m.pct+'%':''}))}));
 $('up').textContent=S.at?'預報抓取時間：'+new Date(S.at).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}):'';
}
function weekText(ds){const k=ds.map(x=>[x,J(x,start(x)).level]),t=C.taipei().date,n=v=>k.filter(x=>x[1]===v).map(x=>C.dayName(x[0],t)).join('、');
 const r=n('rain'),m=n('maybe');return`${S.city}${S.area}：`+(r?`${r}有雨`:'')+(r&&m?'；':'')+(m?`${m}可能有雨`:'')+(!r&&!m?'這七天大致無雨':'')+'。'+(S.ens?'右邊百分比是當天累積 1 毫米以上的機率。':'')}
function slice(d,k){const h=S.site?.hourly,o=h?h.time.indexOf(d+'T00:00'):-1;return o<0||!h[k]?[]:h[k].slice(o,o+24)}
function temps(d){const t=slice(d,'temperature_2m').filter(x=>x!=null);return t.length?`${Math.round(Math.min(...t))}–${Math.round(Math.max(...t))}°C`:''}
function facts(d,h,j,f){
 const o=[],b=h&&C.bestWindow(h,Math.max(6,f),18);
 if(h&&f<16)o.push(['白天最適合外拍',j.level!=='dry'&&(lead(d)>=4||!j.win.length)?'時段未定，先備雨案':b?C.span(b):'沒有穩定的乾燥時段']);
 if(j.win.length)o.push(['預估雨勢',C.strength(Math.max(...j.win.map(w=>w.mm)))]);
 const y=S.site?.daily,i=y?y.time.indexOf(d):-1;if(i>=0)o.push(['日出／日落',y.sunrise[i].slice(11)+'／'+y.sunset[i].slice(11)]);
 const t=temps(d);if(t)o.push(['氣溫',t]);
 const avg=slice(d,'cloud_cover').slice(8,17).filter(x=>x!=null);if(avg.length){const c=avg.reduce((a,x)=>a+x,0)/avg.length;o.push(['白天雲量',`${Math.round(c)}%，${c>75?'光線柔、偏平':c>35?'光線會變動':'直射光強'}`])}
 const g=slice(d,'wind_gusts_10m').filter(x=>x!=null);if(g.length){const v=Math.max(...g);o.push(['最大陣風',`${Math.round(v)} 公里/時${v>=39?'，空拍要小心':''}`])}
 if(S.cwa){const z=S.cwa.filter(x=>x.s.slice(0,10)===d);if(z.length){const m=z.reduce((a,x)=>x.p>a.p?x:a);o.push(['氣象署最高降雨機率',`${m.p}%（${+m.s.slice(11,13)}–${+m.e.slice(11,13)||24} 時）`])}}
 $('facts').replaceChildren(...o.map(([a,v])=>el('div',{},el('dt',{textContent:a}),el('dd',{textContent:v}))));
}
async function ask(text){
 const today=C.taipei().date,r=C.parseQuestion(text,CITIES,S.city,today);
 const area=r.area||(r.city===S.city?S.area:CITIES[r.city].home);
 if(r.city!==S.city||area!==S.area){$('ans').textContent='查詢中…';S.city=r.city;await setArea(area)}
 if(!S.rain){$('ans').textContent='現在沒有預報資料，請按「更新」再試。';return}
 if(r.week){$('ans').textContent=weekText(Array.from({length:7},(_,i)=>C.addDays(today,i)));return}
 const d=r.date||S.date,L=lead(d);
 if(L<0||L>6){$('ans').textContent='目前只看得到今天起七天內的預報。';return}
 const[p,a,b]=r.part||['',0,24],f=Math.max(a,start(d));
 if(f>=b){$('ans').textContent=`今天${p}已經過了，請改問其他時段。`;return}
 S.date=d;render();
 const j=J(d,f,b);
 $('ans').textContent=C.headline(S.area,C.dayName(d,today),j,L,p)+'。'+whereText(d,f,b)+sureText(d,j,f,b);
}
function selects(){$('city').replaceChildren(...Object.keys(CITIES).map(c=>new Option(c,c,false,c===S.city)));$('area').replaceChildren(...CITIES[S.city].areas.map(a=>new Option(a[0],a[0],false,a[0]===S.area)))}
$('city').onchange=e=>{S.city=e.target.value;setArea(CITIES[S.city].home)};$('area').onchange=e=>setArea(e.target.value);$('re').onclick=()=>load(true);
$('f').onsubmit=e=>{e.preventDefault();if($('q').value.trim())ask($('q').value)};
$('chips').append(...['接下來一週天氣如何','明天幾點會下雨','明天下午會下雨嗎','週六早上適合拍嗎'].map(t=>el('button',{type:'button',textContent:t,on:()=>{$('q').value=t;ask(t)}})));
$('key').value=store.get('key')||'';$('kf').onsubmit=e=>{e.preventDefault();const k=$('key').value.trim();store.set('key',k);if(k){$('ks').textContent='確認中…';loadCwa(S.seq)}else{S.cwa=null;$('ks').textContent='已移除授權碼。';render()}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-S.at>30*60e3)load()});
selects();load();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
