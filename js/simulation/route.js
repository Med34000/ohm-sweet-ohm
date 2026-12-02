// Ohm Sweet Ohm — conduite sur un parcours en pente : « Le col de l’Ohm ».
// 2026-12-01 ≈21:10 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
//
// Module de logique pure (ni DOM ni three.js), testable avec `node --test`.
// Il complète js/simulation/vehicle.js sans le modifier : mêmes paramètres illustratifs
// (masse, rendements, résistances), auxquels s’ajoutent la pente, un freinage mécanique
// de sécurité et un registre séparé de l’énergie partie en chaleur dans les freins.
//
// Trajet accéléré : la vitesse et les accélérations se vivent en temps réel, mais le temps
// passé à tenir une allure est « avancé » `scale` fois (comme la recharge accélérée du
// laboratoire). Seule la part de l’effort qui tient l’allure contre la pente, l’air et le
// roulement est ainsi multipliée ; ce qui change la vitesse n’est compté qu’une fois.
// La distance parcourue suit exactement la même règle : le bilan d’énergie se referme
// donc à chaque pas (voir tests/route.test.js). Avec scale = 1, c’est de la mécanique ordinaire.
import { CONFIG } from './vehicle.js';

export const GRAVITY = 9.81;
const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
const freeze = value => {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
};

/**
 * Parcours fictif. Le sommet culmine à 1 827 m : l’année où Georg Ohm publie sa loi.
 * Départ et arrivée sont à la même altitude : tout ce que la montée a « prêté » en
 * énergie potentielle est disponible à la descente, moins les pertes.
 */
export const COL_DE_L_OHM = freeze({
  id: 'col-ohm',
  startAltitude: 1207,
  scale: 25,
  parSeconds: 90,
  startSoc: 0.62,
  regenMax: 2.0,            // m/s² : freinage maximal du moteur-générateur (conduite à une pédale)
  limiterKmh: 6,            // le limiteur laisse dépasser la limite d’autant, pas davantage
  safetyMarginKmh: 8,       // au-delà de la limite + marge, les freins mécaniques prennent le relais
  safetyReleaseKmh: 4,      // … jusqu’à revenir sous la limite + ce seuil
  safetyBrake: 3.5,         // m/s² : freinage mécanique de sécurité
  coolBrakesKWh: 0.06,      // seuil de l’étoile « freins froids »
  ecoPer100Km: 16.5,        // seuil de l’étoile « sobre » (kWh nets aux 100 km), à tenir dans le temps imparti
  sections: [
    { id: 'depart', length: 1000, grade: 0, limitKmh: 80 },
    { id: 'montee', length: 5700, grade: 0.08, limitKmh: 80 },
    { id: 'lacets-montee', length: 2050, grade: 0.08, limitKmh: 40, hairpins: true },
    { id: 'sommet', length: 650, grade: 0, limitKmh: 50, summit: true },
    { id: 'descente', length: 4000, grade: -0.08, limitKmh: 70 },
    { id: 'lacets-descente', length: 2000, grade: -0.08, limitKmh: 40, hairpins: true },
    { id: 'vallee', length: 4000, grade: -0.035, limitKmh: 70 },
    { id: 'village', length: 1000, grade: 0, limitKmh: 30 },
  ],
});

/** Prépare un parcours : bornes cumulées, altitudes et longueur totale. */
export function createRoute(definition = COL_DE_L_OHM) {
  let distance = 0, altitude = definition.startAltitude;
  const sections = definition.sections.map((section, index) => {
    const prepared = { ...section, index, start: distance, end: distance + section.length, startAltitude: altitude, limit: section.limitKmh / 3.6 };
    distance = prepared.end; altitude += section.length * section.grade; prepared.endAltitude = altitude;
    return Object.freeze(prepared);
  });
  const altitudes = sections.flatMap(section => [section.startAltitude, section.endAltitude]);
  const maxAltitude = Math.max(...altitudes);
  // Le sommet : premier point où l’altitude maximale est atteinte.
  const top = sections.find(section => section.endAltitude === maxAltitude);
  return Object.freeze({
    ...definition, sections: Object.freeze(sections), length: distance,
    minAltitude: Math.min(...altitudes), maxAltitude,
    summitDistance: maxAltitude === definition.startAltitude ? 0 : top.end,
    climb: sections.reduce((sum, section) => sum + Math.max(0, section.length * section.grade), 0),
    descent: sections.reduce((sum, section) => sum + Math.max(0, -section.length * section.grade), 0),
  });
}

