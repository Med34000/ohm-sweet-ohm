// Ohm Sweet Ohm — mission « Le col de l’Ohm » : tableau de bord, profil d’altitude et carte de résultat.
// 2026-12-01 ≈21:40 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
//
// Ce module ne connaît que le DOM de la mission. Le déroulement (départ, arrivée, sortie), la
// simulation et la scène 3D restent dans main.js ; les calculs dans js/mission.js.
// 2026-12-02 ≈07:20 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 : disposition compacte étendue aux tablettes tenues debout.
import { t, fixed, formatNumber } from './i18n/index.js';
import { PROFILE_BOX, profilePaths, profilePoint, profileSections, missionHint, missionReadout, pedalToKmh, formatDuration, starString } from './mission.js';

const $ = id => document.getElementById(id);
const SVG = 'http://www.w3.org/2000/svg';
const POWER_SCALE = { drive: 160, regen: 80 }; // kW pleine échelle de la barre, de part et d’autre du zéro

export function createMissionUI(route) {
  const paths = profilePaths(route);
  $('mission-area').setAttribute('d', paths.area);
  $('mission-line').setAttribute('d', paths.line);
  $('mission-done').setAttribute('d', paths.line);
  // Tronçons lents : une bande discrète sur le profil et la limite au-dessus.
  const sections = profileSections(route);
  $('mission-zones').replaceChildren(...sections.filter(section => section.hairpins).map(section => {
    const band = document.createElementNS(SVG, 'rect');
    band.setAttribute('x', (section.left * 10).toFixed(1)); band.setAttribute('width', (section.width * 10).toFixed(1));
    band.setAttribute('y', '0'); band.setAttribute('height', String(PROFILE_BOX.height)); band.setAttribute('class', 'mission-zone');
    return band;
  }));
  $('mission-marks').replaceChildren(...sections.map(section => {
    const mark = document.createElement('span');
    mark.className = `mission-mark${section.hairpins ? ' slow' : ''}${section.summit ? ' summit' : ''}`;
    mark.dataset.section = section.id;
    mark.style.left = `${section.left + section.width / 2}%`;
    mark.textContent = section.summit ? t('mission.summit', { altitude: formatNumber(route.maxAltitude) }) : String(section.limitKmh);
    if (section.summit) {
      const [, y] = profilePoint(route, route.summitDistance, route.maxAltitude);
      mark.style.top = `${y}%`;
    }
    return mark;
  }));
  const note = t('mission.note', { scale: route.scale });
  $('mission-note').textContent = note; $('mission-result-note').textContent = `${note} · ${t('mission.result.ohm')}`;

  let lastHint = '', lastSection = '', phase = null;
  function show(next) {
    phase = next;
    $('mission-brief').hidden = next !== 'brief';
    $('mission-drive').hidden = next !== 'drive';
    $('mission-result').hidden = next !== 'result';
    $('mission-hud').hidden = next !== 'drive'; $('mission-profile').hidden = next === 'result';
    $('mission-pause').hidden = next !== 'drive';
    $('mission-overlay').dataset.phase = next; $('app').dataset.mission = next;
  }
  function setPedal(pedal) {
    $('mission-pedal').value = Math.round(pedal * 100);
    $('mission-target').value = t('mission.pedal.target', { speed: pedalToKmh(pedal) });
    $('mission-pedal').setAttribute('aria-valuetext', `${pedalToKmh(pedal)} km/h`);
  }
  /** Rafraîchit compteurs, profil et message. Appelé une dizaine de fois par seconde. */
  function update(trip, { running = true, pedal = 0 } = {}) {
    const read = missionReadout(trip, route);
    const [x, y] = profilePoint(route, trip.distance, read.altitude);
    const car = $('mission-car');
    car.style.left = `${x / PROFILE_BOX.width * 100}%`; car.style.top = `${y / PROFILE_BOX.height * 100}%`;
    car.dataset.flow = read.flow;
    $('mission-clip-rect').setAttribute('width', x.toFixed(1));
    if (read.sectionId !== lastSection) {
      lastSection = read.sectionId;
      $('mission-marks').querySelectorAll('.mission-mark').forEach(mark => mark.classList.toggle('here', mark.dataset.section === read.sectionId));
      $('mission-limit').textContent = t('mission.hud.limit', { limit: read.limitKmh });
    }
    $('mission-place').textContent = t('mission.place.line', { place: t(`mission.place.${read.sectionId}`), altitude: formatNumber(Math.round(read.altitude)) });
    $('mission-distance').textContent = t('mission.distance', { done: fixed(read.distanceKm, 1), total: fixed(read.totalKm, 1) });
    $('mission-clock').textContent = formatDuration(read.seconds);
    $('mission-profile').setAttribute('aria-label', t('mission.profile.aria', { done: fixed(read.distanceKm, 1), total: fixed(read.totalKm, 1), altitude: formatNumber(Math.round(read.altitude)) }));
    $('mission-speed').textContent = Math.round(read.speedKmh);
    $('mission-limit').classList.toggle('over', read.overLimit);
    const kw = Math.abs(read.powerKW);
    $('mission-power').textContent = formatNumber(kw, { maximumFractionDigits: kw < 20 ? 1 : 0 });
    $('mission-power-label').textContent = t(read.flow === 'idle' ? 'mission.hud.power' : `mission.hud.power.${read.flow}`);
    $('mission-hud').dataset.flow = read.flow;
    // Barre centrée : à droite ce qui sort de la batterie, à gauche ce qui y revient.
    const fill = $('mission-power-fill');
    const share = read.powerKW >= 0 ? Math.min(1, read.powerKW / POWER_SCALE.drive) : -Math.min(1, -read.powerKW / POWER_SCALE.regen);
    fill.style.width = `${Math.abs(share) * 50}%`; fill.style.left = share >= 0 ? '50%' : `${50 - Math.abs(share) * 50}%`;
    $('mission-soc').textContent = fixed(read.soc * 100, 1);
    $('mission-consumed').textContent = fixed(read.consumedKWh, 2);
    $('mission-recovered').textContent = fixed(read.recoveredKWh, 2);
    $('mission-friction').textContent = fixed(read.frictionKWh, 2);
    $('mission-drive').dataset.flow = read.flow;
    const hint = missionHint(trip, route, { running, pedal });
    const text = t(hint.key, 'altitude' in hint.params ? { ...hint.params, altitude: formatNumber(hint.params.altitude) } : hint.params);
    if (text !== lastHint) { lastHint = text; $('mission-hint').textContent = text; $('mission-hint').dataset.tone = hint.tone; }
  }
  function showResult(result) {
    show('result');
    $('mission-result-kicker').textContent = t('mission.result.kicker', { time: formatDuration(result.seconds) });
    $('mission-stars').replaceChildren(...[0, 1, 2].map(index => {
      const star = document.createElement('span'); star.textContent = '★'; star.className = index < result.stars ? 'on' : '';
      star.style.setProperty('--delay', `${0.25 + index * 0.22}s`); return star;
    }));
    $('mission-stars').setAttribute('aria-label', t('mission.result.stars.aria', { stars: result.stars }));
    $('mission-result-title').textContent = t('mission.result.title', { share: result.sharePercent });
    $('mission-result-sub').textContent = t(`mission.result.stars.${Math.max(1, result.stars)}`);
    const steps = [['start', result.socStart], ['summit', result.socSummit ?? result.socEnd], ['end', result.socEnd]];
    for (const [name, soc] of steps) {
      $(`mission-bar-${name}`).style.setProperty('--level', `${Math.round(soc * 100)}%`);
      $(`mission-val-${name}`).textContent = `${fixed(soc * 100, 1)} %`;
    }
    $('mission-battery-copy').textContent = t('mission.result.battery', { start: fixed(result.socStart * 100, 1), summit: fixed((result.socSummit ?? result.socEnd) * 100, 1), end: fixed(result.socEnd * 100, 1) });
    const rows = [
      ['consumed', t('mission.result.consumed'), `−${fixed(result.consumedKWh, 2)}`, t('mission.result.consumed.detail', { climb: fixed(result.climbKWh ?? result.consumedKWh, 2) })],
      ['recovered', t('mission.result.recovered'), `+${fixed(result.recoveredKWh, 2)}`, t('mission.result.recovered.detail')],
      ['friction', t('mission.result.friction'), fixed(result.frictionKWh, 2), t('mission.result.friction.detail')],
      ['net', t('mission.result.net'), `−${fixed(result.netKWh, 2)}`, t('mission.result.net.detail', { per100: fixed(result.per100Km, 1) })],
    ];
    $('mission-rows').replaceChildren(...rows.map(([kind, label, value, detail]) => {
      const row = document.createElement('div'); row.dataset.kind = kind;
      const term = document.createElement('dt'); term.textContent = label;
      const small = document.createElement('small'); small.textContent = detail; term.append(small);
      const data = document.createElement('dd'); data.textContent = `${value} kWh`;
      row.append(term, data); return row;
    }));
    $('mission-insight').textContent = `${t('mission.result.insight', { braking: fixed(result.brakingWorkKWh, 1) })} ${t('mission.result.why')}`;
    const checks = [[true, 'mission.result.goal.arrive'], [result.coolBrakes, 'mission.result.goal.brakes'], [result.frugal, 'mission.result.goal.frugal']];
    $('mission-checks').replaceChildren(...checks.map(([done, key]) => {
      const item = document.createElement('li'); item.className = done ? 'done' : '';
      const mark = document.createElement('span'); mark.setAttribute('aria-hidden', 'true'); mark.textContent = done ? '★' : '☆';
      item.append(mark, t(key)); return item;
    }));
    $('mission-advice').textContent = t(result.advice, { par: formatDuration(result.parSeconds) });
    $('mission-result').scrollTop = 0;
    $('mission-replay').focus({ preventScroll: true });
  }
  /** Marges de cadrage (pixels du canvas) : la voiture se place entre le profil et les commandes. */
  function insets() {
    const scene = $('scene').getBoundingClientRect(), mobile = matchMedia('(max-width: 760px), (max-width: 1100px) and (orientation: portrait)').matches;
    const below = element => (element && !element.hidden ? element.getBoundingClientRect() : null);
    const profile = below($('mission-profile')), hud = below($('mission-hud')), drive = below($('mission-drive'));
    const top = Math.max(profile ? profile.bottom : 0, mobile && hud ? hud.bottom : 0) - scene.top + 14;
    const bottom = drive ? scene.bottom - drive.top + 10 : scene.height * (mobile ? .3 : .26);
    const left = !mobile && hud ? hud.right - scene.left + 20 : 10;
    return { top: Math.max(0, top), bottom: Math.max(0, bottom), left: Math.max(0, left), right: mobile ? 10 : 30 };
  }
  function shareText(result) { return t('mission.share.text', { stars: starString(result.stars), share: result.sharePercent }); }
  function showBest(best) {
    const node = $('challenge-best');
    node.hidden = !best;
    if (best) node.textContent = t('challenge.col.best', { stars: starString(best.stars), share: best.sharePercent });
  }
  function reset() { lastHint = ''; lastSection = ''; $('mission-hint').textContent = ''; setPedal(0); }
  return { show, update, setPedal, showResult, insets, shareText, showBest, reset, get phase() { return phase; } };
}
