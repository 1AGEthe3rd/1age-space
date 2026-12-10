import test from 'node:test';
import assert from 'node:assert/strict';
import {treeForm,fetchRegionalTrees,addRegionalTrees,treeSource} from '../hq1/portland/regional-trees.mjs';
import {origin} from '../hq1/portland/residential-geography.mjs';
import {maxStationReviews,searchStationReviews,mountainReview} from '../hq1/portland/regional-scenery.mjs';
test('regional tree forms preserve taxonomic distinctions',()=>{assert.equal(treeForm('Pseudotsuga menziesii'),'douglas-fir');assert.equal(treeForm('Acer macrophyllum'),'bigleaf-maple');assert.equal(treeForm('Thuja plicata'),'western-redcedar');assert.equal(treeForm('Prunus serrulata'),'prunus');assert.equal(treeForm(null,null),'unclassified');});
const row={type:'Feature',properties:{OBJECTID:1,SPECIES:'Acer macrophyllum',DIAMETER:22},geometry:{type:'Point',coordinates:[-122.662,45.559]}};
test('tree inventory uses metric coordinates, not invented heights or private addresses',async()=>{
 const data=await fetchRegionalTrees({fetchImpl:async url=>({ok:true,json:async()=>{if(url.searchParams.has('returnCountOnly'))return {count:1};assert.ok(!url.searchParams.get('outFields').toLowerCase().includes('address'));return {type:'FeatureCollection',features:[row]};}})});
 assert.equal(data.trees.length,1);assert.equal(data.trees[0].heightMeters,null);assert.equal(data.trees[0].form,'bigleaf-maple');assert.ok(data.trees[0].point[1]<0);
 const result=addRegionalTrees({type:'HQ1NeighborhoodReview',version:3,reviewOnly:true,drivable:false,projection:'EPSG:32610',origin,summary:{},limitations:[]},data);
 assert.equal(result.version,4);assert.equal(result.summary.streetTreeRecords,1);assert.equal(data.source,treeSource);
});
test('station identities are distinct and no route or mountain visibility is fabricated',()=>{assert.equal(maxStationReviews.length,5);assert.equal(new Set(maxStationReviews.flatMap(s=>s.stopIds)).size,10);assert.equal(searchStationReviews('killingsworth').length,1);assert.ok(maxStationReviews.every(s=>s.walkingConnection==='not-built'));assert.equal(mountainReview.status,'terrain-and-visibility-review-required');});
