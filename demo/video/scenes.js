/* ---------- 레시피를 쓰지 않은 장면과 전체 구성 ---------- */
const STEPS=9;
function header(sc,t){const p=seg(t,.1,.8,out),tone=sc.light?C.white:C.ink;ctx.save();ctx.beginPath();ctx.rect(80,60,1760,130);ctx.clip();ctx.translate(0,(1-p)*130);
 text(sc.step,100,128,40,sc.light?C.pale:C.brand,{w:700});const x=100+width(sc.step,40,{w:700})+26;text(sc.title,x,124,62,tone,{w:800});
 text(sc.file,x+width(sc.title,62,{w:800})+30,131,30,sc.light?C.pale:C.mute,{mono:1});ctx.restore();
 // 오른쪽 위: 가이드 9단계 중 어디까지 왔는지
 if(sc.n)for(let i=0;i<STEPS;i++){const now=i===sc.n-1,on=i<sc.n-1?1:now?seg(t,.3,.9):0;box(1500+i*36,112,26,26,8,sc.light?null:C.white,sc.light?C.pale:C.line);fade(on,()=>box(1500+i*36,112,26,26,8,sc.light?C.white:C.brand))}}
const captionAt=(sc,t)=>sc.caps.reduce((c,x)=>x[0]<=t?x:c,null);
function caption(sc,t){const c=captionAt(sc,t);if(!c)return;const p=seg(t,c[0],c[0]+.45,out);fade(p*(1-seg(t,sc.dur-.4,sc.dur)),()=>text(c[1],100,994+(1-p)*18,40,sc.light?C.white:C.ink,{w:600}))}

/* 소개 */
function drawIntro(t){ctx.fillStyle=C.brand;ctx.fillRect(0,0,W,H);const dim=1-seg(t,3.2,3.8);
 fade(dim*seg(t,0,.4),()=>DATA.diff.slice(0,34).forEach((s,i)=>{const y=900+i*54-t*330*(1-.55*seg(t,3.2,5));if(y<-40||y>H+40)return;fade(seg(y,H,H-160,linear),()=>text(clip(s,1300,30,{mono:1}),100,y,30,s[0]==='-'?'#ffc9c3':C.white,{mono:1}))}));
 fade(seg(t,.4,.9)*(1-seg(t,3.2,3.6)),()=>{const n=seg(t,.5,2.7,out),shown=Math.round(DATA.lines*n);box(1440,350,400,330,28,C.deep);text(String(shown)+'줄',1640,470,110,C.white,{w:800,a:'center'});text(DATA.files.length+'개 파일의 diff',1640,590,38,C.pale,{a:'center'})});
 if(t>3.6)drawHeadline(t);fade(seg(t,TYPE.e+.3,TYPE.e+.7),()=>text('가이드 9단계로 만드는 과정과 결과',104,680,42,C.pale))}

/* 1단계: 명령과 옵션 */
const CMD='python3 -m ai_gitgen commit --safe-mode';
const PARTS=[['commit','커밋 메시지를 씁니다','PR 설명은 pr'],['--safe-mode','비밀값을 가립니다','전송량도 제한합니다'],['--temperature','생략하면 0.3','표현이 흔들리는 정도'],['--max-tokens','생략하면 512','출력 길이의 상한']];
function drawCli(t){drawPill(t,CMD);const x0=PILL.x-558,cw=width('0',PILL.size,{mono:1});
 PARTS.forEach(([name,a,b],i)=>{const s=3.5+i*.5,p=seg(t,s,s+.5,out),x=100+i*437,at=CMD.indexOf(name);if(at>=0&&p>0){const w=name.length*cw,ux=x0+at*cw;line(ux,PILL.y+34,ux+w*p,PILL.y+34,C.brand,5);strokePath(curve([ux+w/2,PILL.y+40],[ux+w/2,500],[x+204,440],[x+204,528]),p,C.brand,4)}
  fade(p,()=>{card(x,530+(1-p)*30,409,196,20,C.white);text(name,x+30,576+(1-p)*30,30,C.brand,{mono:1,w:700});text(a,x+30,634+(1-p)*30,31,C.ink,{w:700});text(b,x+30,682+(1-p)*30,26,C.mute)})});
 fade(seg(t,6.8,7.2),()=>text('종료 코드',100,842,32,C.mute,{w:700}));[['0','성공'],['1','실행 오류'],['2','설정 오류'],['3','변경 없음']].forEach(([n,s],i)=>{const p=seg(t,6.9+i*.18,7.3+i*.18,out),x=290+i*300;fade(p,()=>{box(x,808,64,68,12,i?C.amberT:C.tint);text(n,x+32,843,36,i?C.amber:C.brand,{mono:1,w:700,a:'center'});text(s,x+82,843,31,C.ink,{w:600})})})}

