/* Optional real-photo replay; Node 18+, npm install --no-save --no-package-lock jpeg-js.
   Downloads pinned MIT upstream fixture from GitHub, does not bundle photos.
   Tests color sampling/classification with known grid corners; NOT face detection,
   live camera, ONNX inference, or independent holdout accuracy. */
const fs=require('node:fs'),path=require('node:path'),jpeg=require('jpeg-js');
const G=require('../grid-auto.js'),O=require('../outdoor.js'),R=require('../robust-color.js'),A=require('../accum-scan.js'),C=require('../color-recovery.js');
const url='https://raw.githubusercontent.com/ductm54/rubik_solver/74b66ff2182d101805f38bca18dcc5276c3cb90c/tests/fixtures/stickered-robot/';
const h=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const inline=[...h.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
const fn=(name,next)=>inline.slice(inline.indexOf('function '+name+'('),inline.indexOf('function '+next+'(',inline.indexOf('function '+name+'(')+1));
const F=new Function('RubikColor','RubikRobust','RubikAccum','RubikOutdoor',[
 'const isOutdoor=()=>true,gain=[1,1,1],raw=Array(6).fill(null),rawQuality=Array(6).fill(null),COLORS=["W","R","O","Y","G","B"],faces=[],whiteTh=.28,clampRGB=x=>Math.max(0,Math.min(255,x));',
 inline.slice(inline.indexOf('function classificationRGB('),inline.indexOf('// Bản gốc của khung hình')),
 fn('rgb2hsv','adjust').split('const clampRGB=')[0],fn('classify','colorFeature'),fn('colorFeature','featureDist'),fn('featureDist','colorReferences'),fn('colorReferences','hsvPrediction'),fn('hsvPrediction','predictColorBase'),
 inline.slice(inline.indexOf('function predictColorBase('),inline.indexOf('// The currently visible center provides')),
 fn('toLab','hungarian'),'return {predictColor,colorFeature,featureDist};'
].join('\n'))(C,R,A,O);
async function get(file){const res=await fetch(url+file);if(!res.ok)throw Error(file+': '+res.status);return res;}
(async()=>{
 const labels=await (await get('faces.json')).json(),measured=[];
 for(const face of labels.faces){
  const im=jpeg.decode(new Uint8Array(await (await get(face.file)).arrayBuffer()),{useTArray:true,maxResolutionInMP:4});
  const outer=G.transform(face.corners.map(([x,y])=>({x,y})));
  const map=G.transform([[.5,.5],[2.5,.5],[2.5,2.5],[.5,2.5]].map(([u,v])=>G.point(outer,.5+u*2/3,.5+v*2/3)));
  measured.push({file:face.file,truth:face.colors,samples:G.sample(im,map,O)});
 }
 const trusted={};for(const face of measured){const c=face.truth[4],s=face.samples[4],f=F.colorFeature(s.rgb);if(C.trustCenter(f,c,s))trusted[c]=f;}
 let rawCorrect=0,eligibleCorrect=0,eligible=0,blocked=0;const rows=[];
 for(const face of measured){
  const refs={...trusted};
  refs.roSplit=R.redOrangeSplit(face.samples.filter(s=>!s.blocking&&!s.unreliable&&!C.paleRgb(s.rgb)).map(s=>F.colorFeature(s.rgb)),trusted);
  refs.ambiguousWhite=face.samples.filter(s=>C.paleRgb(s.rgb)).length>=3;
  const ps=face.samples.map((s,i)=>i===4?{color:face.truth[i]}:F.predictColor(s.rgb,refs));
  for(let i=0;i<9;i++){if(i===4)continue;const correct=ps[i].color===face.truth[i];rawCorrect+=correct;if(!face.samples[i].blocking){eligible++;eligibleCorrect+=correct;}else blocked++;}
  rows.push({file:face.file,truth:face.truth,pred:ps.map(p=>p.color).join(''),blocked:face.samples.map((s,i)=>i!==4&&s.blocking?i+1:0).filter(Boolean)});
 }
 const refs=C.referenceSet({},F.colorFeature),synthetic=[];
 for(const k of C.colors)for(const veil of [0,.35,.65]){
  const rgb=C.nominal[k].map(v=>Math.round(v*(1-veil)+245*veil)),p=F.predictColor(rgb,refs);
  synthetic.push({color:k,veil,pred:p.color});
 }
 console.log(JSON.stringify({rawCorrect,totalNonCenter:48,eligibleCorrect,eligible,blocked,trusted:Object.keys(trusted),rows,synthetic},null,2));
 if(synthetic.some(s=>s.color!==s.pred))throw Error('Synthetic regression');
 if(rawCorrect<39||eligibleCorrect<32)throw Error('Known fixture regression');
})().catch(e=>{console.error(e);process.exitCode=1;});
