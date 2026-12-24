/* ---------- 연출 모음 ----------
 * video-shotcraft(https://github.com/Vincentwei1021/video-shotcraft, Apache-2.0)의 레시피 문서를 참고해
 * 이 영상의 캔버스와 실제 실행 기록에 맞게 새로 구현했다. 구역 제목의 괄호가 참고한 레시피 이름이다.
 * 레시피의 시간 단위는 30fps 프레임이므로 F 를 곱해 초로 바꾼다. */
const linear=x=>x;
/** 너비를 넘으면 말줄임표로 줄인다 */
function clip(s,w,size,o={}){if(width(s,size,o)<=w)return s;let n=s.length;while(n&&width(s.slice(0,n)+'…',size,o)>w)n--;return s.slice(0,n)+'…'}
/** 너비에 맞춰 줄을 나눈다. 한 단어가 너무 길면 글자 단위로 자른다. */
function wrap(s,w,size,o={}){return s.split(' ').reduce((rows,word)=>{const last=rows[rows.length-1],joined=last?last+' '+word:word;if(width(joined,size,o)<=w)return[...rows.slice(0,-1),joined];
 let rest=word;const add=[];while(width(rest,size,o)>w){let n=rest.length;while(width(rest.slice(0,n),size,o)>w)n--;add.push(rest.slice(0,n));rest=rest.slice(n)}return[...rows.filter((r,i)=>r||i<rows.length-1),...add,rest]},[''])}
/** 종이처럼 떠 있는 카드 */
function card(x,y,w,h,r,fill,{blur=30,alpha=.16,dy=12,stroke=C.line}={}){ctx.save();ctx.shadowColor='rgba(6,48,34,'+alpha+')';ctx.shadowBlur=blur;ctx.shadowOffsetY=dy;box(x,y,w,h,r,fill);ctx.restore();if(stroke)box(x,y,w,h,r,null,stroke)}
function badge(s,x,y,size,fill,color,o={}){const w=width(s,size,{w:700,...o})+size*1.3;box(x,y-size,w,size*2,size*.45,fill);text(s,x+w/2,y+1,size,color,{w:700,a:'center',...o});return w}
/** 자리마다 숫자 띠를 굴려 from 에서 to 로 넘긴다 */
function digitRoll(from,to,p,x,y,size,color,n){const wd=width('0',size,{mono:1,w:700}),lh=size*1.1;ctx.save();ctx.beginPath();ctx.rect(x-4,y-lh/2,wd*n+8,lh);ctx.clip();
 for(let d=0;d<n;d++){const u=10**(n-1-d),a=Math.floor(from/u)%10,step=(Math.floor(to/u)%10-a+10)%10,pos=a+step*p,i=Math.floor(pos);
  for(const j of[i,i+1])fade(to<u&&u>1?.18:1,()=>text(String(j%10),x+d*wd,y+(j-pos)*lh,size,color,{mono:1,w:700}))}ctx.restore()}

/* ---------- 소개: 썼다 지우고 고쳐 쓰는 제목 (typewriter-moves) ---------- */
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
/** 한글을 자판으로 치는 순서(초성, 중성, 종성)대로 만든 중간 모습들 */
function keystrokes(s){return[...s].reduce(({head,all},ch)=>{const c=ch.charCodeAt(0)-0xac00,jong=c%28,forms=c<0||c>11171?[ch]:[CHO[Math.floor(c/588)],String.fromCharCode(0xac00+c-jong),...(jong?[ch]:[])];return{head:head+ch,all:[...all,...forms.map(f=>head+f)]}},{head:'',all:['']}).all}
const VAGUE='fix: 수정',CLEAR=DATA.commit[0].split(' (')[0],DRAFT=keystrokes(VAGUE),FINAL=keystrokes(CLEAR);
// 망설임 없이 치고, 멈춰서 깜박이고, 지운 뒤 더 빠르게 고쳐 쓴다
const TYPE=(()=>{const a=4.3,b=a+DRAFT.length*2*F,c=b+34*F,d=c+VAGUE.length*2.4*F,e=d+FINAL.length*1.5*F;return{a,b,c,d,e}})();
function headline(t){if(t<TYPE.b)return DRAFT[Math.floor(clamp((t-TYPE.a)/(TYPE.b-TYPE.a))*(DRAFT.length-1))];if(t<TYPE.c)return VAGUE;
 if(t<TYPE.d)return VAGUE.slice(0,VAGUE.length-Math.floor((t-TYPE.c)/(TYPE.d-TYPE.c)*VAGUE.length));return FINAL[Math.floor(clamp((t-TYPE.d)/(TYPE.e-TYPE.d))*(FINAL.length-1))]}
