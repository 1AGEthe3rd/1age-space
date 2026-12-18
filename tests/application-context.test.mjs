import test from 'node:test';
import assert from 'node:assert/strict';
import {applicationContext,carryApplication} from '../world/gameplay/application-context.mjs';
const base='https://1age.world/hq1/?app=nlc&nlcGrade=dream&nlcArt=off';
test('NLC travels between cities',()=>{
 const u=new URL(carryApplication('../hq2/?destination=dca-metro',base),base);
 assert.equal(u.pathname,'/hq2/');
 assert.equal(u.searchParams.get('app'),'nlc');
 assert.equal(u.searchParams.get('nlcGrade'),'dream');
 assert.equal(u.searchParams.get('nlcArt'),'off');
 assert.equal(u.searchParams.get('destination'),'dca-metro');
});
test('NNB outfit survives transit',()=>{
 const u=new URL(carryApplication('?rail=yellow','https://1age.world/hq1/?app=nnb&headwear=rainwear&avatar=besuto'),base);
 assert.equal(u.searchParams.get('app'),'nnb');
 assert.equal(u.searchParams.get('headwear'),'rainwear');
});
test('external and ordinary World links unchanged',()=>{
 assert.equal(carryApplication('https://example.org/',base),'https://example.org/');
 assert.equal(carryApplication('../hq2/','https://1age.world/hq1/'),'../hq2/');
});
test('explicit filter off survives',()=>{
 assert.equal(applicationContext('?app=nlc&nlc=off').enabled,false);
});

test('legacy city links stay on application domain',()=>{
 for(const [host,app] of [['northleftchef.com','nlc'],['nonamebesuto.com','nnb']]){
  const base='https://'+host+'/hq1/?app='+app;
  const u=new URL(carryApplication('https://1age.space/hq2/?destination=dca-metro',base),base);
  assert.equal(u.hostname,host);
  assert.equal(u.searchParams.get('app'),app);
  assert.equal(u.searchParams.get('destination'),'dca-metro');
 }
});
test('legacy World city link stays on World',()=>{
 assert.equal(carryApplication('https://1age.space/hq2/','https://1age.world/hq1/'),'/hq2/');
});
