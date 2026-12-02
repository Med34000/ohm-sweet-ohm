// Ohm Sweet Ohm — légende de l’éclaté : repères numérotés, étiquettes et traits de rappel.
// 2026-12-02 ≈07:20 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
//
// Comme sur une planche technique : les pièces de la chaîne électrique portent un numéro (l’ordre du trajet
// de l’énergie) et s’alignent en colonne à droite ; les familles de carrosserie s’alignent à gauche.
// Sur un écran étroit, seuls les numéros restent, alignés sur le bord droit.
// La mise en place est une fonction pure (placeColumn, spreadApart) : elle se teste sans navigateur.

/**
 * Range des étiquettes en colonne : chacune vise la hauteur de son point d’accroche, sans chevaucher
 * la précédente ni sortir de la zone. Renvoie les ordonnées (centres), dans l’ordre fourni.
 */
export function placeColumn(targets, { top, bottom, gap }) {
  const order = targets.map((y, index) => ({ y, index })).sort((a, b) => a.y - b.y);
  const count = order.length;
  if (!count) return [];
  const room = Math.max(bottom - top, 0), step = Math.min(gap, count > 1 ? room / (count - 1) : gap);
  let previous = -Infinity;
  for (const item of order) { item.y = Math.max(item.y, previous + step, top); previous = item.y; }
  // Dépassement en bas : on remonte la pile, sans jamais passer au-dessus de la zone.
  let limit = bottom;
  for (let i = count - 1; i >= 0; i--) { order[i].y = Math.max(top, Math.min(order[i].y, limit)); limit = order[i].y - step; }
  const result = new Array(count);
  for (const item of order) result[item.index] = item.y;
  return result;
}

/** Écarte des pastilles posées sur leurs points d’accroche jusqu’à ce qu’elles ne se chevauchent plus. */
export function spreadApart(points, distance, passes = 6) {
  const placed = points.map(point => ({ x: point.x, y: point.y }));
  for (let pass = 0; pass < passes; pass++) {
    let moved = false;
    for (let a = 0; a < placed.length; a++) for (let b = a + 1; b < placed.length; b++) {
      const dx = placed[b].x - placed[a].x, dy = placed[b].y - placed[a].y, length = Math.hypot(dx, dy);
      if (length >= distance) continue;
      const push = (distance - length) / 2, ux = length > 0.01 ? dx / length : 0, uy = length > 0.01 ? dy / length : 1;
      placed[a].x -= ux * push; placed[a].y -= uy * push; placed[b].x += ux * push; placed[b].y += uy * push; moved = true;
    }
    if (!moved) break;
  }
  return placed;
}

const DOT = 'm-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0';

/**
 * @param {object} options
 * @param {HTMLElement} options.layer conteneur des étiquettes (couvre l’écran, sans capter le pointeur)
 * @param {SVGPathElement} options.path tracé unique de tous les traits de rappel
 * @param {(id: string) => void} options.onSelect pièce choisie
 * @param {(id: string | null) => void} options.onHover famille de carrosserie survolée
 */
