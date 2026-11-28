import test from 'node:test';
import assert from 'node:assert/strict';
import {playbackDecision,eligibleMedia,presentationTitle} from '../world/media/media-model.mjs';
import {venues,technicalDemo} from '../world/media/venues.mjs';
const asset={...technicalDemo,venueId:'dc',sourceId:'official-reviewed',label:'Highlights',eventDate:'2026-11-20'};
test('only reviewed, non-revoked YouTube IDs are accepted',()=>{
 assert.equal(playbackDecision(asset).kind,'embed');
 for(const change of [{authorization:'pending'},{revoked:true},{provider:'unknown'},{videoId:'https://invalid'},{sourceId:''},{label:'Upcoming'},{label:'Unavailable'}])assert.equal(playbackDecision({...asset,...change}).kind,'unavailable');
});
test('external viewing preserves official provider restrictions',()=>{
 assert.equal(playbackDecision({...asset,embeddingAllowed:false}).kind,'external');
 assert.equal(playbackDecision({...asset,label:'External Viewing'}).url,'https://www.youtube.com/watch?v='+asset.videoId);
 assert.match(playbackDecision(asset).url,/autoplay=0/);
});
test('venue source allowlists default empty and classification stays accurate',()=>{
 assert.equal(eligibleMedia({id:'dc',approvedSourceIds:[]},[asset]).length,0);
 assert.equal(eligibleMedia({id:'dc',approvedSourceIds:['official-reviewed']},[asset]).length,1);
 assert.equal(eligibleMedia({id:'other',approvedSourceIds:['official-reviewed']},[asset]).length,0);
 assert.ok(venues.every(v=>v.approvedSourceIds.length===0));
 assert.equal(presentationTitle({...asset,title:'Score revealed'},true),'Highlights · 2026-11-20');
});
