// 2026-12-01 ≈21:40 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 :
// parcours en pente « Le col de l’Ohm » : géométrie, bilan d’énergie fermé, étoiles.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG, createVehicleState, advanceVehicle, getEnergyTransfer } from '../js/simulation/vehicle.js';
import { COL_DE_L_OHM, GRAVITY, createRoute, routeAt, routeProfile, createTripState, advanceTrip, scoreTrip, climbPotentialKWh, summarizeLedger } from '../js/simulation/route.js';

const route = createRoute();
const pedalFor = kmh => kmh / 3.6 / CONFIG.maxSpeed;
const steady = kmh => () => pedalFor(kmh);
// Pilote scripté : vise la limite (plafonnée) et lève le pied `lead` mètres avant un tronçon plus lent.
const driver = (cap, lead) => here => {
  let limit = Math.min(here.limitKmh, cap);
  if (here.next && Math.min(here.next.limitKmh, cap) < limit && here.toNext < lead) limit = Math.min(here.next.limitKmh, cap);
  return pedalFor(limit);
};
function drive(pilot, { definition = route, maxSeconds = 400, each = () => {} } = {}) {
  let state = createTripState(definition);
  for (let i = 0; i < maxSeconds * 60 && !state.finished; i++) {
    const before = state, here = routeAt(definition, state.distance);
    state = advanceTrip(state, 1 / 60, { pedal: pilot(here, state), running: true }, definition);
    each(before, state, here);
  }
  return state;
}

test('le col culmine à 1 827 m et revient à son altitude de départ', () => {
  assert.equal(route.maxAltitude, 1827, 'année de publication de la loi d’Ohm');
  assert.equal(route.climb, 620); assert.equal(route.descent, 620);
  assert.equal(route.sections.at(-1).endAltitude, route.startAltitude);
  assert.equal(route.length, COL_DE_L_OHM.sections.reduce((sum, section) => sum + section.length, 0));
  assert.equal(routeAt(route, route.summitDistance).altitude, 1827);
  assert.equal(routeAt(route, route.summitDistance).section.summit, true, 'le sommet ouvre le replat sommital');
  const profile = routeProfile(route);
  assert.deepEqual(profile[0], [0, route.startAltitude]); assert.deepEqual(profile.at(-1), [route.length, route.startAltitude]);
  assert.ok(Object.isFrozen(route) && Object.isFrozen(route.sections[0]) && Object.isFrozen(COL_DE_L_OHM.sections));
});

test('la lecture du parcours est bornée et annonce le tronçon suivant', () => {
  assert.equal(routeAt(route, -50).distance, 0);
  assert.equal(routeAt(route, 1e9).distance, route.length); assert.equal(routeAt(route, 1e9).next, null);
  assert.equal(routeAt(route, NaN).distance, 0);
  const climbing = routeAt(route, 5000);
  assert.equal(climbing.section.id, 'montee'); assert.equal(climbing.next.id, 'lacets-montee');
  assert.equal(climbing.toNext, 6700 - 5000); assert.equal(climbing.limitKmh, 80);
  assert.ok(Math.abs(climbing.altitude - (route.startAltitude + 4000 * 0.08)) < 1e-9);
  for (const section of route.sections) assert.ok(section.limitKmh >= 30 && Math.abs(section.grade) <= 0.1, `${section.id} : valeurs plausibles`);
});

test('le bilan d’énergie se referme à chaque pas, trajet accéléré compris', () => {
  for (const pilot of [driver(80, 1000), driver(80, 0), steady(130), steady(45)]) {
    let previousAltitude = route.startAltitude;
    const end = drive(pilot, { each(before, after, here) {
      const altitude = routeAt(route, after.distance).altitude;
      const potential = CONFIG.mass * GRAVITY * (altitude - previousAltitude) / 3.6e6; previousAltitude = altitude;
      const kinetic = 0.5 * CONFIG.mass * (after.speed ** 2 - before.speed ** 2) / 3.6e6;
      const motor = (after.wheelWorkKWh - before.wheelWorkKWh) - (after.regenWorkKWh - before.regenWorkKWh);
      const lost = (after.frictionKWh - before.frictionKWh) + (after.dragKWh - before.dragKWh);
      // Les pas s’arrêtent aux limites de tronçon : le bilan reste exact même quand la pente change.
      assert.ok(Math.abs(motor - lost - potential - kinetic) < 1e-9, `pas à ${before.distance.toFixed(1)} m : écart ${(motor - lost - potential - kinetic).toExponential(2)} kWh`);
      // La batterie ne reçoit jamais plus que le travail de freinage du moteur, rendement compris.
      assert.ok(after.recoveredKWh - before.recoveredKWh <= (after.regenWorkKWh - before.regenWorkKWh) * CONFIG.recoveryEfficiency + 1e-12);
      assert.ok(Math.abs((after.consumedKWh - before.consumedKWh) * CONFIG.efficiency - (after.wheelWorkKWh - before.wheelWorkKWh)) < 1e-12);
    } });
    assert.ok(end.finished);
    const batteryDelta = (route.startSoc - end.soc) * CONFIG.capacityKWh;
    assert.ok(Math.abs(batteryDelta - (end.consumedKWh - end.recoveredKWh)) < 1e-9, 'la jauge suit exactement le registre');
  }
});