/** Lecture du parcours à une distance donnée : tronçon, pente, limite, altitude, prochain tronçon. */
export function routeAt(route, distance) {
  const d = clamp(Number.isFinite(distance) ? distance : 0, 0, route.length);
  const section = route.sections.find(item => d < item.end) || route.sections.at(-1);
  const next = route.sections[section.index + 1] || null;
  return {
    section, next, distance: d, progress: route.length ? d / route.length : 1,
    grade: section.grade, limit: section.limit, limitKmh: section.limitKmh,
    altitude: section.startAltitude + (d - section.start) * section.grade,
    toNext: next ? section.end - d : route.length - d,
  };
}

/** Points (distance, altitude) du profil, pour le dessiner : un point par changement de pente. */
export function routeProfile(route) {
  return [[0, route.startAltitude], ...route.sections.map(section => [section.end, section.endAltitude])];
}

export function createTripState(route) {
  return {
    soc: route.startSoc, speed: 0, consumedKWh: 0, recoveredKWh: 0, chargedKWh: 0,
    // Registre mécanique (kWh aux roues) : il permet de refermer le bilan d’énergie.
    wheelWorkKWh: 0, regenWorkKWh: 0, frictionKWh: 0, dragKWh: 0,
    powerKW: 0, rotating: false, charging: false, recovering: false, braking: false,
    distance: 0, time: 0, topSpeed: 0, finished: false,
    // Photographie prise au passage du sommet : la montée est alors entièrement payée.
    summitSoc: null, summitConsumedKWh: null, summitRecoveredKWh: null,
    tractionAccel: 0, regenAccel: 0, frictionAccel: 0,
  };
}

/**
 * Avance d’un pas sur le parcours.
 * `controls.pedal` (0–1) fixe l’allure visée, comme dans le mode Rouler : en dessous, le
 * moteur accélère ; au-dessus, il freine la voiture et recharge la batterie. Si la voiture
 * dépasse nettement la limite du tronçon, les freins mécaniques complètent : cette énergie
 * part en chaleur et n’est jamais récupérée.
 */
export function advanceTrip(state, dt, controls = {}, route) {
  if (!controls.running || state.finished || !Number.isFinite(dt) || dt <= 0) return { ...state };
  // Un pas ne chevauche jamais deux tronçons : il s’arrête à la limite, puis repart avec la nouvelle pente.
  let current = state, remaining = Math.min(dt, 0.1);
  for (let guard = 0; guard < 6 && remaining > 1e-9 && !current.finished; guard++) {
    const { next, used } = stepTrip(current, remaining, controls, route);
    current = next; remaining -= used;
  }
  return current;
}