function drawHeadline(t){const s=headline(t),size=84,blink=x=>Math.floor((t-x)/(4*F))%2===0,busy=t<TYPE.b||(t>=TYPE.c&&t<TYPE.e);
 fade(seg(t,3.7,4.1)*(1-seg(t,TYPE.c,TYPE.c+.25)),()=>text('파일 '+DATA.files.length+'개를 고치고 남긴 말',104,420,50,C.pale,{w:500}));
 fade(seg(t,TYPE.d,TYPE.d+.35),()=>text('AI가 변경 내용을 읽고 쓴 초안',104,420,50,C.pale,{w:500}));
 text(s,100,550,size,C.white,{w:800});if(busy||(t<TYPE.c?blink(TYPE.b):t<TYPE.e+16*F&&blink(TYPE.e)))box(112+width(s,size,{w:800}),506,9,84,3,C.white)}

/* ---------- 1단계: 유리 입력창에 명령을 친다 (glass-pill-dictation-typing) ---------- */
const PILL={x:960,y:350,pop:.7,done:3.1,size:40};
/** 쓰기 시작하면 입력창의 빛이 글자에 자리를 내주며 꺼진다. 타자 속도는 일정하다. */
function drawPill(t,line_){const p=seg(t,PILL.pop,PILL.pop+20*F,snappy),glow=1-seg(t,PILL.pop+10*F,PILL.done-.1),w=1240,h=132,k=lerp(1.25,1,p);
 fade(seg(t,PILL.pop,PILL.pop+2*F,linear),()=>{ctx.save();ctx.translate(PILL.x,PILL.y);ctx.scale(k,k);
  const sun=ctx.createRadialGradient(330,0,0,330,0,440);sun.addColorStop(0,'rgba(58,190,130,'+.55*glow+')');sun.addColorStop(1,'rgba(58,190,130,0)');ctx.save();ctx.scale(1,.42);ctx.fillStyle=sun;ctx.fillRect(-140,-450,940,900);ctx.restore();
  card(-w/2,-h/2,w,h,66,'#f9fcfa',{blur:50,alpha:.2,dy:20,stroke:null});
  const g=ctx.createLinearGradient(-w/2,0,w/2,0);[[0,0],[.38,.12],[.78,.5],[1,.92]].forEach(([x,a])=>g.addColorStop(x,'rgba(24,150,98,'+a*glow+')'));
  box(-w/2,-h/2,w,h,66,g);box(-w/2,-h/2,w,h,66,null,mix(C.line,C.white,glow),2.5);
  const n=Math.floor(line_.length*clamp((t-PILL.pop-.3)/(PILL.done-PILL.pop-.4))+1e-6),x=-w/2+62;text(line_.slice(0,n),x,2,PILL.size,C.ink,{mono:1,w:500});
  if(n<line_.length)box(x+width(line_.slice(0,n),PILL.size,{mono:1})+5,-28,5,56,2,C.brand);
  const bx=w/2-66,tone=mix(C.mute,C.white,glow);ctx.beginPath();ctx.arc(bx,0,46,0,7);ctx.fillStyle='rgba(10,107,75,'+glow+')';ctx.fill();ctx.strokeStyle=mix(C.line,C.brand,glow);ctx.lineWidth=2.5;ctx.stroke();
  line(bx+16,-17,bx+16,8,tone,5);arrow(bx+18,8,bx-20,8,tone,5,13);ctx.restore()})}

