/* ---------- 항목 1. 실행 확인 ---------- */
const cmd=id=>'$ '+DATA.line[id],TITLE=DATA.commit[0],BULLETS=DATA.commit.filter(s=>s.startsWith('- ')),SECTIONS=Object.entries(DATA.pr.sections);
const EXITS=[[0,'완료'],[1,'실행 중 오류'],[2,'설정 오류'],[3,'변경 없음'],[130,'사용자 중단']];

/* 1-1: 명령 하나에서 로그와 초안이 두 갈래로 나온다 (typewriter-moves) */
BODY['1-1']=(t,b)=>{const line_=cmd('commit'),n=Math.floor(line_.length*clamp((t-b[0])/1.8)+1e-6);
 rise(t,b[0]-.3,()=>{paper(100,200,1720,92,{fill:DARK,stroke:DARK});text(line_.slice(0,n),140,247,36,C.white,mono(bold()));if(t<b[1])box(146+width(line_.slice(0,n),36,mono(bold())),226,5,42,2,GLOW)});
 [[500,'stderr','진행 로그'],[1370,'stdout','초안']].forEach(([x,a,c],i)=>{const at=b[1]+i*1.6,p=seg(t,at,at+.4);if(p>0)arrow(x,296,x,296+58*p+8,C.brand,5,14);rise(t,at+.2,()=>{text(a,x+34,328,30,C.brand,mono(bold()));text(c,x+34+width(a,30,mono(bold()))+16,329,30,C.mute,{w:600})})});
 rise(t,b[1]+.3,()=>terminal(100,372,820,552,DATA.log.commit.filter(s=>!/정책|제목/.test(s)),t,i=>b[1]+.4+i*.2,21,11));
 rise(t,b[1]+1.9,()=>{paper(960,372,860,552);const on=i=>seg(t,b[2]+.2+i*.8,b[2]+.6+i*.8);
  fade(on(0),()=>box(984,398,812,104,12,C.tint));para(TITLE,1004,430,600,30,C.ink,{w:800});fade(on(0),()=>text('제목 1줄',1774,450,28,C.brand,{w:700,a:'right'}));
  fade(on(1),()=>{box(984,516,812,40,10,null,C.brand,2,[10,8]);text('빈 줄',1774,537,26,C.brand,{w:700,a:'right'})});
  fade(on(2),()=>{box(984,570,812,334,12,C.tint);text('불릿 '+BULLETS.length+'개',1774,602,28,C.brand,{w:700,a:'right'})});let y=602;BULLETS.forEach(s=>{y=para(s,1004,y,600,25,C.ink,{w:500})+10})})};
HITS['1-1']=[...Array.from({length:14},(_,i)=>[0,i*.13,'key',i,1]),[1,.1,'pop',0],[1,1.7,'pop',2],[2,.3,'blip',1],[2,1.1,'blip',2],[2,1.9,'blip',3]];

/* 1-2: 유리 입력창에 이유를 적고, 갈라진 브랜치를 읽어 초안으로 만든다 (glass-pill-dictation-typing) */
function pill(t,at,done,s){const p=seg(t,at,at+.6,snappy),glow=1-seg(t,at+.4,done),k=lerp(1.12,1,p);fade(seg(t,at,at+.1),()=>{ctx.save();ctx.translate(960,302);ctx.scale(k,k);
  card(-860,-52,1720,104,52,'#f9fcfa',{blur:44,alpha:.18,dy:16,stroke:null});const g=ctx.createLinearGradient(-860,0,860,0);[[0,0],[.5,.14],[1,.8]].forEach(([x,a])=>g.addColorStop(x,'rgba(24,150,98,'+a*glow+')'));box(-860,-52,1720,104,52,g);box(-860,-52,1720,104,52,null,C.line,2);
  const n=Math.floor(s.length*clamp((t-at-.3)/(done-at-.4))+1e-6),f=fitted(s,[33,31,29,27],1640,1);text(s.slice(0,n),-820,2,f.size,C.ink);if(n<s.length)box(-814+width(s.slice(0,n),f.size),-22,4,44,2,C.brand);ctx.restore()})}
