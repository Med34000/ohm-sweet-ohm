// Ohm Sweet Ohm — mission « Le col de l’Ohm » : ce que le tableau de bord doit montrer et dire.
// 2026-12-01 ≈22:40 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
//
// Logique pure (ni DOM ni three.js) : géométrie du profil d’altitude, choix du message affiché,
// résumé du résultat. main.js s’en sert pour dessiner ; tests/mission.test.js la vérifie.
// Les textes sont des clés de traduction (voir js/i18n/) : ce module ne contient aucune phrase.
import { routeAt, routeProfile, scoreTrip } from './simulation/route.js';
import { CONFIG } from './simulation/vehicle.js';

export const PROFILE_BOX = Object.freeze({ width: 1000, height: 100, top: 16, bottom: 6 });

/** Coordonnées d’un point du parcours dans la boîte du profil (x de 0 à width, y vers le bas). */
export function profilePoint(route, distance, altitude, box = PROFILE_BOX) {
  const span = Math.max(route.maxAltitude - route.minAltitude, 1);
  const x = route.length ? distance / route.length * box.width : 0;
  const y = box.top + (1 - (altitude - route.minAltitude) / span) * (box.height - box.top - box.bottom);
  return [x, y];
}

/** Tracés SVG du profil : la ligne de crête et la surface fermée sous elle. */
export function profilePaths(route, box = PROFILE_BOX) {
  const points = routeProfile(route).map(([distance, altitude]) => profilePoint(route, distance, altitude, box));
  const line = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  return { line, area: `${line} L${box.width} ${box.height} L0 ${box.height} Z`, points };
}

/** Tronçons à signaler sur le profil : position (en % de la largeur), limite, lacets, sommet. */
export function profileSections(route) {
  return route.sections.map(section => ({
    id: section.id, hairpins: Boolean(section.hairpins), summit: Boolean(section.summit), limitKmh: section.limitKmh,
    left: section.start / route.length * 100, width: section.length / route.length * 100,
  }));
}

/** Allure visée correspondant à une position de pédale, et inversement (pas de 10 km/h au clavier). */
export const pedalToKmh = pedal => Math.round(Math.max(0, Math.min(1, pedal)) * CONFIG.maxSpeed * 3.6);
export const kmhToPedal = kmh => Math.max(0, Math.min(1, kmh / 3.6 / CONFIG.maxSpeed));
export function stepPedal(pedal, deltaKmh) {
  const current = pedalToKmh(pedal);
  // On s’aligne sur la dizaine voisine : 62 km/h + 10 → 70, 62 − 10 → 60.
  const next = deltaKmh > 0 ? Math.floor(current / 10) * 10 + deltaKmh : Math.ceil(current / 10) * 10 + deltaKmh;
  return kmhToPedal(Math.max(0, Math.min(pedalToKmh(1), next)));
}

/**
 * Message à afficher pendant le trajet. Priorité : ce qui demande un geste (freins qui chauffent,
 * limite plus basse droit devant) passe avant la description du tronçon.
 * Renvoie { key, params, tone } ; tone ∈ 'info' | 'warn' | 'good'.
 */
export function missionHint(trip, route, { running = true, pedal = 0 } = {}) {
  if (trip.finished) return { key: 'mission.hint.finished', params: {}, tone: 'good' };
  if (!running) return { key: 'mission.hint.paused', params: {}, tone: 'info' };
  const here = routeAt(route, trip.distance);
  if (trip.braking) return { key: 'mission.hint.braking', params: {}, tone: 'warn' };
  if (trip.speed < 0.3 && pedal === 0) return { key: 'mission.hint.start', params: {}, tone: 'info' };
  // Limite plus basse droit devant : on prévient environ cinq secondes avant, au rythme du trajet accéléré.
  if (here.next && here.next.limitKmh < here.limitKmh && trip.speed > here.next.limit + 1) {
    const secondsAhead = here.toNext / Math.max(trip.speed * route.scale, 1);
    if (secondsAhead < 5) return { key: 'mission.hint.ahead', params: { limit: here.next.limitKmh }, tone: 'warn' };
  }
  if (here.section.summit) return { key: 'mission.hint.sommet', params: { altitude: route.maxAltitude }, tone: 'good' };
  if (here.grade < 0 && trip.recovering) return { key: `mission.hint.${here.section.id}.regen`, params: {}, tone: 'good' };
  return { key: `mission.hint.${here.section.id}`, params: { limit: here.limitKmh, grade: Math.round(Math.abs(here.grade) * 100) }, tone: 'info' };
}

/** Lecture instantanée pour les compteurs : tout ce que le tableau de bord affiche. */
export function missionReadout(trip, route) {
  const here = routeAt(route, trip.distance);
  return {
    sectionId: here.section.id, progress: here.progress, altitude: here.altitude, grade: here.grade,
    limitKmh: here.limitKmh, speedKmh: trip.speed * 3.6, overLimit: trip.speed > here.limit + 1 / 3.6,
    distanceKm: here.distance / 1000, totalKm: route.length / 1000,
    powerKW: trip.powerKW, flow: trip.braking ? 'brake' : trip.recovering ? 'regen' : trip.powerKW > 0.05 ? 'drive' : 'idle',
    soc: trip.soc, consumedKWh: trip.consumedKWh, recoveredKWh: trip.recoveredKWh, frictionKWh: trip.frictionKWh,
    seconds: trip.time,
  };
}

/** Résultat prêt à afficher : bilan chiffré, étoiles et conseil pour la prochaine tentative. */
export function missionResult(trip, route) {
  const score = scoreTrip(trip, route);
  const advice = !score.coolBrakes ? 'mission.advice.brakes' : !score.onTime ? 'mission.advice.time' : !score.frugal ? 'mission.advice.speed' : 'mission.advice.perfect';
  return { ...score, advice, sharePercent: Math.round(score.returnedShare * 100) };
}

/** Meilleur résultat mémorisé : plus d’étoiles d’abord, puis meilleur taux de retour. */
export function betterResult(candidate, best) {
  if (!candidate?.finished) return best ?? null;
  if (!best) return { stars: candidate.stars, sharePercent: candidate.sharePercent };
  if (candidate.stars > best.stars || (candidate.stars === best.stars && candidate.sharePercent > best.sharePercent)) return { stars: candidate.stars, sharePercent: candidate.sharePercent };
  return best;
}

export const formatDuration = seconds => { const total = Math.max(0, Math.round(seconds)); return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`; };
export const starString = (stars, total = 3) => '★'.repeat(Math.max(0, Math.min(total, stars))) + '☆'.repeat(Math.max(0, total - stars));
