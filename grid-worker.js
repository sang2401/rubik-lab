/* V3.2.3: lightweight recognition and tracking; ONNX runs separately. */
'use strict';
importScripts('outdoor.js?v=2.5','grid-model.js?v=3.0','grid-auto.js?v=3.2','grid-track.js?v=3.2','yolo-bridge.js?v=3.2.3');
const engine=RubikTrack.create(RubikGrid,RubikOutdoor,RubikGridModel);
function handle(m){
 if(m.kind==='reset'){engine.reset();return {kind:'reset'};}
 if(m.kind!=='frame')throw Error('Unknown request');
 const {width,height,buffer}=m;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>480*480||!(buffer instanceof ArrayBuffer)||buffer.byteLength!==width*height*4)throw Error('Invalid frame');
 const image={width,height,data:new Uint8ClampedArray(buffer)};
 const external=RubikYoloBridge.reproject(m.seed,image,RubikGrid,RubikTrack);
 return {...engine.process(image,external,{expected:m.expected,capturing:m.capturing===true}),validatedFaces:external.length};
}
self.onmessage=e=>{const m=e.data||{};try{self.postMessage({id:m.id,result:handle(m)});}catch(err){engine.reset();self.postMessage({id:m.id,error:String(err?.message||err)});}};
