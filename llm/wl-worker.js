/* WebLLM runs the buddy's AI here, away from the screen, loading the model onto the graphics chip piece by piece */
import {WebWorkerMLCEngineHandler} from './web-llm.js';
const handler=new WebWorkerMLCEngineHandler();
self.onmessage=(m)=>handler.onmessage(m);
