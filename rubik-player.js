/* RUBIK LAB V2 – canvas 3D, responsive playback and Vietnamese coach.
   Original implementation, inspired by Rubik's Rubrics' interactive workflow. */
(function(){
'use strict';
const C=RubikCore, $=id=>document.getElementById(id);
const palette={U:'#fafafa',R:'#ff8729',F:'#1888e9',D:'#ffe64d',L:'#e83d4d',B:'#26ad71','?':'#a3b1bf'};
const faceNames={U:'trên',R:'phải',F:'trước',D:'dưới',L:'trái',B:'sau'};
const colorNames={U:'trắng',R:'cam',F:'xanh dương',D:'vàng',L:'đỏ',B:'xanh lá'};
const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,k)=>a.map(x=>x*k);
let canvas,ctx,resizeObserver,source=C.SOLVED,colors={...palette},names={...colorNames},states=[C.SOLVED],moves=[],stages=[],groups=[],pos=0,anim=null,playing=false,raf=0;
let yaw=.60,pitch=.43,zoom=1,drag=null,mode='preview';
const polys=[];
// All 27 cubies (including black interior surfaces) create a real rotating layer.
for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
 const p=[x,y,z];for(const n of C.normals){
  const i=C.stickers.findIndex(s=>s.p.every((v,k)=>v===p[k])&&s.n.every((v,k)=>v===n[k]));
  const u=n[1]===0?[0,1,0]:[1,0,0],v=C.cross(n,u);
  const quad=(dist,half)=>{const center=add(p,mul(n,dist));return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>add(add(center,mul(u,a*half)),mul(v,b*half)));};
  polys.push({p,n,verts:quad(.478,.477),index:-1});
  if(i>=0)polys.push({p,n,verts:quad(.487,.405),index:i});
 }
}
function view(v){const cy=Math.cos(yaw),sy=Math.sin(yaw),cx=Math.cos(pitch),sx=Math.sin(pitch);const x=cy*v[0]-sy*v[2],z=sy*v[0]+cy*v[2];return [x,cx*v[1]-sx*z,sx*v[1]+cx*z];}
function draw(){
 if(!canvas||!ctx||canvas.clientWidth===0)return;
 const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio||1,2);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
 ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
 const sc=Math.min(w,h)*.193*zoom,cx=w/2,cy=h*.50;
 const state=states[pos]||source;
 const n=anim?C.axis(anim.move):null,t=anim?C.angle(anim.move)*anim.progress:0;
 const items=[];
 for(const p of polys){
  const turn=n&&C.dot(p.p,n)===1,transform=v=>view(turn?C.rotate(v,n,t):v);
  const nv=transform(p.n);if(nv[2]<=.001)continue;
  const vs=p.verts.map(transform),depth=vs.reduce((a,v)=>a+v[2],0)/4;
  items.push({vs,depth,color:p.index<0?'#202b36':colors[state[p.index]]||palette['?'],light:.76+.24*Math.max(0,nv[1])});
 }
 items.sort((a,b)=>a.depth-b.depth);
 for(const item of items){ctx.beginPath();item.vs.forEach((v,i)=>{const x=cx+v[0]*sc,y=cy-v[1]*sc;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();ctx.fillStyle=item.color;ctx.fill();ctx.fillStyle=`rgba(0,0,0,${1-item.light})`;ctx.fill();ctx.lineWidth=.65;ctx.strokeStyle='rgba(12,20,32,.25)';ctx.stroke();}
}
function description(m){if(!m)return '';const f=m[0],dir=m.endsWith('2')?'180°':m.endsWith("'")?'90° ngược chiều kim đồng hồ':'90° theo chiều kim đồng hồ';return `Xoay mặt ${faceNames[f]} (${names[f]}) ${dir}, nhìn thẳng vào mặt đó.`;}
function update(){
 if(!canvas)return;
 const len=moves.length, m=moves[pos];
 $('v2Progress').textContent=`${pos} / ${len} bước`;
 $('v2Timeline').max=len||0;$('v2Timeline').value=pos;$('v2Timeline').disabled=!len;
 $('v2Prev').disabled=!pos||!!anim;$('v2Next').disabled=pos>=len||!!anim;
 $('v2Start').disabled=!pos||!!anim;$('v2End').disabled=pos>=len||!!anim;
 $('v2Play').disabled=!len||pos>=len&&!playing;$('v2Play').textContent=playing?'⏸ Tạm dừng':'▶ Phát';
 $('v2Move').textContent=m|| (mode==='preview'?'—':pos===len?'✓':'—');
 $('v2Instruction').textContent=m?description(m):mode==='preview'?'Mô phỏng cập nhật theo màu đã nhập. Chọn “Giải nhanh” hoặc “Học giải”.':`Hoàn thành ${len} bước. Đối chiếu với Rubik thật.`;
 $('v2Moves').replaceChildren();
 const range=mode==='learn'&&stages.length?stages.find(s=>pos<s.end&&pos>=s.start)||stages[stages.length-1]:{start:0,end:len};
 for(let i=range.start;i<range.end;i++){const b=document.createElement('button');b.type='button';b.className='move-chip'+(i===pos?' current':i<pos?' complete':'');b.textContent=moves[i];b.title=`Đến trước bước ${i+1}`;b.onclick=()=>seek(i);$('v2Moves').append(b);}
 $('v2StagePanel').hidden=mode!=='learn';
 if(mode==='learn'&&range){$('v2Stage').value=String(stages.indexOf(range));$('v2StageDesc').textContent=range.desc+(range.start===range.end?' (Đã hoàn thành sẵn)':'');const g=groups.find(g=>pos>=g.start&&pos<g.end);$('v2Algorithm').textContent=g?`${g.name}: ${g.moves.join(' ')}`:pos===len?'Tất cả giai đoạn đã hoàn thành.':'Chọn một giai đoạn hoặc tiếp tục.';}
 draw();
}
function halt(){playing=false;anim=null;if(raf)cancelAnimationFrame(raf);raf=0;}
function seek(n){halt();pos=Math.max(0,Math.min(moves.length,Math.round(n)||0));update();}
function transition(target){
 if(anim||target<0||target>moves.length||target===pos)return;
 const forward=target>pos,move=forward?moves[pos]:C.inverse(moves[pos-1]);
 const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:Math.round(470/Number($('v2Speed').value));
 if(!duration){pos=target;update();if(playing&&pos<moves.length)raf=requestAnimationFrame(()=>transition(pos+1));else{playing=false;update();}return;}
 const start=performance.now();anim={move,progress:0};update();
 function frame(now){if(!anim)return;const t=Math.min(1,(now-start)/duration);anim.progress=t*t*(3-2*t);draw();if(t<1){raf=requestAnimationFrame(frame);return;}anim=null;pos=target;raf=0;if(playing&&pos>=moves.length)playing=false;update();if(playing)raf=requestAnimationFrame(()=>transition(pos+1));}
 raf=requestAnimationFrame(frame);
}
function setPreview(s,custom,customNames){halt();source=s;colors={...palette,...custom};names={...colorNames,...customNames};states=[s];moves=[];stages=[];groups=[];pos=0;mode='preview';update();}
function load(s,seq,lesson=null,custom,customNames){
 const list=C.tokens(seq);if(C.apply(s,list)!==C.SOLVED)throw Error('Lời giải không khớp trạng thái đã nhập.');
 halt();source=s;colors={...palette,...custom};names={...colorNames,...customNames};moves=list;states=[s];for(const m of moves)states.push(C.apply(states[states.length-1],m));pos=0;mode=lesson?'learn':'quick';stages=[];groups=[];
 $('v2Stage').replaceChildren();let offset=0;
 if(lesson)lesson.stages.forEach((st,i)=>{const start=offset;let j=start;st.groups.forEach(g=>{groups.push({...g,start:j,end:j+g.moves.length});j+=g.moves.length;});offset+=st.moves.length;stages.push({...st,start,end:offset});const op=document.createElement('option');op.value=i;op.textContent=`${st.name} (${st.moves.length})`;$('v2Stage').append(op);});
 update();
}
function init(){
 canvas=$('v2Canvas');ctx=canvas.getContext('2d');resizeObserver=new ResizeObserver(draw);resizeObserver.observe(canvas);
 $('v2Timeline').oninput=e=>seek(+e.target.value);$('v2Prev').onclick=()=>{playing=false;transition(pos-1);};$('v2Next').onclick=()=>{playing=false;transition(pos+1);};$('v2Start').onclick=()=>seek(0);$('v2End').onclick=()=>seek(moves.length);
 $('v2Play').onclick=()=>{if(playing){playing=false;update();return;}if(pos<moves.length){playing=true;update();if(!anim)transition(pos+1);}};
 $('v2Stage').onchange=()=>{const i=+$('v2Stage').value;seek(stages[i].start);$('v2Stage').value=String(i);$('v2StageDesc').textContent=stages[i].desc+(stages[i].start===stages[i].end?' (Đã hoàn thành sẵn)':'');};
 $('v2Speed').oninput=e=>$('v2SpeedVal').textContent=`${Number(e.target.value).toFixed(1)}×`;
 $('v2ViewReset').onclick=()=>{yaw=.60;pitch=.43;zoom=1;draw();};$('v2ZoomIn').onclick=()=>{zoom=Math.min(1.45,zoom+.12);draw();};$('v2ZoomOut').onclick=()=>{zoom=Math.max(.65,zoom-.12);draw();};
 canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);};canvas.onpointermove=e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch=Math.max(-1.45,Math.min(1.45,pitch+(e.clientY-drag[1])*.009));drag=[e.clientX,e.clientY];draw();};canvas.onpointerup=canvas.onpointercancel=()=>{drag=null;};canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.65,Math.min(1.45,zoom-e.deltaY*.001));draw();},{passive:false});
 update();
}
window.RubikPlayer={init,setPreview,load,draw,seek,getState:()=>({state:states[pos],pos,moves:moves.slice(),mode,playing})};
})();
