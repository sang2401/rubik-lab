/* Local camera frame delivery without a video player. One frame in flight. */
let reader=null,track=null,stopping=false,ack=null;
function stop(){
 stopping=true;if(ack){ack();ack=null;}
 try{reader?.cancel()?.catch(()=>{});}catch(e){}
 try{track?.stop();}catch(e){}
 self.postMessage({type:'stopped'});
}
self.onmessage=async ({data:m})=>{
 if(m.type==='ack'){if(ack){ack();ack=null;}return;}
 if(m.type==='stop'){stop();return;}
 if(m.type!=='start'||track)return;
 track=m.track;
 try{
  if(typeof MediaStreamTrackProcessor!=='function')throw new Error('Worker frame processor unavailable');
  reader=new MediaStreamTrackProcessor({track,maxBufferSize:1}).readable.getReader();
  while(!stopping){
   const {value:frame,done}=await reader.read();
   if(done)break;
   if(stopping){frame.close();break;}
   const received=new Promise(resolve=>{ack=resolve;});
   try{self.postMessage({type:'frame',frame},[frame]);}catch(e){frame.close();throw e;}
   await received;
  }
  if(!stopping)throw new Error('Camera frame stream ended');
 }catch(e){if(!stopping)self.postMessage({type:'error',message:String(e.message||e)});}
 finally{try{track?.stop();}catch(e){}try{reader?.releaseLock();}catch(e){}}
};
