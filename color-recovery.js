/* V3.2.9: conservative chromatic direction under neutral veiling light. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./robust-color.js'):root.RubikRobust);if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikColor=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Robust){
'use strict';
const colors=['W','R','O','Y','G','B'];
// Nominal references are NOT camera calibration.
const nominal={W:[225,225,225],R:[190,38,33],O:[221,112,31],Y:[223,203,35],G:[37,157,65],B:[36,88,187]};
const gap=(a,b)=>Math.abs(((a-b+540)%360)-180);
function rgbFeature(rgb){
 const [r,g,b]=rgb.map(v=>v/255),v=Math.max(r,g,b),lo=Math.min(r,g,b),d=v-lo;
 let h=0;if(d){h=(v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d)*60;h=(h+360)%360;}
 return {h,s:v?d/v:0,v};
}
const pale=f=>f.v>=.58&&f.s>=.10&&f.s<=.56&&f.v*f.s*255>=24;
const paleRgb=rgb=>Array.isArray(rgb)&&pale(rgbFeature(rgb));
function trustCenter(f,color,optical){
 if(!f||!colors.includes(color)||optical&&(optical.blocking||optical.unreliable||optical.recovered||optical.severeGlare||optical.severeDark||optical.variation>12||optical.washed))return false;
 if(color==='W')return f.v>=.38&&f.v<.98&&f.s<=.18;
 const ranges={R:22,O:22,Y:23,G:44,B:45};
 return f.v>=.24&&f.s>=.34&&!pale(f)&&gap(f.h,rgbFeature(nominal[color]).h)<=ranges[color];
}
function referenceSet(measured,feature){return Object.fromEntries(colors.map(c=>[c,measured[c]||feature(nominal[c])]));}
// Hue survives common brightness scaling and additive neutral light until
// clipping/noise. Limit the alternate cost to bright, pale, measurable color.
function cost(f,ref,color,baseDistance){
 const base=baseDistance(f,ref);
 if(!pale(f))return base;
 if(color==='W')return base+(f.s>=Math.max(.14,ref.s+.06)?18:0);
 const angle=gap(f.h,ref.h);
 if(ref.s<.35||f.s>ref.s*.86||angle>35)return base;
 const hueCost=5+.95*angle+Math.max(0,.24-f.s)*42;
 const capped=Robust&&f.lab&&ref.lab?Robust.cappedDistance(f.lab,ref.lab)+6:Infinity;
 return Math.min(base,hueCost,capped);
}
function adaptedCost(f,ref,color,baseDistance,split=null){
 const raw=cost(f,ref,color,baseDistance),s=Robust?.splitColor(f,split);
 return raw+(s&&s.margin>=5&&['R','O'].includes(color)&&color!==s.color?Math.min(18,s.margin*1.3):0);
}
function rank(f,refs,distance){return colors.map(c=>({color:c,cost:adaptedCost(f,refs[c],c,distance,refs.roSplit)})).sort((a,b)=>a.cost-b.cost);}
function washedPrediction(f,measured,feature,distance){
 if(!pale(f))return null;
 const refs=referenceSet(measured,feature);refs.roSplit=measured.roSplit;
 const r=rank(f,refs,distance),first=r[0];
 return {color:first.color,margin:Math.min(7,r[1].cost-first.cost),distance:first.cost,lowLight:false,provisional:!measured[first.color],washed:true};
}
function sanitizeVotes(v){
 if(!v||typeof v!=='object')return {};
 return Object.fromEntries(colors.filter(c=>Number.isSafeInteger(v[c])&&v[c]>0).map(c=>[c,Math.min(128,v[c])]));
}
function voteFace(v){return Array.isArray(v)&&v.length===9?v.map(sanitizeVotes):null;}
function aiPenalty(votes,color,consensus,uncertain){
 const ai=consensus(sanitizeVotes(votes));
 return !ai||ai.color===color?0:uncertain?16:5;
}
function highlightHint(samples,expected){
 const center=samples?.[4];
 if(!center?.rgb||expected==='W'||!nominal[expected]||center.blocking)return 0;
 const f=rgbFeature(center.rgb),angle=gap(f.h,rgbFeature(nominal[expected]).h);
 return f.v>=.78&&f.s>=.12&&f.s<.36&&angle<=23&&samples.filter(s=>s.rgb&&paleRgb(s.rgb)).length>=3?-1:0;
}
return {colors,nominal,gap,rgbFeature,pale,paleRgb,trustCenter,referenceSet,cost,adaptedCost,rank,washedPrediction,sanitizeVotes,voteFace,aiPenalty,highlightHint};
});
