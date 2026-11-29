import test from 'node:test';
import assert from 'node:assert/strict';
import { zoneCells } from '../src/l65-zone-overlay.js';
import { l65Architecture } from '../src/l65-architecture.js';
import { withinFloor } from '../src/floor-boundary.js';

test('PDF overlays retain each identified zone and are clipped to the traced floor',()=>{
 const {boundary}=l65Architecture;
 const cells=zoneCells(boundary);
 assert.deepEqual(new Set(cells.map(c=>c.zone)),new Set(['Running','Hiking','Seasonal']));
 assert.ok(cells.every(c=>withinFloor(c,boundary)));
});
