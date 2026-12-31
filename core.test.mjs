import test from'node:test';import A from'node:assert/strict';import*as C from'./core.js';import{CITIES}from'./places.js';
const hs=a=>Array.from({length:24},(_,i)=>({share:a[i]||0,of:6,n:0,mm:1}));
test('雨段合併',()=>A.deepEqual(C.windows(hs({14:.6,15:.8,17:.5,20:.5}),.5).map(C.span),['14–18 時','20–21 時']));
test('判斷',()=>{A.equal(C.judge(hs({})).level,'dry');A.equal(C.judge(hs({3:.34})).level,'maybe');A.equal(C.judge(hs({3:.5}),4).level,'dry')});
test('最佳時段',()=>A.deepEqual(C.bestWindow(hs({10:1})),{from:11,to:18}));
const p=q=>C.parseQuestion(q,CITIES,'台中市','2026-12-31'); // 週四
test('問句',()=>{
 A.deepEqual([p('明天下午大甲會下雨嗎').area,p('明天下午大甲').date,p('明天下午').part[0]],['大甲區','2027-01-01','下午']);
 A.equal(p('週六早上').date,'2027-01-02');A.equal(p('下週一').date,'2027-01-04');A.equal(p('下週日').date,'2027-01-10');
 A.equal(p('1/3').date,'2027-01-03');A.equal(p('接下來一周的台中天氣如何').week,true);A.equal(p('大後天').date,'2027-01-03');
 A.equal(p('台中區域明天').area,null);A.equal(p('台中東區明天').area,'東區');
 A.equal(p('後天淡水').city,'新北市');A.equal(p('台北大安明晚').city,'台北市');A.equal(p('明晚').part[0],'晚上')});
test('毛毛雨不可說成無雨',()=>{const h=hs({}),d=C.judge(h);A.equal(C.blend(d,h,88).level,'rain');A.equal(C.blend(d,h,35).level,'maybe');A.equal(C.blend(d,h,5).level,'dry');A.equal(C.blend(d,h,undefined).level,'dry');
 const x=hs({});[0,1,2].forEach(k=>x[k*5].who=[k]);A.equal(C.blend(C.judge(x),x,0).level,'maybe');});
test('一定表態，並標示把握',()=>{const h=hs({}),v=(p,l=1)=>C.verdict(C.blend(C.judge(h),h,p),h,p,l);
 A.deepEqual(v(2),{rain:false,conf:'高',umbrella:'不用帶傘'});A.equal(v(15).umbrella,'不用帶傘');A.equal(v(25).umbrella,'帶把傘比較保險');A.equal(v(45).rain,false);A.equal(v(45).conf,'低');A.equal(v(45).umbrella,'帶把傘比較保險');A.equal(v(60).rain,true);A.equal(v(2,5).conf,'中');A.equal(v(undefined).conf,'低');
 const w=hs({14:1,15:1});w[14].who=[0,1,2,3,4,5];const j=C.judge(w),x=C.verdict(j,w,90,1);A.equal(x.conf,'高');A.equal(C.headline('西屯區','明天',j,x,1),'明天西屯區 14–16 時會下小雨');
 for(const p of[0,20,40,60,80,100])for(const l of[0,5])A.doesNotMatch(C.headline('西區','明天',C.blend(C.judge(h),h,p),v(p,l),l),/可能|大致|偏向/)});
test('天氣種類',()=>{const y={rain:true},n={rain:false},w=mm=>({win:[{mm}]});A.deepEqual([C.skyKind(y,w(12)),C.skyKind(y,w(3)),C.skyKind(y,{win:[]}),C.skyKind(n,{win:[]},90),C.skyKind(n,{win:[]},50),C.skyKind(n,{win:[]},10),C.skyKind(n,{win:[]},10,true),C.skyKind({rain:null},{win:[]})],['heavy','rain','drizzle','cloudy','partly','clear','night','none'])});