/* ---------- 3단계: 책상 위의 파일이 한 장씩 떠올랐다 내려앉는다 (element-body-moves) ---------- */
const DESK=105;
const PAPERS=[{name:'budget_app/models.py',x:120,w:440,before:DATA.models,after:DATA.models},{name:'budget_app/sync.py',x:590,w:700,before:DATA.secret,after:DATA.masked,up:1.8,down:5.6,turn:i=>2.7+i*.75},{name:'.env',x:1320,w:480,before:DATA.env,after:null,up:6.4,down:8.9,turn:()=>7.4}];
const paperZ=(p,t)=>p.up==null?0:Math.min(seg(t,p.up,p.up+.55,out),1-fall(clamp((t-p.down)/.45)))*DESK;
/** 가려질 값만 색을 깐다. 앞뒤가 같은 부분은 그대로 둔다. */
function secretLine(a,b,x,y,p){let i=0;while(i<a.length&&a[i]===b[i])i++;const w=ch=>width(ch,27,{mono:1}),x0=x+w(a.slice(0,i));text(a.slice(0,i),x,y,27,C.ink,{mono:1});
 fade(1-seg(p,0,.5),()=>{box(x0-4,y-20,w(a.slice(i))+8,40,6,C.redT);text(a.slice(i),x0,y,27,C.red,{mono:1})});fade(seg(p,.4,1),()=>{box(x0-4,y-20,w(b.slice(i))+8,40,6,C.tint);text(b.slice(i),x0,y,27,C.ink,{mono:1})})}
function paperFace(p,t){const y=340,h=400,gone=p.after?0:seg(t,p.turn(),p.turn()+.6),hot=paperZ(p,t)>2;
 box(p.x,y,p.w,h,18,gone>.5?C.bg:C.white,hot?C.brand:C.line,hot?4:2,gone>.5?[12,9]:null);text(p.name,p.x+28,y+46,28,C.ink,{mono:1,w:700});line(p.x+28,y+80,p.x+p.w-28,y+80,C.line,2);
 p.before.forEach((s,i)=>{const ly=y+140+i*82;if(!p.after)return fade(1-seg(t,p.turn()+i*.15,p.turn()+.4+i*.15),()=>{const v=s.indexOf('=')+1;text(s.slice(0,v),p.x+28,ly,24,C.ink,{mono:1});const vx=p.x+28+width(s.slice(0,v),24,{mono:1});box(vx-3,ly-19,width(s.slice(v),24,{mono:1})+6,38,6,C.redT);text(s.slice(v),vx,ly,24,C.red,{mono:1})});
  if(p.turn)secretLine(s,p.after[i],p.x+28,ly,seg(t,p.turn(i),p.turn(i)+.5,linear));else text(s.trim(),p.x+28,ly,21,C.ink,{mono:1})});
 if(gone)fade(seg(t,p.turn()+.4,p.turn()+.8),()=>text('이름만 보냄',p.x+p.w/2,y+230,36,C.brand,{w:700,a:'center'}))}
function drawDesk(t){view({px:960,py:540,sx:960,sy:525,rx:lerp(32,24,seg(t,0,12,linear)),d:2000,s:.98},()=>{
  fade(seg(t,.1,.6),()=>{shadow(outline(70,290,1780,500,34),30,.12);box(70,290,1780,500,34,'#dcebe2',C.line)});
  const rise=PAPERS.map((p,i)=>({p,z:Math.max(paperZ(p,t),(1-fall(clamp((t-.4-i*.15)/.5)))*DESK*1.2),a:seg(t,.4+i*.15,.7+i*.15)}));
  rise.forEach(({p,z,a})=>fade(a,()=>ground(p.x,340,p.w,400,18,z,DESK)));[...rise].sort((a,b)=>a.z-b.z).forEach(({p,z,a})=>raise(z,()=>fade(a,()=>paperFace(p,t))))});
 fade(seg(t,9.5,10),()=>{const w=badge(DATA.hits+'개 값 가림',620,880,34,C.brand,C.white);badge(DATA.omitted.length+'개 파일은 이름만',620+w+24,880,34,C.white,C.brand)})}

