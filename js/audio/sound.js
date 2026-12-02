// Ohm Sweet Ohm — son procédural : moteur, récupération, roulement, recharge, contacteurs.
// 2026-12-01 ≈21:45 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
//
// Tout est synthétisé avec l’API Web Audio : aucun fichier son. Le son est coupé par défaut ;
// le visiteur l’active avec le bouton haut-parleur (choix mémorisé). Le contexte audio n’est
// créé qu’à ce moment-là, sur un geste, comme l’exigent les navigateurs.
// `soundTargets` est une fonction pure : elle traduit l’état de la voiture en fréquences et
// en niveaux, ce qui permet de la tester sans navigateur (tests/sound.test.js).

const clamp = (x, low, high) => Math.max(low, Math.min(high, x));
export const SOUND_LIMITS = Object.freeze({ master: 0.75, motor: 0.085, harmonic: 0.03, road: 0.045, charge: 0.04, brake: 0.05 });

/**
 * Cibles sonores pour un état donné. speed en m/s, powerKW signé (négatif : récupération).
 * Le sifflement suit la vitesse du moteur ; son niveau suit l’effort demandé.
 */
export function soundTargets({ speed = 0, powerKW = 0, recovering = false, charging = false, braking = false, running = true } = {}) {
  if (!running) return { motorHz: 90, motorGain: 0, harmonicGain: 0, filterHz: 600, roadGain: 0, roadHz: 300, chargeGain: 0, brakeGain: 0 };
  const v = clamp(Number.isFinite(speed) ? speed : 0, 0, 40), effort = clamp(Math.abs(Number.isFinite(powerKW) ? powerKW : 0) / 150, 0, 1);
  const moving = v > 0.05 ? 1 : 0;
  return {
    // ≈ 90 Hz à l’arrêt, ≈ 600 Hz à 130 km/h : l’ordre de grandeur d’un moteur à trois paires de pôles.
    motorHz: 90 + v * 14,
    motorGain: moving * SOUND_LIMITS.motor * (0.16 + 0.84 * Math.sqrt(effort)) * (recovering ? 0.75 : 1),
    harmonicGain: moving * SOUND_LIMITS.harmonic * Math.sqrt(effort) * (recovering ? 0.4 : 1),
    // En récupération le timbre se referme : on entend que le moteur retient la voiture.
    filterHz: recovering ? 700 + v * 18 : 1100 + v * 45,
    roadGain: SOUND_LIMITS.road * (v / 36) ** 2,
    roadHz: 260 + v * 42,
    chargeGain: charging ? SOUND_LIMITS.charge : 0,
    brakeGain: braking && moving ? SOUND_LIMITS.brake : 0,
  };
}

