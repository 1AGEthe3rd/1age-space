import assert from 'node:assert/strict';
import test from 'node:test';
import {mountMlkCorridorDirectory} from '../hq1/portland/mlk-directory-ui.mjs';

test('HQ1 MLK directory UI module parses and exports its mount function',()=>{
 assert.equal(typeof mountMlkCorridorDirectory,'function');
});
