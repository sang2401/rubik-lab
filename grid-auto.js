/* V3 experimental auto grid: learned sticker proposal score + projective geometry. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikGrid=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const hypot=Math.hypot,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const distance=(a,b)=>hypot(a.x-b.x,a.y-b.y);
const sigmoid=x=>1/(1+Math.exp(-clamp(x,-40,40)));
// Each connected region is a proposal, not a recognized sticker.
function proposals(image){
 const {width:w,height:h,data:d}=image,n=w*h;
 const visited=new Uint8Array(n),queue=new Int32Array(n),out=[];
 const maxSide=Math.min(w,h)*.52,minSide=Math.max(5,Math.min(w,h)*.036);
 for(let p=0;p<n;p++){
  if(visited[p])continue;
  visited[p]=1;
  const k=p*4,r=d[k],g=d[k+1],b=d[k+2];
  if(Math.max(r,g,b)<39)continue;
  let head=0,tail=1,x0=w,y0=h,x1=0,y1=0,sx=0,sy=0,sr=0,sg=0,sb=0,err=0,boundary=0,edge=0;
  queue[0]=p;
  while(head<tail){
   const q=queue[head++],x=q%w,y=(q/w)|0,idx=q*4;
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
   sx+=x;sy+=y;sr+=d[idx];sg+=d[idx+1];sb+=d[idx+2];
   err+=Math.abs(d[idx]-r)+Math.abs(d[idx+1]-g)+Math.abs(d[idx+2]-b);
   for(let dir=0;dir<4;dir++){
    if(dir===0&&x===0||dir===1&&x===w-1||dir===2&&y===0||dir===3&&y===h-1)continue;
    const z=q+(dir===0?-1:dir===1?1:dir===2?-w:w),j=z*4;
    const delta=Math.max(Math.abs(d[j]-r),Math.abs(d[j+1]-g),Math.abs(d[j+2]-b));
    if(delta>34||Math.max(d[j],d[j+1],d[j+2])<39){boundary++;edge+=Math.min(255,delta);continue;}
    if(!visited[z]){visited[z]=1;queue[tail++]=z;}
   }
  }
  const bw=x1-x0+1,bh=y1-y0+1,fill=tail/(bw*bh),aspect=Math.min(bw,bh)/Math.max(bw,bh);
  if(bw<minSide||bh<minSide||bw>maxSide||bh>maxSide||tail<20||fill<.42||aspect<.40)continue;
  const rgb=[sr/tail,sg/tail,sb/tail],hi=Math.max(...rgb),lo=Math.min(...rgb);
  const features=[aspect,fill,clamp(1-err/(tail*102),0,1),clamp(edge/Math.max(1,boundary)/110,0,1),clamp((hi-lo)/Math.max(1,hi),0,1),hi/255,clamp((2*(bw+bh))/Math.max(1,boundary),0,1)];
  out.push({x:sx/tail,y:sy/tail,bw,bh,area:tail,size:Math.sqrt(bw*bh),rgb,features});
 }
 return out;
}
function probability(p,model){return sigmoid(model.bias+p.features.reduce((s,v,i)=>s+v*model.weights[i],0));}
// A projective map from canonical sticker-center square (0.5..2.5) to pixels.
function transform(q){
 const [a,b,c,d]=q,dx1=b.x-c.x,dx2=d.x-c.x,dx3=a.x-b.x+c.x-d.x,dy1=b.y-c.y,dy2=d.y-c.y,dy3=a.y-b.y+c.y-d.y;
 const den=dx1*dy2-dx2*dy1;
 if(Math.abs(den)<1e-6)return null;
 const g=(dx3*dy2-dx2*dy3)/den,k=(dx1*dy3-dx3*dy1)/den;
 const h=[b.x-a.x+g*b.x,d.x-a.x+k*d.x,a.x,b.y-a.y+g*b.y,d.y-a.y+k*d.y,a.y,g,k];
 if(h.some(x=>!Number.isFinite(x)))return null;
 return h;
}
function point(h,u,v){
 const x=(u-.5)/2,y=(v-.5)/2,z=h[6]*x+h[7]*y+1;
 if(Math.abs(z)<.15)return {x:Infinity,y:Infinity};
 return {x:(h[0]*x+h[1]*y+h[2])/z,y:(h[3]*x+h[4]*y+h[5])/z};
}
function scaleMap(h,sx,sy){return [h[0]*sx,h[1]*sx,h[2]*sx,h[3]*sy,h[4]*sy,h[5]*sy,h[6],h[7]];}
function inside(p,w,h){return Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=2&&p.y>=2&&p.x<w-2&&p.y<h-2;}
function detect(image,model){
 if(!model||!Array.isArray(model.weights)||model.weights.length!==7)return null;
 const {width:w,height:h}=image;
 const ps=proposals(image).map(p=>({...p,prob:probability(p,model)})).filter(p=>p.prob>=model.threshold);
 return fitGrid(ps,w,h);
}
function fitGrid(candidates,w,h){
 const ps=candidates.slice().sort((a,b)=>b.prob-a.prob).slice(0,32);
 if(ps.length<9)return null;
 let best=null;
 for(const center of ps){
  const near=ps.filter(p=>p!==center&&p.size/center.size>=.58&&p.size/center.size<=1.65&&distance(p,center)>=center.size*.72&&distance(p,center)<=center.size*1.95);
  const right=near.filter(p=>p.x-center.x>Math.abs(p.y-center.y)*1.12);
  const down=near.filter(p=>p.y-center.y>Math.abs(p.x-center.x)*1.12);
  for(const r of right)for(const d of down){
   const vx={x:r.x-center.x,y:r.y-center.y},vy={x:d.x-center.x,y:d.y-center.y};
   const lx=hypot(vx.x,vx.y),ly=hypot(vy.x,vy.y),cell=(lx+ly)/2;
   if(lx/ly<.57||lx/ly>1.75||Math.abs(vx.x*vy.x+vx.y*vy.y)/(lx*ly)>.48)continue;
   const found=[],used=new Set();let error=0,valid=true;
   for(let j=-1;j<=1&&valid;j++)for(let i=-1;i<=1;i++){
    const target={x:center.x+i*vx.x+j*vy.x,y:center.y+i*vx.y+j*vy.y};
    let pbest=null,dd=cell*.39;
    for(const p of ps){
     if(used.has(p)||p.size/center.size<.50||p.size/center.size>1.85)continue;
     const dist=distance(p,target);if(dist<dd){dd=dist;pbest=p;}
    }
    if(!pbest){valid=false;break;}
    used.add(pbest);found.push(pbest);error+=dd/cell;
   }
   if(!valid||found.length!==9||found[4]!==center||found[5]!==r||found[7]!==d)continue;
   const map=transform([found[0],found[2],found[8],found[6]]);
   if(!map)continue;
   const corners=[[0,0],[3,0],[3,3],[0,3]].map(([u,v])=>point(map,u,v));
   if(!corners.every(p=>inside(p,w,h)))continue;
   let residual=0,geometry=true;
   for(let i=0;i<9;i++){
    const u=i%3+.5,v=(i/3|0)+.5,p=found[i];
    const e=distance(p,point(map,u,v))/cell;
    const local=(distance(point(map,u-.5,v),point(map,u+.5,v))+distance(point(map,u,v-.5),point(map,u,v+.5)))/2;
    if(e>.23||p.size/local<.49||p.size/local>1.35){geometry=false;break;}
    residual+=e;
   }
   if(!geometry)continue;
   const mean=found.reduce((s,p)=>s+p.prob,0)/9;
   const score=mean-.25*error/9-.8*residual/9;
   if(score<.53)continue;
   if(!best||score>best.score)best={map,score,cell,centers:found.map(p=>({x:p.x,y:p.y})),stickers:found.map(p=>({color:p.color||null,confidence:p.prob}))};
  }
 }
 return best;
}

// V3.2: find independently projected, non-overlapping nine-sticker planes.
// Each accepted hypothesis must contain nine distinct observed stickers.
function fitGrids(candidates,w,h,minScore=.56){
 const ps=candidates.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.size>0&&p.prob>=.35).sort((a,b)=>b.prob-a.prob).slice(0,54);
 if(ps.length<9)return [];
 const hypotheses=[];
 for(const center of ps){
  const near=ps.filter(p=>p!==center&&p.size/center.size>.43&&p.size/center.size<2.3&&distance(p,center)>center.size*.58&&distance(p,center)<center.size*2.5).sort((a,b)=>distance(a,center)-distance(b,center)).slice(0,12);
  for(const r of near)for(const d of near){
   if(r===d)continue;
   const vx={x:r.x-center.x,y:r.y-center.y},vy={x:d.x-center.x,y:d.y-center.y},lx=hypot(vx.x,vx.y),ly=hypot(vy.x,vy.y),cell=(lx+ly)/2;
   const cross=(vx.x*vy.y-vx.y*vy.x)/(lx*ly),dot=(vx.x*vy.x+vx.y*vy.y)/(lx*ly);
   // Screen ordering, positive handedness; no reflections.
   if(vx.x/lx<.25||vy.y/ly<.25||cross<.46||Math.abs(dot)>.88||lx/ly<.36||lx/ly>2.8)continue;
   const found=Array(9).fill(null),used=new Set([center,r,d]);found[4]=center;found[5]=r;found[7]=d;
   let error=0,valid=true;
   for(let j=-1;j<=1&&valid;j++)for(let i=-1;i<=1;i++){
    const k=(j+1)*3+i+1;if(found[k])continue;
    const x=center.x+i*vx.x+j*vy.x,y=center.y+i*vx.y+j*vy.y;
    let best=null,e=Math.min(lx,ly)*.52;
    for(const p of ps){
     if(used.has(p)||p.size/center.size<.39||p.size/center.size>2.45)continue;
     const dist=hypot(p.x-x,p.y-y);if(dist<e){best=p;e=dist;}
    }
    if(!best){valid=false;break;}found[k]=best;used.add(best);error+=e/cell;
   }
   if(!valid)continue;
   const map=transform([found[0],found[2],found[8],found[6]]);if(!map)continue;
   const corners=[[0,0],[3,0],[3,3],[0,3]].map(([u,v])=>point(map,u,v));
   if(!corners.every(p=>inside(p,w,h)))continue;
   let convex=true,area=0;
   for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4],c=corners[(i+2)%4];
    if((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)<=0)convex=false;
    area+=a.x*b.y-a.y*b.x;
   }
   if(!convex||area<120)continue;
   let residual=0,shape=true;
   for(let i=0;i<9;i++){
    const u=i%3+.5,v=(i/3|0)+.5,p=found[i],q=point(map,u,v);
    const a=point(map,u-.5,v),b=point(map,u+.5,v),c=point(map,u,v-.5),d=point(map,u,v+.5);
    const dx=distance(a,b),dy=distance(c,d),local=(dx+dy)/2;
    const e=distance(p,q)/Math.min(dx,dy);
    if(!Number.isFinite(e)||Math.min(dx,dy)<4||e>.24||p.size/local<.32||p.size/local>1.55){shape=false;break;}
    residual+=e;
   }
   if(!shape)continue;
   const mean=found.reduce((s,p)=>s+p.prob,0)/9;
   const align=(vx.x/lx+vy.y/ly)/2;
   const score=mean-.18*error/9-.85*residual/9+.05*align;
   if(score<minScore||minScore<.56&&(error/9>.16||residual/9>.10))continue;
   hypotheses.push({map,score,cell,area:area/2,align,indices:found.map(p=>ps.indexOf(p)),centers:found.map(p=>({x:p.x,y:p.y})),stickers:found.map(p=>({color:p.color||null,confidence:p.prob}))});
  }
 }
 // Same plane can have two possible 90-degree orientations. Keep the
 // screen-aligned one; mark near-tied ordering so the caller can require care.
 hypotheses.sort((a,b)=>b.score-a.score);
 const selected=[];
 for(const h of hypotheses){
  const duplicate=selected.find(s=>h.indices.some(i=>s.indices.includes(i)));
  if(duplicate){
   if(h.indices.every(i=>duplicate.indices.includes(i))&&h.indices[5]!==duplicate.indices[5]&&Math.abs(h.align-duplicate.align)<.12)duplicate.orientationAmbiguous=true;
   continue;
  }
  selected.push(h);if(selected.length===3)break;
 }
 return selected.map(({indices,...face})=>face);
}
function detectFaces(image,model){
 if(!model||!Array.isArray(model.weights)||model.weights.length!==7)return [];
 const ps=proposals(image).map(p=>({...p,prob:probability(p,model)})).filter(p=>p.prob>=model.threshold);
 const multi=fitGrids(ps,image.width,image.height,.43);
 const single=fitGrid(ps,image.width,image.height);
 if(single&&!multi.some(f=>f.centers.filter(p=>single.centers.some(q=>distance(p,q)<2)).length>0))multi.unshift(single);
 return multi.slice(0,3);
}

function compatible(a,b){
 if(!a||!b)return false;
 const p=point(a,1.5,1.5),q=point(b,1.5,1.5);
 const av=point(a,2.5,1.5),bv=point(b,2.5,1.5);
 const la=distance(p,av),lb=distance(q,bv);
 const ax=av.x-p.x,ay=av.y-p.y,bx=bv.x-q.x,by=bv.y-q.y;
 return la>0&&lb>0&&distance(p,q)<Math.min(la,lb)*.72&&lb/la>.72&&lb/la<1.39&&(ax*bx+ay*by)/(la*lb)>.94;
}
// Use the same nine local patches as Outdoor, but transform each pixel into
// the original image. No rescaling or interpolating between different stickers.
function sample(image,map,outdoor){
 const {width:w,height:h,data}=image,all=[];
 for(let i=0;i<9;i++){
  const u=i%3+.5,v=(i/3|0)+.5,patches=[];
  for(const [dx,dy] of (outdoor.samplingOffsets?outdoor.samplingOffsets(i===4):[-.22,0,.22].flatMap(y=>[-.22,0,.22].map(x=>[x,y])))){
   const bytes=new Uint8ClampedArray(7*7*4);let k=0;
   for(let y=0;y<7;y++)for(let x=0;x<7;x++){
    const p=point(map,u+dx+(x-3)*.02,v+dy+(y-3)*.02);
    const px=Math.round(p.x),py=Math.round(p.y);
    if(!Number.isFinite(px)||!Number.isFinite(py)||px<0||py<0||px>=w||py>=h)throw new RangeError('Auto grid outside frame');
    const j=(py*w+px)*4;bytes[k++]=data[j];bytes[k++]=data[j+1];bytes[k++]=data[j+2];bytes[k++]=255;
   }
   patches.push(outdoor.patch(bytes));
  }
  all.push(outdoor.summarize(patches));
 }
 return all;
}
return {proposals,probability,transform,point,scaleMap,detect,fitGrid,fitGrids,detectFaces,compatible,sample};
});
