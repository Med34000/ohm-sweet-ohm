// Ohm Sweet Ohm — langues de l’interface : français (référence) et anglais.
// 2026-12-01 ≈21:35 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
//
// Le français reste écrit dans index.html et dans les modules de données : c’est la référence,
// celle que vérifient les tests. Ce module choisit la langue, traduit les clés et applique les
// attributs `data-i18n*` du document. Changer de langue recharge simplement la page.
// Aucune dépendance au DOM à l’import : utilisable dans les tests Node.
import { FR } from './fr.js';
import { EN } from './en.js';

export const LANGUAGES = Object.freeze(['fr', 'en']);
export const DICTIONARIES = Object.freeze({ fr: FR, en: EN });
const STORAGE_KEY = 'oso-lang';

/** Robots d’indexation et d’aperçu : ils annoncent souvent l’anglais, quelle que soit la page visitée. */
export const isRobot = userAgent => /bot|crawl|spider|slurp|preview|facebookexternalhit|embedly|lighthouse/i.test(String(userAgent || ''));

/**
 * Ordre de priorité : ?lang= dans l’adresse, choix mémorisé, langue du navigateur ; l’anglais sinon.
 * Un robot sans ?lang= reçoit la langue de référence : l’adresse du site reste indexée en français,
 * et la version anglaise sous son adresse propre (?lang=en, déclarée par les balises hreflang).
 */
export function detectLanguage({ search = '', stored = null, preferred = [], robot = false } = {}) {
  const asked = new URLSearchParams(search).get('lang')?.toLowerCase().slice(0, 2);
  if (LANGUAGES.includes(asked)) return asked;
  if (robot) return 'fr';
  if (LANGUAGES.includes(stored)) return stored;
  for (const tag of preferred) {
    const code = String(tag || '').toLowerCase().slice(0, 2);
    if (LANGUAGES.includes(code)) return code;
  }
  return preferred.length ? 'en' : 'fr';
}

function readStored() { try { return globalThis.localStorage?.getItem(STORAGE_KEY) ?? null; } catch { return null; } }

// Hors navigateur (tests Node, qui exposent pourtant un `navigator`), la langue de référence s’applique.
const browser = typeof globalThis.document !== 'undefined' ? globalThis.navigator : null;
export const lang = detectLanguage({
  search: globalThis.location?.search ?? '', stored: readStored(), robot: isRobot(browser?.userAgent),
  preferred: browser?.languages?.length ? browser.languages : browser?.language ? [browser.language] : [],
});
export const locale = lang === 'fr' ? 'fr-CH' : 'en-GB';

/** Traduction d’une clé dans un dictionnaire donné, avec repli sur le français puis sur la clé. */
export function translate(dictionary, key, params) {
  const text = dictionary?.[key] ?? FR[key] ?? key;
  return params ? text.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match)) : text;
}
export const t = (key, params) => translate(DICTIONARIES[lang], key, params);
/** Variante pour les contenus décrits dans les deux langues : { fr, en }. */
export const pick = value => (value && typeof value === 'object' && 'fr' in value ? value[lang] ?? value.fr : value);

export const formatNumber = (value, options) => Number(value).toLocaleString(locale, options);
export const fixed = (value, digits = 1) => formatNumber(value, { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Applique les traductions aux éléments marqués. En français, le document est déjà à jour. */
export function applyDocument(root = globalThis.document) {
  if (!root) return;
  root.documentElement?.setAttribute('lang', lang);
  if (lang !== 'fr') {
    root.querySelectorAll('[data-i18n]').forEach(node => { node.textContent = t(node.dataset.i18n); });
    root.querySelectorAll('[data-i18n-html]').forEach(node => { node.innerHTML = t(node.dataset.i18nHtml); });
    for (const attribute of ['aria-label', 'title', 'content', 'placeholder']) {
      const name = `data-i18n-${attribute}`;
      root.querySelectorAll(`[${name}]`).forEach(node => node.setAttribute(attribute, t(node.getAttribute(name))));
    }
    if (root.title !== undefined && DICTIONARIES[lang]['meta.title']) root.title = t('meta.title');
  }
  root.documentElement?.classList.remove('i18n-pending');
}

export function setLanguage(next) {
  if (!LANGUAGES.includes(next) || next === lang) return;
  let remembered = false;
  try { globalThis.localStorage?.setItem(STORAGE_KEY, next); remembered = globalThis.localStorage?.getItem(STORAGE_KEY) === next; } catch { /* stockage indisponible : l’adresse suffit */ }
  const url = new URL(globalThis.location.href);
  // Choix mémorisé et adresse sans ?lang= : un simple rechargement suffit (et fonctionne aussi dans un cadre intégré).
  if (remembered && !url.searchParams.has('lang')) { globalThis.location.reload(); return; }
  url.searchParams.set('lang', next);
  globalThis.location.assign(url);
}