/* ---------- 4단계: 프롬프트 위를 낮게 날며 훑는다 (graze-face-tour) ---------- */
const SHEET=(()=>{const rows=DATA.rules.reduce((list,[name,lines])=>{const y=list.length?list[list.length-1].y+list[list.length-1].h+16:0;return[...list,{x:0,y,w:900,h:68+lines.length*32,name:'['+name+']',lines}]},[]),bottom=rows[rows.length-1].y+rows[rows.length-1].h;
 const u=DATA.user,cutAt=s=>u.indexOf(s),part=(a,b)=>u.slice(cutAt(a)+1,b?cutAt(b):undefined),ctxH=68+3*32,fileH=68+6*32,diffY=ctxH+fileH+32,n=Math.floor((bottom-diffY-68)/32);
 return{bottom,blocks:[...rows.map((r,i)=>({...r,land:1.2+i*.62})),{x:960,y:0,w:900,h:ctxH,name:'<context>',lines:part('<context>','</context>'),land:5.4},{x:960,y:ctxH+16,w:900,h:fileH,name:'<files>',lines:part('<files>','</files>'),land:6.1},{x:960,y:diffY,w:900,h:bottom-diffY,name:'<diff>',lines:part('<diff>').filter(s=>!/^(index|---|\+\+\+)/.test(s)).slice(0,n),land:6.9,diff:1}]}})();
const SHEET_H=70;
const PATH=[[0,{px:300,py:90,rx:58,rz:-22,s:2}],[3,{px:470,py:420,rx:55,rz:-14,s:1.9}],[5,{px:760,py:640,rx:54,rz:8,s:1.75}],[7.8,{px:1330,py:560,rx:51,rz:16,s:1.75}],[10.4,{px:930,py:SHEET.bottom/2,rx:14,rz:0,s:.7}],[13.4,{px:930,py:SHEET.bottom/2,rx:9,rz:0,s:.71}]];
/** 지점마다 멈추지 않도록 이웃한 지점의 기울기를 이어서 지난다 */
function flight(t){const n=PATH.length-1,i=Math.max(0,PATH.findIndex((k,j)=>j+1===n||t<PATH[j+1][0])),k=j=>PATH[Math.max(0,Math.min(n,j))];
 const h=k(i+1)[0]-k(i)[0],u=clamp((t-k(i)[0])/h),u2=u*u,u3=u2*u,slope=(j,f)=>j===0||j===n?0:(k(j+1)[1][f]-k(j-1)[1][f])/(k(j+1)[0]-k(j-1)[0]);
 return Object.fromEntries(Object.keys(PATH[0][1]).map(f=>[f,(2*u3-3*u2+1)*k(i)[1][f]+(u3-2*u2+u)*h*slope(i,f)+(3*u2-2*u3)*k(i+1)[1][f]+(u3-u2)*h*slope(i+1,f)]))}
function sheetBlock(b){box(b.x,b.y,b.w,b.h,14,C.white,C.line);text(b.name,b.x+24,b.y+34,25,C.brand,{w:800});
 b.lines.forEach((s,i)=>{const y=b.y+70+i*32,add=b.diff&&s[0]==='+',del=b.diff&&s[0]==='-';if(add||del)box(b.x+14,y-16,b.w-28,32,4,add?C.tint:C.redT);text(clip(s,b.w-48,20,{mono:b.x>0}),b.x+24,y,20,del?C.red:C.ink,{mono:b.x>0})})}
function drawTour(t){ctx.fillStyle=C.deep;ctx.fillRect(0,0,W,H);
 view({...flight(t),sx:960,sy:lerp(580,545,seg(t,8,10.4)),d:1500},()=>{const P=60;shadow(outline(-P,-P,1860+P*2,SHEET.bottom+P*2,30),40,.5);box(-P,-P,1860+P*2,SHEET.bottom+P*2,30,C.bg);
  SHEET.blocks.forEach(b=>box(b.x,b.y,b.w,b.h,14,null,C.line,2,[10,8]));
  const air=SHEET.blocks.map(b=>({b,z:(1-fall(clamp((t-b.land+1.05)/1.05)))*SHEET_H,a:seg(t,b.land-1.05,b.land-.7)}));
  air.forEach(({b,z,a})=>{if(z>.5)fade(a,()=>ground(b.x,b.y,b.w,b.h,14,z,SHEET_H))});air.forEach(({b,z,a})=>raise(z,()=>fade(a,()=>sheetBlock(b))))});
 farBlur(480,8*(1-seg(t,8.6,10.2)));
 [[0,230,.96,0],[840,1080,0,.96]].forEach(([a,b,p,q])=>{const g=ctx.createLinearGradient(0,a,0,b);g.addColorStop(p?.35:0,'rgba(7,64,46,'+p+')');g.addColorStop(p?1:.55,'rgba(7,64,46,'+q+')');ctx.fillStyle=g;ctx.fillRect(0,a,W,b-a)})}

