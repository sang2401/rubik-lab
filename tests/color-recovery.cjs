const C=require('../color-recovery.js'),P=require('../pre-capture.js'),A=require('../accum-scan.js');
const checks=[];function ok(v,n){if(!v)throw Error(n);checks.push(n);}
const feature=rgb=>({...C.rgbFeature(rgb),rgb});
const dist=(a,b)=>Math.hypot(...a.rgb.map((v,i)=>v-b.rgb[i]))*.5;
const refs=C.referenceSet({},feature),veil=(rgb,t,light=245)=>rgb.map(v=>Math.round(v*(1-t)+light*t));
for(const k of ['R','O','Y','G','B']){
 const rgb=C.nominal[k],washed=veil(rgb,.65),p=C.washedPrediction(feature(washed),refs,feature,dist);
 ok(C.gap(feature(rgb).h,feature(washed).h)<2,k+' hue survives neutral veil');
 ok(p&&p.color===k&&p.margin<=7,k+' plausible color retains uncertainty');
}
ok(C.washedPrediction(feature([230,230,230]),refs,feature,dist)===null,'white not artificially recolored');
ok(C.trustCenter(feature([220,220,220]),'W'),'normal white calibrates');
ok(!C.trustCenter(feature([250,250,250]),'W'),'near clipped white not calibration');
ok(C.trustCenter(feature(C.nominal.R),'R'),'clear chromatic center calibrates');
ok(!C.trustCenter(feature(veil(C.nominal.R,.65)),'R'),'pale center not calibration');
ok(!C.trustCenter(feature(C.nominal.R),'R',{unreliable:true}),'uncertain center not calibration');
ok(!C.trustCenter(feature(C.nominal.B),'R'),'wrong color not calibration');
ok(C.referenceSet({R:feature([185,40,35])},feature).R.rgb[0]===185,'measured reference precedence');
ok(C.referenceSet({},feature).B.rgb[2]===187,'nominal fallback');
const votes=C.sanitizeVotes({R:4,W:-2,B:0.7,O:999,garbage:12});
ok(votes.R===4&&votes.O===128&&!('W'in votes)&&!('B'in votes)&&!('garbage'in votes),'storage sanitized');
ok(C.voteFace(null)===null&&C.voteFace(Array(9).fill({R:4})).length===9,'old saved progress compatible');
ok(C.aiPenalty({R:4},'O',P.consensus,true)===16&&C.aiPenalty({R:4},'R',P.consensus,true)===0,'AI contributes to global cost');
ok(C.aiPenalty({R:2},'O',P.consensus,true)===0,'weak AI evidence ignored');
const clean=Array.from({length:9},()=>({rgb:[190,40,35]})),washed=clean.map(s=>({...s,rgb:veil(s.rgb,.65),washed:true}));
const pv=P.emptyVotes(),ai=Array.from({length:9},()=>({color:'R',confidence:.95}));
P.addVotes(pv,ai,washed,A);ok(pv.every(v=>!v.R),'washed samples do not manufacture consensus');
P.addVotes(pv,ai,clean,A);ok(pv.every(v=>v.R===1),'fresh clean AI vote retained');
ok(!P.fuse({color:'R',margin:4,provisional:true},{R:4},washed[0]).agrees,'washed samples retain uncertainty');
const cache=P.create(A);
for(let i=1;i<=4;i++)cache.push(clean,{key:'k',frameKey:String(i),at:i*100,now:i*100,target:12,yolo:ai});
ok(cache.evidence(400)[0].R===4&&Object.keys(cache.evidence(1200)[0]).length===0,'live evidence expires');
const mixed={target:6,cells:Array.from({length:9},()=>[...Array(3).fill({...washed[0],level:0}),...Array(3).fill({...clean[0],level:1})])};
ok(A.finish(mixed)[0].rgb[0]===190&&!A.finish(mixed)[0].washed,'multi-exposure prefers nonwashed measured color');
const bright=Array.from({length:9},()=>({rgb:veil([190,40,35],.67)}));
ok(C.highlightHint(bright,'R')===-1&&C.highlightHint(bright,'W')===0,'bounded exposure hint for washed chromatic center');
ok(C.highlightHint(clean,'R')===0,'normal color no exposure hint');
module.exports=checks;
if(require.main===module)console.log(JSON.stringify(checks,null,2));
