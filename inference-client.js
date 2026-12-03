/* One analysis at a time; generation guards reject stale results. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikInference=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function create(workerFactory,onFailure=()=>{}){
 let worker=null,serial=0,pending=new Map(),loaded=false,epoch=0;
 function close(reason,notify=true){
  epoch++;if(worker){worker.terminate();worker=null;}
  for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error(reason));}pending.clear();loaded=false;if(notify)onFailure(reason);
 }
 function ensure(){
  if(worker)return worker;
  worker=workerFactory();
  worker.onmessage=e=>{
   const m=e.data||{},p=pending.get(m.id);if(!p)return;
   pending.delete(m.id);clearTimeout(p.timer);
   if(m.error)p.reject(Error(m.error));else p.resolve(m.result);
  };
  worker.onerror=()=>close('Worker không hoạt động');
  worker.onmessageerror=()=>close('Worker không đọc được dữ liệu');
  return worker;
 }
 function request(kind,fields={},transfer=[],timeout=6000){
  return new Promise((resolve,reject)=>{
   let w;try{w=ensure();}catch(e){reject(e);return;}
   const id=++serial,timer=setTimeout(()=>close('Xử lý AI quá lâu'),timeout);
   pending.set(id,{resolve,reject,timer});
   try{w.postMessage({id,kind,...fields},transfer);}catch(e){clearTimeout(timer);pending.delete(id);reject(e);}
  });
 }
 async function load(buffer){loaded=false;const r=await request('load',{buffer},[buffer],90000);loaded=r?.kind==='loaded';return loaded;}
 async function unload(){loaded=false;if(worker)await request('unload');}
 function reset(){epoch++;if(worker)void request('reset').catch(()=>{});}
 async function frame(image,options={}){
  const e=epoch,buffer=image.data.buffer;
  const r=await request('frame',{width:image.width,height:image.height,buffer,expected:options.expected||null,capturing:!!options.capturing},[buffer],6000);
  if(e!==epoch)return null;
  if(r.modelError)loaded=false;
  return r;
 }
 return {load,unload,reset,frame,close,loaded:()=>loaded};
}
return {create};
});
