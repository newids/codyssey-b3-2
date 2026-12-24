/* ---------- 효과음 목록. 화면과 같은 상수에서 시각을 얻으므로 연출을 고쳐도 소리가 따라온다. ----------
 * index.html 은 소리를 내지 않는다. record_guide.py 가 film.cues 를 읽어 sound.py 로 소리를 만든다.
 * t: 영상 전체 기준 시각(초), kind: sound.py 의 효과음 이름, n: 음 높이 순서, g: 크기 배율 */
const CUES=(()=>{const list=SCENES.filter(s=>s.wipe).map(s=>({t:s.at,kind:'whoosh',n:0,g:1}));
 const on=(name,fn)=>{const s=SCENES.find(x=>x.name===name);fn((t,kind,n=0,g=1)=>list.push({t:s.at+t,kind,n,g}))};
 const typing=(add,a,dur,chars)=>{const n=Math.max(1,Math.min(chars,Math.round(dur/.075)));for(let i=0;i<n;i++)add(a+dur*i/n,'key',i)};
 on('소개',add=>{for(let i=0;i<12;i++)add(.5+i*.17,'blip',i%5,.45);typing(add,TYPE.a,TYPE.b-TYPE.a,DRAFT.length);add(TYPE.b+.15,'warn',0,.6);
  typing(add,TYPE.c,TYPE.d-TYPE.c,VAGUE.length);typing(add,TYPE.d,TYPE.e-TYPE.d,FINAL.length);add(TYPE.e+.1,'chime',2)});
 on('1단계',add=>{add(PILL.pop,'pop',0);typing(add,PILL.pop+.3,PILL.done-PILL.pop-.4,CMD.length);PARTS.forEach((p,i)=>add(3.5+i*.5,'pop',1+i));for(let i=0;i<4;i++)add(6.9+i*.18,'blip',i)});
 on('2단계',add=>DATA.files.forEach((f,i)=>{add(1+i*.22,'blip',i,.8);add(3.6+i*.25,'pop',i,.8)}));
 on('3단계',add=>{PAPERS.forEach((p,i)=>{add(.75+i*.15,'thud',i,.6);if(p.up!=null){add(p.up,'move',0);add(p.down+.4,'thud',i)}});
  DATA.secret.forEach((s,i)=>add(PAPERS[1].turn(i)+.2,'blip',4+i));add(PAPERS[2].turn()+.1,'drop');add(9.6,'chime',3,.7)});
 on('4단계',add=>SHEET.blocks.forEach((b,i)=>add(b.land,'thud',i,.9)));
 on('5단계',add=>{typing(add,.7,2,TITLE.length);add(3.1,'warn');add(5,'move');add(5.85,'ok');add(7,'pop',1);add(7.3,'pop',2);add(7.6,'error',0,.8);add(9,'move',0,.8);add(10.4,'move',1,.8);add(11.3,'chime',4,.8)});
 on('6단계',add=>{add(FLIP-.1,'whoosh',0,.8);SPOTS.forEach((s,i)=>add(JOIN+i*.03,'pop',i,.6));add(PIPE+.35,'shimmer')});
 on('7단계',add=>{DATA.log.forEach((s,i)=>add(LOG_AT(i),i===DATA.log.length-1?'ok':'blip',i%6,.8));add(7.4,'pop',2);add(10,'pop',4);add(10.7,'chime',3,.7)});
 on('8단계',add=>{GROUPS.forEach((g,i)=>{add(CUE(i),'thud',i,1.1);add(CUE(i)+.15,'blip',i,.8)});add(LAST_CUE+.75,'shimmer')});
 on('요약',add=>CUT.forEach((c,i)=>{if(i)add(c-.25,'whoosh',0,.6);add(c+.75,'pop',i*2)}));
 on('9단계',add=>{ROLL_AT.forEach((a,i)=>add(a,'move',i,.8));add(ROLL_AT[2]+ROLL_LEN*.8,'shimmer');for(let i=0;i<3;i++)add(5.1+i*.25,'blip',i,.6)});
 return list.sort((a,b)=>a.t-b.t)})();