BODY['1-2']=(t,b)=>{rise(t,b[0]-.3,()=>{text('$ python3 -m ai_gitgen pr --safe-mode',104,206,30,C.ink,mono(bold()));text('--context',104+width('$ python3 -m ai_gitgen pr --safe-mode ',30,mono(bold())),206,30,C.brand,mono(bold()))});pill(t,b[0],b[1]-.3,DATA.context);
 rise(t,b[1]-.1,()=>{paper(100,400,800,520);const p=seg(t,b[1],b[1]+1.1),q=seg(t,b[1]+.8,b[1]+1.6);line(170,700,170+660*p,700,C.mute,6);strokePath(curve([330,700],[420,700],[400,560],[500,560]),q,C.brand,6);if(q>=1)line(500,560,lerp(500,800,seg(t,b[1]+1.6,b[1]+2)),560,C.brand,6);
   [[210,700,C.mute],[330,700,C.mute]].forEach(([x,y,c],i)=>tickless(x,y,seg(t,b[1]+.2+i*.3,b[1]+.5+i*.3),c));tickless(560,560,seg(t,b[1]+1.6,b[1]+1.9),C.brand);const w=seg(t,b[1]+2,b[1]+2.4);if(w>0)box(712,532,56,56,28,C.white,C.brand,5,[9,7]);
   text('main',170,756,30,C.mute,mono(bold()));fade(q,()=>text(DATA.branch,140,466,29,C.brand,mono(bold())));fade(seg(t,b[1]+1.8,b[1]+2.1),()=>text('커밋',560,622,28,C.ink,{w:600,a:'center'}));fade(w,()=>text('미커밋 변경',740,622,28,C.ink,{w:600,a:'center'}));
   fade(seg(t,b[1]+2.3,b[1]+2.7),()=>{line(140,808,860,808,C.line,2);text('이번 실행에서 읽은 변경',140,862,28,C.mute);text(DATA.files+'개 파일 · '+DATA.lines+'줄',860,862,34,C.brand,{w:800,a:'right'})})});
 rise(t,b[2]-.1,()=>{paper(940,400,880,520);text('PR 제목',976,446,26,C.brand,{w:700});let y=para(DATA.pr.title,976,492,800,31,C.ink,{w:800});line(976,y,1784,y,C.line,2);y+=38;text('PR 본문',976,y,26,C.brand,{w:700});y+=52;
   SECTIONS.forEach(([name,list],i)=>fade(seg(t,b[2]+.7+i*.35,b[2]+1.1+i*.35),()=>{text('## '+name,976,y+i*72,32,C.ink,mono(bold()));list.forEach((_,j)=>box(1400+j*96,y-9+i*72,78,18,9,C.tint,C.brand,2))}))})};
const tickless=(x,y,p,c)=>{const r=20*p;box(x-r,y-r,r*2,r*2,r,c)};
HITS['1-2']=[[0,0,'pop',0],...Array.from({length:18},(_,i)=>[0,.4+i*.13,'key',i,1]),[1,.2,'blip',0],[1,.5,'blip',1],[1,1.6,'pop',2],[1,2,'pop',3],[2,0,'move'],[2,.7,'blip',2],[2,1.05,'blip',3],[2,1.4,'blip',4]];

/* 1-3: 첫 단계에서 멈춘다 */
const STATIONS=['키 확인','git 수집','비밀값 가리기','API 요청','초안 출력'];
BODY['1-3']=(t,b)=>{STATIONS.forEach((s,i)=>{const x=100+i*352,off=i&&seg(t,b[1]+i*.18,b[1]+.4+i*.18);rise(t,b[0]-.3+i*.08,()=>{if(i)line(x-40,300,x-4,300,C.line,5);
   const stop=!i&&t>b[0]+.5;if(off<.5)paper(x,236,312,128,{stroke:stop?C.red:C.line});else box(x,236,312,128,22,null,C.mute,3,[12,9]);text(s,x+156,i&&off>.5?282:301,34,stop?C.red:off>.5?C.mute:C.ink,{w:700,a:'center'});if(i)fade(off,()=>text('실행 안 함',x+156,328,26,C.mute,{w:600,a:'center'}))})});
 cross(382,246,17,seg(t,b[0]+.5,b[0]+.9),C.red,7);
 rise(t,b[0]+.1,()=>terminal(100,430,1230,490,[cmd('key-missing'),...DATA.log['key-missing'].join('\n').split('\n').map(s=>s.trim())],t,i=>b[0]+.2+i*.45,29,20));
 rise(t,b[1]+1.4,()=>{paper(1370,430,450,225);text('API 호출',1595,484,32,C.mute,{w:600,a:'center'});text(DATA.calls['key-missing']+'회',1595,573,84,C.brand,{w:800,a:'center'})});
 rise(t,b[2]-.1,()=>{paper(1370,695,450,225,{fill:C.brand,stroke:C.brand});text('종료 코드',1595,749,32,C.pale,{w:600,a:'center'});text(String(DATA.exit['key-missing']),1595,838,96,C.white,mono(bold({a:'center'})))})};
