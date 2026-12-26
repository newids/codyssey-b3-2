/* ---------- 질문 카드, 머리말, 자막, 소개와 마무리 ----------
 * 그리기 도구는 ../video 의 core.js 와 kit.js 를 함께 쓴다. 제목 괄호 안의 영어는 참고한 video-shotcraft 레시피 이름이다.
 * 장면 코드에서 t 는 장면 안의 시각, b 는 답변 문장이 시작되는 시각 목록이다. */
const QS=DATA.scenes.filter(s=>s.question),BODY={},HITS={},DARK='#0f1a15',GLOW='#6fd3a6',SOFTW='#d5e3db',SLIDE=.55;
const mono=(o={})=>({mono:1,...o}),bold=(o={})=>({w:700,...o});
/** 들어가는 가장 큰 글자와 줄 나눔을 고른다. 어떤 크기로도 안 들어가면 만들다가 알 수 있게 멈춘다. */
function fitted(s,sizes,w,rows,o={}){for(const size of sizes){const lines=wrap(s,w,size,o);if(lines.length<=rows)return{size,lines}}throw new Error('글이 너무 깁니다: '+s)}
/** at 부터 아래에서 살짝 떠오르며 나타난다 */
function rise(t,at,fn,dy=26,len=.45){const p=seg(t,at,at+len,out);if(p<=0)return;ctx.save();ctx.translate(0,(1-p)*dy);fade(p,fn);ctx.restore()}
const during=(t,a,b,d=.35)=>seg(t,a,a+d)*(1-seg(t,b-d,b));
/** 줄을 나눠 쓰고 다음 줄의 y 를 돌려준다. y 는 첫 줄의 가운데 */
function para(s,x,y,w,size,color=C.ink,o={},lh=1.42){wrap(s,w,size,o).forEach(r=>{text(r,x,y,size,color,o);y+=size*lh});return y}
const paper=(x,y,w,h,o={})=>card(x,y,w,h,o.r||22,o.fill||C.white,{blur:26,alpha:.13,dy:10,stroke:o.stroke||C.line});
function note(s,x,y,size=26){return badge(s,x,y,size,C.amberT,C.amber)}
/** 검은 터미널. 로그 줄은 at(i) 에 나온다. 단계 이름만 색으로 구분한다. */
function terminal(x,y,w,h,rows,t,at,size=24,gap=12){paper(x,y,w,h,{fill:DARK,stroke:DARK});let ly=y+44;
 rows.forEach((s,i)=>{const lines=wrap(s,w-72,size,mono()),p=seg(t,at(i),at(i)+.25,out),m=s.match(/^(\$|\[\w+\])/),hot=/^\[(ERROR|WARN)/.test(s)?'#ffb4a8':GLOW;
  if(p>0)fade(p,()=>lines.forEach((r,j)=>{const head=!j&&m?m[0]:'';text(head,x+36,ly+j*size*1.4,size,hot,mono(bold()));text(r.slice(head.length),x+36+width(head,size,mono(bold())),ly+j*size*1.4,size,SOFTW,mono())}));ly+=lines.length*size*1.4+gap});return ly}
/** 확인 표시가 든 동그라미 */
function tickDot(x,y,r,p,color=C.brand){if(p<=0)return;box(x-r,y-r,r*2,r*2,r,color);check(x,y,r*.5,p)}
function cross(x,y,r,p,color=C.red,lw=6){if(p<=0)return;line(x-r,y-r,lerp(x-r,x+r,clamp(p*2)),lerp(y-r,y+r,clamp(p*2)),color,lw);if(p>.5)line(x+r,y-r,lerp(x+r,x-r,p*2-1),lerp(y-r,y+r,p*2-1),color,lw)}

/* 질문 카드: 번호와 질문 전문 */
function questionCard(sc,t){ctx.fillStyle=C.brand;ctx.fillRect(0,0,W,H);const here=QS.indexOf(sc),{size,lines}=fitted(sc.question,[66,60,54],1700,3,{w:700});
 rise(t,.05,()=>text('항목 '+sc.id[0]+'  '+sc.group,104,170,42,C.pale,{w:600}));rise(t,.1,()=>text(sc.id,94,350,230,C.white,mono(bold())),50);
 lines.forEach((s,i)=>rise(t,.25+i*.12,()=>text(s,100,590+i*size*1.4,size,C.white,{w:700})));
 QS.forEach((q,i)=>box(100+i*62+(+q.id[0]-1)*30,926,48,14,7,i===here?C.white:i<here?C.pale:C.deep));text((here+1)+' / '+QS.length,1820,933,34,C.pale,mono({a:'right'}))}
/** 답변하는 동안에도 질문 전문을 위에 남겨 둔다 */
function heading(sc){const {size,lines}=fitted(sc.question,[38,34,31],1560,2,{w:700});const w=width(sc.id,40,mono(bold()))+44;box(100,72,w,68,18,C.brand);text(sc.id,100+w/2,107,40,C.white,mono(bold({a:'center'})));
 lines.forEach((s,i)=>text(s,100+w+28,107+(i-(lines.length-1)/2)*size*1.3,size,C.ink,{w:700}))}
const captionAt=(sc,t)=>sc.lines.reduce((c,x)=>x[0]<=t?x:c,null);
function caption(sc,t,color=C.ink){const c=captionAt(sc,t);if(c)rise(t,c[0]-.1,()=>text(c[1],100,1004,40,color,{w:600}),16,.35)}
/** 질문 카드가 위로 다 올라간 다음에야 답변이 나타난다 */
function drawItem(sc,t){const open=sc.q+SLIDE,b=sc.lines.map(l=>l[0]);ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);
 if(t>=open){const leave=1-seg(t,sc.dur-.4,sc.dur-.05);fade(seg(t,open,open+.3)*leave,()=>{heading(sc);line(100,952,1820,952,C.line,2)});fade(leave,()=>{BODY[sc.id](t,b);caption(sc,t)});return}
 ctx.save();ctx.translate(0,-H*seg(t,sc.q,open));questionCard(sc,t);ctx.restore()}