export function createCallouts({ layer, path, onSelect = () => {}, onHover = () => {} }) {
  let items = [], shown = false, drawn = '';

  function setItems(list) {
    for (const node of layer.querySelectorAll('.callout')) node.remove();
    items = list.map(item => {
      const element = document.createElement(item.kind === 'part' ? 'button' : 'span');
      element.className = `callout callout-${item.kind}`; element.dataset.id = item.id;
      if (item.kind === 'part') {
        element.type = 'button';
        const number = document.createElement('b'); number.textContent = item.number;
        const name = document.createElement('bdi'); name.textContent = item.label;
        element.append(number, name); element.setAttribute('aria-label', `${item.number}. ${item.label}`); element.title = item.label;
        element.addEventListener('click', () => onSelect(item.id));
      } else {
        element.textContent = item.label;
        if (item.kind === 'layer') { element.addEventListener('pointerenter', () => onHover(item.id)); element.addEventListener('pointerleave', () => onHover(null)); }
      }
      element.tabIndex = -1;
      layer.append(element);
      return { ...item, element, on: false, x: NaN, y: NaN, anchorX: 0, anchorY: 0, width: 0 };
    });
  }

  function hide() {
    if (!shown) return;
    shown = false; layer.classList.remove('is-visible');
    for (const item of items) if (item.on) { item.on = false; item.element.classList.remove('is-on'); item.element.tabIndex = -1; }
    if (drawn) { drawn = ''; path.setAttribute('d', ''); }
  }

  /**
   * @param {object} frame
   * @param {boolean} frame.show
   * @param {1|2} frame.level 1 : carrosserie démontée ; 2 : organes écartés (détails internes à gauche)
   * @param {(item: object) => { x: number, y: number, visible: boolean }} frame.project
   * @param {{ left: number, right: number, top: number, bottom: number }} frame.region zone libre de l’écran
   * @param {boolean} frame.compact écran étroit : numéros seuls
   */
  function update({ show, level = 1, project, region, compact = false }) {
    if (!show) { hide(); return; }
    shown = true; layer.classList.add('is-visible'); layer.classList.toggle('is-compact', compact);
    const active = [];
    for (const item of items) {
      const wanted = item.kind === 'part' || (!compact && (item.kind === 'layer' ? level === 1 : level === 2));
      const point = wanted ? project(item) : null;
      const on = Boolean(point?.visible) && point.x > region.left - 30 && point.x < region.right + 30 && point.y > region.top - 60 && point.y < region.bottom + 60;
      if (on !== item.on) { item.on = on; item.element.classList.toggle('is-on', on); item.element.tabIndex = on && item.kind === 'part' ? 0 : -1; if (on) item.width = item.element.offsetWidth; }
      if (on) { item.anchorX = point.x; item.anchorY = point.y; active.push(item); }
    }
    let lines = '';
    if (compact) {
      // Écran étroit : les numéros s’alignent sur le bord droit, un trait les relie à leur pièce.
      const ys = placeColumn(active.map(item => item.anchorY), { top: region.top + 18, bottom: region.bottom - 18, gap: 31 });
      active.forEach((item, index) => {
        const x = region.right - 17, y = ys[index];
        move(item, x - 13, y - 13);
        lines += `M${x - 15} ${y.toFixed(1)}L${item.anchorX.toFixed(1)} ${item.anchorY.toFixed(1)}${DOT}`;
      });
    } else {
      const right = active.filter(item => item.kind === 'part'), left = active.filter(item => item.kind !== 'part');
      const band = { top: region.top + 18, bottom: region.bottom - 18, gap: 38 };
      const rightY = placeColumn(right.map(item => item.anchorY), band), leftY = placeColumn(left.map(item => item.anchorY), { ...band, gap: 32 });
      right.forEach((item, index) => {
        const x = region.right - 176, y = rightY[index];
        move(item, x, y - 15);
        lines += `M${x - 6} ${y.toFixed(1)}h-16L${item.anchorX.toFixed(1)} ${item.anchorY.toFixed(1)}${DOT}`;
      });
      left.forEach((item, index) => {
        const edge = region.left + 132, y = leftY[index];
        move(item, edge - item.width, y - 12);
        lines += `M${edge + 6} ${y.toFixed(1)}h16L${item.anchorX.toFixed(1)} ${item.anchorY.toFixed(1)}${DOT}`;
      });
    }
    if (lines !== drawn) { drawn = lines; path.setAttribute('d', lines); }
  }

  function move(item, x, y) {
    if (Math.abs(x - item.x) < 0.4 && Math.abs(y - item.y) < 0.4) return;
    item.x = x; item.y = y; item.element.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  }

  /** Met un repère en avant (survol de la liste des pièces). */
  function setHot(id = null) { for (const item of items) item.element.classList.toggle('is-hot', item.id === id); }

  return { setItems, update, setHot, get items() { return items; } };
}