/* ---------- 6단계: 모듈 목록이 뒤집혀 하나의 도구가 되고 바깥과 이어진다 (integration-hub-map) ---------- */
const FLIP=1.7,FLIP_LEN=35*F,JOIN=FLIP+FLIP_LEN+.12,PIPE=JOIN+10*F;
const HUB={x:960,y:560,w:560,h:380};
const MODULES=['git_collector.py','sanitizer.py','prompts.py','providers.py','validators.py'];
const SPOTS=[[300,330,'git','바뀐 파일과 diff'],[300,560,'환경변수','API 키는 여기에만'],[300,790,'.ai-gitgen.json','팀 컨벤션 설정'],[1620,330,'OpenAI 호환','--provider openai'],[1620,560,'Claude','--provider claude'],[1620,790,'Gemini','--provider gemini']];
const cloud=(x,y,c)=>{line(x-20,y-10,x+20,y-10,c,5);line(x-20,y+10,x+20,y+10,c,5);box(x-6,y-17,14,14,7,c);box(x-16,y+3,14,14,7,c)};
const GLYPH=[(x,y,c)=>{line(x-12,y-16,x-12,y+16,c,4);line(x+12,y-8,x-12,y+8,c,4);[[-12,-18],[-12,18],[12,-10]].forEach(([a,b])=>box(x+a-7,y+b-7,14,14,7,c))},(x,y,c)=>{box(x-22,y-10,20,20,10,null,c,5);line(x-2,y,x+22,y,c,5);line(x+18,y,x+18,y+11,c,5);line(x+8,y,x+8,y+9,c,5)},(x,y,c)=>{for(let i=0;i<3;i++)box(x-22,y-20+i*16,i===1?28:44,9,4,c)},cloud,cloud,cloud];
const PIPES=SPOTS.map(([x,y])=>{const d=x<HUB.x?1:-1,a=[x+d*210,y],b=[HUB.x-d*HUB.w/2,HUB.y+(y-HUB.y)*.45];return curve(a,[a[0]+d*90,a[1]],[b[0]-d*90,b[1]],b)});
function hubFront(){const x=HUB.x-HUB.w/2,y=HUB.y-HUB.h/2;box(x,y,HUB.w,HUB.h,26,C.white,C.line,3);text('만든 모듈',x+44,y+56,34,C.ink,{w:800});text('핵심 5개',x+HUB.w-44,y+56,30,C.brand,{w:700,a:'right'});
 MODULES.forEach((f,i)=>{const my=y+122+i*50;box(x+44,my-13,26,26,13,C.tint);box(x+51,my-6,12,12,6,C.brand);text(f,x+92,my+1,28,C.ink,{mono:1})})}
function hubBack(t){box(HUB.x-HUB.w/2,HUB.y-HUB.h/2,HUB.w,HUB.h,26,C.brand);text('ai-gitgen',HUB.x,HUB.y-52,82,C.white,{w:800,a:'center'});text('Python 표준 라이브러리만 사용',HUB.x,HUB.y+34,31,C.pale,{a:'center'});
 fade(seg(t,PIPE+.4,PIPE+.8),()=>{const s='한 번 실행에 호출 최대 2회',w=width(s,28,{w:700})+48;box(HUB.x-w/2,HUB.y+88,w,58,12,C.white);text(s,HUB.x,HUB.y+118,28,C.brand,{w:700,a:'center'})})}
