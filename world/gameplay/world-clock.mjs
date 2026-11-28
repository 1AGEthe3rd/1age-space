// Preview-only, shared by every city. Never send account data or provider credentials.
export const stagingLiveOrigin='https://world-live-services-staging.up.railway.app';
export function livePreviewEnabled(search=''){return new URLSearchParams(search).get('livePreview')==='1';}
export function createWorldClock({endpoint=null,fetcher=fetch,wall=Date.now,monotonic=()=>performance.now(),maxAgeMs=300000,maxRttMs=4000}={}){
  let anchor=null,request=null,disposed=false,lastAttempt=-Infinity;
  const valid=()=>anchor!==null&&monotonic()>=anchor.at&&monotonic()-anchor.at<=maxAgeMs;
  const now=()=>valid()?Math.round(anchor.server+monotonic()-anchor.at):wall();
  function source(){return valid()?'server-utc':'device-clock';}
  async function refresh(){
    const start=monotonic();
    if(disposed||!endpoint||request||start-lastAttempt<60000)return false;
    lastAttempt=start;const controller=new AbortController();request=controller;
    const timeout=setTimeout(()=>controller.abort(),maxRttMs);
    try{
      const res=await fetcher(endpoint,{signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error'});
      if(!res.ok) return false;
      const data=await res.json(),end=monotonic(),rtt=end-start;
      if(disposed||controller.signal.aborted||rtt<0||rtt>maxRttMs||data?.kind!=='world-clock'||data.source!=='server-utc'||!Number.isSafeInteger(data.serverTimeMs)||data.serverTimeMs<946684800000||data.serverTimeMs>4102444800000)return false;
      anchor={at:end,server:data.serverTimeMs+rtt/2};return true;
    }catch{return false;}finally{clearTimeout(timeout);request=null;}
  }
  return {now,source,refresh,dispose(){disposed=true;request?.abort();anchor=null;}};
}
export function attachWorldClock({enabled=livePreviewEnabled(location.search),host=globalThis}={}){
  const clock=createWorldClock({endpoint:enabled?stagingLiveOrigin+'/v1/time':null});
  const tick=()=>{if(!host.document?.hidden)void clock.refresh();};
  if(enabled)tick();
  const timer=enabled?host.setInterval(tick,60000):null;
  function dispose(){if(timer!==null)host.clearInterval(timer);clock.dispose();}
  host.addEventListener?.('pagehide',e=>{if(!e.persisted)dispose();});
  host.addEventListener?.('pageshow',e=>{if(e.persisted)tick();});
  return {...clock,dispose};
}
export function localClockLabel(clock,timeZone){
  const time=new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone,timeZoneName:'short'}).format(clock.now());
  return time+' · '+(clock.source()==='server-utc'?'Server clock':'Device clock');
}
