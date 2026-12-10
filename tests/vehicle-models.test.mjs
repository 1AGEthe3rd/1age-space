import test from 'node:test';import assert from 'node:assert/strict';
import * as T from '../space/shared/three.module.js';
import {vehicleModels,trafficModel,createVehicleFactory} from '../world/gameplay/vehicle-models.mjs';
import {vehicleOffer} from '../world/gameplay/autos-catalog.mjs';
test('all traffic cars have actual model/year identity and sourced dimensions',()=>{
 const create=createVehicleFactory(T);assert.equal(new Set(vehicleModels.map(m=>m.id)).size,4);
 for(const m of vehicleModels){const g=create(m),b=new T.Box3().setFromObject(g);assert.equal(m.year,2025);assert.ok(m.source.startsWith('https://'));assert.ok(Math.abs(b.max.z-b.min.z-m.length)<.15);assert.ok(Math.abs(b.max.y-m.height)<.15);assert.equal(g.userData.vehicleModelId,m.id);assert.equal(g.userData.inventoryStatus,'not-linked');}
 for(let i=0;i<48;i++)assert.ok(vehicleModels.includes(trafficModel(i)));
});
test('no inferred stock from model identity',()=>{const id=vehicleModels[0].id;assert.equal(vehicleOffer(null,id,100),null);const o={providerId:'test',listingId:'test',modelId:id,kind:'rental',status:'available',verifiedAt:90,expiresAt:110};assert.ok(vehicleOffer(o,id,100));assert.equal(vehicleOffer(o,id,111),null);assert.equal(vehicleOffer(o,'wrong',100),null);});