function stepTrip(state, available, controls, route) {
  const scale = route.scale, here = routeAt(route, state.distance);
  const next = { ...state, powerKW: 0, charging: false, recovering: false, braking: false, tractionAccel: 0, regenAccel: 0, frictionAccel: 0 };
  const v = state.speed;
  const pedal = clamp(Number(controls.pedal) || 0, 0, 1);
  const resistance = v > 0 ? 0.16 + 0.00023 * v ** 2 : 0;
  const slope = GRAVITY * here.grade;                 // > 0 en montée : s’oppose au mouvement
  const push = resistance + slope;                    // ce qu’il faut vaincre pour tenir l’allure
  // Limiteur : l’allure visée ne dépasse jamais franchement la limite du tronçon.
  const target = Math.min(pedal * CONFIG.maxSpeed, here.limit + route.limiterKmh / 3.6);
  // Effort moteur nécessaire pour rejoindre l’allure visée malgré la pente et les résistances.
  const wanted = (target - v) * (target >= v ? 0.9 : 0.3) + push;
  let traction = 0, regen = 0, friction = 0;
  if (wanted > 0 && pedal > 0 && state.soc > 0) traction = Math.min(wanted, CONFIG.maxAcceleration + resistance);
  else if (wanted < 0 && v > 0.3 && state.soc < 0.999) regen = Math.min(-wanted, route.regenMax);
  // Sécurité : arrivé trop vite dans ce tronçon, le moteur freine au maximum et les freins
  // complètent, jusqu’à revenir près de la limite (hystérésis : pas de freinage haché).
  const tooFast = v > here.limit + route.safetyMarginKmh / 3.6
    || (state.braking && v > here.limit + route.safetyReleaseKmh / 3.6);
  if (tooFast) {
    traction = 0;
    regen = state.soc < 0.999 ? route.regenMax : 0;
    friction = route.safetyBrake;
  }
  // Maintien à l’arrêt, pied levé : aucun mouvement, aucune énergie.
  if (pedal === 0 && v < 0.3) return { next: { ...next, speed: 0, rotating: false, time: state.time + available }, used: available };
  // Batterie vide : sans énergie pour ce pas, plus de traction.
  if (traction > 0) {
    const part = clamp(push, 0, traction);
    const perMeter = CONFIG.mass * (scale * part + traction - part) / (3.6e6 * CONFIG.efficiency);
    if (perMeter * Math.max(v * available + 0.5 * (traction - push) * available ** 2, 0) > state.soc * CONFIG.capacityKWh) traction = 0;
  }
  const hold = { traction: clamp(push, 0, traction), regen: clamp(-push, 0, regen), friction: clamp(-push - regen, 0, friction) };
  // Part de l’allure réellement tenue : c’est elle, et elle seule, qui est avancée `scale` fois.
  const held = Math.abs(push) < 1e-9 ? 1 : (hold.traction + hold.regen + hold.friction) / Math.abs(push);
  const stretch = 1 + (scale - 1) * held;
  const accel = traction - regen - friction - push;
  // Durée utile du pas : jusqu’à la fin du tronçon au plus tard.
  let seconds = available;
  const room = here.section.end - state.distance;
  const reach = t => { const end = clamp(v + accel * t, 0, CONFIG.maxSpeed); return (v + end) / 2 * t * stretch; };
  if (reach(seconds) > room) {
    const exact = Math.abs(accel) < 1e-9 ? room / (v * stretch) : (-v + Math.sqrt(Math.max(0, v * v + 2 * accel * room / stretch))) / accel;
    seconds = clamp(Number.isFinite(exact) ? exact : available, 1e-6, available);
  }
  const speed = clamp(v + accel * seconds, 0, CONFIG.maxSpeed);
  const average = (v + speed) / 2, real = average * seconds, travelled = real * stretch;
  const work = (effort, part) => CONFIG.mass * real * (scale * part + effort - part) / 3.6e6;  // kWh mécaniques
  if (traction > 0) {
    const mechanical = work(traction, hold.traction), energy = mechanical / CONFIG.efficiency;
    next.soc -= energy / CONFIG.capacityKWh;
    next.consumedKWh += energy; next.wheelWorkKWh += mechanical;
    next.powerKW = CONFIG.mass * traction * average / (1000 * CONFIG.efficiency);
    next.tractionAccel = traction;
  }
  if (regen > 0 && real > 0) {
    const mechanical = work(regen, hold.regen);
    const recovered = Math.min((1 - next.soc) * CONFIG.capacityKWh, mechanical * CONFIG.recoveryEfficiency);
    next.soc += recovered / CONFIG.capacityKWh;
    next.recoveredKWh += recovered; next.regenWorkKWh += mechanical;
    next.powerKW = -CONFIG.mass * regen * average * CONFIG.recoveryEfficiency / 1000;
    next.recovering = recovered > 1e-10;
    next.regenAccel = regen;
  }
  if (friction > 0 && real > 0) {
    next.frictionKWh += work(friction, hold.friction);
    next.braking = true; next.frictionAccel = friction;
  }
  next.dragKWh += CONFIG.mass * resistance * travelled / 3.6e6;
  next.speed = speed;
  next.soc = clamp(next.soc, 0, 1);
  next.rotating = speed > 0.01;
  next.topSpeed = Math.max(state.topSpeed, speed);
  next.time = state.time + seconds;
  next.distance = Math.min(route.length, state.distance + travelled);
  if (Math.abs(next.distance - here.section.end) < 1e-6) next.distance = here.section.end;
  if (state.summitSoc === null && next.distance >= route.summitDistance) {
    next.summitSoc = next.soc; next.summitConsumedKWh = next.consumedKWh; next.summitRecoveredKWh = next.recoveredKWh;
  }
  next.finished = next.distance >= route.length - 1e-6;
  if (next.finished) { next.distance = route.length; next.powerKW = 0; next.recovering = false; next.braking = false; }
  return { next, used: seconds };
}

