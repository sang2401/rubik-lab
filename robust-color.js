/* V3.2.9: robust sticker sampling, adapted from ductm54/rubik_solver
   and capped-LAB features from donsolo-khalifa/RubikSolver.
   MIT notices and pinned upstream revisions: THIRD_PARTY_COLOR.md. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikRobust=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const linear=Float64Array.from({length:256},(_,v)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});
const rgbToLab=rgb=>{
 const [r,g,b]=rgb.map(v=>linear[clamp(Math.round(v),0,255)]);
 const fn=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
 const x=fn((.4124*r+.3576*g+.1805*b)/.95047),y=fn(.2126*r+.7152*g+.0722*b),z=fn((.0193*r+.1192*g+.9505*b)/1.08883);
 return [116*y-16,500*(x-y),200*(y-z)];
};
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
// Port of upstream robustColor; bounded to at most 25 measured pixels per
// local patch and 9 patch representatives. Never invent a blended minority.
function dominant(samples){
 if(!samples.length)return {rgb:null,purity:0};
 const n=samples.length;
 if(samples.every(a=>a[0]===samples[0][0]&&a[1]===samples[0][1]&&a[2]===samples[0][2]))return {rgb:samples[0].slice(),purity:1};
 const labs=samples.map(rgbToLab),votes=new Uint16Array(n);
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(distance(labs[i],labs[j])<12){votes[i]++;votes[j]++;}
 let seed=0;for(let i=1;i<n;i++)if(votes[i]>votes[seed])seed=i;
 const use=samples.filter((_,i)=>distance(labs[i],labs[seed])<16);
 return {rgb:[0,1,2].map(k=>Math.round(use.reduce((s,p)=>s+p[k],0)/use.length)),purity:use.length/n};
}
function boundedPixels(pixels,max=25){
 if(pixels.length<=max)return pixels;
 return Array.from({length:max},(_,i)=>pixels[Math.floor((i+.5)*pixels.length/max)]);
}
// Center logo avoidance: nine ring positions with equal angular coverage.
// Other stickers retain the existing nine patches.
function offsets(center=false){
 if(center)return Array.from({length:9},(_,i)=>[.285*Math.cos(i*Math.PI*2/9),.285*Math.sin(i*Math.PI*2/9)]);
 return [-.22,0,.22].flatMap(y=>[-.22,0,.22].map(x=>[x,y]));
}
const hue=f=>f.h>=338?f.h-360:f.h;
const med=a=>{const b=[...a].sort((x,y)=>x-y),i=b.length>>1;return b.length%2?b[i]:(b[i-1]+b[i])/2;};
// Adapted from upstream's largest-gap split: two coherent groups are required,
// or two independently validated center references. Refuse a lone group.
function redOrangeSplit(features,refs={}){
 const r=refs.R,o=refs.O;
 if(r&&o){
  const a=hue(r),b=hue(o),split=(a+b)/2;
  if(b-a>=12&&b-a<=55&&split>=7&&split<=35)return {split,source:'centers'};
 }
 const xs=features.filter(f=>f&&f.s>=.40&&f.v>=.30&&hue(f)>=-22&&hue(f)<53).map(hue).sort((a,b)=>a-b);
 let best=null;
 for(let i=2;i<=xs.length-2;i++){
  const a=xs.slice(0,i),b=xs.slice(i),gap=b[0]-a[a.length-1],split=(b[0]+a[a.length-1])/2;
  if(gap<12||split<7||split>35||a[a.length-1]-a[0]>12||b[b.length-1]-b[0]>12||med(a)>17||med(b)<21)continue;
  if(!best||gap>best.gap)best={split,gap,source:'groups'};
 }
 return best;
}
function splitColor(f,split){
 const h=hue(f);if(!split||f.s<.16||f.v<.24||h< -22||h>=49)return null;
 return {color:h<split.split?'R':'O',margin:Math.abs(h-split.split),source:split.source};
}
// Port of chroma saturation feature, adapted to CIELAB L*=0..100,
// with a lower lightness weight for Rubik Lab's outdoor mode.
function cappedLab(lab){
 const [l,a,b]=lab,c=Math.hypot(a,b);
 const g=60*Math.min(c,30)/30;
 return [.24*l,c?g*a/c:0,c?g*b/c:0];
}
function cappedDistance(a,b){return distance(cappedLab(a),cappedLab(b));}
// Inspired by upstream's pale-red-is-orange fallback, but require clipping,
// a separately trusted saturated red center, and hue separation. This is
// only a provisional hypothesis; a red sticker can also be washed pink.
function salmonCandidate(rgb,f,refs){
 const red=refs.R,hh=hue(f),rh=red&&hue(red);
 return !!(red&&red.s>=.72&&rgb[0]>=247&&rgb[0]>=rgb[1]&&rgb[0]>=rgb[2]&&f.s>=.12&&f.s<=.52&&hh>=-4&&hh<=22&&hh-rh>=6&&!refs.O);
}
return {rgbToLab,dominant,boundedPixels,offsets,redOrangeSplit,splitColor,cappedLab,cappedDistance,salmonCandidate};
});
