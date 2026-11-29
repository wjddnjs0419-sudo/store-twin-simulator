import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import './style.css';

import { catalog, fixturePanels, seatedBarBottom } from './fixtures.js';
import { decodePlacement, initialSlot, slotCount, slotOffset, storageKey } from './placement.js';

const selector = document.querySelector('#fixture');
const source = document.querySelector('#source');
const dimensions = document.querySelector('#dimensions');
const form = document.querySelector('#parameters');
const validation = document.querySelector('#validation');
const viewport = document.querySelector('#viewport');
const reference = document.querySelector('#reference');

for (const [code, item] of Object.entries(catalog)) {
  selector.add(new Option(`${code} · ${item.name}`, code));
}
selector.value = '5104408';

let lastFixturePreview;
let renderFixture = () => {};
let renderPlacement = () => {};
try {
  ({ renderFixture, renderPlacement } = setupViewport());
} catch {
  viewport.textContent = 'The 3D preview requires WebGL. The catalog dimensions are available in the panel.';
  viewport.classList.add('unavailable');
}

function showCatalogFixture() {
  const item = catalog[selector.value];
  source.textContent = `${item.material} · LINEAR row ${item.row} · ${item.compatibility}`;
  document.querySelector('#fixture-note').textContent = item.note;

  form.replaceChildren();
  for (const dimension of item.dimensions) {
    const label = document.createElement('label');
    label.htmlFor = dimension.key;
    label.textContent = dimension.label;
    const origin = document.createElement('span');
    origin.textContent = `${dimension.verified ? 'Catalog' : 'Assumed'} · ${dimension.value.toLocaleString('en')} mm`;
    label.append(origin);

    const input = document.createElement('input');
    input.id = dimension.key;
    input.name = dimension.key;
    input.type = 'number';
    input.min = '1';
    input.max = '10000';
    input.step = 'any';
    input.required = true;
    input.value = dimension.value;
    form.append(label, input);
  }

  reference.hidden = true;
  reference.open = false;
  const image = new Image();
  image.id = 'reference-image';
  image.alt = `Catalog image of fixture ${selector.value}`;
  reference.querySelector('img').replaceWith(image);
  image.addEventListener('load', () => {
    if (reference.contains(image)) reference.hidden = false;
  });
  image.src = `${import.meta.env.BASE_URL}reference/${selector.value}.png`;
  updateFixture(true);
}

function updateFixture(reframe = false) {
  validation.hidden = form.checkValidity();
  if (!validation.hidden) return;
  const { width, depth, height } = Object.fromEntries(
    [...form.elements].map((input) => [input.name, input.valueAsNumber]),
  );
  lastFixturePreview = {
    fixture: catalog[selector.value],
    meters: [width, depth, height].map((value) => value / 1000),
    label: `${width.toLocaleString('en')} × ${depth.toLocaleString('en')} × ${height.toLocaleString('en')} mm`,
  };
  showFixturePreview(reframe);
}

function showFixturePreview(reframe) {
  const { fixture, meters, label } = lastFixturePreview;
  renderFixture(fixture, ...meters, reframe);
  dimensions.textContent = label;
}

selector.addEventListener('change', showCatalogFixture);
document.querySelector('#reset').addEventListener('click', showCatalogFixture);
form.addEventListener('submit', (event) => event.preventDefault());
form.addEventListener('input', () => updateFixture());
showCatalogFixture();

const fixtureMode = document.querySelector('#fixture-mode');
const placementMode = document.querySelector('#placement-mode');
const fixtureControls = document.querySelector('#fixture-controls');
const placementControls = document.querySelector('#placement-controls');
const slotSelector = document.querySelector('#slot');
const placementStatus = document.querySelector('#placement-status');
let savedSlot = null;
try {
  savedSlot = decodePlacement(localStorage.getItem(storageKey));
} catch {
  // Placement remains usable when browser storage is disabled.
}

for (let slot = 1; slot <= slotCount; slot++) {
  slotSelector.add(new Option(String(slot), String(slot)));
}
slotSelector.value = savedSlot ?? initialSlot;

function updatePlacement(reframe = false) {
  const slot = Number(slotSelector.value);
  renderPlacement(slot, reframe);
  dimensions.textContent = `Slot ${slot} · Schematic`;
  placementStatus.textContent = slot === savedSlot ? 'Saved in this browser.' : 'Unsaved placement.';
}

function showMode(placement) {
  fixtureControls.hidden = placement;
  placementControls.hidden = !placement;
  document.querySelector('.intro h1').textContent = placement ? 'Slot layout' : 'Fixture preview';
  document.querySelector('.intro p').textContent = placement
    ? 'Place a loading bar by slot number on a schematic support frame.'
    : 'Inspect a catalog fixture and try different dimensions.';
  fixtureMode.setAttribute('aria-pressed', String(!placement));
  placementMode.setAttribute('aria-pressed', String(placement));
  if (placement) {
    updatePlacement(!showingPlacement);
  } else if (showingPlacement) {
    showFixturePreview(true);
  }
  showingPlacement = placement;
}

