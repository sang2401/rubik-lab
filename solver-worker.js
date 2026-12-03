/* Existing Kociemba engine, now with request identity and startup error handling. */
try {
  importScripts('https://cdn.jsdelivr.net/npm/cubejs@1.3.2/lib/cube.js','https://cdn.jsdelivr.net/npm/cubejs@1.3.2/lib/solve.js');
  Cube.initSolver(); postMessage({ready:true});
  self.onmessage=e=>{const {id,state}=e.data;try{postMessage({id,success:true,solution:Cube.fromString(state).solve()});}catch(err){postMessage({id,success:false,error:String(err.message||err)});}};
} catch(e) { postMessage({ready:false,error:String(e.message||e)}); }
