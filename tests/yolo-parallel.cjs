const I=require('../inference-client.js'),B=require('../yolo-bridge.js'),G=require('../grid-auto.js'),T=require('../grid-track.js');
const checks=[];function ok(x,n){if(!x)throw Error(n);checks.push(n);}
function image(){const width=100,height=100,data=new Uint8ClampedArray(width*height*4);for(let y=0;y<height;y++)for(let x=0;x<width;x++){const k=(y*width+x)*4;data[k]=x*2;data[k+1]=y*2;data[k+2]=120;data[k+3]=255;}return {width,height,data};}
const a=image(),map=G.transform([{x:30,y:30},{x:70,y:30},{x:70,y:70},{x:30,y:70}]),face={map,stickers:Array.from({length:9},()=>({color:'R',confidence:.9}))};
const makeSeed=()=>({width:100,height:100,buffer:a.data.slice().buffer,faces:[face],diagnostic:{stickers:9,faces:1,elapsed:2200}});
ok(B.reproject(makeSeed(),image(),G,T).length===1,'unchanged current image accepts delayed YOLO');
const b=image();for(let y=23;y<38;y++)for(let x=23;x<38;x++){const k=(y*100+x)*4;b.data[k]=255;b.data[k+1]=0;b.data[k+2]=0;}
ok(B.reproject(makeSeed(),b,G,T).length===0,'changed sticker rejects old detection');
ok(B.reproject({...makeSeed(),width:101},image(),G,T).length===0,'different geometry rejects old detection');
function fake(handler){return {postMessage(m){handler(this,m);},terminate(){this.terminated=true;}};}
function reply(w,m,result){w.onmessage({data:{id:m.id,result}});}
async function run(){
 let pending=null,requests=0,seedCount=0,failures=0;
 const client=I.create(()=>fake((w,m)=>{if(m.seed)seedCount++;reply(w,m,{kind:'lost',faces:[]});}),()=>fake((w,m)=>{if(m.kind==='load')reply(w,m,{kind:'loaded'});else{requests++;pending={w,m};}}),()=>failures++);
 await client.load(new ArrayBuffer(100000));
 const r=await client.frame(image());
 ok(r.yoloBusy&&client.loaded(),'light frame returns while YOLO is pending');
 await client.frame(image());ok(requests===1,'only one YOLO request in flight');
 reply(pending.w,pending.m,makeSeed());await Promise.resolve();await Promise.resolve();
 await client.frame(image());await client.frame(image());ok(seedCount===1,'YOLO seed transferred exactly once');
 client.reset();await client.frame(image());const p=pending;client.reset();reply(p.w,p.m,makeSeed());await Promise.resolve();await Promise.resolve();
 await client.frame(image());ok(seedCount===1,'reset discards stale asynchronous result');
 pending.w.onmessage({data:{id:pending.m.id,error:'mock ONNX error'}});await Promise.resolve();await Promise.resolve();await Promise.resolve();
 const after=await client.frame(image());ok(!client.loaded()&&after.modelError&&failures===0,'YOLO error leaves light worker functional');
 await client.unload();client.close('test complete',false);
 return checks;
}
module.exports=run;
if(require.main===module)run().then(x=>console.log(JSON.stringify(x,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
