import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {casinoVenues,casinoVenueForId,casinoSuiteForId,sharedCasinoGames} from '../hq2/casino-venues.mjs';
import {harborSuites,harborZone} from '../hq2/harbor-model.mjs';
import {gameNames} from '../world/gameplay/resort-games.mjs';
test('real venue records match independent suites and the full shared free-play catalog',()=>{
 const d=JSON.parse(readFileSync(new URL('../space/data/dmv.json',import.meta.url)));
 assert.deepEqual([...sharedCasinoGames].sort(),Object.keys(gameNames).sort());
 for(const [key,v] of Object.entries(casinoVenues)){
  const row=d.destinations.find(r=>r.id===v.id);assert.ok(row);assert.equal(row.address,v.address);assert.equal(d.sources[row.source],v.source);assert.equal(casinoVenueForId(v.id),v);assert.equal(casinoSuiteForId(v.id),key);assert.equal(harborZone(harborSuites[key]),key);assert.equal(harborSuites[key].parent,v.id);
 }
 assert.notEqual(casinoVenues.liveArundel.palette.carpet,casinoVenues.horseshoeBaltimore.palette.carpet);assert.equal(casinoSuiteForId('unknown'),undefined);
});
