// Server-only module. Never include in a browser bundle or expose credentials in URLs.
import {normalizeSnapshot,refreshMs,tripCheckSource} from '../world/gameplay/oregon-traffic.mjs';
const allowedOrigin='https://api.odot.state.or.us';
export function createTripCheckLoader({key,resources,decode,fetchImpl=globalThis.fetch}={}){
 if(typeof key!=='string'||!key.trim()||typeof decode!=='function'||!resources)throw Error('TripCheck setup incomplete');
 const urls={};for(const kind of Object.keys(refreshMs)){
  if(!resources[kind])continue;
  const u=new URL(resources[kind]);
  if(u.origin!==allowedOrigin||u.username||u.password||u.search||u.hash||!u.pathname.startsWith('/tripcheck/'))throw Error('Invalid TripCheck resource');
  urls[kind]=u.href;
 }
 return async kind=>{
  if(!urls[kind])throw Error('TripCheck resource unavailable');
  const response=await fetchImpl(urls[kind],{headers:{'Ocp-Apim-Subscription-Key':key,'Accept':'application/json, application/xml, text/xml'},redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error('TripCheck request failed');
  // Read bounded bytes before decoding. Decoder must be reviewed against actual provider schema.
  const reader=response.body?.getReader();if(!reader)throw Error('Missing response body');
  const chunks=[];let length=0;try{while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>8_000_000){await reader.cancel();throw Error('Response too large');}chunks.push(value);}}finally{reader.releaseLock();}
  const bytes=new Uint8Array(length);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  return decode(kind,new TextDecoder('utf-8',{fatal:true}).decode(bytes),response.headers.get('content-type'));
 };
}
export function createTrafficCache({load,bindings=[],clock=Date.now,enabled=false}={}){
 const entries=new Map(),allowed=new Map();
 for(const b of bindings){if(b?.status!=='verified'||!Object.hasOwn(refreshMs,b.kind)||typeof b.deviceId!=='string'||typeof b.worldId!=='string')continue;const k=b.kind+':'+b.deviceId;if(allowed.has(k))throw Error('Duplicate device binding');allowed.set(k,b);}
 async function snapshot(kind){
  if(!Object.hasOwn(refreshMs,kind))throw Error('Unknown traffic resource');
  if(!enabled||typeof load!=='function'||![...allowed.values()].some(b=>b.kind===kind))return {version:1,source:tripCheckSource,kind,rows:[],status:'unavailable'};
  let e=entries.get(kind);if(!e){e={last:-Infinity,rows:[],pending:null,status:'unavailable'};entries.set(kind,e);}
  if(!e.pending&&clock()-e.last>=refreshMs[kind]){
   e.last=clock();e.pending=Promise.resolve().then(()=>load(kind)).then(raw=>{e.rows=normalizeSnapshot(raw,kind,clock()).filter(r=>allowed.has(kind+':'+r.deviceId));e.status=e.rows.length?'source-data':'unavailable';}).catch(()=>{e.rows=[];e.status='unavailable';}).finally(()=>{e.pending=null;});
  }
  if(e.pending)await e.pending;
  // Revalidate expiration at every read, without resetting source timestamps.
  const rows=e.rows.filter(r=>{const age=clock()-Date.parse(r.observedAt);return age>=0&&age<=(kind==='dms'?180000:360000);});
  return {version:1,source:tripCheckSource,kind,rows,status:rows.length?'source-data':'unavailable'};
 }
 return {snapshot};
}
