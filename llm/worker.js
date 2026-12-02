/* the buddy's offline AI: a small language model that runs on the phone (WebGPU, or the processor if there is no WebGPU) */
import {pipeline,env} from './transformers.min.js';
env.allowLocalModels=false;env.useBrowserCache=true;
env.backends.onnx.wasm.wasmPaths={mjs:new URL('./ort-wasm-simd-threaded.asyncify.mjs',import.meta.url).href,wasm:new URL('./ort-wasm-simd-threaded.asyncify.wasm',import.meta.url).href};
let gen=null,cur=null,dev=null;
async function device(){try{if(navigator.gpu){const a=await navigator.gpu.requestAdapter();if(a)return {d:'webgpu',f16:a.features.has('shader-f16')}}}catch(e){}return {d:'wasm',f16:false}}
self.onmessage=async(e)=>{const m=e.data;
 if(m.type==='load'){try{if(gen&&cur===m.model){postMessage({type:'ready',device:dev});return}
   const D=await device();dev=D.d;const seen={};
   gen=await pipeline('text-generation',m.model,{device:D.d,dtype:D.f16?'q4f16':'q4',progress_callback:(p)=>{if(p.status==='progress'&&p.total){seen[p.file]=[p.loaded,p.total];let a=0,b=0;for(const v of Object.values(seen)){a+=v[0];b+=v[1]}postMessage({type:'progress',loaded:a,total:b})}}});
   cur=m.model;postMessage({type:'ready',device:dev})}catch(err){postMessage({type:'error',msg:String(err&&err.message||err)})}}
 if(m.type==='gen'){try{const o=await gen(m.msgs,m.opts||{max_new_tokens:80});postMessage({type:'out',id:m.id,text:o[0].generated_text.at(-1).content})}catch(err){postMessage({type:'out',id:m.id,error:String(err&&err.message||err)})}}
};