HITS['1-3']=[[0,.2,'key',0,1],[0,.6,'error'],[1,.2,'blip',3],[1,.4,'blip',2],[1,.6,'blip',1],[1,.8,'blip',0],[1,1.5,'pop',1],[2,0,'thud',1]];

/* 1-4: 읽어 보니 바뀐 것이 없다. 종료 코드가 0, 1, 2 와 따로 있다 */
BODY['1-4']=(t,b)=>{rise(t,b[0]-.3,()=>{paper(100,210,520,390);text('바뀐 파일',360,276,36,C.mute,{w:600,a:'center'});digitRoll(6,0,seg(t,b[0]+.4,b[0]+1.4),319,420,136,C.brand,1);text('개',430,440,52,C.brand,{w:800});fade(seg(t,b[0]+1.3,b[0]+1.7),()=>text('작업 트리가 깨끗한 상태',360,544,29,C.ink,{a:'center'}))});
 rise(t,b[0]+.2,()=>terminal(660,210,1160,390,[cmd('no-changes'),...DATA.log['no-changes']],t,i=>[b[0]+.5,b[1]-.2,b[1]+.3][i],32,22));
 fade(seg(t,b[1]+1.8,b[1]+2.2),()=>badge('API 호출 '+DATA.calls['no-changes']+'회',1540,548,30,GLOW,DARK));
 EXITS.forEach(([code,label],i)=>rise(t,b[2]-.3+i*.1,()=>{const hit=code===DATA.exit['no-changes'],p=hit?seg(t,b[2]+.6,b[2]+1.1,snappy):0,x=100+i*352,y=668-p*18;paper(x,y,312,230,{fill:mix(C.white,C.brand,p),stroke:mix(C.line,C.brand,p)});text(String(code),x+156,y+94,92,mix(C.ink,C.white,p),mono(bold({a:'center'})));text(label,x+156,y+180,32,mix(C.mute,C.white,p),{w:600,a:'center'})}))};
HITS['1-4']=[[0,.4,'drop',0,.6],[1,.3,'blip',2],[1,1.9,'pop',1],...[0,1,2,3,4].map(i=>[2,-.3+i*.1,'blip',i,.5]),[2,.7,'thud',2]];