let showingPlacement = false;
fixtureMode.addEventListener('click', () => showMode(false));
placementMode.addEventListener('click', () => showMode(true));
slotSelector.addEventListener('change', () => updatePlacement());
for (const button of placementControls.querySelectorAll('[data-slot]')) {
  button.addEventListener('click', () => {
    slotSelector.value = button.dataset.slot;
    updatePlacement();
  });
}
document.querySelector('#save-placement').addEventListener('click', () => {
  const slot = Number(slotSelector.value);
  try {
    localStorage.setItem(storageKey, JSON.stringify({ slot }));
    savedSlot = slot;
    updatePlacement();
  } catch {
    placementStatus.textContent = 'Browser storage is unavailable. Placement could not be saved.';
  }
});

function setupViewport() {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  viewport.append(renderer.domElement);
  renderer.domElement.setAttribute('aria-label', 'Rotatable 3D preview');

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#eaf0f5');
  const camera = new THREE.PerspectiveCamera(36, 1, 0.001, 200);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.maxPolarAngle = Math.PI * 0.52;
  scene.add(new THREE.HemisphereLight('#ffffff', '#64718c', 2.1));
  const light = new THREE.DirectionalLight('#ffffff', 2.8);
  light.position.set(-2, 4, 3);
  scene.add(light);

  const grid = new THREE.GridHelper(4, 40, '#a4b9cb', '#cfdae4');
  scene.add(grid);
  const shelf = new THREE.Group();
  scene.add(shelf);
  const material = new THREE.MeshStandardMaterial({
    color: '#333b48', metalness: 0.35, roughness: 0.48,
  });
  const edgeMaterial = new THREE.LineBasicMaterial({ color: '#1b2636' });

  const placement = new THREE.Group();
  placement.visible = false;
  scene.add(placement);

  const frameMaterial = new THREE.MeshStandardMaterial({ color: '#596c80' });
  const slotMaterial = new THREE.MeshStandardMaterial({ color: '#bdc9d7' });
  const highlightMaterial = new THREE.MeshStandardMaterial({ color: '#2557da' });
  const bar = new THREE.Group();
  placement.add(bar);
  const barFixture = catalog['5104406'];
  const [length, barDepth, barHeight] = barFixture.dimensions.map(({ value }) => value / 1000);
  const postX = (length - 0.006) / 2;
  const frameHeight = slotOffset(slotCount) + 0.12;

  for (const x of [-postX, postX]) {
    addPlacementBox(placement, frameMaterial, [0.04, frameHeight, 0.055], [x, frameHeight / 2, 0]);
    addPlacementBox(placement, frameMaterial, [0.09, 0.03, 0.34], [x, 0.015, 0]);
    for (let slot = 1; slot <= slotCount; slot++) {
      addPlacementBox(placement, slotMaterial, [0.022, 0.009, 0.003], [x, slotOffset(slot), 0.028]);
    }

  }
  for (const { size, position } of fixturePanels(barFixture, length, barDepth, barHeight)) {
    addPlacementBox(bar, highlightMaterial, size, [position[0], position[1], position[2] + 0.0275]);
  }

  function addPlacementBox(group, surface, size, position) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), surface);
    mesh.position.set(...position);
    group.add(mesh);
  }

  new ResizeObserver(() => {
    const { clientWidth, clientHeight } = viewport;
    if (!clientWidth || !clientHeight) return;
    renderer.setSize(clientWidth, clientHeight);
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
  }).observe(viewport);

  renderer.setAnimationLoop(() => {
    controls.update();
    renderer.render(scene, camera);
  });

  return { renderFixture, renderPlacement };

  function renderPlacement(slot, reframe) {
    shelf.visible = false;
    placement.visible = true;
    bar.position.y = seatedBarBottom(slotOffset(slot), 0.009, barHeight);
    grid.position.y = 0;
    grid.scale.setScalar(1);
    if (reframe) {
      controls.target.set(0, frameHeight / 2, 0);
      controls.minDistance = 0.45;
      controls.maxDistance = 12;
      const aspect = viewport.clientWidth / Math.max(viewport.clientHeight, 1);
      const distance = 2.85 / Math.max(0.45, Math.min(aspect, 1));
      camera.position.copy(controls.target).add(new THREE.Vector3(0.48, 0.22, 1).normalize().multiplyScalar(distance));
      controls.update();
    }
  }

  function renderFixture(fixture, width, depth, height, reframe) {
    placement.visible = false;
    shelf.visible = true;
    for (const panel of [...shelf.children]) {
      panel.geometry.dispose();
      panel.children[0].geometry.dispose();
      shelf.remove(panel);
    }

    for (const { size, position } of fixturePanels(fixture, width, depth, height)) {
      addPanel(size, position);
    }

    const size = Math.max(width, depth, height);
    const previousTarget = controls.target.clone();
    controls.target.set(0, height / 2, 0);
    controls.minDistance = size * 0.42;
    controls.maxDistance = size * 12;
    grid.scale.setScalar(Math.max(1, size));
    grid.position.y = -Math.min(0.035, size * 0.03);

    if (reframe) {
      const aspect = viewport.clientWidth / Math.max(viewport.clientHeight, 1);
      const distance = size * 1.6 / Math.max(0.35, Math.min(aspect, 1));
      camera.position.copy(controls.target).add(
        new THREE.Vector3(0.8, 0.65, 1.2).normalize().multiplyScalar(distance),
      );
    } else {
      camera.position.add(controls.target.clone().sub(previousTarget));
    }
    controls.update();
  }

  function addPanel(size, position) {
    const geometry = new THREE.BoxGeometry(...size);
    const panel = new THREE.Mesh(geometry, material);
    panel.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry), edgeMaterial));
    panel.position.set(...position);
    shelf.add(panel);
  }
}
