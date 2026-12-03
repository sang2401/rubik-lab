/* RUBIK LAB: local ONNX adapter for six sticker colors + whole-cube YOLO11n detection.
 * Source contract: Super-Morse/rubiks-visual-detector @ b2ed9246c3259dd684b69e36170292bc88a2e02c
 * Original model/code licensing must be checked before distribution. No weights included.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikYolo=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const SIZE=640,COLORS=['W','Y','G','B','R','O'];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function preprocess(image){
 const {width:w,height:h,data:d}=image;
 if(!w||!h||d.length!==w*h*4)throw Error('Invalid image');
 const scale=Math.min(SIZE/w,SIZE/h),nw=Math.floor(w*scale),nh=Math.floor(h*scale),left=Math.floor((SIZE-nw)/2),top=Math.floor((SIZE-nh)/2),plane=SIZE*SIZE,values=new Float32Array(3*plane);
 for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){
  const px=clamp((x+.5)*w/nw-.5,0,w-1),py=clamp((y+.5)*h/nh-.5,0,h-1),x0=Math.floor(px),y0=Math.floor(py),x1=Math.min(w-1,x0+1),y1=Math.min(h-1,y0+1),u=px-x0,v=py-y0,j=(y+top)*SIZE+x+left;
  for(let k=0;k<3;k++)values[j+k*plane]=((d[(y0*w+x0)*4+k]*(1-u)+d[(y0*w+x1)*4+k]*u)*(1-v)+(d[(y1*w+x0)*4+k]*(1-u)+d[(y1*w+x1)*4+k]*u)*v)/255;
 }
 return {values,left,top,sx:nw/w,sy:nh/h,width:w,height:h};
}
function iou(a,b){
 const x=Math.max(0,Math.min(a.x2,b.x2)-Math.max(a.x1,b.x1)),y=Math.max(0,Math.min(a.y2,b.y2)-Math.max(a.y1,b.y1)),i=x*y;
 return i/Math.max(1e-6,a.bw*a.bh+b.bw*b.bh-i);
}
function decode(output,p,threshold=.45){
 const d=output?.data,shape=output?.dims;
 // Pinned upstream ONNX metadata: names 0..5 are sticker colors;
 // class 6 is rubik_cube. The actual output is [1,11,8400].
 // Continue supporting the older six-class export. Reject unrelated shapes.
 const isChannel=v=>v===10||v===11;
 if(!d||!shape||shape.length!==3||shape[0]!==1||!(isChannel(shape[1])||isChannel(shape[2])))throw Error('YOLO output không tương thích: '+(shape?Array.from(shape).join('×'):'không có kích thước')+'; cần 10 hoặc 11 kênh');
 const channel=isChannel(shape[1]),channels=channel?shape[1]:shape[2],n=channel?shape[2]:shape[1],classes=channels-4;
 if(!Number.isInteger(n)||n<1||n>50000||d.length!==n*channels)throw Error('Invalid output size');
 const at=(i,k)=>d[channel?k*n+i:i*channels+k],boxes=[];
 for(let i=0;i<n;i++){
  let conf=-1,cls=0;for(let c=0;c<classes;c++){const s=at(i,4+c);if(s>conf){conf=s;cls=c;}}
  // Whole-cube detections must not enter sticker NMS or nine-cell fitting.
  if(cls>=COLORS.length||!Number.isFinite(conf)||conf<threshold||conf>1.001)continue;
  const [cx,cy,w,h]=[0,1,2,3].map(k=>at(i,k));
  if(![cx,cy,w,h].every(Number.isFinite)||w<=0||h<=0)continue;
  const x1=clamp((cx-w/2-p.left)/p.sx,0,p.width),x2=clamp((cx+w/2-p.left)/p.sx,0,p.width),y1=clamp((cy-h/2-p.top)/p.sy,0,p.height),y2=clamp((cy+h/2-p.top)/p.sy,0,p.height);
  const bw=x2-x1,bh=y2-y1;
  if(Math.min(bw,bh)<4||Math.min(bw,bh)/Math.max(bw,bh)<.4)continue;
  boxes.push({x1,x2,y1,y2,x:(x1+x2)/2,y:(y1+y2)/2,bw,bh,size:Math.sqrt(bw*bh),prob:conf,color:COLORS[cls]});
 }
 const selected=[];
 for(const b of boxes.sort((a,b)=>b.prob-a.prob).slice(0,500)){
  if(selected.every(a=>iou(a,b)<.35))selected.push(b);
  if(selected.length>=54)break;
 }
 return selected;
}
// Alternate full-frame and center crop after misses. Remap every box into
// the original frame BEFORE grid validation; never reuse prior coordinates.
function centerCrop(image,ratio=.65){
 const {width:w,height:h,data}=image,cw=Math.max(1,Math.round(w*ratio)),ch=Math.max(1,Math.round(h*ratio)),x=Math.floor((w-cw)/2),y=Math.floor((h-ch)/2),out=new Uint8ClampedArray(cw*ch*4);
 for(let row=0;row<ch;row++)out.set(data.subarray(((y+row)*w+x)*4,((y+row)*w+x+cw)*4),row*cw*4);
 return {image:{width:cw,height:ch,data:out},x,y};
}
function offsetBoxes(boxes,x,y){return boxes.map(b=>({...b,x:b.x+x,y:b.y+y,x1:b.x1+x,x2:b.x2+x,y1:b.y1+y,y2:b.y2+y}));}
function interpret(output,p,G,w,h,x=0,y=0){
 const strong=offsetBoxes(decode(output,p,.45),x,y),all=offsetBoxes(decode(output,p,.35),x,y);
 let faces=G.fitGrids(strong,w,h),relaxed=false;
 // Upstream model uses .35; lower confidence candidates still have to form
 // a precise projective grid with nine observed stickers and bounded residual.
 if(!faces.length&&all.length>=9){faces=G.fitGrids(all,w,h,.48);relaxed=faces.length>0;}
 return {faces,stickers:all.length,strong:strong.length,relaxed};
}
async function inferDetailed(session,ort,image,G,zoom=false){
 const crop=zoom?centerCrop(image):{image,x:0,y:0};
 const p=preprocess(crop.image),input=new ort.Tensor('float32',p.values,[1,3,SIZE,SIZE]);
 let outputs;
 try{
  outputs=await session.run({[session.inputNames[0]]:input});
  const out=outputs[session.outputNames[0]];
  return {...interpret(out,p,G,image.width,image.height,crop.x,crop.y),zoom};
 }finally{input.dispose?.();if(outputs)for(const t of Object.values(outputs))t.dispose?.();}
}
async function infer(session,ort,image,G){return (await inferDetailed(session,ort,image,G)).faces;}
return {preprocess,decode,infer,inferDetailed,centerCrop,offsetBoxes,interpret,COLORS};
});
