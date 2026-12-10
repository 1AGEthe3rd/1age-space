import test from 'node:test';import assert from 'node:assert/strict';
import {routeReading,boardLines,bridgeRoute,trafficMaxAge} from '../world/gameplay/live-traffic.mjs';
import {bridgeClear} from '../hq2/wilson-bridge.mjs';
const now=Date.parse('2026-12-10T15:00:00Z'),row={name:'I-95/I-495 Outer Loop, Woodrow Wilson Br to US 50',statsState:'DATA_OK',travelTimeSecs:601,updateTime:'2026-12-10T14:59:00Z'};
test('valid directional observations only',()=>{assert.equal(routeReading(row,now).minutes,11);assert.match(boardLines([row],now)[1],/11 MIN/);assert.equal(bridgeRoute([{...row,name:'Inner Loop'}]),undefined);assert.match(boardLines([],now)[1],/UNAVAILABLE/);});
test('stale, future, bad quality and ambiguous timestamps fail closed',()=>{for(const r of [{...row,updateTime:now-trafficMaxAge-1},{...row,updateTime:now+1},{...row,statsState:'DATA_EXPIRED'},{...row,updateTime:'2026-12-10T14:59:00'},{...row,travelTimeSecs:0}])assert.equal(routeReading(r,now),null);});
test('pedestrian deck bounds',()=>{assert.ok(bridgeClear(0,875));assert.ok(!bridgeClear(3,0));assert.ok(!bridgeClear(0,900));});
