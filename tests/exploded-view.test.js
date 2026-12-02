// 2026-12-02 ≈07:20 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
// Éclaté complet de la carrosserie et légende : chorégraphie, retour exact à l’assemblage, mise en colonnes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import * as THREE from '../libs/three.module.min.js';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'three') return { url: new URL('../libs/three.module.min.js', import.meta.url).href, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
const { BODY_LAYERS, BODY_GROUPS, BODY_RAISE, WHEEL_LAYER, layerProgress, layerOffset, shapeFor, easeInOut, createExplodedBody } = await import('../js/visuals/exploded-body.js');
const { placeColumn, spreadApart } = await import('../js/callouts.js');

/** Maquette minimale : une pièce par famille, sous un nœud tourné et mis à l’échelle comme le vrai modèle. */
function fixture() {
  const frame = new THREE.Group(); frame.position.set(0, 2.3, 0);
  const root = new THREE.Group(); root.scale.setScalar(0.5); root.rotation.y = Math.PI; frame.add(root);
  const meshes = {};
  Object.keys(BODY_LAYERS).forEach((assembly, index) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 0.4, 0.8), new THREE.MeshStandardMaterial());
    mesh.position.set(index - 8, 0.2 * index, 0); mesh.userData.assembly = assembly;
    root.add(mesh); meshes[assembly] = mesh;
  });
  const wheels = [[2.7, 1.55], [2.7, -1.55], [-2.7, 1.55], [-2.7, -1.55]].map(([x, z]) => {
    const assembly = new THREE.Group(); assembly.position.set(x, -1.7, z);
    assembly.add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.4), new THREE.MeshStandardMaterial())); frame.add(assembly);
    return { assembly };
  });
  frame.updateMatrixWorld(true);
  const world = mesh => mesh.getWorldPosition(new THREE.Vector3());
  const home = Object.fromEntries(Object.entries(meshes).map(([key, mesh]) => [key, world(mesh)]));
  const exploded = createExplodedBody({ body: { group: root, wheels }, frame });
  return { frame, meshes, wheels, home, exploded, world };
}

test('chaque famille de carrosserie a sa course : vitres d’abord, habitacle en dernier', () => {
  for (const [assembly, layer] of Object.entries(BODY_LAYERS)) {
    assert.ok(BODY_GROUPS.includes(layer.group), `${assembly} : famille inconnue ${layer.group}`);
    assert.ok(layer.span[0] >= 0 && layer.span[1] <= 1 && layer.span[1] - layer.span[0] >= 0.4, `${assembly} : fenêtre trop courte pour un mouvement doux`);
    assert.ok(layer.offset[1] > 1, `${assembly} : la pièce doit s’élever`);
  }
  assert.ok(BODY_LAYERS.panorama.span[0] < BODY_LAYERS.body_shell.span[0] && BODY_LAYERS.body_shell.span[0] < BODY_LAYERS.cabin.span[0], 'ordre de départ');
  // La caisse dégage l’habitacle : plus de deux unités d’écart à l’arrivée.
  assert.ok(BODY_LAYERS.body_shell.offset[1] - BODY_LAYERS.seats.offset[1] > 2);
  // Les portes gauches partent à gauche (+Z), les droites à droite.
  assert.ok(BODY_LAYERS.door_lf.offset[2] > 0 && BODY_LAYERS.door_lr.offset[2] > 0 && BODY_LAYERS.door_rf.offset[2] < 0 && BODY_LAYERS.door_rr.offset[2] < 0);
});

