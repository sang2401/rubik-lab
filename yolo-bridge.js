/* Revalidate delayed YOLO coordinates and colors against current pixels. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikYoloBridge=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function rgbAt(image,p){
 const x=Math.round(p.x),y=Math.round(p.y);
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=image.width||y>=image.height)return null;
 const j=(y*image.width+x)*4;return [image.data[j],image.data[j+1],image.data[j+2]];
}
function appearanceScore(a,b,ma,mb,G,coarse=false){
 let total=0;
 const offsets=[.08,.24,.40,.50,.60,.76,.92];
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  let diff=0,center=0,n=0,cn=0;
  for(const y of offsets)for(const x of offsets){
   const A=rgbAt(a,G.point(ma,col+x,row+y)),B=rgbAt(b,G.point(mb,col+x,row+y));
   if(!A||!B)return Infinity;
   const d=(Math.abs(A[0]-B[0])+Math.abs(A[1]-B[1])+Math.abs(A[2]-B[2]))/3;
   diff+=d;n++;if(x>=.24&&x<=.76&&y>=.24&&y<=.76){center+=d;cn++;}
  }
  if(!coarse&&(diff/n>20||center/cn>18))return Infinity;
  total+=diff/n+center/cn;
 }
 return total/18;
}
function sameAppearance(a,b,ma,mb,G){return Number.isFinite(appearanceScore(a,b,ma,mb,G));}
// Bounded pixel translation search for small hand/camera movement. Coarse
// scoring locates a candidate; every accepted result still passes all nine cells.
function translatedMap(source,current,map,G){
 const p=G.point(map,1.5,1.5),u=G.point(map,2.5,1.5),v=G.point(map,1.5,2.5);
 const radius=Math.min(24,Math.floor(.30*Math.min(Math.hypot(u.x-p.x,u.y-p.y),Math.hypot(v.x-p.x,v.y-p.y))));
 if(radius<1)return null;
 const corners=[[.5,.5],[2.5,.5],[2.5,2.5],[.5,2.5]].map(([x,y])=>G.point(map,x,y));
 function shifted(dx,dy){
  const m=G.transform(corners.map(q=>({x:q.x+dx,y:q.y+dy})));
  if(!m||!G.compatible(map,m)||![[0,0],[3,0],[3,3],[0,3]].every(([x,y])=>{const q=G.point(m,x,y);return q.x>=1&&q.y>=1&&q.x<current.width-1&&q.y<current.height-1;}))return null;
  return m;
 }
 const step=Math.max(1,Math.ceil(radius/4)),proposals=[];
 for(let y=-radius;y<=radius;y+=step)for(let x=-radius;x<=radius;x+=step){
  const m=shifted(x,y);if(!m)continue;
  const score=appearanceScore(source,current,map,m,G,true)+.02*Math.hypot(x,y);
  if(Number.isFinite(score))proposals.push({x,y,score});
 }
 proposals.sort((a,b)=>a.score-b.score);
 let best=null,score=Infinity;const seen=new Set();
 for(const q of proposals.slice(0,2)){
  for(let y=Math.max(-radius,q.y-step);y<=Math.min(radius,q.y+step);y++)for(let x=Math.max(-radius,q.x-step);x<=Math.min(radius,q.x+step);x++){
   const key=x+':'+y;if(seen.has(key))continue;seen.add(key);
   const m=shifted(x,y);if(!m)continue;
   const e=appearanceScore(source,current,map,m,G)+.02*Math.hypot(x,y);
   if(e<score){score=e;best=m;}
  }
 }
 return best;
}
function reproject(seed,current,G,T){
 if(!seed||seed.width!==current.width||seed.height!==current.height||!(seed.buffer instanceof ArrayBuffer)||seed.buffer.byteLength!==current.width*current.height*4||!Array.isArray(seed.faces)||!seed.faces.length)return [];
 const source={width:seed.width,height:seed.height,data:new Uint8ClampedArray(seed.buffer)};
 const a=T.resize(source,176),b=T.resize(current,176),ga=T.gray(a),gb=T.gray(b),out=[];
 for(const face of seed.faces.slice(0,3)){
  if(!face?.map||!Array.isArray(face.stickers)||face.stickers.length!==9)continue;
  let map=null;
  if(sameAppearance(source,current,face.map,face.map,G))map=face.map;
  else {
   const small=G.scaleMap(face.map,a.width/source.width,a.height/source.height);
   const tracked=T.track(ga,gb,small,G);
   if(tracked){
    const candidate=G.scaleMap(tracked.map,current.width/b.width,current.height/b.height);
    if(sameAppearance(source,current,face.map,candidate,G))map=candidate;
   }
   if(!map)map=translatedMap(source,current,face.map,G);
  }
  if(map)out.push({...face,map,centers:Array.from({length:9},(_,i)=>G.point(map,i%3+.5,(i/3|0)+.5))});
 }
 return out;
}
// Keep original source pixels, not recursively reprojected frames, to avoid drift.
function createCache(G,T,maxHold=2500){
 let saved=null,acceptedAt=0,expectedLast=null;
 function reset(){saved=null;acceptedAt=0;expectedLast=null;}
 function update(image,incoming,options={}){
  const now=options.now??Date.now(),expected=options.expected??null;
  if(expected!==expectedLast){reset();expectedLast=expected;}
  if(options.modelReady===false){reset();return {faces:[],state:'off',fresh:false};}
  let rejected=false;
  if(incoming?.faces?.length){
   const fresh=reproject(incoming,image,G,T);
   if(fresh.length){
    saved={...incoming,faces:incoming.faces.filter(face=>fresh.some(valid=>valid.stickers===face.stickers))};
    acceptedAt=now;
    return {faces:fresh,state:'fresh',fresh:true};
   }
   rejected=true;
  }
  if(saved){
   if(now-acceptedAt>maxHold){saved=null;return {faces:[],state:rejected?'rejected':'expired',fresh:false};}
   const held=reproject(saved,image,G,T);
   if(held.length){
    saved={...saved,faces:saved.faces.filter(face=>held.some(valid=>valid.stickers===face.stickers))};
    return {faces:held,state:'held',fresh:false};
   }
   saved=null;return {faces:[],state:'changed',fresh:false};
  }
  return {faces:[],state:rejected?'rejected':'waiting',fresh:false};
 }
 return {update,reset};
}
return {reproject,sameAppearance,createCache};
});
