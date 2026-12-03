/* RUBIK LAB V2: independent geometric facelet engine and layer-by-layer coach.
   Feature inspiration: https://github.com/leereilly/rubiks-rubrics (MIT).
   No external source code copied. Coordinate order: URFDLB (Kociemba). */
(function(root){
'use strict';
const FACES='URFDLB', SOLVED=[...FACES].map(x=>x.repeat(9)).join('');
const normals=[[0,1,0],[1,0,0],[0,0,1],[0,-1,0],[-1,0,0],[0,0,-1]];
const stickers=[];
for(let f=0;f<6;f++)for(let i=0;i<9;i++){
 const r=Math.floor(i/3),c=i%3;
 const p=[[c-1,1,r-1],[1,1-r,1-c],[c-1,1-r,1],[c-1,-1,1-r],[-1,1-r,c-1],[1-c,1-r,-1]][f];
 stickers.push({p,n:normals[f],f:FACES[f],i});
}
const key=(p,n)=>p.join(',')+'|'+n.join(',');
const index=new Map(stickers.map((s,i)=>[key(s.p,s.n),i]));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function rotate(v,n,t){const c=Math.cos(t),s=Math.sin(t),d=dot(v,n),w=cross(n,v);return v.map((x,i)=>x*c+w[i]*s+n[i]*d*(1-c));}
const axis=m=>normals[FACES.indexOf(m[0])];
const angle=m=>m.endsWith('2')?-Math.PI:m.endsWith("'")?Math.PI/2:-Math.PI/2;
function inverse(m){return m.endsWith('2')?m:m.endsWith("'")?m[0]:m+"'";}
const tokens=s=>Array.isArray(s)?s.slice():String(s||'').trim().split(/\s+/).filter(Boolean);
const invSeq=s=>tokens(s).reverse().map(inverse);
const identity=()=>Array.from({length:54},(_,i)=>i);
const perms={};
for(const f of FACES)for(const suf of ['',"'",'2']){
 const m=f+suf,n=axis(m),t=angle(m);
 perms[m]=stickers.map((s,i)=>dot(s.p,n)===1?index.get(key(rotate(s.p,n,t).map(Math.round),rotate(s.n,n,t).map(Math.round))):i);
}
function permFor(seq){let p=identity();for(const m of tokens(seq)){if(!perms[m])throw Error('Invalid move '+m);p=p.map(i=>perms[m][i]);}return p;}
function apply(s,seq){const p=permFor(seq),a=Array(54);for(let i=0;i<54;i++)a[p[i]]=s[i];return a.join('');}
const groups=[...new Set(stickers.map(s=>s.p.join(',')))].map(p=>stickers.map((s,i)=>s.p.join(',')===p?i:-1).filter(i=>i>=0));
const pieces=groups.filter(g=>g.length>1);
const edges=pieces.filter(g=>g.length===2),corners=pieces.filter(g=>g.length===3);
const faceGroup=(g,f)=>g.some(i=>stickers[i].f===f);
const flat=gs=>gs.flat();
function positions(s,ids){return ids.map(i=>{
 const g=pieces.find(g=>g.includes(i));
 const target=g.map(k=>SOLVED[k]).sort().join('');
 const found=pieces.find(p=>p.length===g.length&&p.map(k=>s[k]).sort().join('')===target);
 if(!found)throw Error('Missing piece');return found.find(k=>s[k]===SOLVED[i]);
});}
const macro=(name,seq)=>({name,seq:tokens(seq),p:permFor(seq)});
const simple=Object.keys(perms).map(m=>macro('Xoay '+m,m));
const top=simple.filter(m=>m.seq[0][0]==='U');
function yRot(seq,k){const side='FRBL';return tokens(seq).map(m=>side.includes(m[0])?side[(side.indexOf(m[0])+k)%4]+m.slice(1):m);}
function family(name,seq){return Array.from({length:4},(_,k)=>{const s=yRot(seq,k);return [macro(name,s),macro(name+' (ngược)',invSeq(s))];}).flat();}
const enc=a=>String.fromCharCode(...a);
const dec=s=>Array.from(s,c=>c.charCodeAt(0));
function bfs(start,goal,macros,limit=220000){
 const a=enc(start);if(goal(start))return [];
 const queue=[a],prev=new Map([[a,null]]);let hit=null;
 for(let h=0;h<queue.length&&queue.length<=limit;h++){
  const v=dec(queue[h]);
  for(let j=0;j<macros.length;j++){
   const n=v.map(i=>macros[j].p[i]),k=enc(n);if(prev.has(k))continue;
   prev.set(k,[queue[h],j]);queue.push(k);
   if(goal(n)){hit=k;break;}
  }if(hit)break;
 }
 if(!hit)throw Error('Không tìm được bước học trong giới hạn tìm kiếm');
 const out=[];for(let k=hit;prev.get(k);){const [p,j]=prev.get(k);out.push(macros[j]);k=p;}return out.reverse();
}
function biCross(start,target){
 const a=enc(start),b=enc(target);if(a===b)return [];
 const seen=[new Map([[a,null]]),new Map([[b,null]])];let front=[[a],[b]],hit=null;
 for(let round=0;round<16&&!hit;round++){
  const side=front[0].length<=front[1].length?0:1,next=[];
  for(const cur of front[side]){
   const v=dec(cur);
   for(let j=0;j<simple.length;j++){
    const k=enc(v.map(i=>simple[j].p[i]));if(seen[side].has(k))continue;
    seen[side].set(k,[cur,j]);next.push(k);
    if(seen[1-side].has(k)){hit=k;break;}
   }if(hit)break;
  }front[side]=next;if(!next.length&&!hit)break;
 }
 if(!hit)throw Error('Không tìm được dấu cộng tầng đầu');
 const out=[];for(let k=hit;seen[0].get(k);){const [p,j]=seen[0].get(k);out.unshift(simple[j]);k=p;}
 for(let k=hit;seen[1].get(k);){const [p,j]=seen[1].get(k);const m=inverse(simple[j].seq[0]);out.push(macro('Xoay '+m,m));k=p;}return out;
}
const fixed=(m,ids)=>ids.every(i=>m.p[i]===i);
// First solve D (yellow by default); transform the entire state by a 180-degree
// rotation around F to teach the standard white-first method in the original U frame.
function reframe(s){const p=stickers.map(o=>index.get(key(rotate(o.p,[0,0,1],Math.PI).map(Math.round),rotate(o.n,[0,0,1],Math.PI).map(Math.round))));const a=[];for(let i=0;i<54;i++){const j=p[i];a[j]=FACES[Math.floor(p[FACES.indexOf(s[i])*9+4]/9)];}return a.join('');}
const flipMove=m=>({U:'D',D:'U',R:'L',L:'R',F:'F',B:'B'}[m[0]]+m.slice(1));
function learn(original){
 let s=reframe(original),stages=[];
 const dE=edges.filter(g=>faceGroup(g,'D')),dC=corners.filter(g=>faceGroup(g,'D')),mid=edges.filter(g=>!faceGroup(g,'D')&&!faceGroup(g,'U')),uE=edges.filter(g=>faceGroup(g,'U')),uC=corners.filter(g=>faceGroup(g,'U'));
 const stage=(name,desc,fn)=>{const st={name,desc,moves:[],groups:[]};const push=ms=>{for(const m of ms){s=apply(s,m.seq);st.groups.push({name:m.name.startsWith('Xoay ')?'Xoay '+flipMove(m.seq[0]):m.name,moves:m.seq.map(flipMove)});st.moves.push(...m.seq.map(flipMove));}};fn(push);stages.push(st);};
 const exact=(v,ids)=>v.every((x,i)=>x===ids[i]);
 stage('1. Dấu cộng trắng','Ghép 4 cạnh trắng và khớp màu với tâm bên cạnh.',push=>{const ids=flat(dE);push(biCross(positions(s,ids),ids));});
 let keep=flat(dE);
 function solvePieces(gs,macros,push){for(const g of gs){const use=macros.filter(m=>fixed(m,keep));push(bfs(positions(s,g),v=>exact(v,g),use));keep=keep.concat(g);}}
 const cornerMacros=[...top,...family('Đưa góc vào tầng đầu',"R U R'"),...family('Đưa góc vào tầng đầu',"R U' R'"),...family('Đưa góc vào tầng đầu',"R U2 R'")];
 stage('2. Góc trắng','Đưa 4 góc trắng về đúng chỗ, giữ dấu cộng.',push=>solvePieces(dC,cornerMacros,push));
 const midMacros=[...top,...family('Chèn cạnh sang phải',"U R U' R' U' F' U F"),...family('Chèn cạnh sang trái',"U' L' U L U F U' F'")];
 stage('3. Tầng giữa','Chèn các cạnh không có trắng/vàng vào tầng giữa.',push=>solvePieces(mid,midMacros,push));
 const last=(gs,f)=>gs.map(g=>g.find(i=>stickers[i].f===f));
 function orient(ids,macros,push){push(bfs(positions(s,ids),v=>v.every(i=>stickers[i].f==='U'),macros.filter(m=>fixed(m,keep))));}
 stage('4. Dấu cộng vàng','Xoay các cạnh tầng cuối để tạo dấu cộng vàng.',push=>orient(last(uE,'U'),[...top,...family('Công thức dấu cộng',"F R U R' U' F'")],push));
 stage('5. Mặt vàng','Định hướng các góc vàng, giữ dấu cộng.',push=>orient(last(uC,'U'),[...top,...family('Sune – xoay góc',"R U R' U R U2 R'")],push));
 stage('6. Đặt góc tầng cuối','Đưa các góc vàng về đúng vị trí.',push=>{const ids=flat(uC);push(bfs(positions(s,ids),v=>exact(v,ids),[...top,...family('T-perm – đổi chỗ góc',"R U R' U' R' F R2 U' R' U' R U R' F'")].filter(m=>fixed(m,keep))));});
 keep=keep.concat(flat(uC));
 stage('7. Đặt cạnh tầng cuối','Hoán vị các cạnh cuối để hoàn thành Rubik.',push=>{const ids=flat(uE);push(bfs(positions(s,ids),v=>exact(v,ids),family('U-perm – hoán vị cạnh',"R U' R U R U R U' R' U' R2").filter(m=>fixed(m,keep))));});
 const moves=stages.flatMap(st=>st.moves);if(s!==SOLVED||apply(original,moves)!==SOLVED)throw Error('Kiểm tra lời giải học không thành công');return {stages,moves};
}
function rotateFace(s,f,k){const a=s.split(''),off=f*9;for(let t=0;t<k;t++){const b=a.slice(off,off+9);for(let i=0;i<9;i++)a[off+i]=b[(2-i%3)*3+Math.floor(i/3)];}return a.join('');}
function orientationCandidates(s,valid,limit=20){const out=new Map();for(let code=0;code<4096;code++){let x=code,t=s,turns=[],cost=0;for(let f=0;f<6;f++){const k=x%4;x>>=2;if(k){t=rotateFace(t,f,k);turns.push([FACES[f],k]);cost+=Math.min(k,4-k);}}if(t===s||out.has(t)||!valid(t))continue;out.set(t,{state:t,turns,cost});}return [...out.values()].sort((a,b)=>a.cost-b.cost).slice(0,limit);}
const api={FACES,SOLVED,stickers,normals,dot,cross,rotate,axis,angle,tokens,inverse,invSeq,apply,perms,learn,orientationCandidates,rotateFace};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RubikCore=api;
})(typeof self!=='undefined'?self:globalThis);