test('l’avancement d’une famille est doux, monotone et borné', () => {
  assert.equal(easeInOut(0), 0); assert.equal(easeInOut(1), 1); assert.equal(easeInOut(0.5), 0.5);
  let previous = -1;
  for (let step = 0; step <= 100; step++) {
    const value = layerProgress(step / 100, [0.2, 0.8]);
    assert.ok(value >= previous && value >= 0 && value <= 1); previous = value;
  }
  assert.equal(layerProgress(0.1, [0.2, 0.8]), 0, 'pas encore partie');
  assert.equal(layerProgress(0.9, [0.2, 0.8]), 1, 'déjà arrivée');
  assert.equal(layerProgress(-3, [0, 1]), 0); assert.equal(layerProgress(7, [0, 1]), 1);
});

test('les proportions suivent l’écran : empilé en hauteur, étalé en largeur', () => {
  const portrait = shapeFor(0.5), landscape = shapeFor(2.2), between = shapeFor(1.2);
  assert.ok(portrait[1] > landscape[1], 'plus haut sur un écran étroit');
  assert.ok(landscape[0] > portrait[0] && landscape[2] > portrait[2], 'plus étalé sur un écran large');
  between.forEach((value, axis) => assert.ok(value >= Math.min(portrait[axis], landscape[axis]) && value <= Math.max(portrait[axis], landscape[axis])));
  assert.ok(layerOffset('hood', 0).every(value => value === 0), 'aucun déplacement tant que le curseur n’a pas bougé');
  const [x, y, z] = layerOffset('hood', 1, 0, [0, 0, 0], landscape);
  assert.ok(Math.abs(x - BODY_LAYERS.hood.offset[0] * landscape[0]) < 1e-9 && Math.abs(y - BODY_LAYERS.hood.offset[1] * landscape[1]) < 1e-9 && z === 0);
});

test('les pièces se déplacent dans le repère de la voiture, quel que soit leur nœud parent', () => {
  const { exploded, meshes, home, world, wheels } = fixture();
  assert.equal(exploded.setProgress(1, 0), true);
  for (const [assembly, mesh] of Object.entries(meshes)) {
    const moved = world(mesh).sub(home[assembly]), expected = new THREE.Vector3(...BODY_LAYERS[assembly].offset);
    assert.ok(moved.distanceTo(expected) < 1e-6, `${assembly} : ${moved.toArray()} au lieu de ${expected.toArray()}`);
  }
  // Les roues s’écartent sur leur axe, chacune de son côté.
  for (const { assembly } of wheels) assert.ok(Math.abs(Math.abs(assembly.position.z) - (1.55 + WHEEL_LAYER.spread)) < 1e-9 && assembly.position.y === -1.7);
  assert.equal(exploded.setProgress(1, 0), false, 'une position inchangée ne réécrit rien');
});

test('refermer l’éclaté restaure exactement l’assemblage', () => {
  const { exploded, meshes, home, world, wheels } = fixture();
  for (const [progress, raise] of [[0.37, 0], [1, 0.6], [0.82, 1], [0, 0]]) exploded.setProgress(progress, raise);
  for (const [assembly, mesh] of Object.entries(meshes)) assert.ok(world(mesh).distanceTo(home[assembly]) < 1e-9, `${assembly} n’est pas revenu`);
  for (const { assembly } of wheels) assert.equal(Math.abs(assembly.position.z), 1.55);
});

test('second temps : toute la carrosserie s’élève et ne projette plus d’ombre', () => {
  const { exploded, meshes, home, world } = fixture();
  exploded.setProgress(1, 1);
  for (const [assembly, mesh] of Object.entries(meshes)) {
    const lifted = world(mesh).y - home[assembly].y;
    assert.ok(Math.abs(lifted - (BODY_LAYERS[assembly].offset[1] + BODY_RAISE)) < 1e-6, `${assembly} : ${lifted}`);
    assert.equal(mesh.castShadow, false);
  }
  exploded.setProgress(1, 0);
  assert.equal(meshes.hood.castShadow, true);
});

