/* V3.2.3: ONNX has a dedicated worker, independent of camera tracking. */
'use strict';
importScripts('grid-auto.js?v=3.2','yolo-adapter.js?v=3.2.2');
const cdn='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';
let session=null,runtimeLoaded=false,queue=Promise.resolve();
async function unload(){const old=session;session=null;if(old)await old.release();}
async function handle(m){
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
 if(m.kind!=='detect'||!session)throw Error('YOLO chưa nạp');
 const {width,height,buffer}=m;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>480*480||!(buffer instanceof ArrayBuffer)||buffer.byteLength!==width*height*4)throw Error('Invalid frame');
 const start=Date.now();
 const d=await RubikYolo.inferDetailed(session,ort,{width,height,data:new Uint8ClampedArray(buffer)},RubikGrid,!!m.zoom);
 return {faces:d.faces,width,height,buffer,diagnostic:{stickers:d.stickers,strong:d.strong,faces:d.faces.length,elapsed:Date.now()-start,zoom:!!m.zoom,relaxed:d.relaxed}};
}
self.onmessage=e=>{
 const m=e.data||{};
 queue=queue.then(async()=>{try{const result=await handle(m);self.postMessage({id:m.id,result},result.buffer?[result.buffer]:[]);}catch(err){self.postMessage({id:m.id,error:String(err?.message||err)});}});
};
