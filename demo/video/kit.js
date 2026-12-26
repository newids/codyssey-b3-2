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