test('cadrage et légendes : points de silhouette décalés avec les pièces, accroche du côté demandé', () => {
  const { exploded } = fixture();
  const closed = new THREE.Box3().setFromPoints(exploded.framePoints(0, 0).map(point => point.clone()));
  const open = new THREE.Box3().setFromPoints(exploded.framePoints(1, 0).map(point => point.clone()));
  assert.ok(open.max.y - closed.max.y > 4, 'la boîte grandit vers le haut');
  assert.ok(open.max.z > closed.max.z + 1 && open.min.z < closed.min.z - 1, 'et en largeur, par les roues et les portes');
  assert.equal(exploded.framePoints(1, 0, [], { wheelsOnly: true }).length, 4 * 8, 'les roues seules : huit coins chacune');
  exploded.setProgress(1, 0);
  const center = exploded.anchor('hood'), left = exploded.anchor('hood', new THREE.Vector3(), new THREE.Vector3(-1, 0, 0));
  assert.ok(left.x < center.x && Math.abs(left.y - center.y) < 1e-9);
  assert.equal(exploded.anchor('inconnue'), null);
  assert.equal(exploded.groupOf('door_rr'), 'doors'); assert.equal(exploded.groupOf('pièce sans famille'), 'shell');
});

test('survol : la famille s’éclaire puis retrouve exactement son matériau', () => {
  const { exploded, meshes } = fixture();
  meshes.lights.material.emissive.setHex(0xcde8ff); meshes.lights.material.emissiveIntensity = 1.5;
  exploded.highlight('shell');
  assert.notEqual(meshes.lights.material.emissive.getHex(), 0xcde8ff);
  exploded.highlight('doors');
  assert.equal(meshes.lights.material.emissive.getHex(), 0xcde8ff); assert.equal(meshes.lights.material.emissiveIntensity, 1.5);
  assert.ok(meshes.door_lf.material.emissiveIntensity > 0);
  exploded.highlight(null);
  assert.equal(meshes.door_lf.material.emissiveIntensity, 1); assert.equal(meshes.door_lf.material.emissive.getHex(), 0);
});

test('légende en colonne : ordre conservé, écart minimal, jamais hors de la zone', () => {
  const band = { top: 100, bottom: 500, gap: 38 };
  const anchors = [300, 120, 305, 310, 480, 490, 495];
  const placed = placeColumn(anchors, band);
  const sorted = [...placed].sort((a, b) => a - b);
  for (let i = 1; i < sorted.length; i++) assert.ok(sorted[i] - sorted[i - 1] >= 38 - 1e-9, 'écart minimal');
  for (const y of placed) assert.ok(y >= band.top && y <= band.bottom);
  // L’ordre vertical des étiquettes suit celui des points d’accroche : les traits ne se croisent pas.
  const order = values => values.map((value, index) => [value, index]).sort((a, b) => a[0] - b[0]).map(([, index]) => index);
  assert.deepEqual(order(placed), order(anchors));
  assert.equal(placeColumn([250], band)[0], 250, 'une étiquette seule reste à hauteur de sa pièce');
  assert.deepEqual(placeColumn([], band), []);
  // Trop d’étiquettes pour la hauteur : l’écart se resserre, sans sortir de la zone.
  const crowded = placeColumn(Array.from({ length: 20 }, () => 300), band);
  assert.ok(Math.min(...crowded) >= band.top - 1e-9 && Math.max(...crowded) <= band.bottom + 1e-9);
});

test('pastilles : écartées jusqu’à ne plus se chevaucher, immobiles si elles sont déjà espacées', () => {
  const spaced = [{ x: 0, y: 0 }, { x: 100, y: 0 }];
  assert.deepEqual(spreadApart(spaced, 30), spaced);
  const apart = spreadApart([{ x: 50, y: 50 }, { x: 52, y: 50 }, { x: 50, y: 50 }], 30, 40);
  for (let a = 0; a < apart.length; a++) for (let b = a + 1; b < apart.length; b++) assert.ok(Math.hypot(apart[a].x - apart[b].x, apart[a].y - apart[b].y) > 24);
});
