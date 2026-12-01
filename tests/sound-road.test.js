// 2026-12-01 ≈23:59 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 :
// cibles sonores (sans navigateur) et géométrie de la route défilante.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { soundTargets, SOUND_LIMITS, SOUND_CUES } from '../js/audio/sound.js';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === 'three') return { url: new URL('../libs/three.module.min.js', import.meta.url).href, shortCircuit: true };
    return nextResolve(specifier, context);
  },
});
const { ROAD, ROAD_WRAP, polePosition, createRoad } = await import('../js/visuals/road.js');

test('le sifflement du moteur monte avec la vitesse, son niveau avec l’effort', () => {
  const idle = soundTargets({ speed: 0, powerKW: 0 }), city = soundTargets({ speed: 14, powerKW: 40 }), fast = soundTargets({ speed: 36, powerKW: 40 });
  assert.equal(idle.motorGain, 0, 'à l’arrêt le moteur se tait'); assert.equal(idle.roadGain, 0);
  assert.ok(city.motorHz > idle.motorHz && fast.motorHz > city.motorHz);
  assert.ok(fast.motorHz > 500 && fast.motorHz < 700, `≈ ${fast.motorHz} Hz à 130 km/h`);
  assert.ok(soundTargets({ speed: 14, powerKW: 150 }).motorGain > city.motorGain, 'accélérer fort s’entend');
  assert.ok(fast.roadGain > city.roadGain && fast.roadGain <= SOUND_LIMITS.road);
});

test('récupération, recharge, freins et pause ont chacun leur signature, toujours bornée', () => {
  const drive = soundTargets({ speed: 20, powerKW: 60 }), regen = soundTargets({ speed: 20, powerKW: -60, recovering: true });
  assert.ok(regen.filterHz < drive.filterHz && regen.motorGain < drive.motorGain, 'timbre plus feutré quand le moteur retient');
  assert.equal(soundTargets({ charging: true }).chargeGain, SOUND_LIMITS.charge); assert.equal(drive.chargeGain, 0);
  assert.equal(soundTargets({ speed: 20, braking: true }).brakeGain, SOUND_LIMITS.brake);
  assert.equal(soundTargets({ speed: 0, braking: true }).brakeGain, 0, 'pas de crissement à l’arrêt');
  const paused = soundTargets({ speed: 30, powerKW: 120, charging: true, braking: true, running: false });
  assert.deepEqual([paused.motorGain, paused.harmonicGain, paused.roadGain, paused.chargeGain, paused.brakeGain], [0, 0, 0, 0, 0]);
  for (const frame of [{ speed: 1e9, powerKW: 1e9 }, { speed: NaN, powerKW: NaN }, { speed: -5, powerKW: -1e9, recovering: true }]) {
    const out = soundTargets(frame);
    for (const [name, value] of Object.entries(out)) assert.ok(Number.isFinite(value) && value >= 0, `${name} fini et positif`);
    assert.ok(out.motorGain <= SOUND_LIMITS.motor && out.harmonicGain <= SOUND_LIMITS.harmonic && out.roadGain <= SOUND_LIMITS.road * 1.3);
  }
  assert.ok(SOUND_LIMITS.master <= 1);
  assert.deepEqual(Object.keys(SOUND_CUES).sort(), ['contactor', 'star', 'step', 'success', 'summit', 'tick']);
});

test('la route défile sans à-coup : marquage et jalons bouclent ensemble', () => {
  assert.equal(ROAD_WRAP % ROAD.dashPeriod, 0); assert.equal(ROAD_WRAP % (ROAD.poles * ROAD.poleSpacing), 0);
  const span = ROAD.poles * ROAD.poleSpacing;
  for (let index = 0; index < ROAD.poles; index++) {
    const start = polePosition(index, 0), wrapped = polePosition(index, ROAD_WRAP);
    assert.ok(Math.abs(start.x - wrapped.x) < 1e-9, 'même position après une boucle complète');
    assert.ok(start.x >= -span / 2 && start.x < span / 2);
    const moved = polePosition(index, 7);
    assert.ok(Math.abs(((moved.x - start.x) % span + span) % span - 7) < 1e-9, 'les jalons reculent à la vitesse de la route');
  }
  // La voiture roule à droite : ligne centrale à sa gauche (+Z), rive à sa droite.
  assert.ok(ROAD.centerZ > 0 && ROAD.rightEdgeZ < 0 && ROAD.leftEdgeZ > ROAD.centerZ);
  assert.equal(ROAD.centerZ - ROAD.rightEdgeZ, ROAD.laneWidth); assert.equal(ROAD.leftEdgeZ - ROAD.centerZ, ROAD.laneWidth);
});

test('la route reste dans le budget de rendu et se cache quand elle est invisible', () => {
  const road = createRoad();
  assert.equal(road.group.children.length, 2); assert.equal(road.metrics.drawCalls, 2);
  road.update({ dt: 1, speed: 20, visibility: 0 });
  assert.equal(road.group.visible, false); assert.equal(road.offset, 0, 'cachée, elle ne défile pas');
  road.update({ dt: .5, speed: 20, visibility: 1, poleVisibility: 0 });
  assert.equal(road.group.visible, true); assert.equal(road.poles.visible, false);
  assert.equal(road.offset, 20 * ROAD.unitsPerMeter * .5, '2 unités de scène par mètre');
  road.update({ dt: .5, speed: 20, visibility: 1, poleVisibility: 1, running: false });
  assert.equal(road.offset, 20, 'en pause la route s’arrête'); assert.equal(road.poles.visible, true);
  assert.equal(road.surface.userData.illustrativeAnnotation, true);
  road.dispose();
});
