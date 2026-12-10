import test from 'node:test';
import assert from 'node:assert/strict';
import {weatherRegions,weatherPreview,isOutdoorHarbor,withWeatherPreview} from '../world/gameplay/weather-regions.mjs';
test('metro profiles retain local weather and local solar time',()=>{
 assert.equal(weatherRegions.dc.station,'KDCA');assert.equal(weatherRegions.portland.station,'KPDX');
 assert.notEqual(weatherRegions.dc.timeZone,weatherRegions.portland.timeZone);
});
test('regional outdoor scenes are exposed while resort interior is sheltered',()=>{
 for(const zone of ['waterfront','arrival','alexandria','alexandriaStation'])assert.ok(isOutdoorHarbor(zone));
 for(const zone of ['resort',null,'metro','unknown'])assert.ok(!isOutdoorHarbor(zone));
});
test('only explicit supported test weather survives arena transition',()=>{
 assert.equal(weatherPreview('?weatherPreview=rain'),'rain');
 assert.equal(weatherPreview('?weatherPreview=invalid'),null);
 assert.equal(withWeatherPreview('../?destination=capital-one-arena','?weatherPreview=snow'),'../?destination=capital-one-arena&weatherPreview=snow');
 assert.equal(withWeatherPreview('./arena/',''),'./arena/');
});