test('la montée coûte plus que l’énergie potentielle, la descente en rend une partie seulement', () => {
  const end = drive(driver(70, 1000)), result = scoreTrip(end, route), potential = climbPotentialKWh(route);
  assert.ok(Math.abs(potential - 3.04) < 0.01, `énergie potentielle ${potential}`);
  assert.ok(result.climbKWh > potential / CONFIG.efficiency, 'pente + air + roulement + conversion');
  assert.ok(result.socSummit < route.startSoc - 0.05, 'la batterie baisse nettement jusqu’au sommet');
  assert.ok(result.socEnd > result.socSummit + 0.01, 'elle remonte pendant la descente');
  assert.ok(result.socEnd < route.startSoc, 'mais ne revient jamais à son niveau de départ');
  assert.ok(result.descentRecoveredKWh > 0.8 && result.descentRecoveredKWh < potential * CONFIG.recoveryEfficiency, 'jamais plus que la pente × rendement');
  assert.ok(result.returnedShare > 0.2 && result.returnedShare < 0.4);
  assert.ok(Math.abs(result.brakingWorkKWh * CONFIG.recoveryEfficiency - result.recoveredKWh) < 1e-9);
  assert.ok(result.seconds > 55 && result.seconds < 100, `durée de jeu ${result.seconds.toFixed(1)} s`);
});

test('en descente pied levé, le moteur tient l’allure et recharge sans toucher aux freins', () => {
  const start = { ...createTripState(route), distance: 10000, speed: 60 / 3.6, summitSoc: 0.55, summitConsumedKWh: 4, summitRecoveredKWh: 0 };
  let state = start;
  for (let i = 0; i < 180; i++) state = advanceTrip(state, 1 / 60, { pedal: pedalFor(60), running: true }, route);
  assert.equal(routeAt(route, state.distance).section.id, 'descente');
  assert.ok(Math.abs(state.speed - 60 / 3.6) < 0.3, 'allure tenue');
  assert.ok(state.recovering && state.powerKW < -5, `puissance ${state.powerKW.toFixed(1)} kW`);
  assert.equal(state.frictionKWh, 0); assert.equal(state.consumedKWh, 0);
  assert.ok(state.soc > start.soc);
  const flow = getEnergyTransfer(state, { mode: 'drive', connected: false });
  assert.equal(flow.route, 'regen'); assert.ok(flow.active && flow.recovering, 'la scène affiche le retour vers la batterie');
});

test('arriver trop vite dans les lacets fait chauffer les freins ; anticiper les garde froids', () => {
  const late = drive(driver(80, 0)), early = drive(driver(80, 1000));
  assert.ok(late.frictionKWh > route.coolBrakesKWh, `freinage tardif : ${late.frictionKWh.toFixed(3)} kWh`);
  assert.ok(early.frictionKWh <= route.coolBrakesKWh, `anticipation : ${early.frictionKWh.toFixed(3)} kWh`);
  assert.ok(early.recoveredKWh > late.recoveredKWh, 'ce que les freins ne dissipent pas, le moteur le récupère');
  assert.equal(scoreTrip(late, route).coolBrakes, false); assert.equal(scoreTrip(early, route).coolBrakes, true);
  // Le limiteur évite tout freinage haché : même pied au plancher, la limite n’est dépassée que de la marge.
  let hot = 0, toggles = 0;
  const floored = drive(steady(130), { each(before, after, here) {
    if (after.braking !== before.braking) toggles++;
    if (after.speed > here.limit + (route.safetyMarginKmh + 1) / 3.6 && before.speed <= after.speed) hot++;
  } });
  assert.equal(hot, 0, 'jamais d’accélération au-delà de la marge');
  assert.ok(toggles <= 2 * route.sections.length, `freinage franc, pas haché (${toggles} bascules)`);
  assert.ok(floored.finished && floored.frictionKWh > late.frictionKWh * 0.9);
});

