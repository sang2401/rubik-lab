/* V3.2.6: rolling local RGB and independent YOLO evidence, before shutter. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikPreCapture=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const COLORS=['W','Y','G','B','R','O'];
const emptyVotes=()=>Array.from({length:9},()=>({}));
function addVotes(votes,stickers,samples,A){
 if(!Array.isArray(stickers)||stickers.length!==9)return;
 stickers.forEach((y,i)=>{
  if(y&&COLORS.includes(y.color)&&Number.isFinite(y.confidence)&&y.confidence>=.80&&A.good(samples[i])&&!samples[i].washed&&!samples[i].recovered&&!samples[i].unreliable&&!(samples[i].glare>.025)&&!(samples[i].specular>.015)&&!samples[i].reflectionPatches)votes[i][y.color]=(votes[i][y.color]||0)+1;
 });
}
function consensus(votes){
 const ranked=Object.entries(votes||{}).filter(([c,n])=>COLORS.includes(c)&&Number.isFinite(n)&&n>0).sort((a,b)=>b[1]-a[1]);
 const total=ranked.reduce((s,x)=>s+x[1],0);
 if(!ranked.length||ranked[0][1]<3||ranked[0][1]/total<.8)return null;
 return {color:ranked[0][0],count:ranked[0][1],total};
}
function fuse(prediction,votes,optical=null){
 const ai=consensus(votes);
 if(!ai)return {color:prediction.color,agrees:false,conflict:false,usedYolo:false};
 const clean=!prediction.unknown&&(!optical||!optical.washed&&!optical.unreliable&&!optical.recovered&&!optical.blocking&&!(optical.glare>.025)&&!(optical.specular>.015)&&!optical.reflectionPatches);
 if(ai.color===prediction.color)return {color:prediction.color,agrees:clean,conflict:false,usedYolo:false};
 // A repeated high-confidence AI prediction can assist an uncertain RGB result.
 // Disagreement is ALWAYS flagged for human review; never override strong RGB.
 const weak=clean&&(prediction.provisional||prediction.margin<8);
 return {color:weak?ai.color:prediction.color,agrees:false,conflict:true,usedYolo:weak};
}
function create(A,{maxAge=6500,maxFrames=36,freshMs=700}={}){
 let frames=[],key=null,state=null;
 function reset(){frames=[];key=null;state=null;}
 function trim(now){frames=frames.filter(f=>now-f.at<=maxAge&&f.at<=now).slice(-maxFrames);}
 function build(target){
  let s=null;
  for(const f of frames){
   if(!s){
    s=A.create(target,f.samples,f.at);
    if(!s)continue;
    s.yoloVotes=emptyVotes();s.usedPartial=false;
   }
   const r=A.ingest(s,f.samples);
   if(r.kind!=='accepted'&&r.kind!=='complete'){
    // Do not combine samples across ambiguous or changed appearances.
    s=A.create(target,f.samples,f.at);
    if(!s)continue;
    s.yoloVotes=emptyVotes();s.usedPartial=false;
    A.ingest(s,f.samples);
   }
   s.usedPartial=s.usedPartial||f.samples.some(x=>!A.good(x));
   addVotes(s.yoloVotes,f.yolo,f.samples,A);
  }
  return s;
 }
 function valid(now){return !!state&&!!frames.length&&now>=frames[frames.length-1].at&&now-frames[frames.length-1].at<=freshMs;}
 function status(now=Date.now()){
  if(!valid(now))return {ready:false,saved:0,target:state?.target||0,frames:0,aiCells:0};
  const saved=A.counts(state).filter(n=>n>=state.target).length;
  return {ready:saved===9,saved,target:state.target,frames:frames.length,aiCells:state.yoloVotes.filter(v=>!!consensus(v)).length};
 }
 function push(samples,{key:nextKey,frameKey,at=Date.now(),now=Date.now(),target=12,yolo=null}={}){
  if(nextKey!==key){reset();key=nextKey;}
  trim(now);
  if(!frames.length)state=null;
  if(!A.canStart(samples)||now-at>freshMs||at>now){reset();return status(now);}
  if(frames.some(f=>f.id===frameKey))return status(now);
  const last=frames[frames.length-1];
  // A gap or nonmatching face resets the rolling evidence immediately.
  if(last&&(at-last.at>freshMs||at<last.at||A.compare(last.samples.map(s=>A.good(s)?s.rgb:null),samples).kind!=='match'||state&&A.compare(state.anchor,samples).kind!=='match')){
   reset();key=nextKey;
  }
  const copy=samples.map(s=>({...s,rgb:s.rgb.slice(),reasons:Array.isArray(s.reasons)?s.reasons.slice():[]}));
  const ai=Array.isArray(yolo)?yolo.map(x=>x?{color:x.color,confidence:x.confidence}:null):null;
  frames.push({id:frameKey,at,samples:copy,yolo:ai});trim(now);
  state=build(target);
  return status(now);
 }
 function take(samples,{key:nextKey,target=12,now=Date.now()}={}){
  if(nextKey!==key||!valid(now)||!A.canStart(samples)||A.compare(state.anchor,samples).kind!=='match'){reset();return null;}
  trim(now);state=build(target);
  if(!valid(now)){reset();return null;}
  const result=state;result.start=now;result.lastBracket=now;result.mismatches=0;
  reset();return result;
 }
 function evidence(now=Date.now()){return valid(now)?state.yoloVotes.map(v=>({...v})):emptyVotes();}
 return {push,take,status,reset,evidence};
}
return {create,addVotes,emptyVotes,consensus,fuse};
});
