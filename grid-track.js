/* V3.1: bounded, forward/backward sparse optical-flow + periodic re-detection.
   All coordinates correspond to the current image, never a stale overlay. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikTrack=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function resize(image,limit=176){
 const {width:w,height:h,data:d}=image,s=Math.min(1,limit/Math.max(w,h)),nw=Math.max(1,Math.round(w*s)),nh=Math.max(1,Math.round(h*s));
 if(w===nw&&h===nh)return image;
 const out=new Uint8ClampedArray(nw*nh*4);
 for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){
  const px=(x+.5)*w/nw-.5,py=(y+.5)*h/nh-.5,x0=clamp(Math.floor(px),0,w-1),y0=clamp(Math.floor(py),0,h-1),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),u=clamp(px-x0,0,1),v=clamp(py-y0,0,1);
  const j=(y*nw+x)*4;
  for(let k=0;k<3;k++)out[j+k]=(d[(y0*w+x0)*4+k]*(1-u)+d[(y0*w+x1)*4+k]*u)*(1-v)+(d[(y1*w+x0)*4+k]*(1-u)+d[(y1*w+x1)*4+k]*u)*v;
  out[j+3]=255;
 }
 return {width:nw,height:nh,data:out};
}
function gray(image){
 const {width,height,data}=image,g=new Float32Array(width*height);
 for(let i=0;i<g.length;i++)g[i]=.299*data[i*4]+.587*data[i*4+1]+.114*data[i*4+2];
 return {width,height,data:g};
}
function template(im,x,y,r=3){
 x=Math.round(x);y=Math.round(y);
 if(x-r<0||y-r<0||x+r>=im.width||y+r>=im.height)return null;
 const vals=new Float32Array((2*r+1)**2);let sum=0,sum2=0,k=0;
 for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){const v=im.data[(y+j)*im.width+x+i];vals[k++]=v;sum+=v;sum2+=v*v;}
 const mean=sum/vals.length,ss=sum2-sum*mean;
 if(ss/vals.length<28)return null;
 for(let i=0;i<vals.length;i++)vals[i]-=mean;
 return {vals,ss};
}
function match(a,b,p,radius=6){
 const x=Math.round(p.x),y=Math.round(p.y),t=template(a,x,y);
 if(!t)return null;
 let best=null,second=-1;
 const scores=[];
 for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){
  const q=template(b,x+dx,y+dy);if(!q)continue;
  let dot=0;for(let i=0;i<t.vals.length;i++)dot+=t.vals[i]*q.vals[i];
  const score=dot/Math.sqrt(t.ss*q.ss);
  scores.push({x:x+dx,y:y+dy,score});
  if(!best||score>best.score)best=scores[scores.length-1];
 }
 if(!best||best.score<.77)return null;
 for(const q of scores)if(dist(q,best)>2.2)second=Math.max(second,q.score);
 if(best.score-second<.045)return null;
 return best;
}
function fitPair(p,q){
 const dx=q.a.x-p.a.x,dy=q.a.y-p.a.y,ux=q.b.x-p.b.x,uy=q.b.y-p.b.y,den=dx*dx+dy*dy;
 if(den<100)return null;
 const a=(ux*dx+uy*dy)/den,b=(uy*dx-ux*dy)/den;
 return {a,b,tx:p.b.x-a*p.a.x+b*p.a.y,ty:p.b.y-b*p.a.x-a*p.a.y};
}
const apply=(m,p)=>({x:m.a*p.x-m.b*p.y+m.tx,y:m.b*p.x+m.a*p.y+m.ty});
function fitAll(pairs){
 const n=pairs.length,ma={x:0,y:0},mb={x:0,y:0};
 for(const p of pairs){ma.x+=p.a.x/n;ma.y+=p.a.y/n;mb.x+=p.b.x/n;mb.y+=p.b.y/n;}
 let aa=0,bb=0,den=0;
 for(const p of pairs){const x=p.a.x-ma.x,y=p.a.y-ma.y,u=p.b.x-mb.x,v=p.b.y-mb.y;aa+=u*x+v*y;bb+=v*x-u*y;den+=x*x+y*y;}
 if(den<100)return null;
 const a=aa/den,b=bb/den;
 return {a,b,tx:mb.x-a*ma.x+b*ma.y,ty:mb.y-b*ma.x-a*ma.y};
}
function track(previous,current,map,G){
 if(!previous||previous.width!==current.width||previous.height!==current.height)return null;
 const radius=6,pairs=[],points=[];
 // Intersections + interior grid edges, away from the external background.
 for(const u of [1,2])for(const v of [1,2])points.push([u,v]);
 for(const u of [1,2])for(const v of [.5,1.5,2.5])points.push([u,v],[v,u]);
 for(const [u,v] of points){
  const p=G.point(map,u,v);if(!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;
  const a={x:Math.round(p.x),y:Math.round(p.y)},b=match(previous,current,a,radius);
  if(!b)continue;
  const back=match(current,previous,b,radius);
  if(!back||dist(a,back)>1.5)continue;
  pairs.push({a,b,u,v});
 }
 if(pairs.length<6)return null;
 let best=[];
 for(let i=0;i<pairs.length;i++)for(let j=i+1;j<pairs.length;j++){
  const m=fitPair(pairs[i],pairs[j]);if(!m)continue;
  const scale=Math.hypot(m.a,m.b);if(scale<.88||scale>1.14||Math.abs(Math.atan2(m.b,m.a))>.15)continue;
  const inliers=pairs.filter(p=>dist(apply(m,p.a),p.b)<=1.8);
  if(inliers.length>best.length)best=inliers;
 }
 if(best.length<6||best.length/pairs.length<.70||Math.max(...best.map(p=>p.u))-Math.min(...best.map(p=>p.u))<1||Math.max(...best.map(p=>p.v))-Math.min(...best.map(p=>p.v))<1)return null;
 const m=fitAll(best);if(!m)return null;
 const scale=Math.hypot(m.a,m.b);
 if(scale<.88||scale>1.14||Math.abs(Math.atan2(m.b,m.a))>.15)return null;
 const corners=[[.5,.5],[2.5,.5],[2.5,2.5],[.5,2.5]].map(([u,v])=>apply(m,G.point(map,u,v)));
 const next=G.transform(corners);if(!next||!G.compatible(map,next))return null;
 if(![[0,0],[3,0],[3,3],[0,3]].map(([u,v])=>G.point(next,u,v)).every(p=>p.x>=3&&p.y>=3&&p.x<current.width-3&&p.y<current.height-3))return null;
 return {map:next,inliers:best.length,quality:best.length/pairs.length};
}
function lum(im,p){
 const x=Math.round(p.x),y=Math.round(p.y);return x<0||y<0||x>=im.width||y>=im.height?NaN:im.data[y*im.width+x];
}
// Edge spread relative to contrast. Unknown is not a false assertion of blur.
// Sample across known inter-sticker seams, not an unrelated background.
function blur(im,map,G){
 const scores=[];
 for(const k of [1,2])for(const t of [.5,1.5,2.5])for(const vertical of [true,false]){
  const p0=G.point(map,vertical?k-.23:t,vertical?t:k-.23),p1=G.point(map,vertical?k+.23:t,vertical?t:k+.23);
  const len=dist(p0,p1),n=Math.min(30,Math.max(4,Math.round(len)));
  if(!Number.isFinite(len)||len<5)continue;
  const vals=Array.from({length:n+1},(_,i)=>lum(im,{x:p0.x+(p1.x-p0.x)*i/n,y:p0.y+(p1.y-p0.y)*i/n}));
  if(vals.some(v=>!Number.isFinite(v)))continue;
  const contrast=Math.max(...vals)-Math.min(...vals);if(contrast<25)continue;
  const peak=Math.max(...vals.slice(1).map((v,i)=>Math.abs(v-vals[i])));
  scores.push(peak/contrast);
 }
 if(scores.length<5)return {kind:'unknown',score:null,edges:scores.length};
 scores.sort((a,b)=>a-b);const score=scores[scores.length>>1];
 return {kind:score<.31?'blur':'sharp',score,edges:scores.length};
}
function create(G,O,model){
 let previous=null,map=null,age=0,sinceDetect=0,frameCount=0,failed=0;
 function reset(){previous=null;map=null;age=0;sinceDetect=0;frameCount=0;failed=0;}
 function process(image,external=null){
  const small=resize(image,176),g=gray(small);frameCount++;
  let located=null,source='none';
  const compatibleSize=previous&&previous.width===g.width&&previous.height===g.height;
  if(!compatibleSize){previous=null;map=null;age=0;sinceDetect=0;}
  const tracked=map&&age<8?track(previous,g,map,G):null;
  if(external){
   located=G.scaleMap(external.map,small.width/image.width,small.height/image.height);source='yolo';age=0;sinceDetect=0;failed=0;
   if(tracked&&!G.compatible(tracked.map,located)){reset();return {kind:'lost',reason:'disagreement'};}
  }
  if(!located&&(!tracked||sinceDetect>=3)){
   let found=G.detect(small,model);
   // Second scale only when needed; preserve model + nine-region checks.
   if(!found&&(!tracked||failed>=2)){
    const alt=resize(image,208);
    if(alt.width!==small.width||alt.height!==small.height){
     const altFound=G.detect(alt,model);
     if(altFound)found={...altFound,map:G.scaleMap(altFound.map,small.width/alt.width,small.height/alt.height)};
    }
   }
   if(found&&(!tracked||G.compatible(tracked.map,found.map))){
    located=found.map;source='detect';age=0;sinceDetect=0;failed=0;
   }else if(tracked&&!found){failed++;}
   // Disagreement is not a safe tracking result.
   else if(found&&tracked){reset();return {kind:'lost',reason:'disagreement'};}
  }
  if(!located&&tracked&&age<8){located=tracked.map;source='track';age++;sinceDetect++;}
  if(!located){previous=null;map=null;age=0;sinceDetect=0;return {kind:'lost',reason:'no-grid'};}
  previous=g;map=located;
  const full=G.scaleMap(located,image.width/small.width,image.height/small.height),quality=blur(g,located,G);
  if(quality.kind==='blur')return {kind:'blur',map:full,quality,source};
  return {kind:'ok',map:full,source,quality,stickers:source==='yolo'?external.stickers:null,samples:G.sample(image,full,O)};
 }
 return {process,reset};
}
function fixedBlur(image,grid,G){
 const small=resize(image,176),g=gray(small),s=Math.min(small.width,small.height)*grid,x=(small.width-s)/2,y=(small.height-s)/2,c=s/3;
 const map=G.transform([{x:x+c*.5,y:y+c*.5},{x:x+c*2.5,y:y+c*.5},{x:x+c*2.5,y:y+c*2.5},{x:x+c*.5,y:y+c*2.5}]);
 return map?blur(g,map,G):{kind:'unknown'};
}
return {resize,gray,track,blur,create,fixedBlur};
});
