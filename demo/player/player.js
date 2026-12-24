{
const $=s=>document.querySelector(s);
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const STAGES=[['key','키 확인'],['collect','수집'],['safe','정제'],['prompt','프롬프트'],['request','API 요청'],['validate','검증'],['out','출력']];
const STAGE_OF={response:'request',polish:'validate',again:'validate',compare:'out'};
const SPEEDS=[1,1.5,2,.75],READ_MS=80;  // 한 글자를 읽는 시간
const EASE='cubic-bezier(.2,.8,.2,1)';

/* 기록을 화면 단위로 펼친다. 장마다 제목 화면이 하나 붙는다. */
const FRAMES=DATA.flatMap((ch,ci)=>[{ch,ci,cmd:ch.cmds[0],step:null},
  ...ch.cmds.flatMap(cmd=>cmd.steps.map((step,si)=>({ch,ci,cmd,step,si,first:!si,last:si===cmd.steps.length-1})))]);
const START=DATA.map((_,ci)=>FRAMES.findIndex(f=>f.ci===ci));
let now=0,playing=false,hold=false,pace=0,timer=0;

/* ---------- 단계별 화면 ---------- */
const MARK={ok:'M9 16l5 5 9-11',no:'M11 11l10 10M21 11L11 21',warn:'M16 9v9M16 22.5v.2'};
const rule=([name,value,ok,tone])=>{const kind=ok?tone||'ok':'no';return`<div class="rule ${kind}" data-in><svg viewBox="0 0 32 32" role="img" aria-label="${{ok:'통과',no:'어김',warn:'주의'}[kind]}"><circle cx="16" cy="16" r="15"/><path d="${MARK[kind]}"/></svg><span>${esc(name)}</span><b>${esc(value)}</b></div>`};
const empty=(title,note)=>`<div class="empty" data-in><p>${title}<small>${note}</small></p></div>`;
const tags=s=>esc(s).replace(/&#60;(\/?(?:context|files|diff|previous_output))&#62;/g,'<mark>&lt;$1&gt;</mark>').replace(/^(\[(?:출력 형식|제목 규칙|본문 규칙|내용 규칙|금지|좋은 예)\])/gm,'<mark>$1</mark>').replace(/(\[MASKED:\w+\])/g,'<mark>$1</mark>');
const draft=([title,body])=>`<div class="code"><b>${esc(title)}</b>\n\n${esc(body.trim())}</div>`;

const VIEW={
 key:d=>d.ok?`<div class="box" data-in><dl class="keys"><dt>AI_API_KEY</dt><dd class="big">설정됨</dd><dt>값</dt><dd>로그에 남기지 않음</dd></dl></div>`
   :`<div class="box" data-in><dl class="keys"><dt>AI_API_KEY</dt><dd class="big" style="color:var(--red)">없음</dd><dt>git 수집</dt><dd>하지 않음</dd><dt>API 요청</dt><dd>하지 않음</dd></dl></div>`,
 collect:d=>{if(!d.files.length)return empty('바뀐 파일 0개','프롬프트를 만들지 않고 API도 부르지 않습니다.');
   const most=Math.max(...d.files.map(f=>f.add+f.del));
   return`<div class="box grow"><h3><span>${esc(d.branch)}</span><span>${d.base?'기준 '+esc(d.base):''}</span></h3><table><thead><tr><th>상태</th><th>파일</th><th>바뀐 줄</th></tr></thead><tbody>${d.files.map(f=>`<tr data-in><td class="m">${f.status==='??'?'새 파일':esc(f.status)}</td><td class="m">${esc(f.path)}</td><td><div class="bar"><i data-grow style="width:${f.add/most*110}px"></i>${f.del?`<i class="del" data-grow style="width:${Math.max(3,f.del/most*110)}px"></i>`:''} +${f.add} -${f.del}</div></td></tr>`).join('')}</tbody></table></div>`},
 safe:d=>{const hits=d.hits.map(([name,value])=>`<div class="hit" data-in><span class="raw">${esc(value)}</span><em>→</em>${d.on?`<span class="safe" data-flip>[MASKED:${esc(name)}]</span>`:`<span class="raw">그대로 전송</span>`}</div>`).join('');
   const files=(d.on?d.omitted:d.excluded).map(p=>`<div class="hit" data-in><span class="raw">${esc(p)}</span><em>→</em>${d.on?'<span class="safe" data-flip>이름만 보냄</span>':'<span class="raw">내용까지 전송</span>'}</div>`).join('');
   return`${hits||files?`<div class="box"><h3>비밀값과 비밀 파일</h3>${hits}${files}</div>`:''}<div class="box"><h3>전송량 한도</h3>${d.limits.map(([n,v,max])=>`<div class="meter" data-in><span>${n}</span><div><i data-grow style="width:${v/max*100}%"></i></div><b>${v} / ${max}</b></div>`).join('')}</div>`},
 prompt:d=>`<div class="two grow"><div class="box grow" data-in><h3><span>시스템: 규칙</span><span>${d.system.length.toLocaleString()}자</span></h3><div class="code">${tags(d.system)}</div></div><div class="box grow" data-in><h3><span>사용자: 자료</span><span>${d.user.length.toLocaleString()}자</span></h3><div class="code">${tags(d.user)}</div></div></div>`,
 again:d=>`<div class="box" data-in><h3>어긴 규칙</h3>${d.problems.map(p=>`<p class="code">${esc(p)}</p>`).join('')}</div><div class="box grow" data-in><h3>프롬프트 끝에 덧붙인 내용</h3><div class="code">${tags(d.tail)}</div></div>`,
 request:d=>`<div class="box" data-in><h3>POST ${esc(d.url)}</h3><dl class="keys"><dt>model</dt><dd class="big">${esc(d.body.model)}</dd><dt>temperature</dt><dd class="big">${d.body.temperature.toFixed(1)}</dd><dt>max_tokens</dt><dd class="big">${d.body.max_tokens}</dd><dt>보내는 글</dt><dd>${d.chars.reduce((a,b)=>a+b).toLocaleString()}자</dd></dl></div>`,
 response:d=>{const real=d.source?`<span class="badge">실제 응답 · ${esc(d.source)}</span>`:'<span class="badge warn">준비한 응답 · 규칙 확인용</span>';
   if(d.status>=300)return`<div class="box" data-in><h3><span>HTTP ${d.status}</span>${real}</h3><p class="code">${esc(d.error)}</p></div>`;
   return`<div class="box grow" data-in><h3><span>${d.stop==='max_tokens'?'<span class="badge bad">max_tokens에서 잘림</span>':'끝까지 작성함'}${d.tokens[0]?` · 토큰 ${d.tokens[0].toLocaleString()} → ${d.tokens[1].toLocaleString()}`:''}</span>${real}</h3><div class="code" data-type>${esc(d.text)}</div></div>`},
 validate:d=>`<div class="box">${d.rows.map(rule).join('')}</div><div class="verdict" data-in><span class="badge ${{pass:'',fix:'warn',again:'warn',stop:'warn'}[d.verdict[0]]}">${d.verdict[1]}</span><span>${d.verdict[2]}</span></div>`,
 polish:d=>`<div class="two"><div class="box" data-in><h3>고치기 전</h3>${draft(d.before)}</div><div class="box" data-in><h3>고친 뒤</h3>${draft(d.after)}</div></div>`,
 out:d=>`<div class="box"><h3>평가에서 확인할 점</h3>${d.checks.map(rule).join('')}</div>`,
 compare:d=>{const base=d.rows[0][1];return`<div class="box grow"><h3>${esc(d.title)}</h3><table><thead><tr>${d.head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${d.rows.map(r=>`<tr data-in class="${d.head[0]&&r[1]!==base?'dif':''}">${r.map((c,i)=>`<td class="${i?'m':''}">${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}};
const toneOf=f=>{const{op,data:d}=f.step;if(op==='key'&&!d.ok||op==='response'&&d.status>=300||op==='out'&&(d.exit===1||d.exit===2))return'bad';
 return op==='safe'&&!d.on||op==='validate'&&d.verdict[0]!=='pass'||op==='again'||op==='response'&&d.stop==='max_tokens'?'warn':''};

/* ---------- 움직임 ---------- */
function animateStage(){const v=SPEEDS[pace],play=(e,frames,duration,delay,easing=EASE)=>e.animate(frames,{duration:duration/v,delay:delay/v,easing,fill:'backwards'});
 document.querySelectorAll('#stage [data-in]').forEach((e,i)=>{const wait=Math.min(i,8)*(e.matches('.rule')?260:110);
  play(e,[{opacity:0,transform:'translateY(14px)'},{opacity:1,transform:'none'}],420,wait);
  const mark=e.querySelector('.rule svg');if(e.matches('.rule')){play(e.querySelector('svg'),[{transform:'scale(0)'},{transform:'scale(1.15)',offset:.7},{transform:'scale(1)'}],360,wait+160);play(e.querySelector('path'),[{strokeDashoffset:30},{strokeDashoffset:0}],300,wait+380,'ease-out')}
  e.querySelectorAll('[data-flip]').forEach(x=>play(x,[{transform:'rotateX(90deg)',opacity:0},{transform:'none',opacity:1}],380,wait+520));
  e.querySelectorAll('[data-grow]').forEach(x=>play(x,[{transform:'scaleX(0)'},{transform:'none'}],600,wait+150))});
 const typed=$('#stage [data-type]');if(typed){const full=typed.textContent,t0=performance.now()+300/v,dur=Math.min(2600,full.length*9)/v;
  const tick=t=>{if(!typed.isConnected)return;const n=Math.max(0,Math.min(1,(t-t0)/dur));typed.textContent=full.slice(0,Math.floor(full.length*n));if(n<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)}
 play($('#say'),[{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],320,0)}

/* ---------- 화면 갱신 ---------- */
const logLine=(line,isNow)=>{const m=line.match(/^\[(\w+)\] (.*)/);return`<p class="${m?m[1]:''} ${isNow?'now':''}">${m?`<b>[${m[1]}]</b> ${esc(m[2])}`:esc(line)}</p>`};
function drawTerminal(f,animate){const upto=f.cmd.steps.slice(0,f.si+1),done=f.step.op==='out'||f.step.op==='compare';
 $('#cmd').textContent=f.cmd.line;
 let level='';$('#log').innerHTML=upto.map((s,i)=>s.log.map(l=>{const m=l.match(/^\[(\w+)\]/);if(m)level=m[1];const html=logLine(l,i===f.si);return m?html:html.replace('class="',`class="${level} `)}).join('')).join('')+(done&&f.cmd.out?`<span class="tag">stdout</span><pre>${esc(f.cmd.out)}</pre>`:'');
 const log=$('#log'),pre=log.querySelector('.tag');log.scrollTop=pre?Math.max(0,pre.offsetTop-log.offsetTop-90):log.scrollHeight;
 if(!animate)return;if(f.first)$('#cmd').animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)'}],{duration:700,easing:'steps(24)'});
 log.querySelectorAll('.now').forEach((e,i)=>e.animate([{opacity:0,transform:'translateX(-10px)'},{opacity:1,transform:'none'}],{duration:260,delay:i*90,fill:'backwards',easing:EASE}))}
function drawRail(f){const at=STAGES.findIndex(([op])=>op===(STAGE_OF[f.step.op]||f.step.op)),stopped=f.cmd.steps.map(s=>STAGES.findIndex(([op])=>op===(STAGE_OF[s.op]||s.op)));
 $('#flow').innerHTML=STAGES.map(([op,name],i)=>`<li class="${i===at?'now':i<at&&(stopped.includes(i)||i<Math.min(...stopped)&&!f.cmd.line.includes('--dry-run'))?'done':''}"${i===at?' aria-current="step"':''}>${name}</li>`).join('');
 const calls=f.cmd.steps.slice(0,f.si+1).filter(s=>s.op==='request').length;$('#calls').innerHTML=`<b>${calls} / 2</b>API 호출`}
function show(n,animate=true){now=Math.max(0,Math.min(FRAMES.length-1,n));const f=FRAMES[now],intro=$('#intro'),was=intro.classList.contains('show');
 $('#where').innerHTML=`<b>평가 문항 ${f.ch.item}</b>${esc(f.ch.title)}`;
 intro.classList.toggle('show',!f.step);
 if(!f.step){intro.children[0].textContent='평가 문항 '+f.ch.item;intro.children[1].textContent=f.ch.title;intro.children[2].textContent=f.ch.desc;intro.children[3].textContent=f.ch.cmds.map(c=>'$ '+c.line).join('\n');$('#live').textContent=f.ch.title+'. '+f.ch.desc}
 else{$('#right').className=toneOf(f);drawTerminal(f,animate&&!calm.matches);drawRail(f);
  $('#cap').textContent=f.step.cap;$('#why').innerHTML=esc(f.step.why)+(f.step.src?` <code>${esc(f.step.src)}</code>`:'');
  $('#stage').innerHTML=VIEW[f.step.op](f.step.data);$('#stage').scrollTop=0;$('#live').textContent=f.step.cap+' '+f.step.why;
  if(animate&&!calm.matches)animateStage()}
 if(animate&&!calm.matches&&was===!!f.step){const open=[{clipPath:'inset(0 100% 0 0)',visibility:'visible'},{clipPath:'inset(0)',visibility:'visible'}],shut=[{clipPath:'inset(0)',visibility:'visible'},{clipPath:'inset(0 0 0 100%)',visibility:'visible'}];intro.animate(f.step?shut:open,{duration:460,easing:'cubic-bezier(.7,0,.2,1)'})}
 document.querySelectorAll('#time button').forEach((b,i)=>{const end=START[i+1]??FRAMES.length;b.setAttribute('aria-current',i===f.ci);b.querySelector('u').style.width=Math.max(0,Math.min(1,(now-START[i]+1)/(end-START[i])))*100+'%'});
 $('#count').textContent=`${now+1} / ${FRAMES.length}`;
 try{history.replaceState(null,'','#'+f.ch.id)}catch{/* 파일로 열면 주소를 바꿀 수 없는 브라우저가 있다 */}
 plan()}

/* ---------- 재생 ---------- */
const textOf=f=>f.step?f.step.cap+f.step.why:f.ch.title+f.ch.desc;
const EXTRA={out:1800,compare:3500,response:2200,validate:1200,polish:1800,safe:900,again:900};
const dwell=f=>1300+textOf(f).length*READ_MS+(f.step?EXTRA[f.step.op]||0:0);
function plan(){clearTimeout(timer);if(!playing)return;timer=setTimeout(()=>{const f=FRAMES[now];if(now===FRAMES.length-1||hold&&f.last)return play(false);show(now+1)},dwell(FRAMES[now])/SPEEDS[pace])}
function play(on){playing=on;$('#play').textContent=on?'일시 정지':'재생';if(!on)return clearTimeout(timer);
 if(now===FRAMES.length-1)show(0);else if(hold&&FRAMES[now].last)show(now+1);else plan()}
const manual=n=>{play(false);show(n)};
const nextCommand=()=>{const n=FRAMES.findIndex((f,i)=>i>now&&(f.first||!f.step));if(n<0)return;show(n);play(true)};
$('#time').innerHTML=DATA.map((c,i)=>`<button title="${esc(c.title)}" aria-label="${esc(c.title)}" style="flex-grow:${Math.sqrt((START[i+1]??FRAMES.length)-START[i])}"><i><u></u></i>${esc(c.title)}</button>`).join('');
document.querySelectorAll('#time button').forEach((b,i)=>b.onclick=()=>show(START[i]));
// 마우스로 누른 버튼에 초점이 남으면 Space 가 재생·정지 대신 그 버튼을 다시 누른다
addEventListener('click',e=>{if(e.detail)e.target.closest?.('button')?.blur()});
$('#play').onclick=()=>play(!playing);$('#prev').onclick=()=>manual(now-1);$('#next').onclick=()=>manual(now+1);$('#skip').onclick=nextCommand;
$('#hold').onclick=e=>{hold=!hold;e.currentTarget.setAttribute('aria-pressed',hold)};
$('#speed').onclick=e=>{pace=(pace+1)%SPEEDS.length;e.currentTarget.textContent=`속도 ${SPEEDS[pace]}배`;plan()};
const fullScreen=()=>(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{$('#full').disabled=true});
$('#full').onclick=fullScreen;
const isDark=()=>(document.documentElement.dataset.theme||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'))==='dark';
const nameTheme=()=>{$('#theme').textContent=isDark()?'밝게':'어둡게'};
$('#theme').onclick=()=>{document.documentElement.dataset.theme=isDark()?'light':'dark';nameTheme()};nameTheme();
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const onButton=e.target.closest?.('button,a');
 if(e.key===' '&&!onButton){e.preventDefault();play(!playing)}else if(e.key==='Enter'&&!onButton)nextCommand();
 else if(e.key==='ArrowRight'){e.preventDefault();manual(now+1)}else if(e.key==='ArrowLeft'){e.preventDefault();manual(now-1)}});
const route=()=>Math.max(0,START[DATA.findIndex(c=>c.id===location.hash.slice(1))]??0);
addEventListener('hashchange',()=>{if(location.hash.slice(1)!==FRAMES[now].ch.id)show(route())});
show(route(),false);if(!calm.matches)play(true);
window.demoPlayer={show:(n,animate=false)=>{play(false);show(n,animate)},frames:FRAMES,seconds:()=>FRAMES.reduce((a,f)=>a+dwell(f),0)/1000};
}
