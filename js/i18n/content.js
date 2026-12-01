// Ohm Sweet Ohm — contenu pédagogique dans la langue du visiteur.
// 2026-12-01 ≈21:55 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2.
//
// Le français est écrit dans les modules de données ; l’anglais (content-en.js) n’est téléchargé
// que si le visiteur en a besoin. Chaque fonction renvoie le texte d’origine quand aucune
// traduction n’existe : une pièce ajoutée plus tard s’affiche en français, jamais vide.
import { lang } from './index.js';

const EN = lang === 'en' ? await import('./content-en.js') : null;

/** Fusionne la traduction dans une copie de l’original, sans toucher aux champs non textuels. */
function overlay(original, translated) { return translated ? { ...original, ...translated } : original; }

export function localizeModes(modes) {
  if (!EN) return modes;
  return Object.fromEntries(Object.entries(modes).map(([key, mode]) => [key, overlay(mode, EN.MODES_EN[key])]));
}
export function localizeParts(parts) {
  if (!EN) return parts;
  return Object.fromEntries(Object.entries(parts).map(([key, part]) => [key, overlay(part, EN.PARTS_EN[key])]));
}
export function localizeLessons(lessons) {
  if (!EN) return lessons;
  return Object.fromEntries(Object.entries(lessons).map(([part, steps]) => [part, steps.map((step, index) => {
    const translated = EN.LESSONS_EN[part]?.[index];
    if (!translated) return step;
    // Les ancres 3D restent celles du français ; seuls le titre et la légende changent.
    return { ...step, title: translated.title, text: translated.text, labels: step.labels.map(([anchor, title, copy], i) => [anchor, translated.labels[i]?.[0] ?? title, translated.labels[i]?.[1] ?? copy]) };
  })]));
}
export function localizeQuestions(questions) {
  if (!EN) return questions;
  return questions.map((question, index) => overlay(question, EN.QUESTIONS_EN[index]));
}
export function storyCopy(step) {
  const translated = EN?.STORY_EN[step.id];
  return { kicker: translated?.kicker ?? step.kicker, title: translated?.title ?? step.title, text: translated?.text ?? step.text };
}
/** Étape numérotée du mode Courant : [intitulé, détail]. */
export function stopCopy(route, stop) {
  const translated = EN?.STOPS_EN[route]?.[stop.id];
  return translated ? { label: translated[0], detail: translated[1] } : { label: stop.label, detail: stop.detail };
}
/** Intitulé d’une pièce 3D (survol, sélection). */
export function pieceLabel(label) { return EN?.PIECES_EN[label] ?? label; }
