/* ---------- 항목 2. 설계 설명 ---------- */
/* 2-1: 두 모듈이 자료 하나로만 이어지고, 그 사이에 단계를 끼운다 (integration-hub-map) */
const API=[['Claude',300],['OpenAI 호환',450],['Gemini',600]];
function moving(pts,t,color){const p=(t*.55)%1,i=p*(pts.length-1),a=pts[Math.floor(i)],c=pts[Math.min(pts.length-1,Math.floor(i)+1)],f=i%1,x=lerp(a[0],c[0],f),y=lerp(a[1],c[1],f);box(x-9,y-9,18,18,9,color)}
BODY['2-1']=(t,b)=>{const why=seg(t,b[1],b[1]+.5);
 rise(t,b[0]-.3,()=>{paper(100,270,430,360);text('git_collector.py',136,326,33,C.brand,mono(bold()));text('변경 수집',136,374,32,C.ink,{w:700})});
 rise(t,b[0]-.1,()=>{paper(1050,270,370,360);text('providers.py',1086,326,33,C.brand,mono(bold()));text('API 호출',1086,374,32,C.ink,{w:700})});
 fade(why,()=>{['git status, git diff','따옴표가 붙은 경로','아직 추적하지 않는 파일'].forEach((s,i)=>{box(136,438+i*60,12,12,6,C.brand);text(s,164,445+i*60,28,C.ink)});['주소와 인증 헤더','요청 본문 형식','오류 코드 해석'].forEach((s,i)=>{box(1086,438+i*60,12,12,6,C.brand);text(s,1114,445+i*60,28,C.ink)})});
 rise(t,b[0]+.4,()=>{line(534,450,1046,450,C.brand,7);paper(560,380,220,140,{fill:C.brand,stroke:C.brand});text('GitChanges',670,436,32,C.white,mono(bold({a:'center'})));text('바꿀 수 없는 자료',670,482,25,C.pale,{a:'center'});paper(816,380,196,140,{stroke:C.brand});text('prompts.py',914,436,28,C.brand,mono(bold({a:'center'})));text('요청 글 만들기',914,482,25,C.ink,{a:'center'})});
 API.forEach(([s,y],i)=>{const p=curve([1420,450],[1480,450],[1470,y],[1530,y]);strokePath(p,seg(t,b[1]+1.6+i*.15,b[1]+2.1+i*.15),C.brand,6);if(t>b[1]+2.4)moving(p,t+i*.3,C.white);if(t>b[1]+2.4)moving(p,t+i*.3,C.brand);rise(t,b[1]+1.9+i*.15,()=>{paper(1530,y-54,290,108,{r:18});text(s,1675,y+1,32,C.ink,{w:700,a:'center'})})});
 [['임시 폴더에 실제 git 저장소를 만들어 확인',100,430],['가짜 응답으로 확인',1050,370]].forEach(([s,x,w],i)=>rise(t,b[2]+i*.7,()=>{box(x,662,w,104,16,C.tint,C.brand);tickDot(x+44,714,22,seg(t,b[2]+.3+i*.7,b[2]+.7+i*.7,linear));const f=wrap(s,w-104,27,{w:600});f.forEach((l,j)=>text(l,x+84,715+(j-(f.length-1)/2)*36,27,C.ink,{w:600}))}));
 rise(t,b[2]+1.6,()=>text('API 키와 네트워크 없이 실행',1450,715,28,C.brand,{w:700}));
 [['safe-mode','비밀값 가리기'],['--dry-run','전송 없이 확인']].forEach(([a,c],i)=>rise(t,b[3]+.2+i*.8,()=>{const x=560+i*244;line(x+110,526,x+110,800,C.brand,5,[12,9]);box(x,800,220,112,16,C.white,C.brand,4);text(a,x+110,838,28,C.brand,mono(bold({a:'center'})));text(c,x+110,880,25,C.ink,{w:600,a:'center'})}))};
HITS['2-1']=[[0,0,'pop',0],[0,.4,'pop',2],[1,.1,'blip',1],[1,1.9,'pop',3],[1,2.05,'pop',4],[1,2.2,'pop',5],[2,.5,'ok'],[2,1.2,'ok'],[3,.3,'dock',2],[3,1.1,'dock',4]];

