import test from 'node:test';
import assert from 'node:assert/strict';
import {cartPods,cartLayout,commercialEvidence,commercialProfile} from '../hq1/portland/mlk-commercial.mjs';
import {mlkBusinesses} from '../hq1/portland/mlk-directory.mjs';
test('reviewed identities retain exact existing municipal-address candidates',()=>{
 for(const [id,record] of Object.entries(commercialEvidence)){const b=mlkBusinesses.find(b=>b.id===id);assert.ok(b);assert.ok(b.address.startsWith(String(record.streetNumber)+' '));assert.ok(Array.isArray(b.coordinates));assert.equal(new URL(record.source).protocol,'https:');}
 assert.equal(commercialProfile('Grocery / health food').kind,'grocery');assert.equal(commercialProfile('Coffee shop').kind,'cafe');assert.equal(commercialProfile('Auto dealer / JDM imports').kind,'auto');
});
test('both original cart layouts remain bounded and identify vendor evidence without assigning invented stalls',()=>{
 for(const id of ['unknown','__proto__','constructor','toString'])assert.equal(cartLayout(id),null);
 for(const [id,pod] of Object.entries(cartPods)){const layout=cartLayout(id);assert.equal(layout.carts.length,pod.count);assert.equal(layout.layoutStatus,'original-virtual-layout-not-surveyed');
 for(const c of layout.carts){assert.ok(c.x-c.w/2>=layout.bounds.minX&&c.x+c.w/2<=layout.bounds.maxX);assert.ok(c.z-c.d/2>=layout.bounds.minZ&&c.z+c.d/2<=layout.bounds.maxZ);assert.equal(c.vendor,undefined);}
 assert.ok(pod.vendors.every(v=>v.name&&new URL(v.source).protocol==='https:'));
 }
 assert.equal(cartPods['park-the-carts'].coveredSeating,true);assert.equal(cartPods['kees-loaded'].coveredSeating,null);
});
