// 2026-09-30 ≈19:15 (Europe/Zurich) — Codex — OpenAI.
// Découverte progressive, chargeur ouvert et vue Courant accessible en recharge.
// 2026-12-01 ≈21:45 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
// Mission « Le col de l’Ohm », bilan d’énergie en direct, clavier, son, langues et liens directs.
// 2026-12-02 ≈07:20 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
// Trois destinations (Énergie, Anatomie, Défi), scène plein cadre, éclaté complet légendé, fiches en une étape.
import { TECHNICAL_PARTS, LESSONS as LESSONS_FR } from './data/technical-lessons.js?v=20260930-6';
import { createVehicleState, advanceVehicle, getEnergyTransfer, launchVehicle, CONFIG } from './simulation/vehicle.js?v=20261202-1';
import { createDirector, STORY_STEPS } from './story.js?v=20260930-4';
import { createRoute, createTripState, advanceTrip, routeAt, summarizeLedger } from './simulation/route.js';
import { missionResult, betterResult, stepPedal, formatDuration } from './mission.js';
import { createMissionUI } from './mission-ui.js';
import { t, lang, fixed, formatNumber, applyDocument, setLanguage } from './i18n/index.js';
import { localizeModes, localizeParts, localizeLessons, localizeQuestions, storyCopy, pieceLabel } from './i18n/content.js';
import { createSound } from './audio/sound.js';
import { createCallouts } from './callouts.js?v=20261201-3';
import { BODY_GROUPS } from './visuals/exploded-body.js?v=20261201-2';

const $ = id => document.getElementById(id);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).get('motion') === 'reduce';
const state = { mode: 'charge', connected: false, throttle: 0, regen: 0.65, running: !reducedMotion, xray: false, explosion: 0, labels: false, piece: null, part: null, inside: false, screen: 'lab', discovered: new Set(), quizIndex: 0, quizScore: 0, answered: false, lesson: 0, opening: 1, demo: true, current: false, currentAuto: false, story: false, mission: false, missionPhase: null,
  // Accueil : la voiture seule, sous la lumière du studio. Anatomie : dernière position du curseur (la première visite démonte la carrosserie).
  home: true, anatomyExplosion: .5 };
