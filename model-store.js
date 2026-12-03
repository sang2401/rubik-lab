/* V3.1.1: opt-in pinned model download and on-device cache. No redistribution. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikModelStore=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const SOURCE='https://raw.githubusercontent.com/Super-Morse/rubiks-visual-detector/b2ed9246c3259dd684b69e36170292bc88a2e02c/app/infrastructure/models/best.onnx';
const BYTES=10669316,SHA='4d2b31725adaf1003d07aa1310c889c754df3cb4',KEY='yolo11n:'+SHA,PREF='rubikLab:yoloOptIn:'+SHA;
function enabled(){try{return localStorage.getItem(PREF)==='yes';}catch(e){return false;}}
function setEnabled(on){try{if(on)localStorage.setItem(PREF,'yes');else localStorage.removeItem(PREF);return enabled()===on;}catch(e){return false;}}
async function verify(buffer,cryptoApi=globalThis.crypto){
 if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==BYTES||!cryptoApi?.subtle)return false;
 const prefix=new TextEncoder().encode('blob '+BYTES+'\0'),data=new Uint8Array(prefix.length+BYTES);data.set(prefix);data.set(new Uint8Array(buffer),prefix.length);
 const digest=await cryptoApi.subtle.digest('SHA-1',data);
 return Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')===SHA;
}
function db(){
 return new Promise((resolve,reject)=>{
  if(typeof indexedDB==='undefined'){reject(Error('IndexedDB unavailable'));return;}
  const req=indexedDB.open('rubikLabModelCache',1);
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('models'))req.result.createObjectStore('models');};
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);req.onblocked=()=>reject(Error('Cache blocked'));
 });
}
async function op(mode,action){
 const d=await db();
 try{return await new Promise((resolve,reject)=>{
  const tx=d.transaction('models',mode),req=action(tx.objectStore('models'));
  tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||Error('Cache aborted'));
 });}finally{d.close();}
}
const read=()=>op('readonly',s=>s.get(KEY));
const write=buf=>op('readwrite',s=>s.put(buf,KEY));
const clear=()=>op('readwrite',s=>s.delete(KEY));
async function obtain({progress=()=>{},fetcher=globalThis.fetch,readCache=read,writeCache=write,clearCache=clear,verifier=verify,signal=null}={}){
 const check=()=>{if(signal?.aborted)throw Error('Model load cancelled');};
 check();let cached=null;try{cached=await readCache();}catch(e){}check();
 if(cached){
  if(await verifier(cached)){check();progress('cached',BYTES);return {buffer:cached,cached:true,persisted:true};}
  try{await clearCache();}catch(e){}
 }
 check();const controller=new AbortController(),abort=()=>controller.abort(),timer=setTimeout(abort,45000);
 signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
 try{
  progress('download',0);
  const response=await fetcher(SOURCE,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',signal:controller.signal});
  if(!response.ok)throw Error('HTTP '+response.status);
  let buffer;
  if(response.body?.getReader){
   const reader=response.body.getReader(),out=new Uint8Array(BYTES);let offset=0;
   try{while(true){const {done,value}=await reader.read();if(done)break;
    if(offset+value.length>BYTES){await reader.cancel();throw Error('Model size mismatch');}
    out.set(value,offset);offset+=value.length;progress('download',offset);
   }}finally{reader.releaseLock();}
   if(offset!==BYTES)throw Error('Model download incomplete');buffer=out.buffer;
  }else buffer=await response.arrayBuffer();
  check();progress('verify',BYTES);if(!await verifier(buffer))throw Error('Model integrity mismatch');check();
  let persisted=false;try{await writeCache(buffer);persisted=true;}catch(e){}check();
  return {buffer,cached:false,persisted};
 }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
return {SOURCE,BYTES,SHA,enabled,setEnabled,verify,obtain,clear};
});
