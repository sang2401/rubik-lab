/* Deterministic synthetic training and evaluation for the experimental proposal classifier.
 * No real-photo validation or pre-trained external model is implied.
 * Run: node tests/grid-model.cjs (after placing grid-auto.js at repository root).
 */
'use strict';
function createLab(G){
 const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const clip=x=>Math.max(0,Math.min(255,Math.round(x)));
 const sig=x=>1/(1+Math.exp(-Math.max(-40,Math.min(40,x))));
 const colors=[[220,40,45],[35,90,205],[230,190,32],[35,155,66],[235,108,24],[212,218,214]];
 function scene(seed,face=true){
  const rnd=rng(seed),w=160,h=160,bytes=new Uint8ClampedArray(w*h*4),centers=[];
  const bg=[45+rnd()*95,45+rnd()*95,45+rnd()*95];
  for(let i=0;i<w*h;i++){
   for(let k=0;k<3;k++)bytes[i*4+k]=clip(bg[k]+(rnd()-.5)*20);
   bytes[i*4+3]=255;
  }
  function poly(points,rgb,noise=5,gradient=0){
   const lx=Math.max(0,Math.floor(Math.min(...points.map(p=>p.x)))),rx=Math.min(w-1,Math.ceil(Math.max(...points.map(p=>p.x))));
   const ly=Math.max(0,Math.floor(Math.min(...points.map(p=>p.y)))),ry=Math.min(h-1,Math.ceil(Math.max(...points.map(p=>p.y))));
   for(let y=ly;y<=ry;y++)for(let x=lx;x<=rx;x++){
    let sign=0,ok=true;
    for(let j=0;j<points.length;j++){const a=points[j],b=points[(j+1)%points.length],v=(b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);if(Math.abs(v)<.001)continue;const s=Math.sign(v);if(sign&&s!==sign){ok=false;break;}sign=s;}
    if(!ok)continue;
    const f=1+gradient*((x-lx)/Math.max(1,rx-lx)-.5),j=(y*w+x)*4;
    for(let k=0;k<3;k++)bytes[j+k]=clip(rgb[k]*f+(rnd()-.5)*noise);
   }
  }
  // Distractors: rectangles, narrow shapes and triangles in the background.
  for(let i=0;i<10;i++){
   const x=rnd()*150,y=rnd()*150,a=5+rnd()*45,b=5+rnd()*45;
   const rgb=Array.from({length:3},()=>40+rnd()*190);
   const points=[{x,y},{x:x+a,y:y+rnd()*6},{x:x+a+rnd()*3,y:y+b},{x:x+rnd()*4,y:y+b}];
   if(rnd()<.24)points.pop();
   poly(points,rgb,12,rnd()*.28);
  }
  let map=null;
  if(face){
   const side=60+rnd()*42,angle=(rnd()-.5)*.70,c=Math.cos(angle),s=Math.sin(angle),cx=80+(rnd()-.5)*24,cy=80+(rnd()-.5)*24;
   const skew=(rnd()-.5)*side*.20;
   const xy=(u,v)=>({x:cx+c*u-s*v,y:cy+s*u+c*v});
   const corners=[xy(-side/2-skew,-side/2),xy(side/2+skew,-side/2+side*.025),xy(side/2-skew,side/2),xy(-side/2+skew,side/2)];
   // transform expects centers at .5..2.5, so generate the outer square from
   // a map whose square first spans these corners, then reparameterize it.
   const outer=G.transform(corners);
   const boundary=(u,v)=>G.point(outer,.5+u*2/3,.5+v*2/3);
   map=G.transform([boundary(.5,.5),boundary(2.5,.5),boundary(2.5,2.5),boundary(.5,2.5)]);
   const p=(u,v)=>G.point(map,u,v),quad=(a,b,c,d)=>[p(a,b),p(c,b),p(c,d),p(a,d)];
   poly(quad(0,0,3,3),[12,14,16],4);
   const light=.66+rnd()*.43,tint=[.90+rnd()*.19,.90+rnd()*.19,.90+rnd()*.19];
   for(let i=0;i<9;i++){
    const x=i%3,y=i/3|0,base=colors[(rnd()*6)|0],gap=.075+rnd()*.045;
    const rgb=base.map((v,k)=>v*light*tint[k]);
    poly(quad(x+gap,y+gap,x+1-gap,y+1-gap),rgb,8+rnd()*10,rnd()*.14);
    centers.push({p:p(x+.5,y+.5),size:Math.hypot(p(x+1,y+.5).x-p(x,y+.5).x,p(x+1,y+.5).y-p(x,y+.5).y)});
   }
  }
  return {image:{width:w,height:h,data:bytes},centers,map};
 }
 function rows(seed,count){
  const result=[];
  for(let i=0;i<count;i++){
   const s=scene(seed+i*97,i%4!==0);
   for(const p of G.proposals(s.image)){
    const positive=s.centers.some(c=>Math.hypot(p.x-c.p.x,p.y-c.p.y)<c.size*.20&&p.size/c.size>.58&&p.size/c.size<1.18);
    result.push({x:p.features,y:positive?1:0});
   }
  }
  return result;
 }
 function train(){
  const data=rows(1001,160),w=Array(7).fill(0);
  let bias=0;
  const pos=data.filter(r=>r.y).length,neg=data.length-pos;
  for(let iter=0;iter<650;iter++){
   const dw=Array(7).fill(0);let db=0;
   for(const r of data){
    const p=sig(bias+r.x.reduce((s,v,i)=>s+v*w[i],0)),e=(p-r.y)*(r.y?data.length/(2*pos):data.length/(2*neg));
    db+=e;for(let k=0;k<7;k++)dw[k]+=e*r.x[k];
   }
   bias-=.55*db/data.length;
   for(let k=0;k<7;k++)w[k]-=.55*(dw[k]/data.length+.0008*w[k]);
  }
  return {weights:w.map(x=>+x.toFixed(6)),bias:+bias.toFixed(6),threshold:.42,training:{syntheticImages:160,proposals:data.length,positive:pos,negative:neg}};
 }
 function evaluate(model){
  const validation=rows(90001,48);
  const confusion={tp:0,tn:0,fp:0,fn:0};
  for(const r of validation){const p=G.probability({features:r.x},model)>=model.threshold;confusion[r.y?(p?'tp':'fn'):(p?'fp':'tn')]++;}
  let detected=0,correct=0,falseGrids=0,meanError=0;
  for(let i=0;i<48;i++){
   const has=i%4!==0,s=scene(90001+i*97,has),g=G.detect(s.image,model);
   if(!g)continue;
   if(!has){falseGrids++;continue;}
   detected++;
   const error=s.centers.reduce((n,c,j)=>{const q=G.point(g.map,j%3+.5,(j/3|0)+.5);return n+Math.hypot(c.p.x-q.x,c.p.y-q.y)/c.size;},0)/9;
   if(error<.20){correct++;meanError+=error;}
  }
  return {validationImages:48,positiveImages:36,negativeImages:12,confusion,detected,correct,falseGrids,meanError:correct?meanError/correct:null};
 }
 return {scene,rows,train,evaluate};
}
module.exports=createLab;
if(require.main===module){const G=require('../grid-auto.js'),lab=createLab(G);const model=lab.train();console.log(JSON.stringify({model,validation:lab.evaluate(model)},null,2));}
