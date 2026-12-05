/* Outdoor scan quality: raw RGB only, no attempt to recover clipped pixels. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./binary-vision.js'):root.RubikBinary,typeof module==='object'&&module.exports?require('./robust-color.js'):root.RubikRobust);if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikOutdoor=api;})(typeof globalThis!=='undefined'?globalThis:this,function(Binary,Robust){
'use strict';
const median=a=>{const b=[...a].sort((x,y)=>x-y),m=b.length>>1;return b.length?(b.length%2?b[m]:(b[m-1]+b[m])/2):0;};
const max=a=>Math.max(...a),min=a=>Math.min(...a),sat=a=>max(a)?(max(a)-min(a))/max(a):0;
const chroma=a=>{const s=a[0]+a[1]+a[2]||1;return a.map(v=>v/s);};
const chromaDist=(a,b)=>Math.hypot(...chroma(a).map((v,k)=>v-chroma(b)[k]));
const rgbMed=a=>[0,1,2].map(k=>median(a.map(p=>p[k])));
const fraction=(a,f)=>a.length?a.filter(f).length/a.length:0;
// When LAB splits the same sticker only by lightness, keep real measured RGB.
// Require a large chromatic majority; never bypass clipped/dark pixel checks.
const sameChroma=(a,b)=>chromaDist(a,b)<=.055&&Math.abs(sat(a)-sat(b))<=.14;
function patch(data){
 const n=data.length/4,all=Array.from({length:3},()=>new Uint32Array(256)),clean=Array.from({length:3},()=>new Uint32Array(256));
 let glare=0,dark=0,neutralBright=0,channelClip=0,valid=0;
 const mask=Binary?.glareMask(data),pixels=[];
 for(let i=0;i<data.length;i+=4){
  const r=data[i],g=data[i+1],b=data[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);
  all[0][r]++;all[1][g]++;all[2][b]++;
  if(hi>=248)channelClip++;
  if(lo>=246||mask?.mask[i/4]){glare++;continue;}
  if(hi<=35){dark++;continue;}
  if(lo>=205&&hi>=230&&(hi-lo)/hi<.11)neutralBright++;
  clean[0][r]++;clean[1][g]++;clean[2][b]++;valid++;pixels.push([r,g,b]);
 }
 const histMedian=(h,count)=>{let sum=0;for(let v=0;v<256;v++){sum+=h[v];if(sum>=Math.max(1,count/2))return v;}return 0;};
 const bounded=Robust?.boundedPixels(pixels)||[],mode=Robust?.dominant(bounded);
 const medianRgb=(valid?clean:all).map(h=>histMedian(h,valid||n));
 const chromaAgreement=fraction(bounded,p=>sameChroma(p,medianRgb));
 const shadeOnly=!!mode&&mode.purity<.66&&bounded.length>=5&&chromaAgreement>=.80;
 const rgb=mode?.purity>=.66?mode.rgb:medianRgb;
 return {rgb,shadeOnly,purity:shadeOnly?chromaAgreement:mode?.purity??(valid?1:0),glare:glare/n,dark:dark/n,neutralBright:neutralBright/n,channelClip:channelClip/n,valid:valid/n,specular:(mask?.specular||0)/n};
}
function sticker(ctx,cx,cy,cell,center=false){
 const r=Math.max(3,Math.round(cell*.07)),ps=[];
 for(const [dx,dy] of samplingOffsets(center))ps.push(patch(ctx.getImageData(Math.round(cx+dx*cell-r),Math.round(cy+dy*cell-r),2*r,2*r).data));
 return summarize(ps);
}
function samplingOffsets(center=false){return Robust?Robust.offsets(center):[-.22,0,.22].flatMap(y=>[-.22,0,.22].map(x=>[x,y]));}
function summarize(ps){
 const reflections=Binary?.patchReflections(ps)||new Set();
 const clean=ps.filter(p=>p.valid>=.65&&p.glare<.28&&p.dark<.35&&(p.purity??1)>=.66&&!reflections.has(p));
 const colored=clean.filter(p=>sat(p.rgb)>.22&&max(p.rgb)>55);
 const coloredMajority=colored.length>=Math.ceil(ps.length*.5);
 const chosen=(coloredMajority?clean.filter(p=>!(p.neutralBright>.35&&sat(p.rgb)<.16)):clean);
 const mode=Robust?.dominant(chosen.map(p=>p.rgb));
 const rgb=chosen.length>=5&&mode?.purity>=.67?mode.rgb:rgbMed((chosen.length>=3?chosen:ps).map(p=>p.rgb));
 const glare=ps.reduce((a,p)=>a+p.glare,0)/ps.length,dark=ps.reduce((a,p)=>a+p.dark,0)/ps.length;
 const hot=fraction(ps,p=>p.glare>.25||reflections.has(p)||(coloredMajority&&p.neutralBright>.3&&sat(p.rgb)<.18));
 const shadow=fraction(ps,p=>p.dark>.35),coloredClip=fraction(ps,p=>p.channelClip>.7&&sat(p.rgb)>.12);
 const off=fraction(chosen.length?chosen:ps,p=>chromaDist(p.rgb,rgb)>.13);
 const levels=(chosen.length?chosen:ps).map(p=>max(p.rgb)).sort((a,b)=>a-b);
 const brightnessSpread=levels[Math.floor((levels.length-1)*.85)]-levels[Math.floor((levels.length-1)*.15)];
 const severeGlare=glare>=.12||hot>=.22;
 const severeDark=dark>=.25||shadow>=.34||max(rgb)<43;
 const shadeOnly=!!mode&&mode.purity<.67&&chosen.length>=5&&fraction(chosen,p=>sameChroma(p.rgb,rgb))>=.80;
 const mixed=chosen.length<5||(mode&&mode.purity<.67&&!shadeOnly)||off>=.26||(brightnessSpread>100&&levels[0]<65);
 const reasons=[];
 if(severeGlare||hot>0||glare>.025)reasons.push('chói');
 const specular=ps.reduce((a,p)=>a+(p.specular||0),0)/ps.length;
 if(specular>.015||reflections.size)reasons.push('phản chiếu · đã loại vùng nghi ngờ');
 if(severeDark||shadow>0||dark>.05)reasons.push('tối');
 if(mixed||off>0||brightnessSpread>70)reasons.push('không đều');
 if(ps.some(p=>(p.purity??1)<.80&&p.valid>=.65)||(mode&&mode.purity<.80&&chosen.length>=5&&!shadeOnly))reasons.push('nhóm màu không đồng nhất');
 if(coloredClip>=.55)reasons.push('kênh màu bão hòa');
 const recovered=severeGlare&&!severeDark&&!mixed&&fraction(ps,p=>p.glare>=.85)<.22&&coloredMajority&&chosen.length>=6&&off<.15&&max(rgb)<240&&chosen.every(p=>p.glare<.08&&p.valid>=.85);
 const blocking=(severeGlare&&!recovered)||severeDark||mixed;
 return {rgb,shadeOnly,purity:shadeOnly?fraction(chosen,p=>sameChroma(p.rgb,rgb)):mode?.purity??0,glare,dark,hot,shadow,specular,reflectionPatches:reflections.size,variation:brightnessSpread,severeGlare:severeGlare&&!recovered,recovered,severeDark,mixed,blocking,unreliable:reasons.length>0,weak:chosen.length<5,reasons};
}
function assess(samples){
 if(!samples||samples.length!==9)return {ok:false,type:'wait',message:'Chưa đủ dữ liệu ánh sáng',exposureHint:0};
 const glare=[],dark=[],mixed=[],poor=[];
 samples.forEach((s,i)=>{if(s.severeGlare)glare.push(i+1);if(s.severeDark)dark.push(i+1);if(s.mixed)mixed.push(i+1);if(s.unreliable)poor.push(i+1);});
 const bad=[...new Set([...glare,...dark,...mixed])].sort((a,b)=>a-b);
 const type=glare.length&&dark.length?'mixed':glare.length?'glare':dark.length?'dark':mixed.length?'mixed':'ok';
 // Do not chase opposing exposure problems or a single localized reflection.
 const exposureHint=glare.length&&!dark.length&&(glare.length>=2||samples.some(s=>s.glare>=.30))?-1:dark.length>=2&&!glare.length?1:0;
 const parts=[];if(glare.length)parts.push('chói: '+glare.join(', '));if(dark.length)parts.push('tối: '+dark.join(', '));if(mixed.length)parts.push('không đều: '+mixed.join(', '));
 return {ok:!bad.length,type,blown:glare.length,shadow:dark.length,poor:poor.length,bad,exposureHint,
  message:bad.length?'⚠ Ô '+parts.join(' · ')+'. Đổi góc hoặc vào bóng râm.':poor.length?'Ánh sáng dùng được · Kiểm tra ô '+poor.join(', '):'Ánh sáng đều · 9 ô đủ dữ liệu'};
}
function motion(samples,previous){if(!previous)return Infinity;return max(samples.map((s,i)=>Math.hypot(...s.rgb.map((v,k)=>(v-previous[i][k])*.7))));}
function exposureStep(prev,method,direction,range){
 const step=Number.isFinite(range.step)&&range.step>0?range.step:.01;
 let next=method==='compensation'?prev+direction*Math.max(.35,step):prev*(direction<0?.67:1.35);
 next=range.min+Math.round((next-range.min)/step)*step;
 return Math.max(range.min,Math.min(range.max,next));
}
// Estimate bounded neutral correction only from a verified, unclipped white center.
function neutralGain(rgb){if(!rgb||min(rgb)<65||max(rgb)>240||sat(rgb)>.29)return [1,1,1];const m=rgb.reduce((a,b)=>a+b,0)/3;return rgb.map(v=>Math.max(.82,Math.min(1.22,m/v)));}
return {patch,sticker,samplingOffsets,summarize,assess,motion,exposureStep,neutralGain};
});
