import assert from 'node:assert/strict';
import test from 'node:test';
import {mlkFieldNotes,mlkFieldNoteStats} from '../hq1/portland/mlk-field-notes.mjs';

test('user field inventory preserves every supplied lead with unique IDs',()=>{
 assert.ok(mlkFieldNotes.length>=80);
 assert.equal(new Set(mlkFieldNotes.map(x=>x.id)).size,mlkFieldNotes.length);
 assert.ok(mlkFieldNotes.every(x=>x.recordStatus==='user-submitted-unverified'));
 assert.ok(mlkFieldNotes.some(x=>x.name==='Open Signal'&&x.addressHint.includes('2766')));
 assert.ok(mlkFieldNotes.some(x=>x.name==='NorthLeftChef — HQ1 reserved target'&&x.addressHint.includes('5601')&&x.category==='HQ1 in-house venture / planned food venue'));
 assert.ok(mlkFieldNotes.every(x=>x.addressHint?.startsWith('5601')?x.category!=='vacancy lead':true));
 assert.ok(mlkFieldNotes.some(x=>x.name==='1AGE SOL Street'&&x.category==='concept'));
 assert.ok(mlkFieldNotes.some(x=>x.name==='Providence — 420 NE Mason St'&&x.corridorScope==='adjacent-neighborhood'));
});
test('field inventory reports address and vacancy totals consistently',()=>{
 assert.equal(mlkFieldNoteStats.total,mlkFieldNotes.length);
 assert.equal(mlkFieldNoteStats.addressLeads,mlkFieldNotes.filter(x=>x.addressHint).length);
 assert.equal(mlkFieldNoteStats.userReportedVacancies,2);
});

test('NorthLeftChef is listed at 5601 and not mislabeled as vacant',async()=>{
 const record=mlkFieldNotes.find(x=>x.name==='NorthLeftChef — HQ1 reserved target');
 assert.ok(record);
 assert.equal(record.addressHint,'5601 NE Martin Luther King Jr Blvd, Portland, OR 97211');
 assert.match(record.statusLabel,/HQ1 reserved/);
 const {mlkBusinesses,mlkLeaseOpportunities}=await import('../hq1/portland/mlk-directory.mjs');
 assert.ok(!mlkBusinesses.some(x=>x.address.startsWith('5601 ')));
 assert.ok(!mlkLeaseOpportunities.some(x=>x.address.startsWith('5601 ')));
});
