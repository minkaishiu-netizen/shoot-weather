// 天氣圖示與小圖示（全部是自繪 SVG，沒有外部資料）
const CLOUD='M7.2 17.5a4.2 4.2 0 0 1-.5-8.4 5.6 5.6 0 0 1 10.7 1.1 3.7 3.7 0 0 1-.3 7.3z';
const sun=(x,y,r)=>`<g class="s"><circle cx="${x}" cy="${y}" r="${r}"/>${[0,45,90,135,180,225,270,315].map(a=>`<path d="M${x} ${y-r-1.6}v-2" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>`;
const moon='<path class="s m" d="M19.5 14.6A8 8 0 0 1 9.4 4.5a8 8 0 1 0 10.1 10.1z"/>';
const cloud=(t='')=>`<path class="c" d="${CLOUD}" transform="${t}"/>`;
const drops=(xs,l)=>xs.map(x=>`<path class="r" d="M${x} 17.6l-${l*.35} ${l}"/>`).join('');
const W={
 clear:()=>sun(12,12,4.6),night:()=>moon,
 partly:()=>sun(15.5,8.5,3.4)+cloud('translate(-1.5 3)'),
 cloudy:()=>`<path class="c b" d="${CLOUD}" transform="translate(6.5 -.5) scale(.72)"/>`+cloud('translate(-1 2.5)'),
 drizzle:()=>cloud('translate(0 -2.5)')+drops([9,15],2.6),
 rain:()=>cloud('translate(0 -2.5)')+drops([8,12.2,16.4],4),
 heavy:()=>cloud('translate(0 -2.5)')+drops([6.8,10.2,13.6,17],5.4),
 none:()=>cloud()};
const NAME={clear:'晴朗',night:'晴朗的夜晚',partly:'多雲',cloudy:'陰天',drizzle:'小雨',rain:'中雨',heavy:'大雨',none:'資料不足'};
const F={
 clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
 drop:'<path d="M12 3.5s6 6.6 6 10.8a6 6 0 0 1-12 0C6 10.1 12 3.5 12 3.5z"/>',
 rise:'<path d="M3 18.5h18M7 18.5a5 5 0 0 1 10 0M12 4v5M9.5 6.5L12 4l2.5 2.5M4.5 12l1.6 1.2M19.5 12l-1.6 1.2"/>',
 temp:'<path d="M14.5 13.6V5.5a2.5 2.5 0 0 0-5 0v8.1a4.5 4.5 0 1 0 5 0zM12 9v8"/>',
 cloud:`<path d="${CLOUD}"/>`,
 wind:'<path d="M3 9h11a2.8 2.8 0 1 0-2.7-3.6M3 13h15a2.8 2.8 0 1 1-2.7 3.6M3 17h7"/>'};
const svg=(cls,inner,label)=>{const t=document.createElement('template');t.innerHTML=`<svg class="${cls}" viewBox="0 0 24 24" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'}>${inner}</svg>`;return t.content.firstChild};
export const weatherIcon=k=>svg('wi',W[k](),NAME[k]);
export const factIcon=k=>svg('fi',F[k]);
