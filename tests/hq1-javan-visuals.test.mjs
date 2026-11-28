import test from 'node:test';
import assert from 'node:assert/strict';
import {chainLinkSegments,javanReviewViews} from '../hq1/portland/javan-visuals.mjs';
import {javanLot} from '../hq1/portland/javan-lot.mjs';
test('diamond mesh is clipped to each fence run and never crosses the gate',()=>{
  const {maxX,minZ,maxZ,gateMinZ,gateMaxZ}=javanLot;
  for(const [a,b] of [[minZ,gateMinZ],[gateMaxZ,maxZ]]){
    const vertices=chainLinkSegments(maxX,a,maxX,b);
    assert.ok(vertices.length>60&&vertices.length%6===0);
    let positive=false,negative=false;
    for(let i=0;i<vertices.length;i+=6){
      const [x,y,z,xx,yy,zz]=vertices.slice(i,i+6);
      for(const [X,Y,Z] of [[x,y,z],[xx,yy,zz]]){
        assert.equal(X,maxX);assert.ok(Y>=.12-1e-8&&Y<=1.75+1e-8);
        assert.ok(Z>=a-1e-8&&Z<=b+1e-8);
      }
      assert.ok(Math.abs(Math.abs(yy-y)-Math.abs(zz-z))<1e-8);
      positive||=yy>y;negative||=yy<y;
    }
    assert.ok(positive&&negative);
  }
  assert.deepEqual(chainLinkSegments(0,0,0,0),[]);
});
test('comparison views are finite',()=>{
  for(const v of Object.values(javanReviewViews))assert.ok([...v.position,...v.target].every(Number.isFinite));
});
