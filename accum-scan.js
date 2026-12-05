/* V2.5 — conservative per-sticker capture. No synthetic RGB for clipped cells. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikAccum=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const median=a=>{const b=[...a].sort((x,y)=>x-y),n=b.length;return n?(n%2?b[n>>1]:(b[n/2-1]+b[n/2])/2):0;};
const max=a=>Math.max(...a);
const sat=a=>max(a)?(max(a)-Math.min(...a))/max(a):0;
const chroma=a=>{const s=a.reduce((n,x)=>n+x,0)||1;return a.map(v=>v/s);};
const dist=(a,b)=>Math.hypot(...chroma(a).map((v,i)=>v-chroma(b)[i]));
const good=s=>!!s&&Array.isArray(s.rgb)&&s.rgb.length===3&&s.rgb.every(x=>Number.isFinite(x)&&x>=0&&x<=255)&&!s.blocking&&!s.weak&&!s.severeGlare&&!s.severeDark&&!s.mixed&&max(s.rgb)>=43;
const canStart=s=>Array.isArray(s)&&s.length===9&&good(s[4])&&s.filter(good).length>=5;
// A common brightness shift is allowed, but local chroma or brightness changes
// in overlapping cells are not. The center alone never proves orientation.
function compare(anchor,samples){
 const pairs=[];
 for(let i=0;i<9;i++)if(anchor[i]&&good(samples[i]))pairs.push({i,a:anchor[i],b:samples[i].rgb});
 if(pairs.length<5||!pairs.some(p=>p.i===4))return {kind:'wait',overlap:pairs.length};
 const scale=median(pairs.map(p=>max(p.b)/Math.max(1,max(p.a))));
 if(scale<.45||scale>2.2)return {kind:'wait',overlap:pairs.length};
 const bad=pairs.some(p=>dist(p.a,p.b)>.085||Math.abs(sat(p.a)-sat(p.b))>.23||Math.abs(max(p.b)/(max(p.a)*scale)-1)>.32);
 return {kind:bad?'moved':'match',overlap:pairs.length,scale};
}
function motion(samples,previous){
 if(!previous)return Infinity;
 const m=compare(previous.map(s=>good(s)?s.rgb:null),samples);
 if(m.kind!=='match')return Infinity;
 return Math.abs(Math.log(m.scale))*20;
}
function create(target,samples,now){
 if(!canStart(samples))return null;
 return {target,anchor:samples.map(s=>good(s)?s.rgb.slice():null),cells:Array.from({length:9},()=>[]),start:now,level:0,mismatches:0,accepted:0,brackets:0,lastBracket:now,settleUntil:0,settleFrames:0,attempted:[],busy:false};
}
const counts=s=>s.cells.map(a=>a.length);
const complete=s=>counts(s).every(n=>n>=s.target);
const pending=s=>counts(s).map((n,i)=>n<s.target?i:-1).filter(i=>i>=0);
function ingest(state,samples){
 const m=compare(state.anchor,samples);
 if(m.kind==='wait')return {kind:'wait',saved:counts(state).filter(n=>n>=state.target).length};
 if(m.kind==='moved'){
   state.mismatches++;
   return {kind:state.mismatches>=2?'moved':'wait',saved:counts(state).filter(n=>n>=state.target).length};
 }
 state.mismatches=0;state.accepted++;
 for(let i=0;i<9;i++){
   if(!good(samples[i]))continue;
   if(!state.anchor[i]){
     // For matching only, normalize new anchors to the original frame's
     // brightness. Retain the original unscaled RGB for classification.
     const a=samples[i].rgb.map(x=>x/m.scale);
     if(max(a)>275||max(a)<25)continue;
     state.anchor[i]=a;
   }
   if(state.cells[i].length<state.target)state.cells[i].push({...samples[i],rgb:samples[i].rgb.slice(),level:state.level});
 }
 return {kind:complete(state)?'complete':'accepted',saved:counts(state).filter(n=>n>=state.target).length};
}
function representative(list){
 const by=new Map();
 for(const s of list){if(!by.has(s.level))by.set(s.level,[]);by.get(s.level).push(s);}
 const groups=[...by.values()];
 const quality=g=>median(g.map(s=>Math.abs(max(s.rgb)-170)/510+(s.recovered?.20:0)+(s.unreliable?.18:0)+(s.washed?.28:0)+(s.glare||0)*1.2+(s.specular||0)*1.3+(s.reflectionPatches||0)*.06+(s.dark||0)*.7+(s.variation||0)/500));
 groups.sort((a,b)=>(b.length>=3)-(a.length>=3)||quality(a)-quality(b)||b.length-a.length);
 const g=groups[0],rgb=[0,1,2].map(k=>median(g.map(s=>s.rgb[k])));
 const variation=median(g.map(s=>Math.hypot(...s.rgb.map((v,k)=>v-rgb[k]))));
 const reasons=[...new Set(g.flatMap(s=>s.reasons||[]))];
 if(groups.length>1)reasons.push('nhiều mức phơi sáng');
 if(variation>12)reasons.push('mẫu màu dao động');
 return {...g[0],rgb,variation,washed:g.some(s=>s.washed),blocking:false,weak:false,severeGlare:false,severeDark:false,mixed:false,unreliable:g.some(s=>s.unreliable)||groups.length>1||variation>12,reasons,levels:groups.length,sampleCount:list.length};
}
function finish(state){if(!complete(state))return null;return state.cells.map(representative);}
// V3.2.11: consume only measured samples available at the instant of the tap.
// Keep a blocked current cell blocked, even if an earlier frame looked good.
// A short buffer affects confidence, not whether the shutter can finish.
function finishInstant(state,samples,{stable=true,minSamples=3}={}){
 if(!Array.isArray(samples)||samples.length!==9)return null;
 const matched=state&&Array.isArray(state.cells)&&state.cells.length===9&&compare(state.anchor,samples).kind==='match';
 const selected=samples.map((current,i)=>{
  if(!good(current))return {...current,rgb:null,blocking:true,unreliable:true,instantFew:true,sampleCount:0,reasons:[...new Set([...(current?.reasons||[]),'thiếu dữ liệu màu · chụp lại'])]};
  const history=matched?state.cells[i].filter(good):[];
  // The latest frame may already be included in the rolling buffer.
  // Never add it a second time or pad to the desired target.
  const use=history.length?history:[{...current,level:0}];
  const result=representative(use),few=use.length<minSamples||!stable;
  const reasons=[...new Set([...(result.reasons||[]),...(current.reasons||[]),...(few?['ít mẫu ổn định · đối chiếu màu thật']:[])])];
  return {...result,washed:!!(result.washed||current.washed),recovered:!!(result.recovered||current.recovered),unreliable:!!(result.unreliable||current.unreliable),variation:Math.max(result.variation||0,current.variation||0),glare:Math.max(result.glare||0,current.glare||0),specular:Math.max(result.specular||0,current.specular||0),reflectionPatches:Math.max(result.reflectionPatches||0,current.reflectionPatches||0),instantFew:few,sampleCount:use.length,reasons};
 });
 return {selected,matched:!!matched,blocked:selected.map((s,i)=>s.blocking?i:-1).filter(i=>i>=0)};
}
// Try distinct, bounded exposure levels only for still-missing stickers.
function bracket(state,samples,method,range,base,current){
 if(!Number.isFinite(base)||!Number.isFinite(current)||!range||state.brackets>=3)return null;
 const missing=pending(state);
 const glare=missing.filter(i=>samples[i]?.severeGlare||samples[i]?.glare>=.12).length;
 const dark=missing.filter(i=>samples[i]?.severeDark||samples[i]?.dark>=.25).length;
 if(!glare&&!dark)return null;
 const dir=glare>=dark?-1:1;
 const step=Number.isFinite(range.step)&&range.step>0?range.step:.01;
 for(const magnitude of [1,2,3]){
  const raw=method==='compensation'?base+dir*magnitude*Math.max(.65,step):base*Math.pow(dir<0?.60:1.55,magnitude);
  const v=Math.max(range.min,Math.min(range.max,range.min+Math.round((raw-range.min)/step)*step));
  if(Math.abs(v-current)<Math.max(step*.6,.005)||state.attempted.some(a=>Math.abs(a-v)<Math.max(step*.6,.005)))continue;
  return v;
 }
 return null;
}
// Normalize brightness for Lab color matching without manufacturing clipped RGB.
function normalizedRgb(rgb){const hi=max(rgb);return hi>0?rgb.map(x=>x*185/hi):rgb.slice();}
return {good,canStart,compare,motion,create,counts,complete,pending,ingest,finish,finishInstant,bracket,normalizedRgb};
});
