// 2026-12-01 ≈23:55 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 :
// mission « Le col de l’Ohm » : profil, messages, pédale, résultat et meilleur score.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CONFIG } from '../js/simulation/vehicle.js';
import { createRoute, createTripState, advanceTrip, routeAt } from '../js/simulation/route.js';
import { PROFILE_BOX, profilePoint, profilePaths, profileSections, pedalToKmh, kmhToPedal, stepPedal, missionHint, missionReadout, missionResult, betterResult, formatDuration, starString } from '../js/mission.js';
import { FR } from '../js/i18n/fr.js';

const route = createRoute();
const pedalFor = kmh => kmh / 3.6 / CONFIG.maxSpeed;
function driveTo(distance, cap = 60, lead = 1000) {
  let trip = createTripState(route);
  for (let i = 0; i < 60000 && !trip.finished && trip.distance < distance; i++) {
    const here = routeAt(route, trip.distance);
    let limit = Math.min(here.limitKmh, cap);
    if (here.next && Math.min(here.next.limitKmh, cap) < limit && here.toNext < lead) limit = Math.min(here.next.limitKmh, cap);
    trip = advanceTrip(trip, 1 / 60, { pedal: pedalFor(limit), running: true }, route);
  }
  return trip;
}

test('le profil tient dans sa boîte : départ et arrivée en bas, sommet en haut', () => {
  const { line, area, points } = profilePaths(route);
  assert.equal(points.length, route.sections.length + 1);
  assert.ok(line.startsWith('M0.0 ') && area.endsWith('Z'));
  for (const [x, y] of points) { assert.ok(x >= 0 && x <= PROFILE_BOX.width); assert.ok(y >= PROFILE_BOX.top - 1e-9 && y <= PROFILE_BOX.height - PROFILE_BOX.bottom + 1e-9); }
  const [, top] = profilePoint(route, route.summitDistance, route.maxAltitude), [, base] = profilePoint(route, 0, route.startAltitude);
  assert.equal(top, PROFILE_BOX.top); assert.equal(base, PROFILE_BOX.height - PROFILE_BOX.bottom);
  assert.deepEqual(profilePoint(route, route.length, route.startAltitude), [PROFILE_BOX.width, base]);
  const sections = profileSections(route);
  assert.ok(Math.abs(sections.reduce((sum, section) => sum + section.width, 0) - 100) < 1e-9, 'les tronçons couvrent tout le profil');
  assert.deepEqual(sections.filter(section => section.hairpins).map(section => section.id), ['lacets-montee', 'lacets-descente']);
  assert.equal(sections.filter(section => section.summit).length, 1);
});

test('la pédale se règle par dizaines de km/h, sans sortir de 0 à 130', () => {
  assert.equal(pedalToKmh(1), 130); assert.equal(pedalToKmh(0), 0); assert.equal(pedalToKmh(kmhToPedal(60)), 60);
  assert.equal(pedalToKmh(stepPedal(0, 10)), 10); assert.equal(pedalToKmh(stepPedal(kmhToPedal(62), 10)), 70);
  assert.equal(pedalToKmh(stepPedal(kmhToPedal(62), -10)), 60); assert.equal(pedalToKmh(stepPedal(kmhToPedal(60), -10)), 50);
  assert.equal(pedalToKmh(stepPedal(1, 10)), 130); assert.equal(stepPedal(0, -10), 0);
  assert.equal(pedalToKmh(stepPedal(kmhToPedal(5), -10)), 0);
});

test('chaque message de la mission existe en français, pour chaque tronçon', () => {
  for (const section of route.sections) {
    assert.ok(FR[`mission.place.${section.id}`], `lieu ${section.id}`);
    assert.ok(section.summit ? FR['mission.hint.sommet'] : FR[`mission.hint.${section.id}`], `message ${section.id}`);
    if (section.grade < 0) assert.ok(FR[`mission.hint.${section.id}.regen`], `message de récupération ${section.id}`);
  }
  for (const key of ['start', 'paused', 'finished', 'braking', 'ahead']) assert.ok(FR[`mission.hint.${key}`]);
  for (const advice of ['brakes', 'time', 'speed', 'perfect']) assert.ok(FR[`mission.advice.${advice}`]);
});