/* 1-5: PR 초안 위를 낮게 훑고 물러나 불릿을 센다. 빠진 칸은 자리 표시자로 채운다 (graze-face-tour) */
let sheetCache=null;                       // 글꼴을 읽은 뒤에 재야 줄이 칸을 넘지 않는다
const sheetOf=()=>sheetCache||(sheetCache=(()=>{let y=0;return SECTIONS.map(([name,list])=>{const rows=list.map(s=>wrap('- '+s.replace(/`/g,''),1040,26)),h=92+rows.reduce((a,r)=>a+r.length*36+8,0),part={name,rows,y,h,count:list.length};y+=h+22;return part})})());
BODY['1-5']=(t,b)=>{const SHEET=sheetOf(),SHEET_H=SHEET[2].y+SHEET[2].h,go=seg(t,b[1]-1,b[1]+.1),mid=seg(t,b[0]-.4,b[1]-.6,linear),s=lerp(1.25,Math.min(.9,680/SHEET_H),go),gone=seg(t,b[2]+.3,b[2]+.9),fill=seg(t,b[3]+.3,b[3]+.8);
 ctx.save();ctx.beginPath();ctx.rect(0,176,W,770);ctx.clip();
 view({px:560,py:lerp(lerp(60,SHEET_H-150,mid),SHEET_H/2,go),sx:lerp(960,620,go),sy:lerp(620,565,go),rx:lerp(46,0,go),rz:lerp(-9,0,go),s,d:1700},()=>{fade(seg(t,b[0]-.4,b[0]),()=>{shadow(outline(-40,-40,1200,SHEET_H+80,26),30,.2);box(-40,-40,1200,SHEET_H+80,26,'#dcebe2',C.line);
  SHEET.forEach((part,i)=>{const lift=i===2?gone:0;box(0,part.y,1120,part.h,16,lift>.5?null:C.white,lift>.5?C.red:C.line,lift>.5?5:2,lift>.5?[16,12]:null);fade(1-lift,()=>{text('## '+part.name,32,part.y+44,34,C.brand,mono(bold()));let y=part.y+96;part.rows.forEach(r=>{r.forEach(l=>{text(l,32,y,26,C.ink);y+=36});y+=8})});
   if(i===2)fade(fill,()=>{text('## '+part.name,32,part.y+52,40,C.brand,mono(bold()));text(DATA.placeholder,32,part.y+124,44,C.amber,{w:800})})})})});ctx.restore();
 SHEET.forEach((part,i)=>rise(t,b[1]+.2+i*.45,()=>{const y=200+i*118;paper(1200,y,620,98);const hole=i===2&&gone>.5;text(part.name,1232,y+50,34,hole?C.red:C.ink,mono(bold()));text(hole?(fill>.5?'자리 표시자':'없음'):'불릿 '+part.count+'개',1788,y+50,36,hole?C.red:C.brand,{w:800,a:'right'})}));
 rise(t,b[2],()=>{note('빠진 상황을 가정한 예시',1200,590,27);paper(1200,640,620,120);text('다시 요청',1232,701,36,C.ink,{w:700});text('1회만',1788,701,42,C.brand,{w:800,a:'right'})});
 rise(t,b[3],()=>{paper(1200,784,620,140);text(DATA.placeholder,1232,830,36,C.amber,{w:800});text('채우고 [WARN]으로 알립니다',1232,884,30,C.ink)})};
HITS['1-5']=[[0,0,'move'],[1,-.6,'move'],[1,.3,'blip',0],[1,.75,'blip',2],[1,1.2,'blip',4],[2,.4,'drop'],[2,1,'move'],[3,.4,'thud',1]];

/* 1-6: 같은 제목 세 번과 매번 다른 제목 세 번, 그리고 잘린 불릿 */
function titleRow(x,y,s,run,hot,p){const cut_=s.indexOf(' ('),head=s.slice(0,cut_),tail=s.slice(cut_+1);paper(x,y,840,118);text(run+'회',x+28,y+60,28,C.mute,{w:700});text(head,x+100,y+38,27,C.ink,{w:700});if(hot)fade(p,()=>box(x+92,y+58,width(tail,25,mono())+16,44,8,C.amberT));text(tail,x+100,y+81,25,hot&&p>.5?C.amber:C.ink,mono({w:hot?700:500}))}
const CUT_FULL=BULLETS.find(s=>s.startsWith(DATA.cut)),CUT_REST=CUT_FULL.slice(DATA.cut.length);
BODY['1-6']=(t,b)=>{[['0.0',100,b[0]],['1.0',980,b[1]]].forEach(([k,x,at],c)=>{rise(t,at-.2,()=>{text('--temperature '+k,x+4,222,34,C.brand,mono(bold()));text(c?'표기 3가지':'제목 3회 동일',x+836,222,32,c?C.amber:C.brand,{w:700,a:'right'})});DATA.exp[k].forEach((r,i)=>rise(t,at+.1+i*.35,()=>titleRow(x,258+i*134,r.title,i+1,c,seg(t,at+1.6,at+2))))});
 rise(t,b[2]-.2,()=>{paper(100,682,1720,242);text('--max-tokens 60',134,734,34,C.brand,mono(bold()));text('1회 요청, 재생성 없음',1786,734,30,C.mute,{w:600,a:'right'});const size=30,x=134+width(DATA.cut,size,{w:600}),p=seg(t,b[2]+1,b[2]+1.4);text(DATA.cut,134,802,size,C.ink,{w:600});fade(1-p*.72,()=>text(CUT_REST,x,802,size,p>.5?C.red:C.ink,{w:600}));if(p>0)line(x+3,802-36*p,x+3,802+36*p,C.red,5);fade(p,()=>note('기본 상한 512로 실행했을 때의 뒷부분',x+width(CUT_REST,size,{w:600})+28,802,23));
   rise(t,b[2]+1.6,()=>text(DATA.log['tokens-commit'].find(s=>s.startsWith('[WARN]')),134,876,27,C.amber,mono(bold())))})};
HITS['1-6']=[...[0,1,2].map(i=>[0,.2+i*.35,'pop',1]),...[0,1,2].map(i=>[1,.2+i*.35,'pop',i*2]),[2,1,'drop'],[2,1.7,'warn',0,.6]];

/* 1-7: 제목 길이를 자로 재고, 넘은 만큼 본문으로 옮긴다 */
const RX=100,RU=20.6,{soft:SOFT,hard:HARD}=DATA.limit,OVER=DATA.over.before.length,KEEP=DATA.over.after.length;
BODY['1-7']=(t,b)=>{const n=TITLE.length*seg(t,b[0],b[0]+1.2,out);rise(t,b[0]-.3,()=>{text(TITLE,RX,214,34,C.ink,{w:700});box(RX,262,HARD*RU,54,14,C.white,C.line);box(RX,262,n*RU,54,14,C.brand);if(n>8)text(Math.round(n)+'자',RX+n*RU-20,290,34,C.white,{w:800,a:'right'})});
 [[SOFT,'권장 '+SOFT+'자',C.mute],[HARD,'최대 '+HARD+'자',C.red]].forEach(([k,s,c],i)=>fade(seg(t,b[0]+1.8+i*.9,b[0]+2.2+i*.9),()=>{line(RX+k*RU,250,RX+k*RU,340,c,4,[9,6]);text(s,RX+k*RU,366,29,c,{w:700,a:'center'})}));
 [['type: 설명','feat(search)'],['끝 마침표','없음'],['본문 불릿',BULLETS.length+'개'],['PR 섹션','3개 모두']].forEach(([a,c],i)=>rise(t,b[1]+i*.45,()=>{const x=100+i*440;paper(x,424,400,138);tickDot(x+56,493,26,seg(t,b[1]+.2+i*.45,b[1]+.6+i*.45,linear));text(a,x+100,472,29,C.mute,{w:600});text(c,x+100,518,32,C.ink,{w:800})}));
 rise(t,b[2]-.2,()=>{paper(100,616,1720,308);note('준비한 응답',134,664);const m=seg(t,b[2]+2.2,b[2]+3),hot=m<.5,x=134,u=19.6;text(OVER+'자 제목',360,665,32,C.red,{w:700});fade(m,()=>{arrow(530,665,590,665,C.mute,4,12);text(KEEP+'자 제목',612,665,32,C.brand,{w:700})});
   box(x,708,KEEP*u,58,12,C.brand);const w=(OVER-KEEP)*u,mx=lerp(x+KEEP*u+4,x,m),my=lerp(708,830,m);box(mx,my,w+m*200,58,12,hot?C.red:C.tint,hot?null:C.brand);line(x+HARD*u+2,694,x+HARD*u+2,782,C.red,4,[9,6]);
   fade(m,()=>{text(DATA.over.moved,mx+22,my+30,28,C.ink,{w:700});text('자르고 남은 말은 본문 첫 불릿이 됩니다.',580,860,30,C.ink,{w:600})})})};
HITS['1-7']=[[0,0,'move',0,.6],[0,1.9,'blip',0],[0,2.8,'blip',3],...[0,1,2,3].map(i=>[1,.3+i*.45,'blip',i+1]),[2,0,'pop',0],[2,2.3,'move'],[2,3,'ok']];
