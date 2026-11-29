export const catalog = {
  '5104408': {
    name: 'SHELF 12CM 1M L2.0',
    material: 'Metal',
    row: 5,
    shape: 'shelf',
    compatibility: '1250 Low Gondola · Sheet6',
    note: 'The preview approximates the folded shape. Height and mounting details require measurement.',
    dimensions: [
      { key: 'width', label: 'Width', value: 1000, verified: true },
      { key: 'depth', label: 'Depth', value: 120, verified: true },
      { key: 'height', label: 'Height', value: 20, verified: false },
    ],
  },
  '5104406': {
    name: 'LOADING BAR 100CM BLACK L2.0',
    material: 'Metal',
    row: 3,
    shape: 'bar',
    compatibility: '1250 Low Gondola only · Sheet6',
    note: 'Hanging Bar: tilt both upper hooks into the slots, push up, then lower to seat. Hook dimensions are estimated.',
    dimensions: [
      { key: 'width', label: 'Length', value: 1000, verified: true },
      { key: 'depth', label: 'Depth', value: 30, verified: false },
      { key: 'height', label: 'Height', value: 35, verified: false },
    ],
  },
};

export function fixturePanels(fixture, width, depth, height) {
  if (fixture.shape === 'bar') {
    return hangingBarPanels(width, depth, height);
  }

  const gauge = Math.min(0.002, depth / 4, width / 4, height / 4);
  const lipHeight = height * 0.6;
  return [
    { size: [width, gauge, depth], position: [0, height - gauge / 2, 0] },
    { size: [width, height - gauge, gauge], position: [0, (height - gauge) / 2, (gauge - depth) / 2] },
    { size: [width, lipHeight - gauge, gauge], position: [0, height - (lipHeight + gauge) / 2, (depth - gauge) / 2] },
  ];
}

// Local origin is below the bar. The rear face of the beam seats at z = 0.
export function hangingBarPanels(width, depth, height, hookWidth = Math.min(0.006, width / 8)) {
  const rear = -depth / 2;
  const lip = depth * 0.12;
  const parts = [{ size: [width, height * 0.72, depth / 2], position: [0, height * 0.36, depth / 4] }];
  for (const sign of [-1, 1]) {
    const x = sign * (width - hookWidth) / 2;
    parts.push(
      { size: [hookWidth, height * 0.28, lip], position: [x, height * 0.86, lip / 2] },
      { size: [hookWidth, height * 0.16, depth / 2], position: [x, height * 0.92, rear / 2] },
      { size: [hookWidth, height * 0.30, lip], position: [x, height * 0.69, rear + lip / 2] },
    );
  }
  return parts;
}
export function seatedBarBottom(slotCentre, openingHeight, barHeight) {
  return slotCentre - openingHeight / 2 - barHeight * 0.84;
}

// Plate segments relative to the centre of the beam's front face.
export function foldedPegMount(beamDepth, beamHeight, gauge) {
  const width = 0.04;
  const top = beamHeight / 2;
  const frontDrop = beamHeight + 0.012;
  const rearDrop = beamHeight * 0.55;
  return [
    { size: [width, frontDrop, gauge], position: [0, top - frontDrop / 2, gauge / 2] },
    { size: [width, gauge, beamDepth + 2 * gauge], position: [0, top + gauge / 2, -beamDepth / 2] },
    { size: [width, rearDrop, gauge], position: [0, top - rearDrop / 2, -beamDepth - gauge / 2] },
  ];
}
