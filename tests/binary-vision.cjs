const B=require('../binary-vision.js'),G=require('../grid-auto.js'),T=require('../grid-track.js'),O=require('../outdoor.js'),P=require('../pre-capture.js'),A=require('../accum-scan.js');
const checks=[];function ok(v,n){if(!v)throw Error(n);checks.push(n);}
const w=216,h=216,colors=[[222,220,213],[184,39,30],[27,70,175],[220,110,27],[35,82,183],[221,204,34],[33,152,66],[32,68,160],[180,37,38]];
function scene(kind='cube',strength=1){
 const data=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=(x-36)/48,v=(y-36)/48;
  let rgb=[72,78,83];
  if(kind==='cube'&&u>=0&&u<3&&v>=0&&v<3){
   const k=(v|0)*3+(u|0),inside=u%1>.09&&u%1<.91&&v%1>.09&&v%1<.91;
   const gain=.64+.54*x/w,veil=strength*22*(1-y/h);
   rgb=(inside?colors[k]:[10,10,10]).map(c=>Math.round(c*gain+veil));
  }else if(kind==='stripes')rgb=(x/18|0)%2?[160,160,160]:[18,18,18];
  data.set([...rgb,255],(y*w+x)*4);
 }
 return {width:w,height:h,data};
}
const im=scene(),original=im.data.slice(),g=B.gray(im);
const binary=B.adaptive(g,w,h),edge=B.edges(g,w,h);
ok(binary.every(v=>v===0||v===255)&&binary.some(v=>v===255),'adaptive mask truly binary');
ok(edge.every(v=>v===0||v===255)&&edge.some(v=>v===255),'Canny-style mask truly binary');
const found=B.detectFaces(im,G);
ok(found.length===1&&found[0].centers.length===9,'nine actual components form a grid under uneven light');
ok(found[0].stickers===null,'geometry cannot invent sticker color');
ok(im.data.every((v,i)=>v===original[i]),'original RGB unchanged');
ok(B.detectFaces(scene('blank'),G).length===0,'blank frame rejected');
ok(B.detectFaces(scene('stripes'),G).length===0,'stripes without a grid rejected');
const engine=T.create(G,O,null,B),r=engine.process(im,null,{expected:'B'});
ok(r.kind==='ok'&&r.source==='binary'&&r.samples.length===9,'tracking engine uses binary fallback and samples original RGB');
const fake=found.map(f=>({...f,stickers:Array.from({length:9},()=>({color:'B',confidence:.91}))}));
const primary=T.create(G,O,null,B).process(im,fake,{expected:'B'});
ok(primary.kind==='ok'&&primary.source==='yolo','YOLO geometry still takes priority');
const patch=rgb=>Uint8ClampedArray.from(Array.from({length:49},()=>[...rgb,255]).flat());
const mixed=Uint8ClampedArray.from([...patch([180,38,32]).slice(0,32*4),...patch([238,186,181]).slice(0,17*4)]);
const mask=B.glareMask(mixed);
ok(mask.specular===17,'localized nonclipped specular pixels identified');
ok(O.patch(mixed).rgb[0]===180&&O.patch(mixed).specular>0,'suspect pixels excluded from raw RGB median');
ok(B.glareMask(patch([223,223,223])).mask.every(v=>v===0),'normal white sticker not mistaken for glare');
ok(B.glareMask(patch([250,30,20])).mask.every(v=>v===0),'saturated red not mistaken for white glare');
ok(B.glareMask(patch([255,255,255])).clipped===49,'clipped white unavailable');
const strong=O.summarize([...Array(8).fill(O.patch(patch([180,38,32]))),O.patch(patch([238,186,181]))]);
ok(!strong.blocking&&strong.unreliable&&strong.rgb[0]===180&&strong.reflectionPatches===1,'local reflection removed across patches, uncertainty retained');
const bad=O.summarize(Array(9).fill(O.patch(patch([255,255,255]))));
ok(bad.blocking&&!A.good(bad),'no artificial recovery when completely clipped');
const two=O.summarize([...Array(7).fill(O.patch(patch([180,38,32]))),...Array(2).fill(O.patch(patch([255,255,255])))]);
ok(two.blocking&&!A.good(two),'two completely clipped patches must be resampled');
const votes=P.emptyVotes(),ys=Array.from({length:9},()=>({color:'R',confidence:.99}));
P.addVotes(votes,ys,Array(9).fill(strong),A);
ok(votes.every(v=>!v.R),'glare-affected samples cast no AI consensus votes');
ok(!P.fuse({color:'R',margin:3,provisional:true},{R:5},strong).agrees,'AI agreement cannot remove optical uncertainty');
ok(P.fuse({color:'R',margin:3,provisional:true},{O:5},strong).color==='R','reflection does not cause confident AI override');
module.exports=checks;
if(require.main===module)console.log(JSON.stringify(checks,null,2));