function drawHub(t){const windup=-7*pulse(t,FLIP-.45,FLIP-.12,FLIP+.05),ry=seg(t,FLIP,FLIP+FLIP_LEN,p=>1-Math.pow(1-p,3))*180+windup;
 PIPES.forEach(p=>{const grow=seg(t,PIPE,PIPE+9*F,out);strokePath(p,grow,C.tint,20);strokePath(p,grow,C.brand,8)});
 // 왼쪽은 안으로 들어오고, 오른쪽은 요청이 나갔다가 응답이 돌아온다
 const back=Math.sin((t-PIPE)*2.1)>0?-1:1;fade(seg(t,PIPE+.35,PIPE+.6),()=>PIPES.forEach((p,i)=>strokePath(p,1,C.white,5,[16,74],(i<3?-1:back)*(t*140+i*31))));
 const breath=1+.012*Math.sin((t-PIPE)*2.4)*seg(t,PIPE+.5,PIPE+1.2);
 view({px:HUB.x,py:HUB.y,sx:HUB.x,sy:HUB.y,ry:ry>90?ry-180:ry,d:1700,s:lerp(.94,1,seg(t,.2,.7,out))*breath},()=>fade(seg(t,.2,.6),()=>{shadow(outline(HUB.x-270,HUB.y-160,540,370,26),34,.24);if(ry>90)hubBack(t);else hubFront()}));
 // 카드가 옆면을 보이는 순간에만 짧게 빛난다
 const edge=FLIP+FLIP_LEN*(1-Math.cbrt(.5));fade(pulse(t,edge-F,edge+F,edge+4*F),()=>{const g=ctx.createRadialGradient(HUB.x,HUB.y,0,HUB.x,HUB.y,300);g.addColorStop(0,'rgba(120,230,180,.95)');g.addColorStop(1,'rgba(120,230,180,0)');ctx.save();ctx.translate(HUB.x,0);ctx.scale(.22,1);ctx.translate(-HUB.x,0);ctx.fillStyle=g;ctx.fillRect(HUB.x-320,HUB.y-320,640,640);ctx.restore()});
 const pop=clamp((t-JOIN)/(10*F)),k=pop<=0?0:1+2.2*Math.pow(pop-1,3)+1.2*Math.pow(pop-1,2);
 if(k>0)SPOTS.forEach(([x,y,name,role],i)=>fade(seg(t,JOIN,JOIN+.1),()=>{ctx.save();ctx.translate(x,y);ctx.scale(k,k);card(-210,-66,420,132,22,C.white,{blur:26,dy:10});box(-188,-42,84,84,18,C.tint);GLYPH[i](-146,0,C.brand);text(name,-82,-18,30,C.ink,{w:700});text(role,-82,23,23,C.mute,{mono:i>2});ctx.restore()}))}

/* ---------- 8단계: 테스트 묶음이 한 장씩 쌓이며 더미를 누른다 (list-stack-press) ---------- */
const TOTAL=DATA.tests.reduce((a,b)=>a+b[1],0);
const GROUPS=DATA.tests.reduce((r,[name,count])=>[...r,{name,count,before:r.reduce((a,b)=>a+b.count,0)}],[]);
const CUE=i=>1.4+i*.46,FLY=22*F,LAST_CUE=CUE(GROUPS.length-1),ROW_H=78;
function drawTests(t){const press=GROUPS.reduce((s,g,i)=>s+(i&&t>CUE(i)?8*pulse(t,CUE(i),CUE(i)+4*F,CUE(i)+10*F):0),0),landed=GROUPS.filter((g,i)=>t>=CUE(i)).length;
 GROUPS.forEach((g,i)=>{const c=CUE(i),q=clamp((t-c+FLY)/FLY);if(q<=0)return;const p=out(q),z=1-p,y=214+i*ROW_H+z*640+(t>=c+.01||i<landed-1?press:0),k=1+.06*z,h=68;
  ctx.save();ctx.translate(660,y+h/2);ctx.rotate((i%2?1:-1)*2*z*Math.PI/180);ctx.scale(k,k);card(-560,-h/2,1120,h,14,C.white,{blur:lerp(8,60,z),alpha:lerp(.1,.26,z),dy:lerp(3,42,z)});
  text(g.name,-530,1,28,C.ink,{w:700});text(String(g.count),530,1,36,C.brand,{mono:1,w:700,a:'right'});
  // 카드가 멈춘 뒤에 통과 표시가 따라온다
  const per=30,rows=Math.ceil(g.count/per);for(let j=0;j<g.count;j++){const on=seg(t,c+.1+j/g.count*.32,c+.2+j/g.count*.32,out);ctx.beginPath();ctx.arc(-240+(j%per)*22,(Math.floor(j/per)-(rows-1)/2)*24,6.5+on*(1-on)*8,0,7);ctx.fillStyle=mix(C.line,C.brand,on);ctx.fill()}
  const sweep=seg(t,LAST_CUE+.75,LAST_CUE+1.35,linear);if(sweep>0&&sweep<1){ctx.beginPath();ctx.roundRect(-560,-h/2,1120,h,14);ctx.clip();const x=lerp(-900,900,sweep)-i*28,s=ctx.createLinearGradient(x-150,0,x+150,40);s.addColorStop(0,'rgba(90,210,150,0)');s.addColorStop(.5,'rgba(90,210,150,.34)');s.addColorStop(1,'rgba(90,210,150,0)');ctx.fillStyle=s;ctx.fillRect(-560,-h/2,1120,h)}
  ctx.restore()});
 // 첫 카드보다 숫자판이 먼저 나와 시선을 모은다
 const a=seg(t,.45,.85,out),g=GROUPS[Math.max(0,landed-1)],roll=landed?seg(t,CUE(landed-1),CUE(landed-1)+9*F,out):0,done=landed===GROUPS.length&&roll===1;
 fade(a,()=>{ctx.save();ctx.translate(1540,520);ctx.scale(lerp(.9,1,a),lerp(.9,1,a));text('통과한 테스트',0,-120,34,C.mute,{a:'center'});const n=String(TOTAL).length,w=width('0',150,{mono:1,w:700})*n;digitRoll(landed?g.before:0,landed?g.before+g.count:0,roll,-w/2,0,150,done?C.brand:C.ink,n);text(done?'모두 통과':'전체 '+TOTAL+'개',0,122,34,done?C.brand:C.mute,{a:'center',w:700});ctx.restore()})}

