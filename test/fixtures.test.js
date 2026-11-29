import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Mesh, BoxGeometry, Group, Vector3 } from 'three';
import { catalog, fixturePanels } from '../src/fixtures.js';

test('catalog keeps nominal dimensions distinct from assumptions', () => {
  assert.deepEqual(catalog['5104406'].dimensions.map(({ value, verified }) => [value, verified]), [
    [1000, true], [30, false], [35, false],
  ]);
  assert.deepEqual(catalog['5104408'].dimensions.map(({ value, verified }) => [value, verified]), [
    [1000, true], [120, true], [20, false],
  ]);
});

test('each model follows all editable dimensions, including small sections', () => {
  for (const fixture of Object.values(catalog)) {
    for (const [width, depth, height] of [[1.4, 0.065, 0.08], [0.001, 0.001, 0.001]]) {
      const group = new Group();
      for (const { size, position } of fixturePanels(fixture, width, depth, height)) {
        assert.ok(size.every((value) => value > 0));
        const mesh = new Mesh(new BoxGeometry(...size));
        mesh.position.set(...position);
        group.add(mesh);
      }
      const actual = new Box3().setFromObject(group).getSize(new Vector3());
      actual.toArray().forEach((value, axis) => {
        assert.ok(Math.abs(value - [width, height, depth][axis]) < 1e-7);
      });
    }
  }
});
