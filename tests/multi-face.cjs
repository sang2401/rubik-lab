const MODEL={"weights":[5.929814,-1.27954,0.104853,3.657769,1.734369,-2.705149,-1.247143],"bias":-5.15964,"threshold":0.42,"training":{"syntheticImages":160,"proposals":2149,"positive":1080,"negative":1069}};
const G=require('../grid-auto.js'),T=require('../grid-track.js'),O=require('../outdoor.js'),Y=require('../yolo-adapter.js');
const checks=[];function ok(x,n){if(!x)throw Error(n);checks.push(n);}
const spec=[{name:"B",origin:[46,100],u:[24,8],v:[0,27]},{name:"R",origin:[118,124],u:[24,-8],v:[0,27]},{name:"W",origin:[118,76],u:[24,8],v:[-24,8]}];
const pts=spec.flatMap(f=>Array.from({length:9},(_,i)=>{const u=i%3+.5,v=Math.floor(i/3)+.5;return{x:f.origin[0]+u*f.u[0]+v*f.v[0],y:f.origin[1]+u*f.u[1]+v*f.v[1],size:f.name==="W"?17:23,prob:.96,color:f.name}}));
const f=G.fitGrids(pts,250,250);
ok(f.length===3,"3 distinct projected faces");
ok(f.every(q=>q.stickers.every(s=>s.color===q.stickers[4].color)),"no cross-face mixing");
ok(G.fitGrids(pts.slice(0,18),250,250).length===2,"2 projected faces");
ok(G.fitGrids(pts.slice(0,8),250,250).length===0,"reject incomplete grid");
const image={width:250,height:250,data:new Uint8ClampedArray(250*250*4)},rgb={B:[30,70,180],R:[180,40,35],W:[210,210,210]};
for(let y=0;y<250;y++)for(let x=0;x<250;x++){let c=[55,55,55];for(const s of spec){const dx=x-s.origin[0],dy=y-s.origin[1],det=s.u[0]*s.v[1]-s.u[1]*s.v[0],u=(dx*s.v[1]-dy*s.v[0])/det,v=(dy*s.u[0]-dx*s.u[1])/det;if(u>=0&&v>=0&&u<3&&v<3){c=u%1>.1&&u%1<.9&&v%1>.1&&v%1<.9?rgb[s.name]:[12,12,12];}}image.data.set([...c,255],(y*250+x)*4);}
for(const expected of ["R","B","W"]){const sel=T.selectFace(f,image,G,O,expected);ok(sel.kind==="ok"&&sel.chosen.centerColor===expected&&sel.chosen.samples.length===9,"select "+expected+" by measured center");}
ok(T.selectFace(f,image,G,O,"G").kind==="choose","missing target: no automatic selection");
const blue=f.find(x=>x.stickers[4].color==="B");
ok(T.selectFace(f,image,G,O,"R",blue.map,true).kind==="choose","capture refuses switching faces");
const ambiguous=f.map(x=>x===blue?{...x,orientationAmbiguous:true}:x);
ok(T.selectFace(ambiguous,image,G,O,"B").kind==="choose","ambiguous orientation rejected");
const result=G.detectFaces(image,MODEL);
ok(result.length>=2,"light detector finds two rendered tilted sides");
const lab=require('./grid-model.cjs')(G);let found=0,falseGrids=0;for(let i=0;i<48;i++){const positive=i%4!==0,s=lab.scene(90001+i*97,positive);if(G.detectFaces(s.image,MODEL).length){if(positive)found++;else falseGrids++;}}
ok(found>=26&&falseGrids===0,"48-image synthetic regression");
module.exports={checks,found,falseGrids,lightFaces:result.length};

if(require.main===module)console.log(JSON.stringify(module.exports,null,2));
