const B=require('../yolo-bridge.js'),G=require('../grid-auto.js'),T=require('../grid-track.js'),O=require('../outdoor.js');
const checks=[];function ok(x,n){if(!x)throw Error(n);checks.push(n);}
const width=180,height=180,colors=[[210,210,210],[210,40,30],[28,77,185],[225,100,20],[210,210,210],[210,200,24],[30,170,75],[30,70,185],[210,40,30]];
function image(dx=0,dy=0,changed=false){
 const data=new Uint8ClampedArray(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const u=(x-30-dx)/40,v=(y-30-dy)/40;let c=[75,75,75];
  if(u>=0&&v>=0&&u<3&&v<3){const k=(v|0)*3+(u|0);c=u%1>.10&&u%1<.90&&v%1>.10&&v%1<.90?(changed&&k===0?[20,150,40]:colors[k]):[9,9,9];}
  data.set([...c,255],(y*width+x)*4);
 }
 return {width,height,data};
}
const map=G.transform([{x:50,y:50},{x:130,y:50},{x:130,y:130},{x:50,y:130}]);
const face={map,stickers:['W','R','B','O','W','Y','G','B','R'].map(color=>({color,confidence:.92}))};
const seed=()=>({width,height,buffer:image().data.buffer,faces:[face]});
const c=B.createCache(G,T),engine=T.create(G,O,null);
function update(im,s,now,extra={}){return c.update(im,s,{now,expected:'W',modelReady:true,...extra});}
let count=0,prev=null;
for(let i=0;i<5;i++){
 const im=image(),v=update(im,i===0?seed():null,100+i*100);
 ok(v.faces.length===1&&v.state===(i===0?'fresh':'held')&&v.fresh===(i===0),'valid '+(i===0?'fresh':'held')+' frame '+i);
 const r=engine.process(im,v.faces,{expected:'W',capturing:i>=3});
 ok(r.kind==='ok'&&r.source==='yolo'&&r.samples.length===9,'engine prioritizes YOLO on frame '+i);
 count=prev&&G.compatible(prev,r.map)?count+1:1;prev=r.map;
}
ok(count>=3,'grid can achieve three stable frames without another YOLO inference');
const shifted=update(image(5,3),null,650);
ok(shifted.state==='held'&&shifted.faces.length===1,'small camera motion revalidated');
const point=G.point(shifted.faces[0].map,1.5,1.5);ok(Math.abs(point.x-95)<1.1&&Math.abs(point.y-93)<1.1,'shifted grid aligned with current frame');
ok(update(image(0,0,true),null,700).faces.length===0,'changed sticker immediately invalidates cache');
ok(update(image(),null,800).faces.length===0,'invalidated seed does not resurrect');
ok(update(image(),seed(),900).state==='fresh','new YOLO result restores grid');
ok(update(image(),null,3501).state==='expired','cache expires after bounded age');
update(image(),seed(),3600);
ok(update(image(),null,3700,{expected:'R'}).faces.length===0,'expected face change clears reference');
update(image(),seed(),3800);c.reset();
ok(update(image(),null,3900).faces.length===0,'camera/geometry reset clears reference');
update(image(),seed(),4000);
ok(update(image(),null,4100,{modelReady:false}).state==='off','disabled model clears cache');
ok(update(image(),null,4200).faces.length===0,'disabled seed cannot reappear');
ok(update(image(0,0,true),seed(),4300).state==='rejected','new mismatching result is rejected');
const rejected=engine.process(image(),[],{expected:'W',capturing:true});
ok(rejected.kind!=='ok'||rejected.source!=='yolo','no cached YOLO result fabricated by engine');
module.exports=checks;
if(require.main===module)console.log(JSON.stringify(checks,null,2));
