/* ---------- 재생 ---------- */
const DURATION=SCENES[SCENES.length-1].at+SCENES[SCENES.length-1].dur,WIPE=.7;

const sceneAt=t=>{let i=0;while(i+1<SCENES.length&&SCENES[i+1].at<=t)i++;return i};
function render(t){t=Math.max(0,Math.min(DURATION-1e-4,t));const i=sceneAt(t),s=SCENES[i],l=t-s.at;ctx.save();s.draw(l);
 // 진한 화면과 밝은 화면이 만나는 곳만 화면을 밀어 넘긴다
 if(s.wipe&&l<WIPE){const p=ease(l/WIPE),prev=SCENES[i-1];ctx.beginPath();ctx.rect(0,0,W,H*(1-p));ctx.clip();prev.draw(prev.dur-1e-4)}
 ctx.restore()}

const $=id=>document.getElementById(id),fmt=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
let now=0,playing=false,last=0,said='';
$('track').innerHTML=SCENES.map(s=>'<button style="flex-grow:'+s.dur+'" aria-label="'+s.name+' 장면으로 이동"><i><b></b></i>'+s.name+'</button>').join('');
const bars=[...$('track').children];
function show(){render(now);const i=sceneAt(now);bars.forEach((b,j)=>{b.querySelector('b').style.width=clamp((now-SCENES[j].at)/SCENES[j].dur)*100+'%';b.setAttribute('aria-current',j===i)});$('time').textContent=fmt(now)+' / '+fmt(DURATION);$('play').textContent=playing?'일시 정지':now>=DURATION?'다시 보기':'재생';const c=captionAt(SCENES[i],now-SCENES[i].at);if(c&&c[1]!==said)$('live').textContent=said=c[1]}
function tick(ts){if(!playing)return;now=Math.min(DURATION,now+Math.min(.1,(ts-last)/1000));last=ts;if(now>=DURATION)playing=false;show();if(playing)requestAnimationFrame(tick)}
function toggle(on=!playing){if(on&&now>=DURATION)now=0;playing=on;last=performance.now();show();if(on)requestAnimationFrame(tick)}
/** 장면의 첫 화면은 비어 있으므로 옮긴 뒤 바로 재생한다 */
function go(t){now=Math.max(0,Math.min(DURATION,t));toggle(true)}
const jump=d=>{const i=sceneAt(now);go(d<0&&now-SCENES[i].at>1.5?SCENES[i].at:SCENES[Math.max(0,Math.min(SCENES.length-1,i+d))].at)};
const full=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
bars.forEach((b,i)=>b.onclick=()=>go(SCENES[i].at));
$('play').onclick=()=>toggle();cv.onclick=()=>toggle();$('prev').onclick=()=>jump(-1);$('next').onclick=()=>jump(1);$('full').onclick=full;
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.key===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();toggle()}else if(e.key==='ArrowLeft')jump(-1);else if(e.key==='ArrowRight')jump(1)});
/** 캔버스는 글꼴을 스스로 불러오지 않으므로 화면에 쓰는 글자를 모두 미리 불러온다 */
const GLYPHS=[...new Set(document.scripts[0].textContent+JSON.stringify(DATA)+DRAFT.join('')+FINAL.join(''))].join('');
const fontsReady=Promise.race([Promise.all([400,500,600,700,800].map(w=>document.fonts.load(w+' 40px "Gothic A1"',GLYPHS)).concat([400,500,700].map(w=>document.fonts.load(w+' 40px "JetBrains Mono"',GLYPHS)))).catch(()=>{}),new Promise(r=>setTimeout(r,4000))]);
window.film={duration:DURATION,scenes:SCENES,cues:CUES,render,ready:fontsReady,width};
show();fontsReady.then(()=>{show();if(!/still/.test(location.hash)&&!matchMedia('(prefers-reduced-motion: reduce)').matches)toggle(true)});
