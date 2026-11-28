import test from 'node:test';
import assert from 'node:assert/strict';
import {createWorldClock,livePreviewEnabled,localClockLabel,stagingLiveOrigin} from './world-clock.mjs';
import {stationBoardId,stationBoardEndpoint} from './station-board-mount.mjs';
const epoch=Date.parse('2026-11-28T13:00:00Z');
const payload={kind:'world-clock',source:'server-utc',serverTimeMs:epoch};
test('clock corrects device drift using monotonic elapsed time and latency',async()=>{
  let mono=0,wall=epoch-600000,calls=0;
  const c=createWorldClock({endpoint:stagingLiveOrigin+'/v1/time',wall:()=>wall,monotonic:()=>mono,fetcher:async(url,opts)=>{calls++;assert.equal(opts.credentials,'omit');mono+=100;return {ok:true,json:async()=>payload}}});
  assert.equal(c.source(),'device-clock');assert.equal(await c.refresh(),true);assert.equal(c.now(),epoch+50);assert.equal(c.source(),'server-utc');
  wall+=900000;mono+=1000;assert.equal(c.now(),epoch+1050);assert.equal(await c.refresh(),false);assert.equal(calls,1);
  assert.match(localClockLabel(c,'America/Los_Angeles'),/5:00 AM PST · Server clock/);
  mono+=300001;assert.equal(c.source(),'device-clock');assert.equal(c.now(),wall);c.dispose();
});
test('invalid, slow and failed sync never impersonate server time',async()=>{
  for(const mode of ['invalid','slow','offline']){
    let mono=0;
    const c=createWorldClock({endpoint:'https://example.invalid',wall:()=>epoch,monotonic:()=>mono,fetcher:async()=>{if(mode==='offline')throw Error('offline');if(mode==='slow')mono+=4001;return {ok:true,json:async()=>mode==='invalid'?{...payload,source:'device-clock'}:payload}}});
    assert.equal(await c.refresh(),false);assert.equal(c.source(),'device-clock');assert.equal(c.now(),epoch);c.dispose();
  }
});
test('default scene is offline preview disabled; only allowlisted verified stations get an endpoint',()=>{
  assert.equal(livePreviewEnabled(''),false);assert.equal(livePreviewEnabled('?livePreview=1'),true);
  assert.equal(stationBoardId('portland','N Killingsworth St'),'pdx-killingsworth');
  assert.equal(stationBoardId('portland','Portland International Airport'),'pdx-airport');
  assert.equal(stationBoardId('washington','Anacostia'),'dc-anacostia');
  assert.equal(stationBoardId('washington','Ronald Reagan Washington National Airport'),'dc-airport');
  assert.equal(stationBoardId('portland','Kenton/N Denver Ave'),null);
  assert.equal(stationBoardEndpoint('pdx-airport',true),stagingLiveOrigin+'/v1/rail/arrivals');
  assert.equal(stationBoardEndpoint('pdx-airport',false),null);
  assert.equal(stationBoardEndpoint('dc-airport',true),null);
  assert.equal(stationBoardEndpoint('unknown',true),null);
});