/* ---------- 요약: 증거 화면이 한 칸씩 넘어가고 동사가 바뀐다 (word-relay-filmstrip) ---------- */
const VERBS=['모읍니다','가립니다','씁니다','다듬습니다'],NOTES=['git status와 git diff를 읽습니다.','비밀값은 보내기 전에 바꿉니다.','규칙과 diff로 초안을 받습니다.','길이와 형식은 코드가 확인합니다.'];
const CUT=[0,2.6,5.1,7.6],REEL={x:100,w:820,h:460,gap:90,cy:540};
const REELS=[()=>{text('바뀐 파일 '+DATA.files.length+'개',44,66,32,C.mute,{w:700});DATA.files.forEach((f,i)=>{const y=134+i*54;text(f.path,44,y,27,C.ink,{mono:1});box(500,y-9,f.add*13,18,5,C.brand);text('+'+f.add,776,y,26,C.ink,{mono:1,a:'right',w:700})})},
 ()=>{text('budget_app/sync.py',44,66,30,C.mute,{mono:1,w:700});DATA.masked.forEach((s,i)=>{const y=152+i*92,m=s.match(/\[.*?\]/),x=44+width(s.slice(0,m.index),30,{mono:1});box(x-6,y-28,width(m[0],30,{mono:1})+12,56,8,C.tint);text(s,44,y,30,C.ink,{mono:1})})},
 ()=>{text('AI가 쓴 초안',44,66,32,C.mute,{w:700});let y=134;DATA.commit.filter(Boolean).forEach((s,i)=>{wrap(s,732,i?25:28,{w:i?500:800}).forEach(r=>{text(r,44,y,i?25:28,C.ink,{w:i?500:800});y+=36});y+=i?6:12})},
 ()=>{[['제목 72자 이하',DATA.commit[0].length+'자'],['type: 설명 형식',DATA.commit[0].split(':')[0]],['끝에 마침표 없음','없음'],['본문에 불릿',DATA.commit.filter(s=>s.startsWith('- ')).length+'개']].forEach(([a,b],i)=>{const y=86+i*96;box(44,y-24,48,48,24,C.brand);check(68,y,12,1);text(a,116,y+1,32,C.ink,{w:700});text(b,776,y+1,30,C.brand,{mono:1,w:700,a:'right'})})}];