function noiseBuffer(context, seconds = 2) {
  const buffer = context.createBuffer(1, Math.floor(context.sampleRate * seconds), context.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 22222; // bruit déterministe : même rendu à chaque chargement
  for (let i = 0; i < data.length; i++) { seed = (seed * 16807) % 2147483647; data[i] = seed / 1073741823.5 - 1; }
  return buffer;
}

/** Construit le graphe audio dans un AudioContext (ou un OfflineAudioContext pour les vérifications). */
export function buildSoundGraph(context) {
  const now = context.currentTime;
  const gain = (value, to) => { const node = context.createGain(); node.gain.value = value; node.connect(to); return node; };
  const limiter = context.createDynamicsCompressor();
  limiter.threshold.value = -16; limiter.knee.value = 10; limiter.ratio.value = 8; limiter.attack.value = 0.005; limiter.release.value = 0.2;
  limiter.connect(context.destination);
  const master = gain(0, limiter);
  // Moteur : fondamentale douce + harmonique légèrement désaccordée, à travers un filtre passe-bas.
  const filter = context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 1100; filter.Q.value = 0.7; filter.connect(master);
  const motorGain = gain(0, filter), harmonicGain = gain(0, filter);
  const motor = context.createOscillator(); motor.type = 'triangle'; motor.frequency.value = 90; motor.connect(motorGain); motor.start(now);
  const harmonic = context.createOscillator(); harmonic.type = 'sine'; harmonic.frequency.value = 181; harmonic.connect(harmonicGain); harmonic.start(now);
  // Roulement et air : bruit filtré, de plus en plus présent avec la vitesse.
  const noise = context.createBufferSource(); noise.buffer = noiseBuffer(context); noise.loop = true;
  const roadFilter = context.createBiquadFilter(); roadFilter.type = 'lowpass'; roadFilter.frequency.value = 300; roadFilter.Q.value = 0.4;
  const roadGain = gain(0, master); noise.connect(roadFilter); roadFilter.connect(roadGain);
  // Freins mécaniques : même bruit, filtré plus haut.
  const brakeFilter = context.createBiquadFilter(); brakeFilter.type = 'bandpass'; brakeFilter.frequency.value = 2400; brakeFilter.Q.value = 0.8;
  const brakeGain = gain(0, master); noise.connect(brakeFilter); brakeFilter.connect(brakeGain);
  noise.start(now);
  // Recharge : ronronnement grave du chargeur, avec une très lente respiration.
  const chargeGain = gain(0, master);
  const hum = context.createOscillator(); hum.type = 'sine'; hum.frequency.value = 100; hum.connect(chargeGain); hum.start(now);
  const humHigh = context.createOscillator(); humHigh.type = 'sine'; humHigh.frequency.value = 200;
  const humHighGain = gain(0.35, chargeGain); humHigh.connect(humHighGain); humHigh.start(now);
  return { context, master, limiter, filter, motor, harmonic, motorGain, harmonicGain, roadFilter, roadGain, brakeGain, chargeGain };
}

/** Applique des cibles au graphe, avec un lissage qui évite tout claquement. */
export function applySoundTargets(graph, targets, smoothing = 0.09) {
  const at = graph.context.currentTime;
  // On repart de la valeur courante : les consignes précédentes ne s’accumulent pas.
  const set = (param, value) => { param.cancelScheduledValues(at); param.setTargetAtTime(value, at, smoothing); };
  set(graph.motor.frequency, targets.motorHz); set(graph.harmonic.frequency, targets.motorHz * 2.01);
  set(graph.motorGain.gain, targets.motorGain); set(graph.harmonicGain.gain, targets.harmonicGain);
  set(graph.filter.frequency, targets.filterHz);
  set(graph.roadGain.gain, targets.roadGain); set(graph.roadFilter.frequency, targets.roadHz);
  set(graph.chargeGain.gain, targets.chargeGain); set(graph.brakeGain.gain, targets.brakeGain);
}

// Sons brefs : toujours une attaque et une extinction progressives.
function tone(graph, { frequency, to = frequency, duration = 0.12, level = 0.06, type = 'sine', delay = 0 }) {
  const { context, master } = graph, start = context.currentTime + delay;
  const oscillator = context.createOscillator(), envelope = context.createGain();
  oscillator.type = type; oscillator.frequency.setValueAtTime(frequency, start); oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + duration);
  envelope.gain.setValueAtTime(0.0001, start); envelope.gain.exponentialRampToValueAtTime(level, start + 0.012); envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope); envelope.connect(master); oscillator.start(start); oscillator.stop(start + duration + 0.03);
}
function burst(graph, { frequency = 1800, duration = 0.05, level = 0.09, delay = 0 }) {
  const { context, master } = graph, start = context.currentTime + delay;
  const source = context.createBufferSource(); source.buffer = noiseBuffer(context, 0.2);
  const filter = context.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = frequency; filter.Q.value = 1.4;
  const envelope = context.createGain(); envelope.gain.setValueAtTime(level, start); envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filter); filter.connect(envelope); envelope.connect(master); source.start(start); source.stop(start + duration + 0.03);
}
export const SOUND_CUES = Object.freeze({
  // Contacteurs haute tension : le « clac » qu’on entend en branchant ou en démarrant une vraie voiture électrique.
  contactor: graph => { burst(graph, { frequency: 1700, duration: 0.045, level: 0.1 }); tone(graph, { frequency: 120, to: 60, duration: 0.09, level: 0.07 }); burst(graph, { frequency: 2100, duration: 0.04, level: 0.07, delay: 0.11 }); },
  tick: graph => tone(graph, { frequency: 880, to: 700, duration: 0.05, level: 0.03 }),
  step: graph => tone(graph, { frequency: 520, to: 620, duration: 0.07, level: 0.03 }),
  summit: graph => { tone(graph, { frequency: 659, duration: 0.22, level: 0.05 }); tone(graph, { frequency: 988, duration: 0.3, level: 0.045, delay: 0.14 }); },
  success: graph => [523, 659, 784, 1047].forEach((frequency, index) => tone(graph, { frequency, duration: 0.34, level: 0.05, delay: index * 0.13 })),
  star: graph => tone(graph, { frequency: 1319, to: 1568, duration: 0.18, level: 0.04 }),
});

export function createSound({ storageKey = 'oso-sound' } = {}) {
  let graph = null, enabled = false, lastUpdate = -1;
  try { enabled = localStorage.getItem(storageKey) === '1'; } catch { /* stockage indisponible */ }
  const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
  const supported = Boolean(Context);
  function ensure() {
    if (graph || !supported) return Boolean(graph);
    try { graph = buildSoundGraph(new Context()); } catch { graph = null; }
    return Boolean(graph);
  }
  function level(on) { if (graph) graph.master.gain.setTargetAtTime(on ? SOUND_LIMITS.master : 0, graph.context.currentTime, 0.12); }
  // Un choix mémorisé ne peut s’entendre qu’après un premier geste : on l’attend sans rien imposer.
  function unlock() {
    if (!enabled) return;
    if (ensure()) { graph.context.resume?.(); level(true); }
  }
  if (supported) {
    for (const type of ['pointerdown', 'keydown']) globalThis.addEventListener?.(type, unlock, { passive: true });
    globalThis.document?.addEventListener('visibilitychange', () => { if (graph) level(enabled && !document.hidden); });
  }
  return {
    supported,
    get enabled() { return enabled; },
    /** À appeler depuis un geste de l’utilisateur (clic, touche). */
    setEnabled(on) {
      enabled = Boolean(on) && supported;
      try { localStorage.setItem(storageKey, enabled ? '1' : '0'); } catch { /* sans conséquence */ }
      if (enabled) { if (ensure()) { graph.context.resume?.(); level(true); SOUND_CUES.tick(graph); } } else level(false);
      return enabled;
    },
    /** À chaque image : l’état de la voiture pilote le moteur, le roulement et la recharge. */
    update(frame) {
      if (!enabled || !graph || graph.context.state !== 'running') return;
      // Une vingtaine de mises à jour par seconde suffit : le lissage fait le reste.
      const now = graph.context.currentTime;
      if (now - lastUpdate < 0.05) return;
      lastUpdate = now; applySoundTargets(graph, soundTargets(frame));
    },
    cue(name) { if (enabled && graph && graph.context.state === 'running' && SOUND_CUES[name]) SOUND_CUES[name](graph); },
  };
}