/* 2-2: 두 장의 종이가 번갈아 떠오른다 (element-body-moves) */
const RULE_SHORT={'출력 형식':'제목, 빈 줄, 불릿','제목 규칙':'50자 목표, 72자 상한','본문 규칙':'파일 이름과 핵심 변경','금지':'근거 없는 추측'};
const FIXES=[['길이 초과','끊고 본문으로 이동'],['끝 마침표','삭제'],['불릿 기호','"- "로 통일'],['섹션 누락','다시 요청']];
function sheet(x,t,b0,b1,name,role,rows){const z=Math.min(seg(t,b0,b0+.5,out),1-fall(clamp((t-b1)/.4)))*70;ground(x,250,780,430,22,z,70);raise(z,()=>{box(x,250,780,430,22,C.white,z>2?C.brand:C.line,z>2?4:2);text(name,x+40,304,38,C.brand,mono(bold()));text(role,x+740,305,31,C.mute,{w:600,a:'right'});line(x+40,342,x+740,342,C.line,2);
  rows.forEach(([a,c],i)=>fade(seg(t,b0+.4+i*.3,b0+.8+i*.3),()=>{text(a,x+40,392+i*72,32,C.ink,{w:700});text(c,x+740,392+i*72,30,C.ink,{a:'right'})}))})}
BODY['2-2']=(t,b)=>{view({px:960,py:540,sx:960,sy:540,rx:12,d:2400,s:1},()=>{fade(seg(t,b[0]-.4,b[0]),()=>{sheet(130,t,b[0],b[1]-.4,'prompts.py','요구하기',DATA.rules.filter(r=>RULE_SHORT[r[0]]).map(r=>[r[0],RULE_SHORT[r[0]]]));sheet(1010,t,b[1],b[2]-.4,'validators.py','확인하고 고치기',FIXES)})});
 const x=['"72자 이내로 쓰세요"','모델이 쓴 '+OVER+'자','코드가 '+KEEP+'자로 정리'];x.forEach((s,i)=>rise(t,b[2]+i*.8,()=>{const px=100+i*600,bad=i===1;paper(px,728,520,90,{stroke:bad?C.red:C.line,fill:i===2?C.brand:C.white});text(s,px+260,774,32,bad?C.red:i===2?C.white:C.ink,{w:700,a:'center'});if(i)arrow(px-70,773,px-12,773,C.mute,5,14)}));
 rise(t,b[2]+1.2,()=>note('준비한 응답',700,850,23));
 rise(t,b[3],()=>{[['기본 프롬프트','해시로 고정해 테스트'],['검증 규칙','문자열만 넣어 테스트'],['화면 모양','formatter.py가 따로 맡음']].forEach(([a,c],i)=>{const px=[100,680,1230][i];text(a,px,904,28,C.brand,{w:700});text(c,px+width(a,28,{w:700})+18,904,28,C.ink,{w:600})})})};
HITS['2-2']=[[0,0,'move'],...[0,1,2,3].map(i=>[0,.5+i*.3,'blip',i,.6]),[1,-.05,'thud',0],[1,.05,'move'],...[0,1,2,3].map(i=>[1,.5+i*.3,'blip',i+2,.6]),[2,0,'pop',0],[2,.8,'warn',0,.5],[2,1.6,'ok'],[3,.1,'chime',2,.6]];