/* 2단계: 바뀐 파일과 줄 */
function drawCollect(t){const most=Math.max(...DATA.files.map(f=>f.add+f.del));
 fade(seg(t,.6,1),()=>badge('git status',100,250,30,C.ink,C.white,{mono:1}));fade(seg(t,3.2,3.6),()=>badge('git diff',800,250,30,C.ink,C.white,{mono:1}));
 DATA.files.forEach((f,i)=>{const y=350+i*92,p=seg(t,1+i*.22,1.4+i*.22,out),g=seg(t,3.6+i*.25,4.3+i*.25,out);fade(p,()=>{text('M',100+(1-p)*-30,y,34,C.amber,{mono:1,w:700});text(f.path,156+(1-p)*-30,y,34,C.ink,{mono:1});if(i<5)line(100,y+46,1340,y+46,C.line,2)});
  if(g>0){const w=f.add/most*420*g;box(800,y-14,w,28,7,C.brand);if(f.del)box(806+w,y-14,Math.max(10,f.del/most*420)*g,28,7,C.red);fade(g,()=>text('+'+f.add+' -'+f.del,1340,y,30,C.ink,{mono:1,w:700,a:'right'}))}});
 fade(seg(t,.8,1.3),()=>{card(1420,330,400,500,26,C.white);text(String(DATA.files.filter((_,i)=>t>1.2+i*.22).length),1620,430,100,C.brand,{mono:1,w:700,a:'center'});text('바뀐 파일',1620,510,32,C.mute,{a:'center'});line(1470,570,1770,570,C.line,2);
  const n=Math.round(DATA.files.reduce((s,f,i)=>s+f.lines*seg(t,3.6+i*.25,4.3+i*.25,out),0));text(String(n),1620,672,100,C.brand,{mono:1,w:700,a:'center'});text('diff 줄 수',1620,752,32,C.mute,{a:'center'})})}

/* 5단계: 후처리와 재생성 */
const [SOFT,HARD]=DATA.limit,CELL=21,TITLE=DATA.over.before,KEPT=DATA.over.after.length;
function drawVerify(t){const n=Math.floor(TITLE.length*seg(t,.7,2.7,linear)),move=seg(t,5,5.9),x0=100;
 [[SOFT,'권장 50자',C.mute],[HARD,'최대 72자',C.red]].forEach(([k,label,c],i)=>fade(seg(t,2.6+i*.4,3+i*.4),()=>{const x=x0+k*CELL;line(x,268,x,396,c,3,[9,7]);text(label,x,240,28,c,{w:700,a:'center'})}));
 [...TITLE].forEach((ch,i)=>{if(i>=n)return;const over=i>=HARD&&t>3,cut_=i>=KEPT,dot=i===TITLE.length-1,j=i-KEPT,tx=x0+(cut_?j+1:i)*CELL,x=cut_&&!dot?lerp(x0+i*CELL,tx,move):x0+i*CELL,y=332+(cut_?(dot?move*60:move*124):0);
  fade(dot?1-move:1,()=>{box(x+1,y-26,CELL-2,52,4,over&&move<.5?C.redT:C.white);text(ch,x+CELL/2,y,ch.charCodeAt(0)>255?21:23,over&&move<.5?C.red:C.ink,{a:'center',w:600})})});
 fade(move,()=>text('-',x0+4,456,30,C.ink,{w:700}));
 const now=t<5.4?n:KEPT;fade(seg(t,.7,1),()=>text(now+'자',1820,420,44,now>HARD?C.red:C.brand,{w:800,a:'right'}));
 fade(seg(t,5.6,6),()=>{const w=badge('후처리',500,456,32,C.tint,C.brand);text('자르고 남은 말은 본문으로 옮깁니다.',500+w+22,457,32,C.ink,{w:600})});
 const names=['## Why','## What','## How to Test'],ask=seg(t,9.4,10),fix=seg(t,11.1,11.6,out);line(100,545,1820,545,C.line,2);
 names.forEach((s,i)=>{const p=seg(t,7+i*.3,7.4+i*.3,out),miss=i===2&&fix<.5,x=100+i*400;fade(p,()=>{card(x,610,370,150,20,miss?C.bg:C.white,{alpha:miss?0:.14,stroke:null});box(x,610,370,150,20,null,miss?C.red:C.line,miss?4:2,miss?[12,9]:null);text(s,x+30,662,34,miss?C.red:C.ink,{mono:1,w:700});
   if(miss)text('섹션 없음',x+30,714,28,C.red,{w:600});else{box(x+30,694,40,40,20,C.brand);check(x+50,714,10,i<2?seg(t,7.3+i*.3,7.7+i*.3):fix);text('불릿 있음',x+84,715,28,C.mute)}})});
 fade(ask,()=>{card(1420,610,400,150,20,C.brand,{stroke:null});text('AI에게 다시 요청',1620,662,34,C.white,{w:800,a:'center'});text('어긴 규칙을 함께 보냄',1620,714,27,C.pale,{a:'center'})});
 strokePath(curve([1100,770],[1160,880],[1500,900],[1600,772]),seg(t,9,9.6),C.red,5);if(t>9.6)arrow(1597,790,1600,768,C.red,5,16);if(fix>0||t>10.4)strokePath(curve([1580,604],[1500,540],[1230,540],[1120,604]),seg(t,10.4,11),C.brand,5);if(t>11)arrow(1128,590,1118,608,C.brand,5,16);
 fade(seg(t,9.8,10.3),()=>{const w=badge('재생성',100,846,32,C.amberT,C.amber);text('한 번만 다시 묻습니다.',100+w+22,847,32,C.ink,{w:600})})}