/** Énergie potentielle prêtée par la montée (kWh) : la référence du « retour » possible. */
export function climbPotentialKWh(route) {
  return CONFIG.mass * GRAVITY * route.climb / 3.6e6;
}

/**
 * Bilan d’un trajet terminé (ou en cours) : trois étoiles au plus.
 * 1. arrivée ; 2. freins froids (anticipation : c’est le moteur qui a freiné) ;
 * 3. sobre (allure mesurée : l’air coûte cher) sans traîner au-delà du temps imparti.
 */
export function scoreTrip(state, route) {
  const consumed = state.consumedKWh, recovered = state.recoveredKWh;
  const per100Km = route.length > 0 ? (consumed - recovered) / (route.length / 1000) * 100 : 0;
  const coolBrakes = state.frictionKWh <= route.coolBrakesKWh;
  const onTime = state.time <= route.parSeconds;
  const frugal = per100Km <= route.ecoPer100Km && onTime;
  return {
    finished: state.finished, stars: state.finished ? 1 + (coolBrakes ? 1 : 0) + (frugal ? 1 : 0) : 0,
    coolBrakes, frugal, onTime, seconds: state.time, parSeconds: route.parSeconds,
    consumedKWh: consumed, recoveredKWh: recovered, frictionKWh: state.frictionKWh,
    netKWh: consumed - recovered, per100Km,
    returnedShare: consumed > 0 ? recovered / consumed : 0,
    // Sans moteur-générateur, ce travail de freinage aurait fini en chaleur dans les freins.
    brakingWorkKWh: state.regenWorkKWh, dragKWh: state.dragKWh,
    socStart: route.startSoc, socSummit: state.summitSoc, socEnd: state.soc,
    climbKWh: state.summitConsumedKWh,
    descentRecoveredKWh: state.summitRecoveredKWh === null ? null : recovered - state.summitRecoveredKWh,
  };
}

/** Bilan d’énergie du laboratoire (modes Rouler / Récupérer) à partir du registre du véhicule. */
export function summarizeLedger(vehicle) {
  const consumedKWh = Math.max(0, vehicle.consumedKWh || 0), recoveredKWh = Math.max(0, vehicle.recoveredKWh || 0);
  return { consumedKWh, recoveredKWh, netKWh: consumedKWh - recoveredKWh, returnedShare: consumedKWh > 0 ? Math.min(1, recoveredKWh / consumedKWh) : 0 };
}
