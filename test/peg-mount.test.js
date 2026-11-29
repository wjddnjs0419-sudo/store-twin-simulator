import test from 'node:test';
import assert from 'node:assert/strict';
import { foldedPegMount, hangingBarPanels } from '../src/fixtures.js';

test('folded mount rests on the beam and wraps its front and rear faces', () => {
  for (const [depth, height, gauge] of [[.03,.035,.005],[.06,.055,.01],[.015,.015,.002]]) {
    const [beam] = hangingBarPanels(1, depth, height);
    const [front, bridge, rear] = foldedPegMount(beam.size[2], beam.size[1], gauge);
    const close = (a,b) => assert.ok(Math.abs(a-b) < 1e-10);
    close(bridge.position[1] - bridge.size[1]/2, beam.size[1]/2);
    close(front.position[2] - front.size[2]/2, 0);
    close(rear.position[2] + rear.size[2]/2, -beam.size[2]);
  }
});