/* 7단계: 실제 로그와 초안 */
const LOG_AT=i=>.8+i*.62+(i>5?1.1:0);
function drawResult(t){fade(seg(t,.2,.6),()=>card(100,214,800,710,24,'#0f1a15',{stroke:null}));let y=268;text('$ '+CMD,136,y,25,C.white,{mono:1,w:700});y+=52;
 DATA.log.forEach((s,i)=>{const [,level,rest]=s.match(/^\[(\w+)\] (.*)/),rows=wrap('['+level+'] '+rest,728,20,{mono:1}),p=seg(t,LOG_AT(i),LOG_AT(i)+.25,out);if(p>0)fade(p,()=>rows.forEach((r,j)=>{const head=j?'':'['+level+']';text(head,136,y+j*30,20,'#6fd3a6',{mono:1,w:700});text(r.slice(head.length),136+width(head,20,{mono:1,w:700}),y+j*30,20,'#d5e3db',{mono:1})}));y+=rows.length*30+12});
 const wait=t>LOG_AT(5)+.2&&t<LOG_AT(6);if(wait)[0,1,2].forEach(i=>fade(.35+.65*Math.max(0,Math.sin(t*9-i)),()=>box(136+i*24,y-140,12,12,6,'#6fd3a6')));
 const c=seg(t,7.4,8,out),q=seg(t,10,10.6,out);
 fade(c,()=>{const dy=(1-c)*50;card(930,214+dy,890,350,24,C.white);text('커밋 메시지',964,262+dy,26,C.brand,{w:800});let cy=316+dy;DATA.commit.filter(Boolean).forEach((s,i)=>{wrap(s,830,i?21:30,{w:i?500:800}).forEach(r=>{text(r,964,cy,i?21:30,C.ink,{w:i?500:800});cy+=i?33:40});cy+=i?6:12})});
 fade(q,()=>{const dy=(1-q)*50;card(930,592+dy,890,332,24,C.white);text('PR 초안',964,638+dy,26,C.brand,{w:800});let py=688+dy;wrap(DATA.pr[0],830,27,{w:800}).forEach(r=>{text(r,964,py,27,C.ink,{w:800});py+=38});py+=8;
  DATA.pr.slice(1).filter(s=>s.startsWith('## ')).forEach(s=>{const at=DATA.pr.indexOf(s),first=DATA.pr[at+1].replace(/`/g,'');text(s.slice(3),964,py,24,C.brand,{w:700});text(clip(first.slice(2),670,23),1130,py,23,C.ink);py+=42})})}

/* 완성 */
function drawEnd(t){ctx.fillStyle=C.brand;ctx.fillRect(0,0,W,H);const s='대신 써 주는 ';fade(seg(t,.4,.9),()=>{text(s,100,360,116,C.white,{w:800});wordRoll(t,100+width(s,116,{w:800}),360,116)});
 fade(seg(t,4.4,4.9),()=>text('검토하고 고치는 일은 사람이 합니다.',104,520,46,C.pale,{w:600}));
 fade(seg(t,6.2,6.7),()=>text('영상 나레이션은 AI 음성입니다.',104,918,28,C.pale));
 [['도구 테스트',TOTAL+'개 통과'],['실제 결과','B2-1 저장소 PR #1'],['직접 실행',CMD]].forEach((r,i)=>fade(seg(t,5.1+i*.25,5.6+i*.25),()=>{text(r[0],104,690+i*76,38,C.pale);text(r[1],350,690+i*76,42,C.white,{w:700,mono:i===2})}))}

const plain=(body,o={})=>function(t){ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);header(this,t);fade(seg(t,0,.3)*(1-seg(t,this.dur-.4,this.dur)),()=>body(t));caption(this,t)};
const SCENES=[
{name:'소개',dur:10.4,draw:drawIntro,caps:[[0,'고친 코드를 설명하는 일을 AI에게 맡깁니다.']]},
{name:'1단계',n:1,wipe:1,step:'1단계',title:'명령줄 뼈대',file:'cli.py',dur:10.6,draw:plain(drawCli),caps:[[.6,'명령 한 줄로 시작합니다.'],[3.5,'무엇을 만들지와 옵션을 여기서 정합니다.'],[6.8,'끝날 때는 종료 코드로 결과를 알립니다.']]},
{name:'2단계',n:2,step:'2단계',title:'git 변경 수집',file:'git_collector.py',dur:8.6,draw:plain(drawCollect),caps:[[.6,'git status로 바뀐 파일을 찾습니다.'],[3.2,'git diff로 바뀐 줄을 읽습니다.'],[6,'읽기만 합니다. git에는 아무것도 쓰지 않습니다.']]},
{name:'3단계',n:3,step:'3단계',title:'safe-mode',file:'sanitizer.py',dur:12.2,draw:plain(drawDesk),caps:[[.6,'보내기 전에 비밀값부터 찾습니다. 값은 시연용으로 지어냈습니다.'],[2.6,'찾은 값은 [MASKED:이름]으로 바꿉니다.'],[6.4,'.env 같은 파일은 내용을 보내지 않습니다.'],[9.5,'가린 내용만 AI에게 갑니다.']]},
{name:'4단계',n:4,wipe:1,light:1,step:'4단계',title:'프롬프트 설계',file:'prompts.py',dur:13.4,draw(t){drawTour(t);header(this,t);caption(this,t)},caps:[[.4,'형식과 길이를 먼저 정해 줍니다.'],[3.2,'diff에 없는 내용은 쓰지 말라고 합니다.'],[5.4,'바뀐 내용은 태그로 감싸 자료임을 알립니다.'],[9.4,'왼쪽은 규칙, 오른쪽은 자료입니다.']]},
{name:'5단계',n:5,wipe:1,step:'5단계',title:'출력 검증',file:'validators.py',dur:13.8,draw:plain(drawVerify),caps:[[.6,'AI는 규칙을 어길 때가 있습니다.'],[3.4,'81자 제목은 한도를 넘었습니다.'],[5,'길이와 마침표는 코드가 고칩니다.'],[7,'PR에서 섹션이 빠지면 고칠 내용이 없습니다.'],[9.8,'이때만 한 번 다시 요청합니다.']]},
{name:'6단계',n:6,step:'6단계',title:'AI API 호출',file:'providers.py',dur:9.4,draw:plain(drawHub),caps:[[.4,'모듈마다 맡은 일이 하나씩 있습니다.'],[JOIN,'모두 이어서 도구 하나로 씁니다.'],[5.6,'AI 서비스는 옵션으로 바꿉니다.']]},
{name:'7단계',n:7,step:'7단계',title:'출력',file:'formatter.py',dur:15,draw:plain(drawResult),caps:[[.6,'실제로 실행했을 때의 로그입니다.'],[4.6,'AI API를 한 번 호출했습니다.'],[7.4,'커밋 메시지 초안이 나왔습니다.'],[10,'pr 명령은 이유, 변경 내용, 확인 방법을 씁니다.']]},
{name:'8단계',n:8,step:'8단계',title:'테스트',file:'tests/',dur:9.6,draw:plain(drawTests),caps:[[.6,'기능마다 테스트로 확인합니다.'],[3.2,'AI 응답은 가짜로 넣어 비용 없이 확인합니다.'],[LAST_CUE+.4,'도구의 테스트 '+TOTAL+'개가 모두 통과했습니다.']]},
{name:'요약',dur:10.6,draw:drawRelay,caps:VERBS.map((v,i)=>[CUT[i],'ai-gitgen은 '+v+'.'])},
{name:'9단계',wipe:1,dur:9.6,draw:drawEnd,caps:[[0,'README를 쓰고 GitHub에 올려 완성했습니다.']]}].reduce((list,s)=>[...list,{...s,at:list.length?list[list.length-1].at+list[list.length-1].dur:0}],[]);
