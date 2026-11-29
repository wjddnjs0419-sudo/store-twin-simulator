import test from 'node:test';
import assert from 'node:assert/strict';
import {arrivalCalibration} from '../src/arrival-observations.js';

test('observed arrivals distinguish measured zeros from missing entrance counts',()=>{
 assert.deepEqual(arrivalCalibration({minutes:10,entry1:20,entry2:0}),{arrival:30,entryOneShare:1,observedEntries:20,totalEntries:20,both:true});
 const partial=arrivalCalibration({minutes:10,entry1:20,entry2:null,assumedEntry1Share:.4});
 assert.equal(partial.arrival,12);
 assert.equal(partial.totalEntries,50);
 assert.equal(partial.both,false);
 assert.throws(()=>arrivalCalibration({minutes:10,entry1:null,entry2:null}),/at least one/);
});
