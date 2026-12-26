import fs from 'fs'; import zlib from 'zlib';
import * as tf from '@tensorflow/tfjs-core'; import { MathBackendCPU } from '@tensorflow/tfjs-backend-cpu/dist/base'; void MathBackendCPU; import '@tensorflow/tfjs-backend-cpu/dist/register_all_kernels';
import { parseKataGoModelV8 } from '@wk/engine/katago/loadModelV8'; import { KataGoModelV8Tf } from '@wk/engine/katago/modelV8';
import { fillInputsV7FastForPosition } from '@wk/engine/katago/positionInputsV7';
import { GoNet, floatsFromHalf } from './net'; import { choose, evaluate, Position, legalPriors } from './search';
// Compares our runner with the reference model. V: folder with the built files, REF: KataGo's katago-small.bin.gz (the same network).
const D=process.env.V+'/';
export async function mk(kind='simd'){ const h=fs.readFileSync(D+'g170-b6c96.bin'); const m=await WebAssembly.instantiate(fs.readFileSync(D+`net-${kind}.wasm`),{}); return new GoNet(JSON.parse(fs.readFileSync(D+'g170-b6c96.json','utf8')),(m as any).instance,floatsFromHalf(new Uint16Array(h.buffer,h.byteOffset,h.length/2))); }
(async()=>{
 const net=await mk(), plain=await mk('plain');
 const ref=new KataGoModelV8Tf(parseKataGoModelV8(new Uint8Array(zlib.gunzipSync(fs.readFileSync(process.env.REF!)))) as any);
 await tf.setBackend('cpu');
 for(const N of [9,13,19]){
  const p=new Position(N,7.5); let r=1; const rnd=()=>{r=(r*48271)%2147483647; return r/2147483647}; for(let i=0;i<20;i++){let m;do{m=Math.floor(rnd()*N*N)}while(!p.play(m));}
  const orig=(net as any).run.bind(net); let sp:any,gl:any; (net as any).run=(a:any,b:any,n:number)=>{sp=a;gl=b;return orig(a,b,n)};
  const t0=performance.now(); let o:any; for(let i=0;i<5;i++) o=evaluate(net,p); const ms=(performance.now()-t0)/5; (net as any).run=orig;
  const t1=performance.now(); const o2=plain.run(sp,gl,N); const msp=performance.now()-t1;
  const f=ref.forward(tf.tensor4d(sp,[1,N,N,22]),tf.tensor2d(gl,[1,19])); const P=f.policy.dataSync(),V=f.value.dataSync(),S=f.scoreValue.dataSync(),O=f.ownership.dataSync();
  let dp=0,dop=0,d2=0; for(let i=0;i<N*N;i++){dp=Math.max(dp,Math.abs(P[i]-o.policy[i])); dop=Math.max(dop,Math.abs(Math.tanh(O[i])-o.own[i])); d2=Math.max(d2,Math.abs(o2.policy[i]-o.policy[i]))}
  const w=Math.exp(V[0])/(Math.exp(V[0])+Math.exp(V[1]));
  console.log(N,'policy diff',dp.toFixed(4),'own diff',dop.toFixed(4),'pass',(f.policyPass.dataSync()[0]-o.pass).toFixed(4),'win',w.toFixed(4),o.win.toFixed(4),'lead',(S[2]*20).toFixed(2),o.lead.toFixed(2),'plain diff',d2.toFixed(5),'ms simd',ms.toFixed(1),'plain',msp.toFixed(1));
 }
 const res=choose(net,{size:9,komi:7.5,moves:[],level:'hard',ms:1000},()=>performance.now(),Math.random); console.log('empty 9x9',JSON.stringify(res));
})();
