/* Revalidate delayed YOLO coordinates and colors against current pixels. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikYoloBridge=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function rgbAt(image,p){
 const x=Math.round(p.x),y=Math.round(p.y);
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||y<0||x>=image.width||y>=image.height)return null;
 const j=(y*image.width+x)*4;return [image.data[j],image.data[j+1],image.data[j+2]];
}
function sameAppearance(a,b,ma,mb,G){
 const offsets=[.08,.24,.40,.50,.60,.76,.92];
 for(let row=0;row<3;row++)for(let col=0;col<3;col++){
  let diff=0,center=0,n=0,cn=0;
  for(const y of offsets)for(const x of offsets){
   const A=rgbAt(a,G.point(ma,col+x,row+y)),B=rgbAt(b,G.point(mb,col+x,row+y));
   if(!A||!B)return false;
   const d=(Math.abs(A[0]-B[0])+Math.abs(A[1]-B[1])+Math.abs(A[2]-B[2]))/3;
   diff+=d;n++;if(x>=.24&&x<=.76&&y>=.24&&y<=.76){center+=d;cn++;}
  }
  if(diff/n>20||center/cn>18)return false;
 }
 return true;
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
  }
  if(map)out.push({...face,map,centers:Array.from({length:9},(_,i)=>G.point(map,i%3+.5,(i/3|0)+.5))});
 }
 return out;
}
return {reproject,sameAppearance};
});
