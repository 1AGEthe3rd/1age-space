import assert from 'node:assert/strict';
import test from 'node:test';
import {mlkFieldNotes,mlkFieldNoteStats} from '../hq1/portland/mlk-field-notes.mjs';

test('user field inventory preserves every supplied lead with unique IDs',()=>{
 assert.ok(mlkFieldNotes.length>=80);
 assert.equal(new Set(mlkFieldNotes.map(x=>x.id)).size,mlkFieldNotes.length);
 assert.ok(mlkFieldNotes.every(x=>x.recordStatus==='user-submitted-unverified'));
 assert.ok(mlkFieldNotes.some(x=>x.name==='Open Signal'&&x.addressHint.includes('2766')));
 assert.ok(mlkFieldNotes.some(x=>x.name==='5601 NE MLK Jr Blvd — reported empty'&&x.category==='vacancy lead'));
 assert.ok(mlkFieldNotes.some(x=>x.name==='1AGE SOL Street'&&x.category==='concept'));
 assert.ok(mlkFieldNotes.some(x=>x.name==='Providence — 420 NE Mason St'&&x.corridorScope==='adjacent-neighborhood'));
});
test('field inventory reports address and vacancy totals consistently',()=>{
 assert.equal(mlkFieldNoteStats.total,mlkFieldNotes.length);
 assert.equal(mlkFieldNoteStats.addressLeads,mlkFieldNotes.filter(x=>x.addressHint).length);
 assert.equal(mlkFieldNoteStats.userReportedVacancies,3);
});