/** 글자가 가려진 칸 아래에서 하나씩 올라오고, 다음 말이 오기 전에 먼저 위로 빠진다 */
function relay(word,x,y,size,color,start,end,t){const h=size*1.3,leave=seg(t,end-8*F,end,p=>p*p);ctx.save();ctx.beginPath();ctx.rect(x-10,y-h/2,900,h);ctx.clip();
 [...word].forEach((ch,i)=>{const p=seg(t,start+i*1.6*F,start+(i*1.6+16)*F,out);if(p>0&&leave<1)text(ch,x+width(word.slice(0,i),size,{w:800}),y+(1-p)*h-leave*h,size,mix(color,C.mute,seg(t,end-14*F,end-6*F)),{w:800})});ctx.restore()}
function drawRelay(t){ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);const n=CUT.filter(c=>t>=c).length-1,pos=CUT.reduce((s,c,i)=>s+(i?seg(t,c-8*F,c+10*F):0),0);
 fade(seg(t,.05,.5),()=>REELS.forEach((draw,i)=>{const d=Math.min(1,Math.abs(i-pos));if(Math.abs(i-pos)>1.6)return;const k=1-.06*d;ctx.save();ctx.translate(REEL.x+REEL.w/2,REEL.cy+(i-pos)*(REEL.h+REEL.gap));ctx.scale(k,k);ctx.translate(-REEL.w/2,-REEL.h/2);
  card(0,0,REEL.w,REEL.h,26,C.white,{blur:50,alpha:.22*(1-d),dy:18});draw();fade(.68*d,()=>box(-3,-3,REEL.w+6,REEL.h+6,28,C.bg));ctx.restore()}));
 const start=n?CUT[n]+7*F:.7,end=CUT[n+1]??1e3,near=CUT.slice(1).reduce((m,c)=>t>=c-8*F&&t<c+26*F?(t<c?1-seg(t,c-8*F,c-2*F):seg(t,c+10*F,c+26*F)):m,seg(t,.6,1.1));
 line(REEL.x+REEL.w+10,REEL.cy,lerp(REEL.x+REEL.w+10,990,near),REEL.cy,C.brand,4);fade(seg(t,.3,.8),()=>text('ai-gitgen은',1030,REEL.cy-78,84,C.mute,{w:500}));
 relay(VERBS[n],1030,REEL.cy+62,126,C.brand,start,end,t);
 fade(seg(t,start,start+.3)*(1-seg(t,end-10*F,end-2*F)),()=>{text((n+1)+' / '+VERBS.length,1034,REEL.cy-190,30,C.brand,{mono:1,w:700});text(NOTES[n],1034,REEL.cy+196,36,C.ink)})}

/* ---------- 완성: 끝말이 세로로 굴러 답에 멈춘다 (vertical-word-roll-blur-cycle) ---------- */
const ROLLS=['커밋 제목','커밋 본문','PR 설명','첫 초안'],ROLL_AT=[1.5,2.55,3.6],ROLL_LEN=.62;
const settle=u=>{const b=u-1;return .7*(1-Math.pow(1-u,5))+.3*(1+2.7*b*b*b+1.7*b*b)};
/** 세로 방향으로만 흐린 글자. 여러 번 겹쳐 그리므로 모든 브라우저에서 같다. */
function blurY(s,x,y,size,color,alpha,b){const o={w:800};if(b<.4)return fade(alpha,()=>text(s,x,y,size,color,o));for(let i=-9;i<=9;i++)fade(alpha*.115*Math.exp(-i*i/40),()=>text(s,x,y+i*b*.24,size,color,o))}
function wordRoll(t,x,y,size){const row=size*1.32,at=q=>ROLL_AT.reduce((s,a)=>s+settle(clamp((q-a)/ROLL_LEN)),0),pos=at(t),speed=Math.abs(at(t+F)-at(t))*14;ctx.save();ctx.beginPath();ctx.rect(x-10,y-row*1.5,900,row*3);ctx.clip();
 ROLLS.forEach((w,i)=>{const d=Math.abs(i-pos);if(d>2)return;const last=i===ROLLS.length-1,rest=last?1:1-seg(t,ROLL_AT[2]+1.1,ROLL_AT[2]+1.7),a=(d<1?1-.65*d:Math.max(.08,.35-.27*(d-1)))*rest;blurY(w,x,y+(i-pos)*row,size,mix(C.pale,C.white,clamp(1-2.4*d)),a,(d<1?9*d:9+5*(d-1))+speed)});ctx.restore()}
