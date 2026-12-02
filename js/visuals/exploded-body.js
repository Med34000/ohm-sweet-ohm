import * as THREE from 'three';

const clamp01 = value => Math.min(1, Math.max(0, value));

// 2026-12-02 ≈07:20 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
// Éclaté de la carrosserie : les 147 éléments du modèle s’écartent par familles, sans jamais devenir
// transparents. Positions illustratives, comme sur une planche technique : ce n’est pas un plan de montage.
//
// Repère : celui de la voiture (X = longueur, avant en −X ; Y = verticale ; Z = largeur, gauche en +Z).
// Deux unités de scène valent un mètre.

/**
 * Chaque famille (« assembly » du modèle) reçoit un déplacement final et une fenêtre de départ et d’arrivée
 * sur la course du curseur : les vitres partent les premières, l’habitacle en dernier.
 * `raise` : part du second temps de l’éclaté (les organes s’écartent), qui relève encore toute la carrosserie.
 */
export const BODY_LAYERS = Object.freeze({
  panorama: { group: 'glass', offset: [0.2, 6.1, 0], span: [0, 0.6] },
  windscreen: { group: 'glass', offset: [-0.6, 5.85, 0], span: [0.03, 0.64] },
  hood: { group: 'hood', offset: [-1.3, 4.9, 0], span: [0.08, 0.7] },
  trunk: { group: 'trunk', offset: [1.3, 4.9, 0], span: [0.08, 0.7] },
  front_bumper: { group: 'bumpers', offset: [-1.9, 4.2, 0], span: [0.14, 0.78] },
  rear_bumper: { group: 'bumpers', offset: [1.9, 4.2, 0], span: [0.14, 0.78] },
  door_lf: { group: 'doors', offset: [-0.12, 4.4, 1.7], span: [0.18, 0.84] },
  door_lr: { group: 'doors', offset: [0.12, 4.4, 1.7], span: [0.2, 0.86] },
  door_rf: { group: 'doors', offset: [-0.12, 4.4, -1.7], span: [0.18, 0.84] },
  door_rr: { group: 'doors', offset: [0.12, 4.4, -1.7], span: [0.2, 0.86] },
  body_shell: { group: 'shell', offset: [0, 4.4, 0], span: [0.24, 0.92] },
  lights: { group: 'shell', offset: [0, 4.4, 0], span: [0.24, 0.92] },
  trim: { group: 'shell', offset: [0, 4.4, 0], span: [0.24, 0.92] },
  seats: { group: 'cabin', offset: [0, 1.95, 0], span: [0.36, 1] },
  steering: { group: 'cabin', offset: [0, 1.45, 0], span: [0.4, 1] },
  display: { group: 'cabin', offset: [0, 1.45, 0], span: [0.4, 1] },
  cabin: { group: 'cabin', offset: [0, 1.45, 0], span: [0.4, 1] },
});
/** Les roues s’écartent vers l’extérieur, sur leur axe. */
export const WHEEL_LAYER = Object.freeze({ spread: 1.3, span: [0.16, 0.8] });
/**
 * Second temps du curseur : pendant que les organes s’écartent, toute la carrosserie s’élève encore
 * (la scène l’efface en même temps, pour laisser la place à la chaîne électrique).
 */
export const BODY_RAISE = 4;
/** Proportions de l’éclaté selon la zone libre de l’écran : large, il s’étale ; haute, il s’empile. */
export const SHAPES = Object.freeze({ portrait: [0.85, 1.12, 0.82], landscape: [1.55, 0.9, 1.3] });
export function shapeFor(aspect) {
  const k = clamp01((aspect - 0.8) / (1.6 - 0.8));
  return SHAPES.portrait.map((value, axis) => value + (SHAPES.landscape[axis] - value) * k);
}
/** Familles nommées dans la légende de l’éclaté, dans l’ordre de haut en bas. */
export const BODY_GROUPS = Object.freeze(['glass', 'hood', 'trunk', 'shell', 'doors', 'bumpers', 'cabin']);

/** Départ et arrivée en douceur : chaque pièce accélère, puis se pose. */
export const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
/** Avancement propre d’une famille pour une position du curseur (0 → 1). */
export function layerProgress(progress, [from, to]) {
  return easeInOut(clamp01((clamp01(progress) - from) / Math.max(to - from, 1e-6)));
}
/** Déplacement d’une famille, dans le repère de la voiture. `shape` : coefficients par axe (voir shapeFor). */
export function layerOffset(assembly, progress, raise = 0, target = [0, 0, 0], shape = [1, 1, 1]) {
  const layer = BODY_LAYERS[assembly] || BODY_LAYERS.body_shell;
  const k = layerProgress(progress, layer.span);
  target[0] = layer.offset[0] * shape[0] * k; target[1] = (layer.offset[1] * shape[1] + BODY_RAISE * easeInOut(clamp01(raise))) * k; target[2] = layer.offset[2] * shape[2] * k;
  return target;
}