test('le message suit la situation : départ, montée, limite annoncée, sommet, récupération, freins', () => {
  const parked = createTripState(route);
  assert.equal(missionHint(parked, route, { pedal: 0 }).key, 'mission.hint.start');
  assert.equal(missionHint(parked, route, { running: false }).key, 'mission.hint.paused');
  const climbing = { ...parked, distance: 3000, speed: 20 };
  assert.deepEqual(missionHint(climbing, route, { pedal: .6 }), { key: 'mission.hint.montee', params: { limit: 80, grade: 8 }, tone: 'info' });
  // À 20 m/s et ×25, cinq secondes couvrent 2,5 km : l’annonce arrive bien avant les lacets.
  const approaching = { ...parked, distance: 6700 - 2000, speed: 20 };
  assert.deepEqual(missionHint(approaching, route, { pedal: .6 }), { key: 'mission.hint.ahead', params: { limit: 40 }, tone: 'warn' });
  assert.equal(missionHint({ ...approaching, speed: 11 }, route, { pedal: .3 }).key, 'mission.hint.montee', 'déjà à la bonne allure : pas d’alerte');
  assert.equal(missionHint({ ...parked, distance: 9000, speed: 12 }, route, { pedal: .3 }).key, 'mission.hint.sommet');
  assert.equal(missionHint({ ...parked, distance: 10500, speed: 18, recovering: true }, route, { pedal: .4 }).key, 'mission.hint.descente.regen');
  assert.equal(missionHint({ ...parked, distance: 10500, speed: 18 }, route, { pedal: .6 }).key, 'mission.hint.descente');
  const hot = missionHint({ ...parked, distance: 13000, speed: 18, braking: true, recovering: true }, route, { pedal: .6 });
  assert.deepEqual([hot.key, hot.tone], ['mission.hint.braking', 'warn'], 'les freins passent avant tout le reste');
  assert.equal(missionHint({ ...parked, finished: true }, route).key, 'mission.hint.finished');
});

test('les compteurs lisent le trajet : lieu, limite, sens du transfert', () => {
  const climbing = missionReadout(driveTo(4000, 80), route);
  assert.equal(climbing.sectionId, 'montee'); assert.equal(climbing.limitKmh, 80); assert.equal(climbing.flow, 'drive');
  assert.ok(climbing.powerKW > 20 && climbing.altitude > route.startAltitude + 200 && climbing.soc < route.startSoc);
  const descending = missionReadout(driveTo(11000), route);
  assert.equal(descending.sectionId, 'descente'); assert.equal(descending.flow, 'regen'); assert.ok(descending.powerKW < 0);
  assert.ok(Math.abs(descending.totalKm - 20.4) < 1e-9);
  assert.equal(missionReadout({ ...createTripState(route), distance: 13000, speed: 20, braking: true, recovering: true }, route).flow, 'brake');
  assert.equal(missionReadout(createTripState(route), route).flow, 'idle');
  assert.equal(missionReadout({ ...createTripState(route), distance: 7000, speed: 13 }, route).overLimit, true);
});

test('le résultat annonce la part rendue, les étoiles et un conseil adapté', () => {
  const calm = missionResult(driveTo(Infinity, 60, 1000), route);
  assert.equal(calm.stars, 3); assert.equal(calm.advice, 'mission.advice.perfect');
  assert.equal(calm.sharePercent, Math.round(calm.returnedShare * 100)); assert.ok(calm.sharePercent >= 25 && calm.sharePercent <= 32);
  const rushed = missionResult(driveTo(Infinity, 80, 0), route);
  assert.equal(rushed.stars, 1); assert.equal(rushed.advice, 'mission.advice.brakes');
  const pressed = missionResult(driveTo(Infinity, 80, 1000), route);
  assert.equal(pressed.stars, 2); assert.equal(pressed.advice, 'mission.advice.speed');
  const slow = missionResult(driveTo(Infinity, 30, 1000), route);
  assert.equal(slow.onTime, false); assert.equal(slow.advice, 'mission.advice.time');
});

test('le meilleur résultat : d’abord les étoiles, ensuite la part rendue', () => {
  const two = { finished: true, stars: 2, sharePercent: 27 }, three = { finished: true, stars: 3, sharePercent: 25 };
  assert.deepEqual(betterResult(two, null), { stars: 2, sharePercent: 27 });
  assert.deepEqual(betterResult(three, two), { stars: 3, sharePercent: 25 });
  assert.equal(betterResult(two, three), three);
  assert.deepEqual(betterResult({ finished: true, stars: 3, sharePercent: 29 }, three), { stars: 3, sharePercent: 29 });
  assert.equal(betterResult({ finished: false, stars: 0, sharePercent: 0 }, two), two);
  assert.equal(betterResult(null, null), null);
});

test('durées et étoiles s’écrivent simplement', () => {
  assert.equal(formatDuration(0), '0:00'); assert.equal(formatDuration(78.4), '1:18'); assert.equal(formatDuration(119.6), '2:00'); assert.equal(formatDuration(-3), '0:00');
  assert.equal(starString(3), '★★★'); assert.equal(starString(1), '★☆☆'); assert.equal(starString(0), '☆☆☆'); assert.equal(starString(7), '★★★');
});
