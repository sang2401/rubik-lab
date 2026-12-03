const Y=require('../yolo-adapter.js'),G=require('../grid-auto.js');
const checks=[];function ok(x,n){if(!x)throw Error(n);checks.push(n);}
const image={width:400,height:300,data:new Uint8ClampedArray(400*300*4)};
for(let j=0;j<300;j++)for(let i=0;i<400;i++){const k=(j*400+i)*4;image.data[k]=i%256;image.data[k+1]=j%256;image.data[k+3]=255;}
const crop=Y.centerCrop(image);
ok(crop.image.width===260&&crop.image.height===195&&crop.x===70&&crop.y===52,"central 65% crop");
ok(crop.image.data[0]===70&&crop.image.data[1]===52,"crop pixel origin");
const p=Y.preprocess(crop.image);
function output(conf,count=9){
 const n=12,d=new Float32Array(n*10);
 for(let i=0;i<count;i++){
  const x=78+(i%3)*32,y=60+Math.floor(i/3)*32;
  d[i]=x*p.sx+p.left;d[n+i]=y*p.sy+p.top;
  d[2*n+i]=26*p.sx;d[3*n+i]=26*p.sy;d[(4+i%6)*n+i]=conf;
 }
 return {dims:[1,10,n],data:d};
}
const strong=Y.interpret(output(.9),p,G,image.width,image.height,crop.x,crop.y);
ok(strong.stickers===9&&strong.strong===9&&strong.faces.length===1&&!strong.relaxed,"nine strong stickers form a face");
const first=G.point(strong.faces[0].map,.5,.5);ok(Math.abs(first.x-148)<.01&&Math.abs(first.y-112)<.01,"projected crop grid mapped to full frame");
const weak=Y.interpret(output(.51),p,G,400,300,crop.x,crop.y);
ok(weak.faces.length===1&&weak.relaxed,"lower score grid with precise geometry accepted");
const mixed=output(.51);for(let i=0;i<4;i++){mixed.data[(4+i%6)*12+i]=.40;}
const weakCount=Y.interpret(mixed,p,G,400,300,crop.x,crop.y);
ok(weakCount.stickers===9&&weakCount.strong===5,"diagnostics count both thresholds");
ok(Y.interpret(output(.9,8),p,G,400,300,crop.x,crop.y).faces.length===0,"missing sticker never fabricated");
ok(Y.interpret(output(.34),p,G,400,300,crop.x,crop.y).stickers===0,"low confidence ignored");
module.exports=checks;
if(require.main===module)console.log(JSON.stringify(module.exports,null,2));
