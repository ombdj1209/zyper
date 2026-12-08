export const VERSION='zyper-1.0';
export type Domain='words'|'pseudo'|'code'|'prose';
export type Mode='focus'|'probe'|'sprint'|'code'|'free';
export type Settings={layout:string;target:number;active:number;sound:boolean;keyboard:boolean;motion:boolean;theme:string;keyboardStyle?:string;technique:string;pace:boolean};
export const DEFAULTS:Settings={layout:'QWERTY',target:35,active:8,sound:false,keyboard:true,motion:true,theme:'paper',keyboardStyle:'cream',technique:'standard',pace:true};
export const ORDER='enitrasolucdmphbyfgvkwzxqj';
export type Plan={id:string;text:string;mode:Mode;domain:Domain;focus:string;seed:number;duration:number;layout:string;target:number;createdAt:number;corpus:string;version:string;reason:string;fallback:string|null;holdout:boolean};
export type Trace={seq:number;kind:'keydown'|'keyup'|'attempt'|'edit'|'boundary'|'composition';eventMs:number;handlerMs:number;segment:number;key?:string;code?:string;location?:number;repeat?:boolean;modifiers?:number;trusted?:boolean;position?:number;accepted?:boolean;inputType?:string;value?:string;quality?:string[]};
export type Observation={position:number;target:string;token:string;context:string;correct:boolean;latency:number|null;block:number;segment:number;quality:string[]};
export type Session={id:string;plan:Plan;date:number;seconds:number;correct:number;attempts:number;errors:number;firstAccuracy:number;attemptAccuracy:number;wpm:number;observations:Observation[];trace:Trace[];samples:number[];p99:number;frameP99:number;quality:string[];completed:boolean;repairMs:number;repairs:number;status:'saved'|'unsaved';deviceId:string;typed?:string;scoringVersion?:string};
export const graphemes=(s:string):string[]=>Array.from(new Intl.Segmenter('en',{granularity:'grapheme'}).segment(s),x=>x.segment);
export const keyLabel=(c?:string)=>c===' '?'space':c==='\n'?'enter':c==='\t'?'tab':c||'nothing';
export function quantile(arr:number[],p:number){if(!arr.length)return null;const a=[...arr].sort((a,b)=>a-b);const pos=(a.length-1)*p;const i=Math.floor(pos);return a[i]+(a[Math.min(i+1,a.length-1)]-a[i])*(pos-i)}
export class Score {
 readonly target:string[];readonly strict:boolean;typed:string[]=[];cursor=0;attempts=0;successes=0;errors=0;first=new Map<number,boolean>();observations:Observation[]=[];repairStart:number|null=null;repairMs=0;repairs=0;lastError=-1;
 constructor(text:string,strict=true){this.target=graphemes(text);this.strict=strict}
 insert(value:string,at:number,latency:number|null,segment:number,quality:string[]=[]){const units=graphemes(value);for(const unit of units){if(this.cursor>=this.target.length)break;const pos=this.cursor;const expected=this.target[pos];const correct=unit===expected;this.attempts++;if(correct)this.successes++;else{this.errors++;this.lastError=pos;this.repairStart??=at}
 if(!this.first.has(pos)){this.first.set(pos,correct);const before=this.target.slice(0,pos).join('');const start=before.lastIndexOf(' ')+1;const end=this.target.indexOf(' ',pos);this.observations.push({position:pos,target:expected,token:this.target.slice(start,end<0?this.target.length:end).join(''),context:pos?this.target.slice(Math.max(0,pos-2),pos+1).join(''):expected,correct,latency:units.length===1?latency:null,block:Math.floor(pos/70),segment,quality:units.length>1?[...quality,'MULTI_GRAPHEME']:quality})}
 if(correct||!this.strict){this.typed[pos]=unit;this.cursor++;if(this.repairStart!==null&&this.cursor>=this.lastError+3){this.repairMs+=Math.max(0,at-this.repairStart);this.repairs++;this.repairStart=null}}}}
 backspace(){this.cursor=Math.max(0,this.cursor-1);this.typed.length=this.cursor}
 get correctCount(){return this.strict?this.cursor:this.typed.reduce((n,c,i)=>n+Number(c===this.target[i]),0)}
 get firstAccuracy(){return this.first.size?100*[...this.first.values()].filter(Boolean).length/this.first.size:100}
 get attemptAccuracy(){return this.attempts?100*this.successes/this.attempts:100}
 wpm(seconds:number){return seconds>0?12*this.correctCount/seconds:0}
}
export class PressTracker {
 held=new Map<string,{down:number;key:string}>();lastDown:number|null=null;lastRelease:number|null=null;segment=0;
 down(code:string,key:string,location:number,at:number,repeat:boolean){const id=code+':'+location;if(repeat||this.held.has(id))return {iki:null,repeat:true};this.held.set(id,{down:at,key});const modifier=['Shift','Control','Alt','Meta','CapsLock','Backspace','Tab','Escape'].includes(key);const iki=!modifier&&this.lastDown!==null?at-this.lastDown:null;if(!modifier)this.lastDown=at;return {iki:iki!==null&&iki>0?iki:null,repeat:false}}
 up(code:string,location:number,at:number){const id=code+':'+location;const p=this.held.get(id);this.held.delete(id);if(!p)return null;const dwell=at-p.down;this.lastRelease=at;return dwell>=0?dwell:null}
 boundary(){const missing=this.held.size;this.held.clear();this.lastDown=null;this.lastRelease=null;this.segment++;return missing}
}
export function validateSession(v:unknown):v is Session {if(!v||typeof v!=='object')return false;const s=v as Session;return typeof s.id==='string'&&s.id.length<100&&typeof s.deviceId==='string'&&!!s.plan&&typeof s.plan.text==='string'&&s.plan.text.length<=8000&&['focus','probe','sprint','code','free'].includes(s.plan.mode)&&Number.isFinite(s.plan.target)&&s.plan.target>0&&['QWERTY','Colemak','Dvorak','AZERTY'].includes(s.plan.layout)&&[s.date,s.seconds,s.correct,s.attempts,s.errors,s.firstAccuracy,s.attemptAccuracy,s.wpm,s.p99,s.frameP99].every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0)&&s.firstAccuracy<=100&&s.attemptAccuracy<=100&&Array.isArray(s.trace)&&s.trace.length<=20000&&s.trace.every(t=>Number.isInteger(t.seq)&&Number.isFinite(t.eventMs)&&Number.isFinite(t.handlerMs)&&typeof t.kind==='string')&&Array.isArray(s.observations)&&s.observations.length<=2000&&s.observations.every(o=>typeof o.target==='string'&&typeof o.token==='string'&&typeof o.context==='string'&&typeof o.correct==='boolean'&&(o.latency===null||(Number.isFinite(o.latency)&&o.latency>=0))&&Number.isFinite(o.block)&&Array.isArray(o.quality))&&Array.isArray(s.quality)&&Array.isArray(s.samples)&&s.samples.every(x=>Number.isFinite(x)&&x>=0)}
