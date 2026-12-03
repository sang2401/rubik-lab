/* V3.2.4: isolated worker channels, one in-flight job per channel. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikInference=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function channel(factory,onFailure){
 let worker=null,serial=0,pending=new Map();
 function close(reason,notify=true){
  if(worker){worker.terminate();worker=null;}
  for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(reason));}pending.clear();if(notify)onFailure(reason);
 }
 function ensure(){
  if(worker)return worker;
  const w=worker=factory();
  w.onmessage=e=>{if(w!==worker)return;const m=e.data||{},p=pending.get(m.id);if(!p)return;pending.delete(m.id);clearTimeout(p.timer);if(m.error)p.reject(Error(m.error));else p.resolve(m.result);};
  w.onerror=()=>{if(w===worker)close('Worker không hoạt động');};
  w.onmessageerror=()=>{if(w===worker)close('Worker không đọc được dữ liệu');};
  return w;
 }
 function request(kind,fields={},transfer=[],timeout=6000){
  return new Promise((resolve,reject)=>{
   let w;try{w=ensure();}catch(e){reject(e);return;}
   const id=++serial,timer=setTimeout(()=>close('Xử lý AI quá lâu'),timeout);
   pending.set(id,{resolve,reject,timer});
   try{w.postMessage({id,kind,...fields},transfer);}catch(e){clearTimeout(timer);pending.delete(id);reject(e);}
  });
 }
 return {request,close,exists:()=>!!worker};
}
function create(lightFactory,yoloFactory,onFailure=()=>{},onYoloUpdate=()=>{}){
 let loaded=false,epoch=0,modelEpoch=0,busy=false,seed=null,diagnostic=null,error=null,nextYolo=0,zoom=false,timeout=30000;
 const light=channel(lightFactory,onFailure);
 function report(){onYoloUpdate();}
 const yolo=channel(yoloFactory,reason=>{loaded=false;busy=false;seed=null;error=reason;modelEpoch++;report();});
 function reset(){epoch++;seed=null;diagnostic=null;nextYolo=0;zoom=false;if(light.exists())void light.request('reset').catch(()=>{});}
 function close(reason,notify=true){modelEpoch++;loaded=false;busy=false;error=notify?reason:null;reset();light.close(reason,false);yolo.close(reason,false);if(notify)onFailure(reason);report();}
 async function load(buffer){
  modelEpoch++;loaded=false;busy=false;error=null;seed=null;diagnostic=null;timeout=30000;
  const r=await yolo.request('load',{buffer},[buffer],90000);loaded=r?.kind==='loaded';nextYolo=0;report();return loaded;
 }
 async function unload(){modelEpoch++;loaded=false;busy=false;error=null;reset();yolo.close('YOLO đã tắt',false);report();}
 function schedule(image){
  if(!loaded||busy||Date.now()<nextYolo)return;
  const e=epoch,m=modelEpoch,start=Date.now(),buffer=image.data.slice().buffer;
  busy=true;report();
  void yolo.request('detect',{width:image.width,height:image.height,buffer,zoom},[buffer],timeout).then(r=>{
   if(m!==modelEpoch||!loaded)return;
   busy=false;
   if(e===epoch){
    diagnostic=r.diagnostic;seed=r.faces?.length?r:null;zoom=r.faces?.length?false:!zoom;
    const elapsed=Math.max(1,Date.now()-start);
    timeout=Math.min(90000,Math.max(30000,elapsed*4));
    nextYolo=Date.now()+Math.min(4000,Math.max(350,elapsed*.5));
   }else nextYolo=0;
   report();
  }).catch(err=>{
   if(m!==modelEpoch)return;
   busy=false;loaded=false;seed=null;error=String(err?.message||err);yolo.close(error,false);report();
  });
 }
 async function frame(image,options={}){
  const e=epoch; schedule(image);
  const buffer=image.data.buffer,fields={width:image.width,height:image.height,buffer,expected:options.expected||null,capturing:!!options.capturing,modelReady:loaded},transfer=[buffer];
  // Transfer each new model result once; the light worker keeps a bounded, revalidated reference.
  if(seed){fields.seed=seed;transfer.push(seed.buffer);seed=null;}
  const r=await light.request('frame',fields,transfer,6000);
  if(e!==epoch)return null;
  return {...r,modelReady:loaded,modelError:error,diagnostic,yoloBusy:busy};
 }
 return {load,unload,reset,frame,close,loaded:()=>loaded,status:()=>({loaded,busy,diagnostic,error})};
}
return {create};
});