test('trois étoiles : arriver, garder les freins froids, rester sobre sans traîner', () => {
  const calm = scoreTrip(drive(driver(60, 1000)), route);
  assert.deepEqual([calm.stars, calm.coolBrakes, calm.frugal, calm.onTime], [3, true, true, true]);
  const pressed = scoreTrip(drive(driver(80, 1000)), route);
  assert.deepEqual([pressed.stars, pressed.coolBrakes, pressed.frugal], [2, true, false], 'à la limite partout : l’air coûte cher');
  const rushed = scoreTrip(drive(driver(80, 0)), route);
  assert.deepEqual([rushed.stars, rushed.coolBrakes, rushed.frugal], [1, false, false]);
  const crawling = scoreTrip(drive(steady(30)), route);
  assert.equal(crawling.onTime, false); assert.equal(crawling.frugal, false, 'la sobriété ne s’obtient pas en traînant');
  assert.ok(crawling.per100Km < calm.per100Km, 'rouler lentement consomme pourtant moins');
  assert.equal(scoreTrip(createTripState(route), route).stars, 0, 'pas d’étoile avant l’arrivée');
  assert.ok(calm.netKWh < pressed.netKWh && pressed.netKWh < rushed.netKWh);
});

test('pause, arrêt et fin de parcours ne créent ni mouvement ni énergie', () => {
  const moving = { ...createTripState(route), speed: 12, distance: 3000 };
  assert.deepEqual(advanceTrip(moving, 1, { pedal: 1, running: false }, route), moving);
  assert.deepEqual(advanceTrip(moving, NaN, { pedal: 1, running: true }, route), moving);
  const parked = advanceTrip(createTripState(route), 0.5, { pedal: 0, running: true }, route);
  assert.equal(parked.speed, 0); assert.equal(parked.distance, 0); assert.equal(parked.consumedKWh, 0); assert.ok(parked.time > 0);
  // À l’arrêt en pleine montée, pied levé : la voiture ne recule pas et ne consomme rien.
  const hill = advanceTrip({ ...createTripState(route), distance: 4000 }, 0.1, { pedal: 0, running: true }, route);
  assert.equal(hill.speed, 0); assert.equal(hill.distance, 4000); assert.equal(hill.consumedKWh, 0);
  const done = drive(driver(60, 1000));
  assert.equal(done.distance, route.length); assert.equal(done.powerKW, 0); assert.equal(done.recovering, false);
  assert.deepEqual(advanceTrip(done, 1, { pedal: 1, running: true }, route), done, 'un trajet terminé ne bouge plus');
});

test('batterie vide ou pleine : ni traction ni récupération impossibles', () => {
  const empty = advanceTrip({ ...createTripState(route), soc: 0, distance: 3000, speed: 10 }, 0.1, { pedal: 1, running: true }, route);
  assert.equal(empty.consumedKWh, 0); assert.ok(empty.speed < 10, 'la pente et l’air ralentissent la voiture'); assert.equal(empty.soc, 0);
  const nearlyEmpty = advanceTrip({ ...createTripState(route), soc: 1e-9, distance: 3000, speed: 10 }, 0.1, { pedal: 1, running: true }, route);
  assert.ok(nearlyEmpty.soc >= 0 && nearlyEmpty.consumedKWh <= 1e-9 * CONFIG.capacityKWh + 1e-12);
  let full = { ...createTripState(route), soc: 1, distance: 10000, speed: 60 / 3.6 };
  for (let i = 0; i < 120; i++) full = advanceTrip(full, 1 / 60, { pedal: pedalFor(40), running: true }, route);
  assert.equal(full.recoveredKWh, 0); assert.equal(full.soc, 1);
});

test('sans pente et sans accélération du trajet, le modèle rejoint celui du laboratoire', () => {
  const flat = createRoute({ ...COL_DE_L_OHM, scale: 1, sections: [{ id: 'plat', length: 5000, grade: 0, limitKmh: 130 }] });
  let trip = createTripState(flat), lab = createVehicleState();
  for (let i = 0; i < 20 * 60; i++) {
    trip = advanceTrip(trip, 1 / 60, { pedal: 0.6, running: true }, flat);
    lab = advanceVehicle(lab, 1 / 60, { mode: 'drive', throttle: 0.6, running: true });
  }
  assert.ok(Math.abs(trip.speed - lab.speed) < 1e-6, `${trip.speed} / ${lab.speed}`);
  assert.ok(Math.abs(trip.consumedKWh - lab.consumedKWh) < 1e-6);
  assert.ok(Math.abs(trip.soc - lab.soc) < 1e-8);
});

test('le bilan du laboratoire donne la part d’énergie rendue', () => {
  assert.deepEqual(summarizeLedger(createVehicleState()), { consumedKWh: 0, recoveredKWh: 0, netKWh: 0, returnedShare: 0 });
  const summary = summarizeLedger({ consumedKWh: 0.8, recoveredKWh: 0.2 });
  assert.ok(Math.abs(summary.returnedShare - 0.25) < 1e-12); assert.ok(Math.abs(summary.netKWh - 0.6) < 1e-12);
  assert.equal(summarizeLedger({ consumedKWh: 0.1, recoveredKWh: 5 }).returnedShare, 1, 'part bornée à 100 %');
  assert.equal(summarizeLedger({}).consumedKWh, 0);
});