/* 소개: 쓰던 말을 지우고 고쳐 쓴다 (typewriter-moves) */
const SAY=['잘 됩니다','코드와 기록으로 답합니다'],SAY_AT=(()=>{const a=1.5,b=a+SAY[0].length*.13,c=b+.8,d=c+SAY[0].length*.07;return{a,b,c,d,e:d+SAY[1].length*.12}})();
const typed=t=>t<SAY_AT.c?SAY[0].slice(0,Math.floor(clamp((t-SAY_AT.a)/(SAY_AT.b-SAY_AT.a))*SAY[0].length+1e-6)):t<SAY_AT.d?SAY[0].slice(0,SAY[0].length-Math.floor((t-SAY_AT.c)/.07)):SAY[1].slice(0,Math.floor(clamp((t-SAY_AT.d)/(SAY_AT.e-SAY_AT.d))*SAY[1].length+1e-6));
function drawIntro(sc,t){ctx.fillStyle=C.brand;ctx.fillRect(0,0,W,H);const s=typed(t),groups=[...new Set(QS.map(q=>q.id[0]))];
 rise(t,.2,()=>text('평가 문항에 답합니다',104,200,46,C.pale,{w:600}));rise(t,.4,()=>text('ai-gitgen은',100,330,100,C.white,{w:800}));
 text(s,100,470,100,C.white,{w:800});if(t<SAY_AT.e||Math.floor((t-SAY_AT.e)/.25)%2===0&&t<SAY_AT.e+1.5)box(112+width(s,100,{w:800}),418,9,104,3,C.white);
 groups.forEach((g,i)=>rise(t,sc.lines[0][0]+.9+i*.25,()=>{const mine=QS.filter(q=>q.id[0]===g),x=100+i*435;box(x,640,410,220,22,C.deep);text('항목 '+g,x+32,692,30,C.pale,{w:700});const f=fitted(mine[0].group,[36,31,28],350,1,{w:700});f.lines.forEach((l,j)=>text(l,x+32,748+j*40,f.size,C.white,{w:700}));text(mine.length+'문항',x+378,692,30,C.white,{w:700,a:'right'})}));
 caption(sc,t,C.white)}
/* 마무리 */
function drawOutro(sc,t){ctx.fillStyle=C.brand;ctx.fillRect(0,0,W,H);rise(t,.3,()=>text('초안은 도구가,',100,250,104,C.white,{w:800}));rise(t,.7,()=>text('검토는 사람이 합니다.',100,390,104,C.white,{w:800}));
 const at=sc.lines[1][0];[['프롬프트 미리 보기','python3 -m ai_gitgen commit --dry-run'],['테스트','python3 -m unittest discover -s tests -t .'],['저장소','github.com/newids/codyssey-b3-2']].forEach(([a,c],i)=>rise(t,at+.2+i*.35,()=>{text(a,104,590+i*84,38,C.pale);text(c,470,590+i*84,40,C.white,mono(bold()))}));
 rise(t,at+1.6,()=>text('나레이션은 AI 음성입니다.',104,880,28,C.pale));caption(sc,t,C.white)}
