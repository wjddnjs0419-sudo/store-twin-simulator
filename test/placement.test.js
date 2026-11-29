import test from 'node:test';
import assert from 'node:assert/strict';
import { decodePlacement, slotOffset, slotCount } from '../src/placement.js';

test('saved placements carry a slot number and reject invalid records', () => {
  assert.equal(decodePlacement('{"slot":28}'), 28);
  for (const value of [null, '{', '{"slot":"28"}', '{"slot":28.5}', '{"slot":0}', '{"slot":41}']) {
    assert.equal(decodePlacement(value), null);
  }
});

test('numbered slots are equally spaced and rise from bottom to top', () => {
  assert.ok(slotOffset(1) < slotOffset(20));
  assert.ok(slotOffset(20) < slotOffset(28));
  assert.ok(slotOffset(28) < slotOffset(slotCount));
  assert.ok(Math.abs(slotOffset(28) - slotOffset(20) - 8 * (slotOffset(2) - slotOffset(1))) < 1e-10);
});
