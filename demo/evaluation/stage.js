/* ---------- 장면 순서, 효과음 시각표, 녹화용 창구. record_guide.py 가 window.film 을 읽는다. ---------- */
const DURATION=DATA.scenes[DATA.scenes.length-1].start+DATA.scenes[DATA.scenes.length-1].dur;
const drawScene=(sc,t)=>sc.id==='intro'?drawIntro(sc,t):sc.id==='outro'?drawOutro(sc,t):drawItem(sc,t);
/** 다음 장면은 아래에서 올라와 앞 장면을 덮는다 */
function render(T){T=Math.max(0,Math.min(DURATION-1e-4,T));const i=DATA.scenes.reduce((k,s,j)=>s.start<=T?j:k,0),sc=DATA.scenes[i],t=T-sc.start,p=i?seg(t,0,.5):1;
 ctx.save();if(p<1){const prev=DATA.scenes[i-1];drawScene(prev,prev.dur-1e-4)}ctx.translate(0,H*(1-p));drawScene(sc,t);ctx.restore()}
/** HITS 는 문항별 [답변 차례, 그 답변이 시작된 뒤의 시각, 소리, 음 높이 순서, 크기] 목록이다 */
const CUES=[...DATA.scenes.slice(1).map(s=>({t:s.start,kind:'whoosh',n:0,g:.7})),...QS.map(s=>({t:s.start+s.q,kind:'move',n:0,g:.8})),
 ...QS.flatMap(s=>HITS[s.id].map(([k,at,kind,n=0,g=.8])=>({t:s.start+s.lines[k][0]+at,kind,n,g}))),
 ...Array.from({length:7},(_,i)=>({t:SAY_AT.a+i*.1,kind:'key',n:i,g:1})),...Array.from({length:14},(_,i)=>({t:SAY_AT.d+i*.11,kind:'key',n:i,g:1})),
 {t:SAY_AT.e+.1,kind:'chime',n:2,g:.8},{t:DURATION-5,kind:'shimmer',n:0,g:.8}].map(c=>({...c,t:Math.max(0,c.t)})).sort((a,b)=>a.t-b.t);
const GLYPHS=[...new Set(document.scripts[0].textContent)].join('');
const fontsReady=Promise.race([Promise.all([400,500,600,700,800].map(w=>document.fonts.load(w+' 40px "Gothic A1"',GLYPHS)).concat([400,500,700].map(w=>document.fonts.load(w+' 40px "JetBrains Mono"',GLYPHS)))).catch(()=>{}),new Promise(r=>setTimeout(r,8000))]);
window.film={duration:DURATION,scenes:DATA.scenes.map(s=>({name:s.id,at:s.start})),cues:CUES,render,ready:fontsReady};
/** 녹화하지 않을 때는 확인용으로 이어서 보여 준다. 주소 끝의 #숫자는 시작 시각(초) */
fontsReady.then(()=>{const from=+location.hash.slice(1)||0,begin=performance.now();render(from);if(!/still/.test(location.hash))requestAnimationFrame(function tick(now){render(from+(now-begin)/1000);requestAnimationFrame(tick)})});
