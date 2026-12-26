// Turns KataGo's g170-b6c96 (CC0) into one flat half-precision file plus a list of layers.
import { parseKataGoModelV8 } from '@wk/engine/katago/loadModelV8';
import fs from 'fs'; import zlib from 'zlib';
const [,, src, out] = process.argv;
const m:any = parseKataGoModelV8(new Uint8Array(zlib.gunzipSync(fs.readFileSync(src))));
const parts:Float32Array[]=[]; let off=0;
const put=(a:Float32Array)=>{const o=off; parts.push(a); off+=a.length; return o};
const cv=(c:any)=>({k:c.kernelY,i:c.inChannels,o:c.outChannels,w:put(c.weights)});
const bn=(b:any)=>({c:b.channels,s:put(b.mergedScale),b:put(b.mergedBias)});
const mm=(x:any)=>({i:x.inChannels,o:x.outChannels,w:put(x.weights)});
const bi=(x:any)=>put(x.weights);
const T=m.trunk,P=m.policy,V=m.value;
const acts=[T.tipActivation,P.g1Activation,P.p1Activation,V.v1Activation,V.v2Activation,...T.blocks.flatMap((b:any)=>[b.preActivation,b.midActivation])];
if(acts.some(a=>a!=='relu')) throw new Error('not relu: '+acts);
const spec={name:m.modelName,version:m.modelVersion,conv1:cv(T.conv1),ginput:mm(T.ginput),
 blocks:T.blocks.map((b:any)=>b.kind==='ordinary'?{t:'o',pre:bn(b.preBN),w1:cv(b.w1),mid:bn(b.midBN),w2:cv(b.w2)}
  :{t:'g',pre:bn(b.preBN),w1a:cv(b.w1a),w1b:cv(b.w1b),gbn:bn(b.gpoolBN),w1r:mm(b.w1r),mid:bn(b.midBN),w2:cv(b.w2)}),
 tip:bn(T.tipBN),p1:cv(P.p1),g1:cv(P.g1),g1bn:bn(P.g1BN),g2b:mm(P.gpoolToBias),p1bn:bn(P.p1BN),p2:cv(P.p2),pass:mm(P.passMul),
 v1:cv(V.v1),v1bn:bn(V.v1BN),v2:mm(V.v2),v2b:bi(V.v2Bias),v3:mm(V.v3),v3b:bi(V.v3Bias),sv3:mm(V.sv3),sv3b:bi(V.sv3Bias),own:cv(V.ownership),n:0};
spec.n=off;
const f=new Float32Array(1),u=new Uint32Array(f.buffer);
const half=(x:number)=>{f[0]=x;const b=u[0],s=(b>>>16)&0x8000;let e=((b>>>23)&255)-112,mn=b&0x7fffff; if(e<=0){ if(e<-10) return s; mn|=0x800000; const sh=14-e; return s|((mn+(1<<(sh-1)))>>sh);} if(e>=31) throw new Error('range '+x); return s+(((e<<10)|(mn>>13))+((mn>>12)&1)) };
const h=new Uint16Array(off); let k=0; for(const a of parts) for(const x of a) h[k++]=half(x);
fs.writeFileSync(out+'.bin',Buffer.from(h.buffer)); fs.writeFileSync(out+'.json',JSON.stringify(spec));
console.log(spec.name,off,'floats',h.byteLength,'bytes; gz',zlib.gzipSync(Buffer.from(h.buffer),{level:9}).length);