/**
 * @param {object} options
 * @param {{ group: THREE.Object3D, wheels: Array }} options.body carrosserie chargée (js/models/signature-body.js)
 * @param {THREE.Object3D} options.frame repère de la voiture : parent commun de la carrosserie et des roues
 */
export function createExplodedBody({ body, frame }) {
  frame.updateMatrixWorld(true);
  const frameInverse = new THREE.Matrix4().copy(frame.matrixWorld).invert();
  const layers = new Map();
  const box = new THREE.Box3(), toFrame = new THREE.Matrix4(), linear = new THREE.Matrix3(), scratch = [0, 0, 0], sample = new THREE.Vector3();
  body.group.traverse(mesh => {
    if (!mesh.isMesh) return;
    // Les réflecteurs des phares sont rangés avec l’habitacle dans le modèle : ils suivent ici les optiques.
    const named = /aluminium_light/i.test(mesh.userData.sourceName || mesh.name) ? 'lights' : mesh.userData.assembly;
    const assembly = BODY_LAYERS[named] ? named : 'body_shell';
    let layer = layers.get(assembly);
    if (!layer) { layer = { assembly, spec: BODY_LAYERS[assembly], items: [], samples: [], bounds: new THREE.Box3(), offset: new THREE.Vector3() }; layers.set(assembly, layer); }
    // Un déplacement exprimé dans le repère de la voiture, converti une fois dans celui du parent de la pièce.
    toFrame.copy(mesh.parent.matrixWorld).invert().multiply(frame.matrixWorld); linear.setFromMatrix4(toFrame);
    const axisX = new THREE.Vector3(1, 0, 0).applyMatrix3(linear), axisY = new THREE.Vector3(0, 1, 0).applyMatrix3(linear), axisZ = new THREE.Vector3(0, 0, 1).applyMatrix3(linear);
    layer.items.push({ mesh, home: mesh.position.clone(), axisX, axisY, axisZ });
    mesh.geometry.computeBoundingBox();
    box.copy(mesh.geometry.boundingBox).applyMatrix4(toFrame.copy(frameInverse).multiply(mesh.matrixWorld));
    layer.bounds.union(box);
    // Quelques sommets de chaque pièce (davantage pour les grandes) : la silhouette réelle, pas sa boîte.
    const positions = mesh.geometry.attributes.position, wanted = Math.min(480, Math.max(12, Math.round(positions.count / 100)));
    const step = Math.max(1, Math.floor(positions.count / wanted));
    for (let index = 0; index < positions.count; index += step) {
      sample.fromBufferAttribute(positions, index).applyMatrix4(toFrame);
      layer.samples.push(sample.x, sample.y, sample.z);
    }
  });
  const wheels = body.wheels.map(({ assembly }) => ({ node: assembly, home: assembly.position.clone(), side: Math.sign(assembly.position.z) || 1, bounds: new THREE.Box3().setFromObject(assembly).applyMatrix4(frameInverse) }));
  const groups = new Map();
  for (const layer of layers.values()) {
    const name = layer.spec.group;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(layer);
  }
  let shownProgress = -1, shownRaise = -1, lit = null, shape = [1, 1, 1], casting = true;

  /** Place chaque pièce pour une position du curseur ; ne réécrit rien si la position n’a pas changé. */
  function setProgress(progress, raise = 0) {
    const k = clamp01(progress), lift = clamp01(raise);
    if (Math.abs(k - shownProgress) < 1e-5 && Math.abs(lift - shownRaise) < 1e-5) return false;
    shownProgress = k; shownRaise = lift;
    // Une fois hors du cadre, la carrosserie ne projette plus d’ombre sur les organes.
    const cast = lift < 0.35;
    if (cast !== casting) { casting = cast; for (const layer of layers.values()) for (const { mesh } of layer.items) mesh.castShadow = cast; }
    for (const layer of layers.values()) {
      const [x, y, z] = layerOffset(layer.assembly, k, lift, scratch, shape);
      layer.offset.set(x, y, z);
      for (const { mesh, home, axisX, axisY, axisZ } of layer.items) {
        mesh.position.copy(home).addScaledVector(axisX, x).addScaledVector(axisY, y).addScaledVector(axisZ, z);
      }
    }
    const spread = WHEEL_LAYER.spread * shape[2] * layerProgress(k, WHEEL_LAYER.span);
    for (const wheel of wheels) wheel.node.position.set(wheel.home.x, wheel.home.y, wheel.home.z + wheel.side * spread);
    return true;
  }

  /** Proportions de l’éclaté (coefficients X, Y, Z) ; la position est recalculée au prochain setProgress. */
  function setShape(next) {
    if (next.every((value, axis) => Math.abs(value - shape[axis]) < 1e-3)) return;
    shape = [...next]; shownProgress = -1;
  }

  /**
   * Points de la silhouette (sommets échantillonnés, coins des roues), dans le repère du monde, pour cadrer une
   * position visée du curseur. Les vecteurs sont réutilisés d’un appel à l’autre : à lire aussitôt, sans les garder.
   */
  const pool = [];
  function framePoints(progress, raise = 0, extra = [], { wheelsOnly = false } = {}) {
    let used = 0;
    const next = () => (pool[used] ??= new THREE.Vector3(), pool[used++]);
    frame.updateWorldMatrix(true, false);
    if (!wheelsOnly) for (const layer of layers.values()) {
      const [x, y, z] = layerOffset(layer.assembly, progress, raise, scratch, shape), samples = layer.samples;
      for (let index = 0; index < samples.length; index += 3) next().set(samples[index] + x, samples[index + 1] + y, samples[index + 2] + z).applyMatrix4(frame.matrixWorld);
    }
    const spread = WHEEL_LAYER.spread * shape[2] * layerProgress(progress, WHEEL_LAYER.span);
    for (const wheel of wheels) {
      const { min, max } = wheel.bounds, dz = wheel.side * spread;
      for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) next().set(x, y, z + dz).applyMatrix4(frame.matrixWorld);
    }
    const points = pool.slice(0, used);
    for (const point of extra) points.push(point);
    return points;
  }

  /**
   * Point d’accroche d’une famille pour sa légende. Avec `toward` (direction du monde, par exemple la gauche
   * de l’écran), le point glisse vers la face de la boîte tournée de ce côté : le trait de rappel y arrive.
   */
  function anchor(group, target = new THREE.Vector3(), toward = null) {
    const members = groups.get(group);
    if (!members) return null;
    box.makeEmpty();
    for (const layer of members) { box.expandByPoint(scratchVector.copy(layer.bounds.min).add(layer.offset)); box.expandByPoint(scratchVector.copy(layer.bounds.max).add(layer.offset)); }
    box.getCenter(target);
    if (toward) {
      const size = box.getSize(scratchVector);
      target.x += Math.sign(toward.x) * Math.min(1, Math.abs(toward.x) * 1.6) * size.x * 0.4;
      target.z += Math.sign(toward.z) * Math.min(1, Math.abs(toward.z) * 1.6) * size.z * 0.4;
    }
    return frame.localToWorld(target);
  }
  const scratchVector = new THREE.Vector3();

  /** Déplacement courant d’une famille (repère de la voiture) : sert aux repères portés par la caisse, comme la prise. */
  function offsetOf(assembly) { return layers.get(assembly)?.offset ?? null; }

  /** Met une famille en évidence (survol) ; `null` éteint tout. */
  function highlight(group = null, color = 0xee7a22) {
    if (group === lit) return;
    const paint = (name, on) => {
      for (const layer of groups.get(name) || []) for (const { mesh } of layer.items) {
        for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
          if (!material.emissive) continue;
          if (on) { material.userData.restEmissive ??= { color: material.emissive.getHex(), intensity: material.emissiveIntensity }; material.emissive.setHex(color); material.emissiveIntensity = 0.16; }
          else if (material.userData.restEmissive) { material.emissive.setHex(material.userData.restEmissive.color); material.emissiveIntensity = material.userData.restEmissive.intensity; }
        }
      }
    };
    if (lit) paint(lit, false);
    lit = group; if (lit) paint(lit, true);
  }

  return {
    setProgress, setShape, framePoints, anchor, offsetOf, highlight,
    groupOf: assembly => (BODY_LAYERS[assembly] || BODY_LAYERS.body_shell).group,
    metrics: () => ({ progress: shownProgress, raise: shownRaise, samples: [...layers.values()].reduce((sum, layer) => sum + layer.samples.length / 3, 0), layers: [...layers.values()].map(layer => ({ assembly: layer.assembly, pieces: layer.items.length, min: layer.bounds.min.toArray().map(v => +v.toFixed(2)), max: layer.bounds.max.toArray().map(v => +v.toFixed(2)) })) }),
  };
}
