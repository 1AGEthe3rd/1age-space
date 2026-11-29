import test from 'node:test';
import assert from 'node:assert/strict';
import {sportingVenues,findSportingVenues,mediaAssets} from '../world/media/sports-venues.mjs';
import {playbackDecision,datedAssets,safeSource} from '../world/media/playback.mjs';
import {mlkAutoSales,mlkVehicleReferences} from '../world/mlk-auto-sales.mjs';
test('both cities share one directory and no partnership or build is invented',()=>{
 assert.equal(sportingVenues.length,6);assert.equal(findSportingVenues('Portland').length,3);assert.equal(findSportingVenues('Washington, D.C.','hockey')[0].id,'dc-capital-one-arena');
 for(const v of sportingVenues){assert.equal(v.admissionUSD,0);assert.equal(v.geometryStatus,v.prototype?'schematic-prototype':'planned');assert.equal(v.partnership,false);}
});
test('dated highlight routes externally and never claims full game or latest',()=>{
 const a=datedAssets(mediaAssets,'portland-moda-center')[0];assert.equal(a.kind,'Highlights');assert.equal(a.eventDate,'2026-11-27');assert.equal(playbackDecision(a).mode,'external');
});
test('embed gate requires exact approved public video and safe source',()=>{
 const a={official:true,provider:'youtube',kind:'Highlights',sourceUrl:'https://www.youtube.com/watch?v=abcdefghijk',videoId:'abcdefghijk',permission:'embed-approved',embeddingVerified:true,publicFree:true};
 assert.equal(playbackDecision(a).mode,'embed');
 for(const b of [{embeddingVerified:false},{publicFree:false},{restricted:true},{videoId:'bad'},{permission:'external-only'}])assert.equal(playbackDecision({...a,...b}).mode,'external');
 assert.equal(playbackDecision({...a,official:false}).mode,'unavailable');
 assert.equal(safeSource('https://www.youtube.com.evil.example/watch?v=abcdefghijk'),null);
 assert.equal(safeSource('javascript:alert(1)'),null);
});
test('real dealership references remain separate from simulation',()=>{
 assert.equal(mlkVehicleReferences.length,5);assert.equal(mlkAutoSales.transactionsEnabled,false);assert.equal(mlkAutoSales.exteriorVerified,false);
 for(const v of mlkVehicleReferences)assert.equal(v.virtualVehicleId,null);
});