let vehicle = createVehicleState(), stage = null, time = 0, angle = 0, previous = null, lastUI = 0, demoAngle = 0;
let renderedRoute = null;
let storyMotorFocus = null;
applyDocument();
const sound = createSound();
const route = createRoute();
const missionUI = createMissionUI(route);
let missionOutcome = null, summitAnnounced = false;
const BEST_KEY = 'oso-col-best';
function readBest() { try { return JSON.parse(localStorage.getItem(BEST_KEY)); } catch { return null; } }
function writeBest(best) { try { localStorage.setItem(BEST_KEY, JSON.stringify(best)); } catch { /* stockage indisponible : sans conséquence */ } }
const modeCopy = localizeModes({
  charge: { kicker: '01 / STOCKER L’ÉNERGIE', title: 'Un câble.<br><em>Tout commence.</em>', copy: 'Branche la voiture. L’électricité arrive par la prise et la batterie garde cette énergie pour plus tard. Les roues restent à l’arrêt.', action: 'Découvrir la batterie', part: 'battery', route: ['Prise · AC', 'Chargeur', 'Batterie · DC'] },
  drive: { kicker: '02 / CRÉER LE MOUVEMENT', title: 'De l’énergie.<br><em>Au mouvement.</em>', copy: 'Appuie sur l’accélérateur. La batterie alimente le moteur, qui transforme l’électricité en rotation. Les engrenages entraînent les roues.', action: 'Entrer dans le moteur', part: 'motor', route: ['Batterie', 'Onduleur', 'Moteur', 'Roues'] },
  regen: { kicker: '03 / RÉCUPÉRER AU FREINAGE', title: 'Ralentir.<br><em>Et récupérer.</em>', copy: 'Les roues entraînent maintenant le moteur. Il devient générateur et renvoie une partie de l’énergie du mouvement vers la batterie.', action: 'Comprendre ce retour', part: 'motor', route: ['Roues', 'Moteur', 'Onduleur', 'Batterie'] },
});
let PARTS = {
  chargePort: { name: 'La prise de charge', label: 'Prise', simple: 'C’est la porte d’entrée de l’électricité. Un câble la relie à une source extérieure pour recharger la batterie.', diagram: ['Électricité', 'Conversion', 'Batterie'], technical: '<p><strong>Recharge AC.</strong> Le réseau fournit du courant alternatif. Le chargeur embarqué le convertit en courant continu pour la batterie.</p><p><strong>Recharge DC.</strong> Lors d’une recharge rapide, cette conversion a lieu dans la borne.</p><p class="tech-note">La recharge AC représentée passe par le chargeur embarqué ; la recharge rapide DC utilise une conversion dans la borne.</p>' },
  battery: { name: 'La batterie', label: 'Batterie', simple: 'La réserve d’énergie de la voiture. Elle se recharge, puis alimente le moteur quand tu roules.', diagram: ['Recharger', 'Stocker', 'Alimenter'], technical: '<p><strong>Des cellules, puis un pack.</strong> L’énergie est stockée sous forme chimique dans des cellules. Leurs associations permettent d’obtenir la tension et la capacité nécessaires.</p><p><strong>Le BMS veille.</strong> L’électronique surveille notamment tension, température et niveau de charge. Le système thermique maintient une plage de fonctionnement adaptée.</p><p class="tech-note">Batterie de 60 kWh et recharge de 11 kW : paramètres illustratifs. La scène de recharge est accélérée 120 fois. En vue ouverte, les cellules sont agrandies pour être lisibles ; leur forme et leur nombre sont schématiques.</p>' },
  inverter: { name: 'L’onduleur', label: 'Onduleur', simple: 'Le chef d’orchestre du moteur. Il transforme et dose le courant fourni par la batterie pour commander la rotation.', diagram: ['Courant continu', 'Onduleur', 'Courants alternatifs'], technical: '<p><strong>Du continu à l’alternatif.</strong> Des composants de puissance commutent rapidement pour piloter les courants dans les bobines du moteur.</p><p><strong>Un champ qui tourne.</strong> Les courants décalés dans les bobines créent un champ magnétique tournant. Leur pilotage permet de contrôler le couple.</p><p><strong>Au freinage.</strong> La conversion permet le retour de l’énergie électrique produite par le moteur vers la batterie.</p>' },
  motor: { name: 'Le moteur électrique', label: 'Moteur', simple: 'Des bobines créent un champ magnétique tournant. Il entraîne le rotor au centre : l’électricité devient une rotation.', diagram: ['Bobines fixes', 'Champ tournant', 'Rotor mobile'], technical: '<p><strong>Stator et rotor.</strong> Le stator reste fixe. Les champs magnétiques du stator et du rotor interagissent pour produire un effort de rotation : le couple.</p><p><strong>Regarde le centre.</strong> Dans cette maquette, le rotor comporte des aimants permanents. D’autres moteurs électriques utilisent une architecture différente.</p><p><strong>Un fonctionnement réversible.</strong> Quand les roues entraînent le moteur, il peut convertir une partie du mouvement en électricité.</p><p class="tech-note">Flèches et lueurs : représentation pédagogique du champ. Rotations ralenties environ 30 fois pour observer le mécanisme. En vue éclatée, le rotor est décalé hors du stator uniquement pour l’observation.</p>' },
  reduction: { name: 'Les engrenages', label: 'Transmission', simple: 'Le moteur tourne vite. Les engrenages réduisent cette vitesse et augmentent l’effort de rotation transmis aux roues.', diagram: ['Moteur rapide', 'Réduction', 'Roues motrices'], technical: '<p><strong>Vitesse contre couple.</strong> Le réducteur adapte la rotation du moteur aux roues. Dans ce modèle, son rapport est d’environ 10,1 pour 1.</p><p><strong>Et dans un virage ?</strong> Le différentiel permet aux roues gauche et droite de tourner à des vitesses différentes.</p><p class="tech-note">Rapport de réduction pédagogique partagé avec les animations. Les rotations du moteur, des engrenages et des roues restent synchronisées.</p>' },
};
Object.assign(PARTS, TECHNICAL_PARTS);
PARTS.wheel = { name: 'Les roues', label: 'Roues', simple: 'Les pneus transmettent les efforts à la route. Dans cette maquette à propulsion arrière, le moteur entraîne les roues arrière par la transmission.', diagram: ['Moteur', 'Transmission', 'Roues arrière'], technical: '<p><strong>Un repère fixe.</strong> Avant et arrière désignent la position dans la voiture, même lorsque tu tournes la vue. Gauche et droite se lisent depuis le siège du conducteur.</p><p>Le moteur et le réducteur de cette maquette entraînent l’essieu arrière. Les roues avant roulent avec le déplacement du véhicule.</p>' };
PARTS = localizeParts(PARTS);
const LESSONS = localizeLessons(LESSONS_FR);
const aliases = { 'charge-port': 'chargePort', charge: 'chargePort', stator: 'motor', rotor: 'motor', shaft: 'motor', differential: 'reduction', brakes: 'wheel', axle: 'reduction', 'hv-bus': 'hv', subframe: 'reduction' };
const QUESTIONS = localizeQuestions([
  { text: 'Tu branches la voiture. Où va l’énergie ?', options: ['Directement dans les roues', 'Dans la batterie, pour être stockée', 'Dans le moteur pour le faire tourner'], correct: 1, explanation: 'La batterie stocke l’énergie reçue. Le moteur et les roues restent immobiles pendant la recharge.' },
  { text: 'Qu’est-ce qui fait tourner le moteur ?', options: ['La chaleur de la batterie', 'La pression de l’électricité', 'L’interaction de champs magnétiques'], correct: 2, explanation: 'Les courants dans les bobines créent un champ magnétique tournant. Son interaction avec le rotor produit la rotation.' },
  { text: 'Au freinage, d’où vient l’énergie récupérée ?', options: ['Du mouvement que la voiture avait déjà', 'D’une nouvelle énergie créée par le moteur', 'Du câble de recharge'], correct: 0, explanation: 'Le moteur devenu générateur récupère une partie de l’énergie du mouvement. La voiture ralentit ; aucune énergie nouvelle n’est créée.' },
]);
function announce(text) { $('announcement').textContent = text; }
function setStory() {
  const copy = modeCopy[state.mode], parts = state.screen === 'parts';
  $('story-title').innerHTML = state.home ? t('home.title') : parts ? t('parts.title') : copy.title;
  $('story-copy').textContent = state.home ? t('home.copy') : parts ? t('parts.copy') : copy.copy;
  $('story-action').textContent = state.home ? t('home.action') : copy.action;
}
function renderRoute() {
  const mode = getEnergyTransfer(vehicle, state).route;
  if (renderedRoute === mode) return;
  renderedRoute = mode;
  $('energy-route').replaceChildren(...modeCopy[mode].route.flatMap((name, index) => {
    const text = document.createElement('span'); text.textContent = name; text.className = 'active';
    if (!index) return [text]; const arrow = document.createElement('i'); arrow.textContent = '→'; arrow.setAttribute('aria-hidden', 'true'); return [arrow, text];
  }));
  $('energy-route').setAttribute('aria-label', t('route.aria', { path: modeCopy[mode].route.join(t('route.then')) }));
}
function closeViewMenu() { if ($('view-menu')) $('view-menu').open = false; }
// Disposition compacte (téléphone, tablette tenue debout) : même condition que dans les feuilles de style.
const compactQuery = matchMedia('(max-width: 760px), (max-width: 1100px) and (orientation: portrait)');
const isCompact = () => compactQuery.matches;
// Téléphone tenu couché : très peu de hauteur, la légende de l’éclaté se réduit à ses numéros.
const shortQuery = matchMedia('(max-height: 520px) and (orientation: landscape) and (min-width: 761px)');
const isShort = () => shortQuery.matches;
const PART_ORDER = ['chargePort', 'charger', 'battery', 'bms', 'hv', 'inverter', 'motor', 'reduction', 'wheel'];
const INSIDE_PARTS = ['battery', 'bms', 'motor', 'reduction', 'inverter', 'charger', 'hv', 'wheel'];
const themeColor = document.querySelector('meta[name="theme-color"]');
function syncTheme() {
  const app = $('app');
  const dark = state.story || state.mission || app.classList.contains('current-mode') || app.classList.contains('has-study');
  if (app.dataset.theme !== (dark ? 'dark' : 'light')) { app.dataset.theme = dark ? 'dark' : 'light'; themeColor?.setAttribute('content', dark ? '#0b141c' : '#f1f3f4'); }
}
function syncButtons() {
  const screen = state.home ? 'home' : state.screen;
  $('app').dataset.mode = state.mode; $('app').dataset.screen = screen;
  document.querySelectorAll('[data-mode]').forEach(button => { if (button.tagName !== 'BUTTON') return; const active = button.dataset.mode === state.mode; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
  document.querySelectorAll('[data-screen]').forEach(button => { if (button.tagName !== 'BUTTON') return; const active = button.dataset.screen === screen; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
  $('console').querySelector('.scenario-tabs').style.setProperty('--index', ['charge', 'drive', 'regen'].indexOf(state.mode));
  ['charge', 'drive', 'regen'].forEach(mode => { $(`${mode}-interaction`).hidden = mode !== state.mode; });
  $('plug-label').textContent = t(state.connected ? 'plug.off' : 'plug.on');
  $('plug-toggle').classList.toggle('connected', state.connected); $('plug-toggle').setAttribute('aria-pressed', String(state.connected));
  $('pause-toggle').setAttribute('aria-pressed', String(!state.running));
  $('study-pause').textContent = t(state.running ? 'study.freeze' : 'study.resume'); $('study-pause').setAttribute('aria-pressed', String(!state.running));
  $('pause-toggle').setAttribute('aria-label', t(state.running ? 'pause.on' : 'pause.off'));
  $('parts-list').hidden = screen !== 'parts'; $('challenge').hidden = screen !== 'challenge';
  $('story-action').hidden = screen === 'parts' || screen === 'challenge'; $('story-play').hidden = screen !== 'home';
  $('discovery-progress').hidden = screen !== 'lab';
  // Note d’honnêteté, toujours visible : simulation, recharge accélérée ou positions de l’éclaté.
  $('simulation-note').textContent = t(screen === 'parts' && state.explosion > .02 && !state.part ? 'assembly.illustrative' : state.mode === 'charge' && state.connected ? 'note.charging' : 'note.simulation');
  $('app').classList.toggle('is-exploded', state.explosion > .1);
  $('explode').value = Math.round(state.explosion * 100);
  $('explode-value').value = percent(Math.round(state.explosion * 100));
  const currentVisible = state.current && !state.part && !state.home && state.explosion < .5 && state.screen !== 'challenge';
  $('app').classList.toggle('current-mode', currentVisible); $('current-legend').hidden = !currentVisible;
  [['assemble-car', 0], ['explode-car', .5], ['inventory-car', 1]].forEach(([id, value]) => $(id).setAttribute('aria-pressed', String(Math.abs(state.explosion - value) < .02)));
  syncTheme(); queueInsets();
}
function setExplosion(amount, { glide = false } = {}) {
  closeViewMenu();
  state.explosion = Math.max(0, Math.min(1, amount)); state.xray = false;
  if (state.screen === 'parts' && !state.home && !state.story && !state.mission) state.anatomyExplosion = state.explosion;
  closePart(); stage?.setExplosion(state.explosion, { glide }); syncButtons();
}
function closePart(restoreFocus = false) {
  const wasOpen = Boolean(state.part), closed = state.part;
  state.part = null; state.inside = false; state.piece = null;
  $('detail-sheet').hidden = true; $('study-panel').hidden = true; $('internal-labels').hidden = true; $('app').classList.remove('has-detail', 'has-study', 'motor-lab'); $('app').dataset.study = '';
  stage?.setBackdrop(state.story || state.mission);
  stage?.setView({ component: null, opened: false, xray: state.xray });
  // Anatomie : la fiche refermée, l’éclaté reprend où le curseur l’avait laissé.
  if (wasOpen && state.screen === 'parts' && !state.home && !state.story && !state.mission) { state.explosion = state.anatomyExplosion; stage?.setExplosion(state.explosion); }
  syncButtons();
  if (restoreFocus) {
    // Le focus revient là où la pièce a été choisie : sa pastille (téléphone), son repère sur l’éclaté, sinon le curseur.
    const chip = document.querySelector(`#parts-list button[data-part="${closed}"]`), mark = document.querySelector(`.callout-part[data-id="${closed}"]`);
    (chip?.offsetParent ? chip : mark && state.explosion > .2 ? mark : $('explode')).focus({ preventScroll: true });
  }
}
function selectPart(rawKey, detail = null) {
  closeViewMenu();
  const key = aliases[rawKey] || rawKey; if (!PARTS[key]) return;
  // Une fiche s’ouvre toujours dans l’Anatomie, d’où que l’on vienne.
  if (state.home || state.screen !== 'parts') {
    state.home = false; state.screen = 'parts';
    setCurrent(false); stage?.setAnatomy(true);
    state.explosion = state.anatomyExplosion; stage?.setExplosion(state.explosion); setStory();
  }
  // Une seule étape : la pièce s’isole et s’ouvre aussitôt (la prise, elle, se regarde sur la voiture).
  state.part = key; state.inside = INSIDE_PARTS.includes(key); state.piece = detail?.id || null;
  state.lesson = 0; state.opening = 1;
  $('study-panel').hidden = true; $('study-open').value = 100; $('study-open-value').value = percent(100);
  const part = PARTS[key], place = PART_ORDER.indexOf(key);
  $('detail-title').textContent = detail?.label ? pieceLabel(detail.label) : part.name; $('detail-simple').textContent = part.simple;
  $('detail-kicker').textContent = place < 0 ? '' : t('detail.place', { index: place + 1, total: PART_ORDER.length });
  $('technical-copy').innerHTML = part.technical; $('technical-copy').hidden = true;
  $('technical-toggle').setAttribute('aria-expanded', 'false');
  $('inside-toggle').hidden = true;
  $('component-diagram').replaceChildren(...part.diagram.flatMap((text, i) => { const span = document.createElement('span'); span.textContent = text; if (!i) return [span]; const arrow = document.createElement('i'); arrow.setAttribute('aria-hidden', 'true'); return [arrow, span]; }));
  $('detail-sheet').hidden = false; $('detail-sheet').querySelector('.sheet-body').scrollTop = 0; $('app').classList.add('has-detail');
  renderStudy();
  stage?.setView({ component: key, opened: state.inside, xray: true, piece: state.piece });
  document.querySelectorAll('#parts-list button').forEach(button => button.classList.toggle('active', button.dataset.part === key));
  syncButtons();
  $('detail-close').focus({ preventScroll: true }); announce(`${part.name}. ${part.simple}`);
}
function stepPart(direction) {
  const place = PART_ORDER.indexOf(state.part);
  selectPart(PART_ORDER[((place < 0 ? 0 : place + direction) + PART_ORDER.length) % PART_ORDER.length]);
}
function setMode(mode) {
  if (!modeCopy[mode]) return;
  closeViewMenu();
  const keepStudy = state.inside && Boolean(LESSONS[state.part]);
  if (mode !== state.mode) vehicle = { ...vehicle, powerKW: 0, charging: false, recovering: false };
  state.mode = mode; if (mode !== 'charge') state.connected = false;
  if (mode === 'charge') vehicle = { ...vehicle, speed: 0, powerKW: 0, rotating: false, charging: false, recovering: false };
  if (state.screen === 'challenge') state.screen = 'lab';
  state.xray = false;
  state.explosion = mode === 'charge' ? 0 : .45; stage?.setExplosion(state.explosion);
  if (!keepStudy) closePart();
  else stage?.setView({ component: state.part, opened: true, xray: true, frame: false });
  setStory(); renderRoute(); syncButtons();
  announce(modeCopy[mode].copy);
}
function setScreen(screen) {
  closeViewMenu();
  state.home = false; state.screen = screen; state.xray = false; closePart();
  if (screen === 'lab') {
    // Énergie : studio de nuit, carrosserie en hologramme, trajet lumineux.
    stage?.setAnatomy(false);
    state.explosion = state.mode === 'charge' ? 0 : .45; stage?.setExplosion(state.explosion);
    setCurrent(true);
  } else if (screen === 'parts') {
    // Anatomie : studio de jour, la voiture se démonte pour de bon.
    setCurrent(false); stage?.setAnatomy(true);
    state.explosion = state.anatomyExplosion; stage?.setExplosion(state.explosion, { glide: true });
  } else {
    setCurrent(false); stage?.setAnatomy(false);
    state.explosion = 0; stage?.setExplosion(0); showChallengeMenu();
  }
  setStory(); syncButtons();
}
/** Accueil : la voiture entière, à l’arrêt, sous la lumière du studio. */
function goHome({ announceIt = false } = {}) {
  closeViewMenu();
  state.home = true; state.screen = 'lab'; state.labels = false; state.xray = false;
  state.throttle = 0; $('pedal').value = 0; $('pedal-value').value = percent(0);
  setMode('charge'); state.connected = false;
  setCurrent(false); stage?.setAnatomy(false);
  state.explosion = 0; stage?.setExplosion(0);
  setStory(); syncButtons();
  if (announceIt) announce(t('home.copy'));
}
function showChallengeMenu() {
  $('challenge-menu').hidden = false; $('challenge-quiz').hidden = true;
  missionUI.showBest(readBest());
}
function startQuiz() {
  $('challenge-menu').hidden = true; $('challenge-quiz').hidden = false;
  state.quizIndex = 0; state.quizScore = 0; state.answered = false; renderQuestion();
  $('challenge-back').focus({ preventScroll: true });
}
function setCurrent(on) {
  state.current = Boolean(on);
  stage?.setCurrent(state.current); syncButtons();
}
// Puissance du bandeau : complétée par des espaces de la largeur d’un chiffre, pour que le bandeau ne change pas de
// largeur à chaque kilowatt (7 → 27 → 116 kW) pendant que le visiteur règle l’allure.
const steadyKW = value => { const text = formatKW(value); return '\u2007'.repeat(Math.max(0, 3 - text.replace(/\D/g, '').length)) + text; };
const CURRENT_STATUS = {
  charge: flow => !state.connected ? [t('status.unplugged'), t('status.unplugged.copy')] : vehicle.soc >= 1 ? [t('status.full'), t('status.full.copy')] : !flow.charging ? [t('status.ready.charge'), t('status.ready.charge.copy')] : [t('status.in', { power: steadyKW(flow.powerKW) }), t('status.in.copy')],
  drive: flow => flow.recovering ? [t('status.produced', { power: steadyKW(-flow.powerKW) }), t('status.lift.copy')] : flow.tractionActive ? [t('status.out', { power: steadyKW(flow.powerKW) }), t('status.out.copy')] : vehicle.speed > 0.01 ? [t(vehicle.soc >= 1 ? 'status.full' : 'status.coast'), t(vehicle.soc >= 1 ? 'status.coast.full.copy' : 'status.coast.copy')] : [t('status.ready'), t('status.ready.copy')],
  regen: flow => flow.recovering ? [t('status.produced', { power: steadyKW(-flow.powerKW) }), t('status.regen.copy')] : vehicle.speed > 0.01 ? [t('status.noregen'), t(vehicle.soc >= 1 ? 'status.noregen.full.copy' : 'status.noregen.copy')] : [t('status.stopped'), t('status.stopped.copy')],
};
// ---- Histoire : scénario guidé (voir js/story.js) ----
function applyStoryStep(step, index, info = {}) {
  // Les gros plans du récit utilisent les mêmes organes que l’exploration libre.
  stage?.setView({ component: null, opened: false, xray: false, frame: false });
  if (step.mode !== state.mode) setMode(step.mode);
  // Saut de chapitre : la voiture démarre à l’allure du chapitre pour que la scène ait un sens tout de suite.
  if (info.jumped) vehicle = { ...vehicle, powerKW: 0, speed: (step.startSpeedKmh ?? 0) / 3.6, rotating: (step.startSpeedKmh ?? 0) > 0, recovering: false };
  const wantExplosion = step.explosion ?? 0;
  if (Math.abs(state.explosion - wantExplosion) > .01) setExplosion(wantExplosion);
  state.labels = wantExplosion > .55;
  state.connected = step.connected;
  state.throttle = step.throttle; $('pedal').value = Math.round(step.throttle * 100); $('pedal-value').value = percent(Math.round(step.throttle * 100));
  setCurrent(step.current, true);
  stage?.setCamera(step.camera);
  if (step.focus) {
    stage?.setView({ component: step.focus, opened: true, xray: true });
    stage?.setStudy({ focus: step.studyFocus, progress: step.opening ?? 1 });
  }
  storyMotorFocus = step.focus === 'motor' ? step.studyFocus : null;
  const card = $('story-card'); card.classList.remove('swap'); void card.offsetWidth; card.classList.add('swap');
  const words = storyCopy(step); $('sv-kicker').textContent = words.kicker; $('sv-title').textContent = words.title; $('sv-text').textContent = words.text;
  const next = STORY_STEPS[index + 1];
  document.querySelectorAll('#story-progress i').forEach((segment, i) => {
    segment.classList.toggle('done', i < index); segment.classList.toggle('on', i === index);
    if (i === index) segment.style.setProperty('--dur', `${next ? next.at - step.at : 0}s`);
  });
  $('app').classList.toggle('story-focus', Boolean(step.focus));
  $('app').classList.toggle('story-final', Boolean(step.final));
  $('app').classList.toggle('story-nohud', step.hud === false);
  $('story-end').hidden = !step.final; $('story-skip').hidden = Boolean(step.final);
  frameStory(Boolean(step.focus));
  if (step.final) $('story-explore').focus({ preventScroll: true });
  announce(`${words.title} ${words.text}`);
  syncButtons();
}
/** Histoire : la voiture se cadre entre la barre des chapitres et la légende du bas. */
function frameStory(focus) {
  requestAnimationFrame(() => {
    if (!state.story || !stage) return;
    const progress = layoutBox($('story-progress')), card = layoutBox($('story-card')), hud = isCompact() ? layoutBox($('story-hud')) : null;
    const top = Math.max(progress?.bottom ?? 90, hud?.bottom ?? 0) + 14, bottom = innerHeight - (card?.top ?? innerHeight - 180) + 10;
    const room = Math.max(innerHeight - top - bottom, 120);
    stage.setInsets({ left: 20, right: 20, top: top + Math.min(18, room * .1), bottom: bottom + (focus ? Math.min(18, room * .1) : room * .2) });
  });
}
// Mode clip (?story=clip&from=5&to=8) : interface épurée pour enregistrer l’écran, sur un ou plusieurs chapitres.
const clipParams = new URLSearchParams(location.search);
const clip = clipParams.get('story') === 'clip' ? { from: Number(clipParams.get('from')) || 0, to: clipParams.has('to') ? Number(clipParams.get('to')) : null } : null;
const director = createDirector({ apply: (step, index, info) => {
  // Fin du clip : on n’applique pas le chapitre suivant, la légende s’efface simplement.
  if (clip && clip.to !== null && index >= clip.to && index > clip.from) { director.stop(); $('story-card').classList.add('clip-out'); return; }
  applyStoryStep(step, index, info);
} });
function startStory() {
  if (!stage) return;
  closeViewMenu();
  $('story-overlay').classList.remove('paused'); $('story-card').classList.remove('clip-out');
  $('story-pause').setAttribute('aria-label', t('story.pause')); $('story-pause').setAttribute('aria-pressed', 'false');
  try { sessionStorage.setItem('elan-story-seen', '1'); } catch { /* stockage indisponible : sans conséquence */ }
  closePart(); state.story = true; state.running = true; state.home = false; state.screen = 'lab'; state.labels = false; state.xray = false;
  stage.setAnatomy(false);
  vehicle = createVehicleState(); state.mode = 'drive'; // force la remise à zéro par setMode('charge') à l’étape 1
  $('app').classList.add('story-mode'); $('story-overlay').hidden = false;
  stage.setFraming(1); stage.setBackdrop(true);
  $('app').classList.toggle('clip', Boolean(clip));
  director.start();
  if (clip && clip.from > 0) director.jump(clip.from);
}
function endStory() {
  director.stop(); state.story = false; stage?.setFraming(1); stage?.setBackdrop(false);
  $('app').classList.remove('story-mode', 'story-focus', 'story-final', 'story-nohud', 'clip'); $('story-overlay').hidden = true; $('story-overlay').classList.remove('paused');
  vehicle = createVehicleState();
  goHome(); stage?.reset();
  $('story-action').focus({ preventScroll: true });
}
// ---- Mission « Le col de l’Ohm » : présentation, conduite, résultat (calculs dans js/mission.js) ----
function frameMission() { stage?.setRoad({ mission: true, insets: missionUI.insets() }); }
function openMission() {
  if (state.mission) return;
  if (!stage) { announce(t('loader.error.announce')); return; }
  if (state.story) endStory();
  closeViewMenu(); closePart();
  state.mission = true; state.missionPhase = 'brief'; state.running = true; state.home = false; state.screen = 'lab'; state.labels = false; state.xray = false;
  stage.setAnatomy(false);
  state.connected = false; state.throttle = 0; missionOutcome = null; summitAnnounced = false;
  $('app').classList.add('mission-mode'); $('mission-overlay').hidden = false;
  $('mission-pause').setAttribute('aria-pressed', 'false'); $('mission-pause').setAttribute('aria-label', t('mission.pause.aria'));
  setMode('drive'); setExplosion(0); setCurrent(true);
  vehicle = createTripState(route);
  missionUI.reset(); missionUI.show('brief'); missionUI.update(vehicle, { running: true, pedal: 0 });
  stage.setBackdrop(true); stage.setCamera('road'); stage.setRoad({ mission: true, grade: 0, insets: missionUI.insets() });
  syncButtons();
  $('mission-start').focus({ preventScroll: true });
  announce(`${t('mission.title')} ${t('mission.copy')}`);
}
function beginMission() {
  if (!state.mission) return;
  state.missionPhase = 'drive'; state.running = true; state.throttle = 0; missionOutcome = null; summitAnnounced = false;
  vehicle = createTripState(route);
  missionUI.reset(); missionUI.show('drive'); missionUI.update(vehicle, { running: true, pedal: 0 });
  $('mission-pause').setAttribute('aria-pressed', 'false');
  stage?.setCamera('road'); frameMission(); syncButtons();
  sound.cue('contactor');
  $('mission-pedal').focus({ preventScroll: true });
  announce(t('mission.announce.start'));
}
function finishMission() {
  state.missionPhase = 'result';
  missionOutcome = missionResult(vehicle, route);
  const best = betterResult(missionOutcome, readBest()); writeBest(best); missionUI.showBest(best);
  missionUI.update(vehicle, { running: true, pedal: 0 }); missionUI.showResult(missionOutcome);
  state.throttle = 0; stage?.setRoad({ grade: 0 });
  sound.cue('success');
  announce(t('mission.announce.result', { time: formatDuration(missionOutcome.seconds), share: missionOutcome.sharePercent, stars: missionOutcome.stars }));
}
function endMission(focus = true) {
  if (!state.mission) return;
  state.mission = false; state.missionPhase = null; state.running = !reducedMotion;
  $('app').classList.remove('mission-mode'); delete $('app').dataset.mission; $('mission-overlay').hidden = true;
  stage?.setRoad({ mission: false, grade: 0, insets: null }); stage?.setBackdrop(false);
  vehicle = createVehicleState();
  goHome(); stage?.reset();
  if (focus) $('story-action').focus({ preventScroll: true });
}
function setMissionPedal(pedal) {
  state.throttle = Math.max(0, Math.min(1, pedal)); missionUI.setPedal(state.throttle);
}
function toggleMissionPause() {
  if (state.missionPhase !== 'drive') return;
  state.running = !state.running;
  $('mission-pause').setAttribute('aria-pressed', String(!state.running));
  $('mission-pause').setAttribute('aria-label', t(state.running ? 'mission.pause.aria' : 'mission.resume.aria'));
  syncButtons();
}
async function shareMission() {
  if (!missionOutcome) return;
  const url = new URL(location.href); url.search = ''; url.hash = ''; url.searchParams.set('mission', 'col'); if (lang !== 'fr') url.searchParams.set('lang', lang);
  const payload = { title: t('mission.share.title'), text: missionUI.shareText(missionOutcome), url: url.href };
  const label = $('mission-share').querySelector('[data-i18n]');
  const say = key => { label.textContent = t(key); announce(t(key)); setTimeout(() => { label.textContent = t('mission.share'); }, 2600); };
  // Partage du système s’il existe ; sinon, ou s’il est refusé (page intégrée), copie dans le presse-papiers.
  if (navigator.share) {
    try { await navigator.share(payload); return; }
    catch (error) { if (error?.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(`${payload.text} ${payload.url}`); say('mission.share.copied'); }
  catch { say('mission.share.failed'); }
}
$('story-mission').addEventListener('click', () => { endStory(); openMission(); });
$('challenge-col').addEventListener('click', openMission);
$('challenge-quiz-open').addEventListener('click', startQuiz);
$('challenge-back').addEventListener('click', () => { showChallengeMenu(); $('challenge-quiz-open').focus({ preventScroll: true }); });
$('mission-start').addEventListener('click', beginMission);
$('mission-cancel').addEventListener('click', () => endMission());
$('mission-quit').addEventListener('click', () => endMission());
$('mission-explore').addEventListener('click', () => endMission());
$('mission-replay').addEventListener('click', beginMission);
$('mission-share').addEventListener('click', shareMission);
$('mission-pause').addEventListener('click', toggleMissionPause);
$('mission-pedal').addEventListener('input', event => setMissionPedal(Number(event.target.value) / 100));
$('mission-slower').addEventListener('click', () => { setMissionPedal(stepPedal(state.throttle, -10)); sound.cue('step'); });
$('mission-faster').addEventListener('click', () => { setMissionPedal(stepPedal(state.throttle, 10)); sound.cue('step'); });
addEventListener('resize', () => { if (state.mission) frameMission(); });
$('story-progress').addEventListener('click', event => {
  const button = event.target.closest('button'); if (!button) return;
  director.jump([...$('story-progress').children].indexOf(button));
});
$('story-pause').addEventListener('click', () => {
  state.running = !state.running;
  $('story-pause').setAttribute('aria-pressed', String(!state.running)); $('story-pause').setAttribute('aria-label', t(state.running ? 'story.pause' : 'story.resume'));
  $('story-overlay').classList.toggle('paused', !state.running); syncButtons();
});
function updateStoryHud() {
  const flow = getEnergyTransfer(vehicle, state);
  const watts = t(flow.recovering ? 'mission.hud.power.regen' : flow.charging ? 'hud.power.charge' : flow.tractionActive ? 'mission.hud.power.drive' : 'mission.hud.power');
  $('hud-kw-label').textContent = watts;
  $('hud-kw').textContent = formatNumber(Math.abs(flow.powerKW), { maximumFractionDigits: Math.abs(flow.powerKW) < 20 ? 1 : 0 });
  $('hud-speed').textContent = Math.round(vehicle.speed * 3.6);
  $('hud-soc').textContent = fixed(vehicle.soc * 100, 1);
  $('story-hud').classList.toggle('producing', flow.recovering);
}
$('story-play').addEventListener('click', startStory);
$('story-skip').addEventListener('click', endStory);
$('story-explore').addEventListener('click', endStory);
$('story-replay').addEventListener('click', startStory);
// Bilan d’énergie du laboratoire : ce que le visiteur a dépensé, et ce que ses ralentissements ont rendu.
let ledgerShown = '';
function formatEnergy(kwh) { return kwh < 0.9995 ? `${formatNumber(Math.round(kwh * 1000))} ${t('unit.wh')}` : `${fixed(kwh, 2)} ${t('unit.kwh')}`; }
function renderLedger() {
  // La place du bilan est réservée dès qu’on roule ou qu’on récupère, même à zéro : sinon son apparition décalerait
  // tout le tableau de bord pendant que le visiteur tient le curseur. Sur téléphone, la pastille vide reste masquée (CSS).
  const summary = summarizeLedger(vehicle), visible = !state.mission && !state.story && state.mode !== 'charge', empty = summary.consumedKWh <= 0.0005;
  $('energy-ledger').hidden = !visible; $('energy-ledger').classList.toggle('is-empty', empty); $('app').classList.toggle('has-ledger', visible && !empty);
  if (!visible) return;
  const share = Math.round(summary.returnedShare * 100), text = `${formatEnergy(summary.consumedKWh)}|${formatEnergy(summary.recoveredKWh)}|${share}`;
  if (text === ledgerShown) return; ledgerShown = text;
  $('ledger-consumed').textContent = formatEnergy(summary.consumedKWh); $('ledger-recovered').textContent = formatEnergy(summary.recoveredKWh);
  $('ledger-share').textContent = summary.recoveredKWh > 0 ? t('ledger.share', { share }) : '';
  $('energy-ledger').setAttribute('aria-label', t('ledger.aria', { consumed: fixed(summary.consumedKWh, 2), recovered: fixed(summary.recoveredKWh, 2), share }));
}
function formatKW(value) { return value > 0 && value < .05 ? `< ${fixed(0.1, 1)} kW` : `${formatNumber(Math.max(0, value), { maximumFractionDigits: value < 20 ? 1 : 0 })} kW`; }
function percent(value) { return t('unit.percent', { value }); }
function markDiscovered(mode) {
  if (state.discovered.has(mode)) return;
  state.discovered.add(mode);
  ['charge', 'drive', 'regen'].forEach((key, index) => { document.querySelectorAll('.discovery-track i')[index].classList.toggle('done', state.discovered.has(key)); document.querySelector(`button.scenario[data-mode="${key}"] .scenario-check`).textContent = state.discovered.has(key) ? '✓' : ''; });
  $('discovery-copy').textContent = state.discovered.size === 3 ? t('discovery.done') : t(state.discovered.size > 1 ? 'discovery.many' : 'discovery.one', { count: state.discovered.size });
}
function renderQuestion() {
  const question = QUESTIONS[state.quizIndex]; $('challenge-answers').replaceChildren(); $('challenge-next').hidden = true; $('challenge-feedback').textContent = '';
  if (!question) {
    $('challenge-progress').textContent = t('quiz.done'); $('challenge-title').textContent = state.quizScore === 3 ? t('quiz.perfect') : t('quiz.score', { score: state.quizScore });
    $('challenge-feedback').textContent = t('quiz.summary');
    $('challenge-next').hidden = false; $('challenge-next').textContent = t('quiz.back'); return;
  }
  state.answered = false; $('challenge-progress').textContent = t('quiz.progress', { index: state.quizIndex + 1 }); $('challenge-title').textContent = question.text;
  question.options.forEach((text, index) => { const button = document.createElement('button'); button.textContent = text; button.addEventListener('click', () => {
    if (state.answered) return; state.answered = true;
    if (index === question.correct) state.quizScore++;
    [...$('challenge-answers').children].forEach((item, position) => { item.disabled = true; item.classList.toggle('correct', position === question.correct); item.classList.toggle('wrong', position === index && index !== question.correct); });
    $('challenge-feedback').textContent = `${t(index === question.correct ? 'quiz.right' : 'quiz.wrong')}${question.explanation}`;
    $('challenge-next').hidden = false; $('challenge-next').textContent = t(state.quizIndex === 2 ? 'quiz.result' : 'quiz.next'); $('challenge-next').focus();
  }); $('challenge-answers').append(button); });
}
PART_ORDER.forEach((key, index) => {
  const part = PARTS[key], button = document.createElement('button'), number = document.createElement('b'), name = document.createElement('bdi');
  button.dataset.part = key; number.textContent = index + 1; name.textContent = part.label; button.append(number, name);
  button.addEventListener('click', () => selectPart(key));
  button.addEventListener('pointerenter', () => callouts.setHot(key)); button.addEventListener('pointerleave', () => callouts.setHot(null));
  button.addEventListener('focus', () => callouts.setHot(key)); button.addEventListener('blur', () => callouts.setHot(null));
  $('parts-list').append(button);
});
const callouts = createCallouts({ layer: $('callouts'), path: $('callout-path'), onSelect: selectPart, onHover: group => stage?.highlightLayer(group) });
callouts.setItems([
  ...PART_ORDER.map((id, index) => ({ id, kind: 'part', number: index + 1, label: PARTS[id].label })),
  ...BODY_GROUPS.map(id => ({ id, kind: 'layer', label: t(`callout.${id}`) })),
  ...['cells', 'cooling', 'stator', 'rotor'].map(id => ({ id, kind: 'detail', label: t(`callout.${id}`) })),
]);
/** Récupérer demande de l’élan : à faible allure, la voiture est mise en vitesse (énergie prélevée dans la batterie). */
function launchForRegen({ always = false } = {}) {
  if (!always && vehicle.speed * 3.6 >= CONFIG.launchBelowKmh) return;
  vehicle = launchVehicle(vehicle);
  if (vehicle.speed > 1) announce(t('regen.launched', { speed: Math.round(vehicle.speed * 3.6) }));
}
document.querySelectorAll('.scenario').forEach(button => button.addEventListener('click', () => {
  // Dans l’étude des liaisons haute tension, ces commandes pilotent la démonstration : on reste dans la fiche.
  if (state.home || (state.screen !== 'lab' && $('app').dataset.study !== 'hv')) setScreen('lab');
  setMode(button.dataset.mode); setCurrent(true);
  if (button.dataset.mode === 'regen') launchForRegen();
}));
document.querySelectorAll('.nav-item').forEach(button => button.addEventListener('click', () => { if (state.home || state.screen !== button.dataset.screen || state.part) setScreen(button.dataset.screen); }));
$('home').addEventListener('click', event => { event.preventDefault(); if (state.mission) { endMission(); return; } if (state.story) { endStory(); return; } goHome({ announceIt: true }); });
$('story-action').addEventListener('click', () => {
  if (state.home) { setScreen('lab'); announce(t('home.revealed')); }
  else selectPart(modeCopy[state.mode].part);
});
$('plug-toggle').addEventListener('click', () => {
  state.connected = !state.connected; state.xray = state.connected;
  state.explosion = state.explosion > .55 ? state.explosion : 0;
  stage?.setExplosion(state.explosion); stage?.setView({ xray: state.xray, frame: false });
  sound.cue('contactor');
  setStory(); syncButtons();
  announce(t(state.connected ? state.running ? 'plug.announce.on' : 'plug.announce.paused' : 'plug.announce.off'));
});
$('pedal').addEventListener('input', event => { state.throttle = Number(event.target.value) / 100; $('pedal-value').value = percent(event.target.value); });
$('regen').addEventListener('input', event => { state.regen = Number(event.target.value) / 100; $('regen-value').value = percent(event.target.value); });
$('drive-again').addEventListener('click', () => { launchForRegen({ always: true }); sound.cue('step'); $('regen').focus({ preventScroll: true }); });
$('pause-toggle').addEventListener('click', () => { state.running = !state.running; syncButtons(); announce(t(state.running ? 'pause.announce.off' : 'pause.announce.on')); });
$('reset-view').addEventListener('click', () => { closePart(); stage?.reset(); });
$('detail-close').addEventListener('click', () => closePart(true));
$('detail-previous').addEventListener('click', () => { stepPart(-1); $('detail-previous').focus({ preventScroll: true }); });
$('detail-next').addEventListener('click', () => { stepPart(1); $('detail-next').focus({ preventScroll: true }); });
document.querySelectorAll('[data-paint]').forEach(button => button.addEventListener('click', () => {
  stage?.setPaint(Number.parseInt(button.dataset.paint, 16));
  document.querySelectorAll('[data-paint]').forEach(swatch => swatch.setAttribute('aria-pressed', String(swatch === button)));
  announce(button.getAttribute('aria-label'));
}));
function insideButton(key) {
  return t(['wheel', 'bms', 'battery', 'motor', 'reduction', 'inverter', 'charger', 'hv'].includes(key) ? `inside.${key}` : 'inside.default');
}
function renderStudy() {
  const lessons = LESSONS[state.part];
  $('study-panel').hidden = !(state.inside && lessons);
  $('app').classList.toggle('has-study', Boolean(state.inside && lessons)); $('app').dataset.study = state.inside && lessons ? state.part : '';
  $('app').classList.toggle('motor-lab', state.inside && state.part === 'motor');
  stage?.setBackdrop(state.story || state.mission || Boolean(state.inside && lessons));
  syncTheme(); queueInsets();
  if (state.part === 'motor') $('detail-title').textContent = state.inside ? t('study.motor') : PARTS.motor.name;
  const expanded = !$('technical-copy').hidden;
  $('technical-toggle').textContent = t(state.inside ? expanded ? 'detail.details.less' : 'detail.details.more' : expanded ? 'detail.less' : 'detail.more');
  $('technical-toggle').setAttribute('aria-label', t(expanded ? 'detail.less.aria' : 'detail.more.aria'));
  $('motor-demo').hidden = state.part !== 'motor'; $('study-pause').hidden = ['motor', 'bms'].includes(state.part);
  $('motor-demo').setAttribute('aria-pressed', String(state.demo && state.running));
  $('motor-demo').textContent = t(state.demo && state.running ? 'study.demo.stop' : 'study.demo.play');
  if (!lessons) return;
  const lesson = lessons[state.lesson] || lessons[0];
  const caption = $('motor-stage-caption');
  if (caption && state.part === 'motor') {
    caption.textContent = ['stator', 'field', 'rotor', 'generator'].includes(lesson.id) ? t(`motor.caption.${lesson.id}`) : '';
    $('app').dataset.motorFocus = lesson.id;
  }
  $('study-steps').replaceChildren(...lessons.map((item, i) => {
    const button = document.createElement('button'), number = document.createElement('b'), title = document.createElement('bdi');
    number.textContent = i + 1; title.textContent = item.title; button.append(number, title); button.setAttribute('aria-pressed', String(i === state.lesson));
    button.addEventListener('click', () => { state.lesson = i; renderStudy(); $('study-steps').children[i].focus({ preventScroll: true }); announce(item.text); }); return button;
  }));
  $('study-copy').textContent = lesson.text;
  $('study-open').closest('label').hidden = ['hv', 'bms'].includes(state.part);
  $('study-note').textContent = t(['motor', 'hv', 'bms'].includes(state.part) ? `study.note.${state.part}` : 'study.note.default');
  $('internal-labels').replaceChildren(...lesson.labels.map(([anchor, title, copy]) => {
    const label = document.createElement('span'); label.className = 'internal-label'; label.dataset.anchor = anchor;
    const strong = document.createElement('b'); strong.textContent = title; const small = document.createElement('small'); small.textContent = copy; label.append(strong, small); return label;
  }));
  stage?.setStudy({ focus: lesson.id, progress: state.opening });
}
$('inside-toggle').addEventListener('click', () => {
  state.inside = !state.inside;
  $('inside-toggle').setAttribute('aria-pressed', String(state.inside));
  $('inside-toggle').textContent = state.inside ? t('inside.back') : insideButton(state.part);
  renderStudy(); stage?.setView({ component: state.part, opened: state.inside, xray: true, piece: state.piece });
  $('detail-sheet').scrollTop = 0;
  announce(t(state.inside ? 'inside.announce.on' : 'inside.announce.off'));
});
$('study-open').addEventListener('input', event => { state.opening = Number(event.target.value) / 100; $('study-open-value').value = percent(event.target.value); stage?.setStudy({ progress: state.opening }); });
$('motor-demo').addEventListener('click', () => { if (!state.running) { state.running = true; state.demo = true; syncButtons(); } else state.demo = !state.demo; renderStudy(); });
$('study-pause').addEventListener('click', () => { state.running = !state.running; syncButtons(); announce(t(state.running ? 'study.announce.resume' : 'study.announce.pause')); });
// Le curseur de l’éclaté a trois crans (voiture, carrosserie, chaîne électrique) : on les sent au passage.
// Le cran du milieu n’aimante que le glisser au doigt ou à la souris : au clavier, chaque pas compte.
let lastDetent = 0, dragging = false;
$('explode').addEventListener('pointerdown', () => { dragging = true; });
addEventListener('pointerup', () => { dragging = false; }); addEventListener('pointercancel', () => { dragging = false; });
$('explode').addEventListener('input', event => {
  let value = Number(event.target.value) / 100;
  if (dragging && Math.abs(value - .5) < .025) value = .5;
  const detent = value <= 0 ? 0 : value === .5 ? .5 : value >= 1 ? 1 : null;
  if (detent !== null && detent !== lastDetent) { sound.cue('tick'); navigator.vibrate?.(8); }
  lastDetent = detent;
  setExplosion(value);
});
[['assemble-car', 0], ['explode-car', .5], ['inventory-car', 1]].forEach(([id, value]) => $(id).addEventListener('click', () => { lastDetent = value; sound.cue('tick'); setExplosion(value, { glide: true }); }));
document.querySelectorAll('[data-camera]').forEach(button => button.addEventListener('click', () => {
  stage?.setCamera(button.dataset.camera);
  document.querySelectorAll('[data-camera]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
}));
$('technical-toggle').addEventListener('click', () => { const expanded = $('technical-copy').hidden; $('technical-copy').hidden = !expanded; $('technical-toggle').setAttribute('aria-expanded', String(expanded)); renderStudy(); });
$('challenge-next').addEventListener('click', () => { if (state.quizIndex >= QUESTIONS.length) { showChallengeMenu(); $('challenge-quiz-open').focus({ preventScroll: true }); return; } state.quizIndex++; renderQuestion(); });
// ---- Son, langue, raccourcis ----
function syncSound() {
  const on = sound.enabled;
  $('sound-toggle').setAttribute('aria-pressed', String(on)); $('sound-toggle').setAttribute('aria-label', t(on ? 'sound.on' : 'sound.off'));
  $('sound-toggle').hidden = !sound.supported;
  $('sound-toggle-menu').setAttribute('aria-pressed', String(on)); $('sound-toggle-menu').hidden = !sound.supported;
}
function toggleSound() { sound.setEnabled(!sound.enabled); syncSound(); announce(t(sound.enabled ? 'sound.announce.on' : 'sound.announce.off')); }
$('sound-toggle').addEventListener('click', toggleSound);
$('sound-toggle-menu').addEventListener('click', toggleSound);
['lang-switch', 'lang-switch-menu'].forEach(id => $(id).addEventListener('click', () => setLanguage(lang === 'fr' ? 'en' : 'fr')));
$('keys-open').addEventListener('click', () => $('keys-dialog').showModal());
$('keys-close').addEventListener('click', () => $('keys-dialog').close());
$('keys-dialog').addEventListener('click', event => { if (event.target === $('keys-dialog')) $('keys-dialog').close(); });
syncSound();
function nudgeLabPedal(delta) {
  const next = Math.max(0, Math.min(100, Math.round(state.throttle * 100) + delta));
  state.throttle = next / 100; $('pedal').value = next; $('pedal-value').value = percent(next);
}
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
  if ($('about-dialog').open || $('keys-dialog').open) return;
  const target = event.target, tag = target?.tagName;
  const typing = tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && target.type !== 'range');
  if (typing) return;
  const onControl = ['BUTTON', 'A', 'SUMMARY', 'INPUT'].includes(tag), onCanvas = tag === 'CANVAS';
  const up = event.key === 'ArrowUp' || event.code === 'KeyW', down = event.key === 'ArrowDown' || event.code === 'KeyS';
  if (state.mission) {
    if (state.missionPhase !== 'drive') return;
    // Phase de capture : les flèches règlent la pédale avant que la scène 3D ne déplace la caméra.
    if (up || down) { event.preventDefault(); event.stopPropagation(); setMissionPedal(stepPedal(state.throttle, up ? 10 : -10)); return; }
    if (event.key === '0') { setMissionPedal(0); return; }
    if (event.key === ' ' && !(onControl && tag !== 'INPUT')) { event.preventDefault(); toggleMissionPause(); }
    if (event.key.toLowerCase() === 'm') toggleSound();
    return;
  }
  const key = event.key.toLowerCase();
  if (key === '?') { $('keys-dialog').showModal(); return; }
  if (key === 'm') { toggleSound(); return; }
  if (state.story) { if (event.key === ' ' && !onControl) { event.preventDefault(); $('story-pause').click(); } return; }
  if (['1', '2', '3'].includes(key)) { document.querySelector(`button.scenario[data-mode="${['charge', 'drive', 'regen'][Number(key) - 1]}"]`).click(); return; }
  if (key === 'h') { startStory(); return; }
  if (key === 'g') { openMission(); return; }
  if (event.key === ' ' && !onControl) { event.preventDefault(); $('pause-toggle').click(); return; }
  if (state.mode === 'drive' && !state.part) {
    // Sur la scène 3D, les flèches déplacent déjà la caméra ; sur un curseur, elles le règlent déjà.
    const arrows = event.key === 'ArrowUp' || event.key === 'ArrowDown';
    if ((up || down) && !(arrows && (onCanvas || tag === 'INPUT'))) { event.preventDefault(); nudgeLabPedal(up ? 5 : -5); return; }
    if (key === '0') nudgeLabPedal(-100);
  }
}, { capture: true });
['about-open', 'sources-open'].forEach(id => $(id).addEventListener('click', () => $('about-dialog').showModal()));
$('about-close').addEventListener('click', () => $('about-dialog').close());
$('about-dialog').addEventListener('click', event => { if (event.target !== $('about-dialog')) return; const box = event.target.getBoundingClientRect(); if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) event.target.close(); });
document.addEventListener('click', event => { if ($('view-menu')?.open && !$('view-menu').contains(event.target)) closeViewMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && !$('about-dialog').open && !$('keys-dialog').open) { if ($('view-menu')?.open) { closeViewMenu(); $('view-menu').querySelector('summary').focus(); } else if (state.mission) endMission(); else if (state.story) endStory(); else if (state.part) closePart(true); else if (state.screen === 'challenge' && !state.home) goHome({ announceIt: true }); } });
function refreshLive() {
  const flow = getEnergyTransfer(vehicle, state);
  document.querySelectorAll('input[type="range"]').forEach(paintRange);
  if (state.story) updateStoryHud();
  if (state.mission) missionUI.update(vehicle, { running: state.running, pedal: state.throttle });
  renderLedger();
  $('battery-value').textContent = percent(fixed(vehicle.soc * 100, 1));
  $('battery-fill').style.height = `${vehicle.soc * 82}%`;
  $('speed-value').textContent = Math.round(vehicle.speed * 3.6);
  const moving = vehicle.speed > 0.01;
  const status = t(!state.running ? 'live.paused' : state.mode === 'charge' ? state.connected ? vehicle.soc >= 1 ? 'status.full' : flow.charging ? 'live.charging' : 'status.ready.charge' : 'live.unplugged' : state.mode === 'drive' ? moving ? flow.recovering ? 'live.lift' : flow.tractionActive ? 'live.traction' : 'live.coast' : 'live.go' : flow.recovering ? 'live.regen' : moving ? vehicle.soc >= 1 ? 'live.noregen.full' : 'status.noregen' : 'live.still');
  $('status-copy').textContent = status; $('scene-status').classList.toggle('active', state.running && (flow.charging || moving));
  $('charge-hint').textContent = t(state.connected ? vehicle.soc >= 1 ? 'charge.hint.full' : 'charge.hint.on' : 'charge.hint.off');
  $('regen-hint').textContent = t(moving ? flow.recovering ? 'regen.hint.on' : vehicle.soc >= 1 ? 'regen.hint.full' : 'regen.hint.more' : 'regen.hint.still');
  // « Relancer » ne s’affiche qu’à l’arrêt : il faut de l’élan pour avoir quelque chose à récupérer.
  if ($('drive-again').hidden !== moving) { $('drive-again').hidden = moving; $('regen-interaction').classList.toggle('is-stopped', !moving); }
  // Rouler : la pédale fixe une allure visée ; au-dessus de cette allure, le moteur retient la voiture et recharge.
  const driveHint = state.mode !== 'drive' ? '' : vehicle.recovering ? t('drive.hint.lift') : state.throttle > 0 ? t('drive.hint.target', { speed: Math.round(state.throttle * CONFIG.maxSpeed * 3.6) }) : t('drive.hint.start');
  if ($('drive-hint').textContent !== driveHint) $('drive-hint').textContent = driveHint;
  // Regarder l’histoire ne valide pas les gestes à la place du visiteur.
  if (!state.story && state.running) {
    if (flow.charging) markDiscovered('charge');
    if (state.mode === 'drive' && moving && flow.tractionActive) markDiscovered('drive');
    if (flow.recovering) markDiscovered('regen');
  }
  renderRoute();
  const flowing = flow.active;
  if (!$('current-legend').hidden) {
    const [value, route] = CURRENT_STATUS[state.mode](flow);
    $('current-value').textContent = value; $('current-route').textContent = route;
    $('current-legend').classList.toggle('live', flowing && state.running);
    $('current-legend').dataset.flow = flow.route;
    $('current-legend').classList.toggle('producing', flow.recovering);
  }
  $('internal-labels').hidden = !(stage && LESSONS[state.part] && state.inside);
  if (!$('internal-labels').hidden) {
    const bounds = freeRegion(), minY = bounds.top + 10;
    const placed = [];
    document.querySelectorAll('.internal-label').forEach(label => {
      const pos = stage.projectPart(label.dataset.anchor);
      let x = Math.max(bounds.left + 12, Math.min(bounds.right - label.offsetWidth - 12, pos.x - label.offsetWidth / 2));
      const y = Math.max(minY, Math.min(bounds.bottom - label.offsetHeight - 26, pos.y - label.offsetHeight - 34));
      for (const rect of placed) {
        if (x < rect.right + 10 && x + label.offsetWidth + 10 > rect.x && y < rect.bottom + 8 && y + label.offsetHeight + 8 > rect.y) {
          x = rect.x - label.offsetWidth - 10 >= 12 ? rect.x - label.offsetWidth - 10 : rect.right + 10;
        }
      }
      const visible = pos.visible && y + label.offsetHeight < bounds.bottom - 16 && x + label.offsetWidth <= innerWidth - 12;
      label.style.visibility = visible ? 'visible' : 'hidden';
      if (visible) placed.push({ x, y, right: x + label.offsetWidth, bottom: y + label.offsetHeight });
      label.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    });
  }
}
// ---- Scène plein cadre : l’interface indique la zone libre, la voiture s’y cadre ----
function paintRange(input) {
  const min = Number(input.min) || 0, max = Number(input.max) || 100, fill = `${((Number(input.value) - min) / Math.max(max - min, 1) * 100).toFixed(1)}%`;
  if (input.style.getPropertyValue('--fill') !== fill) input.style.setProperty('--fill', fill);
}
document.addEventListener('input', event => { if (event.target?.type === 'range') paintRange(event.target); });
/** Boîte d’un élément dans la page, d’après sa mise en page et non ses transitions en cours. */
function layoutBox(element) {
  if (!element || element.hidden) return null;
  // Élément fixe (barre d’onglets du téléphone) : sa boîte à l’écran fait foi, il ne subit aucune transition.
  if (getComputedStyle(element).position === 'fixed') { const box = element.getBoundingClientRect(); return box.width ? box : null; }
  if (!element.offsetParent) return null;
  let left = 0, top = 0;
  for (let node = element; node && node !== document.body; node = node.offsetParent) { left += node.offsetLeft; top += node.offsetTop; }
  return { left, top, right: left + element.offsetWidth, bottom: top + element.offsetHeight };
}
let insets = { left: 0, right: 0, top: 0, bottom: 0 }, insetsQueued = false;
function measureInsets() {
  const width = innerWidth, height = innerHeight, mobile = isCompact();
  const header = layoutBox(document.querySelector('.header')), dock = layoutBox($('console')), sheet = layoutBox($('detail-sheet'));
  const caption = layoutBox(document.querySelector('.story')), challenge = layoutBox($('challenge')), tabs = mobile ? layoutBox(document.querySelector('.nav')) : null;
  const legend = layoutBox($('current-legend'));
  const next = { left: 0, right: 0, top: Math.max(header?.bottom ?? 56, legend?.bottom ?? 0) + 8, bottom: 16 };
  if (mobile) {
    const hint = $('orbit-hint').classList.contains('is-done') ? null : layoutBox($('orbit-hint')), note = layoutBox(document.querySelector('.footer'));
    next.left = next.right = 8;
    if (caption) next.top = Math.max(next.top, caption.bottom + 6);
    const guide = layoutBox(document.querySelector('.motor-stage-guide'));
    if (guide) next.top = Math.max(next.top, guide.bottom + 4);
    if (challenge) next.top = Math.max(next.top, Math.min(challenge.bottom, height * .5));
    next.bottom = height - Math.min(dock?.top ?? height, sheet?.top ?? height, tabs?.top ?? height, note?.top ?? height, state.home ? hint?.top ?? height : height) + 8;
  } else {
    next.left = Math.max(caption?.right ?? 0, sheet?.right ?? 0, challenge?.right ?? 0) + 12;
    next.right = 24;
    if (dock) next.bottom = height - dock.top + 12;
  }
  return next;
}
function syncInsets() {
  insetsQueued = false;
  if (!stage || state.story || state.mission) return;
  insets = measureInsets();
  // Anatomie : place réservée à la légende (deux colonnes sur grand écran, une colonne de numéros sur téléphone).
  const legend = state.screen === 'parts' && !state.home && !state.part, wide = !isCompact() && !isShort();
  stage.setInsets({ left: insets.left + (legend && wide ? 140 : 0), right: insets.right + (legend ? wide ? 190 : 36 : 0), top: insets.top, bottom: insets.bottom });
}
function queueInsets() { if (insetsQueued) return; insetsQueued = true; requestAnimationFrame(syncInsets); }
function freeRegion() { return { left: insets.left, top: insets.top, right: innerWidth - insets.right, bottom: innerHeight - insets.bottom }; }
addEventListener('resize', queueInsets); compactQuery.addEventListener('change', queueInsets); shortQuery.addEventListener('change', queueInsets);
$('scene').addEventListener('pointerdown', () => { $('orbit-hint').classList.add('is-done'); queueInsets(); }, { once: true });
const OFFSCREEN = Object.freeze({ x: 0, y: 0, visible: false });
function animate(now) {
  requestAnimationFrame(animate);
  if (document.hidden) { previous = null; return; }
  const elapsed = previous === null ? 0 : Math.max(0, (now - previous) / 1000); previous = now;
  const dt = Math.min(elapsed, 0.06);
  const running = state.running && !document.hidden;
  if (state.story && running) director.tick(elapsed);
  const motorStep = state.story && STORY_STEPS[director.index]?.focus === 'motor' ? STORY_STEPS[director.index] : null;
  if (motorStep) {
    const localTime = director.elapsed - motorStep.at;
    const focus = localTime < 3 ? 'field' : localTime < 5 ? 'rotor' : 'shaft';
    if (focus !== storyMotorFocus) { storyMotorFocus = focus; stage?.setStudy({ focus, progress: 1 }); }
  }
  if (state.mission) {
    if (state.missionPhase === 'drive') {
      vehicle = advanceTrip(vehicle, dt, { pedal: state.throttle, running }, route);
      stage?.setRoad({ grade: routeAt(route, vehicle.distance).grade });
      if (!summitAnnounced && vehicle.summitSoc !== null) { summitAnnounced = true; sound.cue('summit'); announce(t('mission.announce.summit', { soc: fixed(vehicle.soc * 100, 1) })); }
      if (vehicle.finished) finishMission();
    } else if (state.missionPhase === 'result' && vehicle.speed > 0) {
      // À l’arrivée la voiture s’immobilise en douceur : geste visuel, sans effet sur le bilan.
      const speed = Math.max(0, vehicle.speed - 5 * dt); vehicle = { ...vehicle, speed, rotating: speed > 0.01 };
    }
  } else vehicle = advanceVehicle(vehicle, dt, { ...state, running });
  const storyMotor = state.story && STORY_STEPS[director.index]?.focus === 'motor';
  if (running) { time += dt; if (storyMotor || (state.inside && state.part === 'motor' && state.demo)) demoAngle += dt * .85; angle += vehicle.speed / CONFIG.wheelRadius * CONFIG.reduction * dt / 30; }
  const flow = getEnergyTransfer(vehicle, state);
  stage?.render(dt, { time, running, ...flow, rotorAngle: angle, motion: vehicle.rotating, connected: state.connected, soc: vehicle.soc, demoAngle, demoRunning: state.demo || storyMotor, speed: vehicle.speed, station: !state.home && state.screen === 'lab', idleAllowed: !state.story && !state.mission && (state.home || state.screen === 'lab') && !state.part && !document.hidden });
  if (stage) callouts.update({
    // La légende attend que les pièces soient en place : elle ne court pas après un démontage en cours.
    show: state.screen === 'parts' && !state.home && !state.part && !state.story && !state.mission && state.explosion > .2 && stage.explodedSettled(),
    level: state.explosion > .78 ? 2 : 1, compact: isCompact() || isShort(), region: freeRegion(),
    // La prise est portée par la caisse : une fois celle-ci effacée, son repère disparaît avec elle.
    project: item => item.kind === 'detail' ? stage.projectPart(item.id) : item.id === 'chargePort' && state.explosion > .62 ? OFFSCREEN : stage.projectAnchor(item.id),
  });
  sound.update({ speed: vehicle.speed, powerKW: flow.powerKW, recovering: flow.recovering, charging: flow.charging, braking: Boolean(vehicle.braking), running });
  if (now - lastUI > 100) { lastUI = now; refreshLive(); }
}
setStory(); syncButtons(); renderRoute(); refreshLive(); requestAnimationFrame(animate);
try {
  // Avancement réel du chargement : three.js compte les fichiers demandés et reçus (modèles, textures).
  const THREE = await import('three');
  let loaded = 0;
  THREE.DefaultLoadingManager.onProgress = (url, done, total) => {
    loaded = Math.max(loaded, Math.min(.96, done / Math.max(total, 4)));
    if ($('loader-fill')) { $('loader-fill').style.width = `${Math.round(loaded * 100)}%`; $('loader-detail').textContent = t('loader.progress', { percent: Math.round(loaded * 100) }); }
  };
  const { createVehicleScene } = await import('./scene.js?v=20261201-3');
  stage = await createVehicleScene($('scene'), { onSelect: selectPart, reducedMotion });
  await stage.ready;
  if (new URLSearchParams(location.search).has('debug')) window.__elan = { stage, state, getVehicle: () => vehicle, setVehicle: next => { vehicle = next; }, route, sound }; // outil de mesure (?debug)
  stage.setExplosion(state.explosion); syncInsets();
  stage.setView({ component: state.part, opened: state.inside, xray: state.xray, piece: state.piece, frame: false });
  if (state.inside) renderStudy();
  $('loader-fill').style.width = '100%'; THREE.DefaultLoadingManager.onProgress = () => {};
  $('loader').classList.add('ready'); setTimeout(() => { $('loader').hidden = true; }, reducedMotion ? 0 : 550);
  // Première visite (par session) : l’histoire démarre seule. ?story=0 l’empêche, ?story=1 la force.
  const query = new URLSearchParams(location.search), storyParam = query.get('story');
  let seen = false; try { seen = sessionStorage.getItem('elan-story-seen') === '1'; } catch { /* ignoré */ }
  // Liens directs : ?mission=col ouvre la mission, ?mode=drive un scénario, ?part=motor une pièce.
  const linked = query.get('mission') === 'col' ? 'mission' : modeCopy[query.get('mode')] ? 'mode' : PARTS[aliases[query.get('part')] || query.get('part')] ? 'part' : null;
  if (linked === 'mission') openMission();
  else if (linked === 'mode') { setScreen('lab'); setMode(query.get('mode')); setCurrent(true); if (state.mode === 'regen') launchForRegen(); }
  else if (linked === 'part') selectPart(query.get('part'));
  else if (query.get('view') === 'anatomy') setScreen('parts');
  else if (!reducedMotion && storyParam !== '0' && (storyParam === '1' || storyParam === 'clip' || !seen)) startStory();
} catch (error) {
  console.error('Chargement de la scène impossible :', error);
  $('loader').innerHTML = `<p>${t('loader.error')}</p><small>${t('loader.error.copy')}</small><button class="primary-small" id="retry-load">${t('loader.retry')}</button>`;
  $('retry-load').addEventListener('click', () => location.reload());
  announce(t('loader.error.announce'));
}

// Instantané en lecture seule pour les vérifications reproductibles de l’expérience.
export function getExperienceSnapshot() {
  return {
    mode: state.mode, running: state.running, connected: state.connected, part: state.part, inside: state.inside, explosion: state.explosion,
    mission: state.mission ? { phase: state.missionPhase, outcome: missionOutcome } : null, lang, sound: sound.enabled,
    vehicle: { ...vehicle },
    transfer: getEnergyTransfer(vehicle, state),
    camera: stage ? stage.camera.position.toArray() : null,
    rotorAngle: angle,
    body: stage?.bodyMetrics(), technical: stage?.technicalMetrics(),
    graphics: stage ? { calls: stage.renderer.info.render.calls, triangles: stage.renderer.info.render.triangles } : null,
    visibleGroups: stage ? stage.drivetrain.group.children.filter(child => child.visible).map(child => child.name) : [],
  };
}
