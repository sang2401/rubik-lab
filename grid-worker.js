/* V3.1 hybrid inference. Frames remain on the device. */
'use strict';
importScripts('outdoor.js?v=2.5','grid-model.js?v=3.0','grid-auto.js?v=3.2','grid-track.js?v=3.2','yolo-adapter.js?v=3.2.1');
const engine=RubikTrack.create(RubikGrid,RubikOutdoor,RubikGridModel);
let session=null,nextYolo=0,zoomNext=false,lastDiagnostic=null,queue=Promise.resolve(),runtimeLoaded=false;
function resetYolo(){nextYolo=0;zoomNext=false;lastDiagnostic=null;}
const cdn='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
async function unload(){const old=session;session=null;resetYolo();engine.reset();if(old)await old.release();}
async function handle(m){
 if(m.kind==='reset'){engine.reset();resetYolo();return {kind:'reset'};}
 if(m.kind==='unload'){await unload();return {kind:'unloaded'};}
 if(m.kind==='load'){
  await unload();
  if(!(m.buffer instanceof ArrayBuffer)||m.buffer.byteLength<100000||m.buffer.byteLength>30*1024*1024)throw Error('Invalid ONNX file size');
  if(!runtimeLoaded){importScripts(cdn+'ort.wasm.min.js');ort.env.wasm.wasmPaths=cdn;ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;runtimeLoaded=true;}
  const candidate=await ort.InferenceSession.create(new Uint8Array(m.buffer),{executionProviders:['wasm'],graphOptimizationLevel:'all'});
  try{
   if(candidate.inputNames.length!==1||candidate.outputNames.length!==1)throw Error('Expected one input and one output');
   await RubikYolo.infer(candidate,ort,{width:64,height:64,data:new Uint8ClampedArray(64*64*4)},RubikGrid);
   session=candidate;return {kind:'loaded'};
  }catch(e){await candidate.release();throw e;}
 }
 if(m.kind!=='frame')throw Error('Unknown request');
 const {width,height,buffer}=m;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>480*480||!(buffer instanceof ArrayBuffer)||buffer.byteLength!==width*height*4)throw Error('Invalid frame');
 const image={width,height,data:new Uint8ClampedArray(buffer)};
 let external=null,modelError=null;
 if(session&&Date.now()>=nextYolo){
  const start=Date.now(),zoom=zoomNext;
  try{
   const d=await RubikYolo.inferDetailed(session,ort,image,RubikGrid,zoom);
   external=d.faces;
   const elapsed=Date.now()-start;
   lastDiagnostic={stickers:d.stickers,strong:d.strong,faces:d.faces.length,elapsed,zoom,relaxed:d.relaxed};
   zoomNext=d.faces.length?false:!zoom;
   // Slow phone inference must not starve the light detector and tracking.
   nextYolo=Date.now()+Math.max(750,elapsed>1000?Math.min(12000,elapsed*3):750);
  }catch(e){modelError=String(e?.message||e);await unload();}
 }
 const result=engine.process(image,external,{expected:m.expected,capturing:m.capturing===true});
 return {...result,modelReady:!!session,modelError,diagnostic:lastDiagnostic};
}
self.onmessage=e=>{
 const m=e.data||{};
 queue=queue.then(async()=>{try{const result=await handle(m);self.postMessage({id:m.id,result});}catch(err){engine.reset();self.postMessage({id:m.id,error:String(err?.message||err)});}});
};
