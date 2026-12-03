/* V3.2.7: bounded adaptive geometry and specular masks; never classify colors from binary pixels. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikBinary=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function gray(image){
 const n=image.width*image.height,g=new Uint8Array(n),d=image.data;
 for(let i=0;i<n;i++)g[i]=Math.round(.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2]);
 return g;
}
function integral(g,w,h){
 const stride=w+1,s=new Uint32Array(stride*(h+1));
 for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=g[y*w+x];s[(y+1)*stride+x+1]=row+s[y*stride+x+1];}}
 return s;
}
function mean(s,w,h,x,y,r){
 const stride=w+1,a=Math.max(0,x-r),b=Math.min(w,x+r+1),c=Math.max(0,y-r),d=Math.min(h,y+r+1);
 return (s[d*stride+b]-s[c*stride+b]-s[d*stride+a]+s[c*stride+a])/((b-a)*(d-c));
}
function adaptive(g,w,h,r=Math.max(4,Math.round(Math.min(w,h)*.07))){
 const s=integral(g,w,h),mask=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const m=mean(s,w,h,x,y,r),v=g[y*w+x];
  mask[y*w+x]=v<m-Math.max(9,m*.14)?255:0;
 }
 return mask;
}
// Box smoothing, Sobel gradient, nonmaximum suppression, double threshold/hysteresis.
function edges(g,w,h){
 const n=w*h,s=integral(g,w,h),smooth=new Float32Array(n),mag=new Float32Array(n),dir=new Uint8Array(n),thin=new Float32Array(n);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)smooth[y*w+x]=mean(s,w,h,x,y,1);
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const p=y*w+x,a=smooth[p-w-1],b=smooth[p-w],c=smooth[p-w+1],d=smooth[p-1],e=smooth[p+1],j=smooth[p+w-1],k=smooth[p+w],l=smooth[p+w+1];
  const dx=c+2*e+l-a-2*d-j,dy=j+2*k+l-a-2*b-c;
  mag[p]=Math.hypot(dx,dy)/4;
  dir[p]=((Math.round(Math.atan2(dy,dx)*4/Math.PI)%4)+4)%4;
 }
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
  const p=y*w+x,q=[1,w+1,w,w-1][dir[p]],v=mag[p];
  if(v>=mag[p-q]&&v>=mag[p+q])thin[p]=v;
 }
 const out=new Uint8Array(n),queue=new Int32Array(n);let head=0,tail=0;
 for(let i=0;i<n;i++)if(thin[i]>=24){out[i]=255;queue[tail++]=i;}
 while(head<tail){
  const p=queue[head++],x=p%w,y=p/w|0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;
   const q=yy*w+xx;if(!out[q]&&thin[q]>=10){out[q]=255;queue[tail++]=q;}
  }
 }
 return out;
}
function morph(mask,w,h,dilate){
 const out=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  let v=dilate?0:255;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   const q=mask[clamp(y+dy,0,h-1)*w+clamp(x+dx,0,w-1)];
   v=dilate?Math.max(v,q):Math.min(v,q);
  }
  out[y*w+x]=v;
 }
 return out;
}
const close=(mask,w,h)=>morph(morph(mask,w,h,true),w,h,false);
function components(barrier,w,h){
 const n=w*h,seen=new Uint8Array(n),queue=new Int32Array(n),out=[],limit=Math.min(w,h),minSide=Math.max(5,limit*.025),maxSide=limit*.48;
 for(let i=0;i<n;i++){
  if(seen[i]||barrier[i])continue;
  let head=0,tail=1,x0=w,y0=h,x1=0,y1=0,sx=0,sy=0;
  queue[0]=i;seen[i]=1;
  while(head<tail){
   const p=queue[head++],x=p%w,y=p/w|0;
   x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);sx+=x;sy+=y;
   for(let j=0;j<4;j++){
    if(j===0&&x===0||j===1&&x===w-1||j===2&&y===0||j===3&&y===h-1)continue;
    const q=p+(j===0?-1:j===1?1:j===2?-w:w);
    if(!barrier[q]&&!seen[q]){seen[q]=1;queue[tail++]=q;}
   }
  }
  const bw=x1-x0+1,bh=y1-y0+1,fill=tail/(bw*bh),aspect=Math.min(bw,bh)/Math.max(bw,bh);
  if(x0<2||y0<2||x1>=w-2||y1>=h-2||bw<minSide||bh<minSide||bw>maxSide||bh>maxSide||fill<.48||aspect<.45)continue;
  // Geometry score, not AI confidence.
  out.push({x:sx/tail,y:sy/tail,size:Math.sqrt(bw*bh),prob:.57+.17*fill+.10*aspect});
 }
 return out.sort((a,b)=>b.prob-a.prob).slice(0,54);
}
function seamEvidence(face,g,w,h,G){
 const pixel=(u,v)=>{const p=G.point(face.map,u,v),x=Math.round(p.x),y=Math.round(p.y);return x>=0&&x<w&&y>=0&&y<h?g[y*w+x]:NaN;};
 let darkSeams=0,vertical=0,horizontal=0;
 for(const k of [1,2])for(const t of [.5,1.5,2.5])for(const vert of [true,false]){
  const p=(offset)=>vert?pixel(k+offset,t):pixel(t,k+offset);
  const left=p(-.31),right=p(.31),center=Math.min(p(-.08),p(0),p(.08));
  if(Number.isFinite(center)&&Math.min(left,right)-center>=10){darkSeams++;if(vert)vertical++;else horizontal++;}
 }
 return {ok:darkSeams>=8&&vertical>=3&&horizontal>=3,darkSeams};
}
function detectFaces(image,G){
 const w=image.width,h=image.height;
 if(w<24||h<24||w*h>288*288)return [];
 const g=gray(image),dark=close(adaptive(g,w,h),w,h),edge=close(edges(g,w,h),w,h);
 const combined=close(Uint8Array.from(dark,(v,i)=>v||edge[i]),w,h),out=[];
 for(const barrier of [combined,edge,dark]){
  const ps=components(barrier,w,h);
  if(ps.length<9)continue;
  for(const face of G.fitGrids(ps,w,h,.58)){
   const evidence=seamEvidence(face,g,w,h,G);
   if(!evidence.ok||out.some(q=>G.compatible(q.map,face.map)))continue;
   out.push({...face,binaryEvidence:evidence,stickers:null});
   if(out.length>=3)return out;
  }
  if(out.length)break;
 }
 return out;
}
const max=a=>Math.max(...a),sat=a=>max(a)?(max(a)-Math.min(...a))/max(a):0;
const median=a=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[s.length>>1]:0;};
// Compare brightness and saturation only within the same sticker.
function reflection(a,ref){
 if(!ref||sat(ref)<.28)return false;
 const hi=max(a),s=sat(a),rhi=max(ref),rs=sat(ref);
 return hi>=Math.max(185,rhi-5)&&(hi-rhi>=16||Math.min(...a)-Math.min(...ref)>=28)&&s<=Math.min(.33,rs*.58);
}
function glareMask(data){
 const n=data.length/4,mask=new Uint8Array(n),refs=[];
 for(let i=0;i<n;i++){
  const p=[data[i*4],data[i*4+1],data[i*4+2]];
  if(max(p)>=55&&sat(p)>=.30)refs.push(p);
 }
 const ref=refs.length>=Math.max(4,Math.ceil(n*.25))?[0,1,2].map(k=>median(refs.map(p=>p[k]))):null;
 let clipped=0,specular=0;
 for(let i=0;i<n;i++){
  const p=[data[i*4],data[i*4+1],data[i*4+2]];
  if(Math.min(...p)>=246){mask[i]=255;clipped++;}
  else if(reflection(p,ref)){mask[i]=255;specular++;}
 }
 return {mask,clipped,specular};
}
function patchReflections(ps){
 const anchors=ps.filter(p=>p.valid>=.65&&p.glare<.12&&sat(p.rgb)>=.30&&max(p.rgb)>=55);
 if(anchors.length<Math.ceil(ps.length*.5))return new Set();
 const ref=[0,1,2].map(k=>median(anchors.map(p=>p.rgb[k])));
 return new Set(ps.filter(p=>reflection(p.rgb,ref)));
}
return {gray,adaptive,edges,close,components,seamEvidence,detectFaces,glareMask,patchReflections};
});
