/* V3.2.10: lightweight recognition and tracking; ONNX runs separately. */
'use strict';
importScripts('binary-vision.js?v=3.2.7','robust-color.js?v=3.2.9','outdoor.js?v=3.2.10','grid-model.js?v=3.0','grid-auto.js?v=3.2.9','grid-track.js?v=3.2.7','yolo-bridge.js?v=3.2.4');
const engine=RubikTrack.create(RubikGrid,RubikOutdoor,RubikGridModel,RubikBinary);
const cache=RubikYoloBridge.createCache(RubikGrid,RubikTrack);
function handle(m){
 if(m.kind==='reset'){engine.reset();cache.reset();return {kind:'reset'};}
 if(m.kind!=='frame')throw Error('Unknown request');
 const {width,height,buffer}=m;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width*height>480*480||!(buffer instanceof ArrayBuffer)||buffer.byteLength!==width*height*4)throw Error('Invalid frame');
 const image={width,height,data:new Uint8ClampedArray(buffer)};
 const evidence=cache.update(image,m.seed,{expected:m.expected,modelReady:m.modelReady===true});
 const result=engine.process(image,evidence.faces,{expected:m.expected,capturing:m.capturing===true});
 return {...result,source:result.source==='yolo'&&!evidence.fresh?'yolo-hold':result.source,validatedFaces:evidence.faces.length,yoloValidation:evidence.state};
}
self.onmessage=e=>{const m=e.data||{};try{self.postMessage({id:m.id,result:handle(m)});}catch(err){engine.reset();cache.reset();self.postMessage({id:m.id,error:String(err?.message||err)});}};
