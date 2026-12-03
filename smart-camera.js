/* V2.3: pure helpers for adaptive scan cadence and raw pixel sampling. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RubikSmart=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function frameSize(width,height,rotation,limit=480){
 const scale=Math.min(1,limit/Math.max(width,height,1));
 const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
 return rotation%2?[h,w]:[w,h];
}
// Compact screens use 3:4 or 4:3, cropped before guide and sampling.
function scanFrameSize(width,height,rotation,compact,limit=480){
 if(!compact)return frameSize(width,height,rotation,limit);
 const [w,h]=rotation%2?[height,width]:[width,height];
 const [a,b]=h>w?[3,4]:[4,3];
 const unit=Math.max(1,Math.floor(Math.min(w/a,h/b,limit/Math.max(a,b))));
 return [a*unit,b*unit];
}
function coverDraw(width,height,targetWidth,targetHeight,rotation){
 const [w,h]=rotation%2?[height,width]:[width,height];
 const scale=Math.max(targetWidth/w,targetHeight/h);
 return {dw:width*scale,dh:height*scale,scale};
}
function fit(width,height,boxWidth,boxHeight,rotation){
 const scale=Math.min(boxWidth/width,boxHeight/height);
 return {scale,videoWidth:(rotation%2?height:width)*scale,videoHeight:(rotation%2?width:height)*scale};
}
function gridReader(ctx,width,height,grid){
 const side=Math.min(width,height)*grid;
 const x=Math.max(0,Math.floor((width-side)/2)),y=Math.max(0,Math.floor((height-side)/2));
 const w=Math.min(width-x,Math.ceil((width+side)/2)-x),h=Math.min(height-y,Math.ceil((height+side)/2)-y);
 const data=ctx.getImageData(x,y,w,h).data;
 return {getImageData(px,py,pw,ph){
   const sx=px-x,sy=py-y;
   if(sx<0||sy<0||sx+pw>w||sy+ph>h)throw new RangeError('Sticker sampling outside grid');
   const out=new Uint8ClampedArray(pw*ph*4);
   for(let row=0;row<ph;row++){
    const from=((sy+row)*w+sx)*4;
    out.set(data.subarray(from,from+pw*4),row*pw*4);
   }
   return {data:out,width:pw,height:ph};
 }};
}
function updateProfile(previous,samples,lighting,motion){
 const difficult=!lighting.ok||lighting.poor>0||samples.some(s=>s.unreliable||s.glare>.015||s.dark>.04||s.variation>65);
 // Moving the cube is handled by the existing stability gate, not confused with bad lighting.
 const clean=difficult?0:Math.min(8,previous.clean+1);
 const hard=difficult||(previous.hard&&clean<6);
 return {hard,clean,kind:!lighting.ok?'blocked':hard?'careful':'normal',capture:hard?16:12,stable:hard?7:4};
}
function nextDelay(cost,hard,capturing){
 // Analysis only: native playback is not driven by this timer. Aim for ~10–15
 // samples/s when affordable; give slow devices time between expensive passes.
 const period=Math.min(320,Math.max(capturing?80:hard?90:70,cost*2.2));
 return Math.max(8,Math.round(period-cost));
}
function elapsedFps(count,ms){return ms>=500&&count>=0?Math.round(count*1000/ms):null;}
return {frameSize,scanFrameSize,coverDraw,fit,gridReader,updateProfile,nextDelay,elapsedFps};
});