/* 2-3: 변경은 그대로 두고 조절기만 움직인다 */
const ASKED=DATA.log.commit.find(s=>s.includes('AI API 요청')),SETTING=ASKED.match(/provider.*?(?=, url)/)[0];
BODY['2-3']=(t,b)=>{rise(t,b[0]-.3,()=>{paper(100,220,420,400);text('같은 변경',310,284,36,C.mute,{w:600,a:'center'});text(DATA.files+'개 파일',310,380,64,C.ink,{w:800,a:'center'});text(DATA.lines+'줄',310,466,64,C.ink,{w:800,a:'center'});badge('고정',262,560,28,C.tint,C.brand)});
 const swing=seg(t,b[0]+.6,b[0]+1.4)-seg(t,b[0]+1.8,b[0]+2.6);
 [['--model','같은 모델로 고정하거나 바꿔 비교',.5,'claude-sonnet-4'],['--temperature','표현의 변동 폭',DATA.limit.temperature+swing*.6,''],['--max-tokens','출력 상한',DATA.limit.tokens.commit/1024,String(DATA.limit.tokens.commit)]].forEach(([a,c,v,s],i)=>rise(t,b[0]-.1+i*.12,()=>{const y=220+i*138,hot=t>b[1]+i*1.1&&t<b[1]+i*1.1+1.4&&t<b[2]||i===1&&t<b[1];paper(560,y,1260,122,{stroke:hot?C.brand:C.line,fill:hot?C.tint:C.white});text(a,596,y+44,33,C.brand,mono(bold()));text(c,596,y+88,28,C.ink);
   box(1120,y+56,380,10,5,C.line);box(1120,y+56,380*v,10,5,C.brand);box(1120+380*v-18,y+43,36,36,18,C.brand,C.white,4);text(i===1?v.toFixed(1):s,1786,y+62,i?40:26,C.ink,mono(bold({a:'right'})))}));
 rise(t,b[2]-.1,()=>{paper(100,660,1720,104,{fill:DARK,stroke:DARK});const o=mono(bold()),[head,tail]=ASKED.split(/ (?=\()/),f=fitted(tail,[27,26,25,24,23,22],1640,1,o),p=seg(t,b[2]+.5,b[2]+1);fade(p,()=>box(136+width('(',f.size,o),714,width(SETTING,f.size,o)+8,42,8,'#1f4a38'));text('[INFO]',140,692,f.size,GLOW,o);text(head.slice(6),140+width('[INFO]',f.size,o),692,f.size,C.white,o);text(tail,140,735,f.size,C.white,o)});
 rise(t,b[3]-.1,()=>{paper(100,796,1720,128);text('temperature 실험',140,861,34,C.ink,{w:700});['0.0','0.5','1.0'].forEach((k,i)=>{const x=560+i*330;text(k,x,861,36,C.brand,mono(bold()));[0,1,2].forEach(j=>tickDot(x+110+j*54,860,21,seg(t,b[3]+.3+(i*3+j)*.14,b[3]+.6+(i*3+j)*.14,linear)))});text('9회',1780,861,44,C.brand,{w:800,a:'right'})})};
HITS['2-3']=[[0,0,'pop',0],[0,.7,'move',0,.6],[0,1.9,'move',0,.6],[1,0,'blip',1],[1,1.1,'blip',2],[1,2.2,'blip',3],[2,.5,'pop',2],...Array.from({length:9},(_,i)=>[3,.35+i*.14,'blip',i,.6])];

/* 2-4: 오류가 한곳으로 모여 이유와 종료 코드로 나온다 */
const FAULTS=[['API 키 없음',2],['옵션 값 범위 밖',2],['설정 파일 오류',2],['HTTP 4xx · 5xx',1],['네트워크 · 시간 초과',1],['git 실행 실패',1]];
BODY['2-4']=(t,b)=>{FAULTS.forEach(([s,code],i)=>{const y=206+i*70,x=100;rise(t,b[0]-.3+i*.1,()=>{paper(x,y,400,58,{r:14});text(s,x+28,y+30,29,C.ink,{w:600})});strokePath(curve([500,y+29],[590,y+29],[570,410],[660,410]),seg(t,b[0]+.4+i*.08,b[0]+1+i*.08),C.brand,4)});
 rise(t,b[0]+.7,()=>{paper(660,310,460,200,{fill:C.brand,stroke:C.brand});text('cli.main',890,372,44,C.white,mono(bold({a:'center'})));text('AiGitgenError로 받기',890,430,29,C.pale,{w:600,a:'center'});text('내부 추적 기록은 숨김',890,472,26,C.pale,{a:'center'})});
 [[2,'실행 전에 고칠 설정',230],[1,'실행 중 오류',440]].forEach(([code,s,y],i)=>{const at=b[1]+i*1.7;strokePath(curve([1120,410],[1190,410],[1180,y+76],[1250,y+76]),seg(t,at-.2,at+.3),C.brand,6);rise(t,at,()=>{paper(1250,y,570,152);text(String(code),1330,y+80,96,C.brand,mono(bold({a:'center'})));text(s,1410,y+52,33,C.ink,{w:700});text('해당 오류 '+FAULTS.filter(f=>f[1]===code).length+'종류',1410,y+100,28,C.mute)})});
 const wrong=DATA.log['wrong-key'],k=wrong.findIndex(s=>s.startsWith('[ERROR]')),auth=wrong.slice(k).join('\n').split('\n').map(s=>s.trim());
 [[auth[0].replace('[ERROR] ',''),auth[1],'확인하기'],[DATA.busy[0],DATA.busy[1].trim(),'기다리기']].forEach(([a,c,d],i)=>rise(t,b[2]+i*1.3,()=>{const x=100+i*870;paper(x,650,850,140,{fill:DARK,stroke:DARK});text(a,x+30,694,26,'#ffb4a8',mono(bold()));const f=fitted(c,[27,25,23],790,1);text(c,x+30,746,f.size,C.white,{w:600});badge(d,x+850-width(d,24,{w:700})-60,694,24,GLOW,DARK);const m=i?'준비한 응답':'모의 서버';note(m,x+850-width(m,22,{w:700})-60,750,22)}));
 rise(t,b[3]-.1,()=>{paper(100,812,1720,116);note('사용 예시',134,870,25);text('python3 -m ai_gitgen commit > msg.txt; case $? in 2) 설정 고치기;; 3) 건너뛰기;; esac',330,871,27,C.ink,mono(bold()))})};
HITS['2-4']=[...FAULTS.map((_,i)=>[0,-.2+i*.1,'blip',i,.5]),[0,1,'thud',0],[1,.1,'pop',2],[1,1.8,'pop',0],[2,.1,'error',0,.6],[2,1.4,'warn',0,.5],[3,.1,'ok']];
