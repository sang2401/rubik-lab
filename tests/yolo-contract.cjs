const Y=require('../yolo-adapter.js'),G=require('../grid-auto.js');
const checks=[];function ok(x,n){if(!x)throw Error(n);checks.push(n);}
const n=8400,channels=11,p=Y.preprocess({width:640,height:640,data:new Uint8ClampedArray(640*640*4)});
const d=new Float32Array(n*channels);
for(let i=0;i<9;i++){
 d[i]=220+i%3*60;d[n+i]=220+Math.floor(i/3)*60;
 d[2*n+i]=50;d[3*n+i]=50;d[(4+i%6)*n+i]=.95;
}
// Extra class overlaps a real sticker exactly; ignore before NMS.
d[9]=220;d[n+9]=220;d[2*n+9]=50;d[3*n+9]=50;d[10*n+9]=.99;d[4*n+9]=.85;
d[10]=280;d[n+10]=280;d[2*n+10]=180;d[3*n+10]=180;d[10*n+10]=.99;
const o={dims:[1,11,n],data:d},b=Y.decode(o,p);
ok(b.length===9,"actual upstream [1,11,8400] shape accepted, cube ignored");
ok(b.some(q=>q.color==="W"&&q.x===220&&q.y===220),"cube class cannot suppress sticker");
ok(b.every(q=>Y.COLORS.includes(q.color)),"only six sticker colors");
const result=Y.interpret(o,p,G,640,640);ok(result.stickers===9&&result.faces.length===1,"seven-class output yields one valid face");
const tr=new Float32Array(n*channels);for(let i=0;i<n;i++)for(let k=0;k<channels;k++)tr[i*channels+k]=d[k*n+i];
ok(Y.decode({dims:[1,n,11],data:tr},p).length===9,"transposed seven-class output");
const blank=new Float32Array(n*channels);ok(Y.interpret({dims:[1,11,n],data:blank},p,G,640,640).faces.length===0,"empty warmup frame accepts shape");
let err=false;try{Y.decode({dims:[1,12,n],data:new Float32Array(12*n)},p)}catch(e){err=/12/.test(e.message)}ok(err,"unsupported tensor reports actual shape");
module.exports=checks;
if(require.main===module)console.log(JSON.stringify(checks,null,2));