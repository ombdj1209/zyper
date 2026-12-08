import { makePlan } from './generator';
import { project } from './model';
import { saveChunk,saveSession } from './storage';
self.onmessage=async(event:MessageEvent)=>{const {id,kind,payload}=event.data;try{let data:unknown;if(kind==='plan')data=makePlan(payload.mode,payload.settings,payload.focus,payload.seed,payload.seen,payload.custom,payload.drill);else if(kind==='project')data=project(payload.sessions,payload.settings);else if(kind==='chunk')data=await saveChunk(payload.sessionId,payload.events);else if(kind==='save')data=await saveSession(payload);self.postMessage({id,kind,ok:true,data})}catch(error){self.postMessage({id,kind,ok:false,error:error instanceof Error?error.message:'Worker task failed'})}};
