// 上方背景動畫：依天氣種類畫太陽、月亮、雲、雨
const LOOK={clear:{sun:1,clouds:0,rain:0},partly:{sun:1,clouds:2,rain:0,c:'#ffffff'},cloudy:{clouds:4,rain:0,c:'#f4f7fa'},night:{moon:1,clouds:0,rain:0},
 drizzle:{clouds:3,rain:35,len:9,v:260,c:'#6f97ea'},rain:{clouds:4,rain:85,len:17,v:520,c:'#4574e2'},heavy:{clouds:5,rain:170,len:26,v:820,c:'#33519f'},none:{clouds:2,rain:0,c:'#eef0f3'}};
export function scene(canvas){
 const g=canvas.getContext('2d'),still=matchMedia('(prefers-reduced-motion:reduce)');
 let w=0,h=0,kind='none',clouds=[],drops=[],stars=[],t=0,last=0,raf=0,seen=true,top=58; // top：選單下緣，雲和太陽都畫在它下面
 const R=(a,b)=>a+Math.random()*(b-a);
 const seed=()=>{const L=LOOK[kind];
  clouds=Array.from({length:L.clouds},(_,i)=>({x:(i+.35)*w/Math.max(1,L.clouds)+R(-20,20)-30,y:top+56+(i%2)*26+R(-4,4),s:R(.7,1.05),v:R(4,10)}));
  drops=Array.from({length:Math.round(L.rain*Math.min(2.5,w/390))},()=>({x:R(0,w+60),y:R(-h,h),k:R(.7,1.3)}));
  stars=kind==='night'?Array.from({length:45},()=>({x:R(0,w),y:R(60,h*.6),r:R(.6,1.6),p:R(0,6)})):[]};
 const cloud=c=>{g.save();g.translate(c.x,c.y);g.scale(c.s,c.s);g.beginPath();g.arc(0,0,20,Math.PI/2,Math.PI*1.5);g.arc(26,-18,26,Math.PI,Math.PI*1.9);g.arc(62,-8,20,Math.PI*1.4,Math.PI*.1);g.arc(76,4,16,Math.PI*1.6,Math.PI/2);g.closePath();g.fill();g.restore()};
 function draw(dt){const L=LOOK[kind];t+=dt;g.clearRect(0,0,w,h);
  const X=w-84,Y=top+68;
  if(L.sun){g.save();g.translate(X,Y);g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.arc(0,0,58+Math.sin(t*1.2)*4,0,7);g.fill();
   g.rotate(t*.12);g.strokeStyle='#fff6cf';g.lineWidth=6;g.lineCap='round';for(let i=0;i<12;i++){g.rotate(Math.PI/6);g.beginPath();g.moveTo(0,-54);g.lineTo(0,i%2?-64:-72);g.stroke()}
   g.fillStyle='#fffbe6';g.beginPath();g.arc(0,0,38,0,7);g.fill();g.restore()}
  for(const s of stars){g.globalAlpha=.45+.45*Math.sin(t*1.5+s.p);g.fillStyle='#fff';g.beginPath();g.arc(s.x,s.y,s.r,0,7);g.fill()}g.globalAlpha=1;
  if(L.moon){g.fillStyle='#ffe9a8';g.beginPath();g.arc(X,Y,36,.35,Math.PI*2-1.95);g.arc(X+17,Y-17,31,Math.PI*1.28,Math.PI*.22,true);g.closePath();g.fill()}
  g.fillStyle=L.c||'#fff';for(const c of clouds){c.x+=c.v*dt;if(c.x-40*c.s>w)c.x=-100*c.s;cloud(c)}
  if(drops.length){g.strokeStyle='rgba(255,255,255,.34)';g.lineWidth=1.6;g.lineCap='round';g.beginPath();
   for(const d of drops){d.y+=L.v*d.k*dt;d.x-=L.v*d.k*dt*.18;if(d.y>h){d.y=R(top+20,top+70);d.x=R(0,w+60)}if(d.y<top+60)continue;g.moveTo(d.x,d.y);g.lineTo(d.x+L.len*.18*d.k,d.y-L.len*d.k)}g.stroke()}}
 function loop(n){raf=requestAnimationFrame(loop);if(n-last<32)return;const dt=Math.min(.1,(n-last)/1e3);last=n;draw(dt)}
 function run(){cancelAnimationFrame(raf);raf=0;if(!w)return;if(still.matches){draw(0);return}if(seen&&!document.hidden){last=performance.now();raf=requestAnimationFrame(loop)}}
 const size=new ResizeObserver(()=>{const r=canvas.getBoundingClientRect(),d=Math.min(2,devicePixelRatio||1),nw=Math.round(r.width);if(!nw)return;const p=canvas.parentNode.querySelector('.pick'),nt=p?p.offsetTop+p.offsetHeight:58,re=nw!==w||nt!==top;top=nt;w=nw;h=Math.round(r.height);canvas.width=w*d;canvas.height=h*d;g.setTransform(d,0,0,d,0,0);if(re)seed();run()});size.observe(canvas);
 const view=new IntersectionObserver(e=>{seen=e[0].isIntersecting;run()});view.observe(canvas);
 document.addEventListener('visibilitychange',run);still.addEventListener('change',run);
 return k=>{if(k===kind)return;kind=k;seed();run()};
}
