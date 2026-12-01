// 2026-12-01 ≈23:58 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 :
// langues : choix, repli, parité des dictionnaires et balises du document.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LANGUAGES, DICTIONARIES, detectLanguage, translate, lang, t } from '../js/i18n/index.js';
import { FR } from '../js/i18n/fr.js';
import { EN } from '../js/i18n/en.js';

const placeholders = text => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();

test('la langue suit l’adresse, puis le choix mémorisé, puis le navigateur', () => {
  assert.equal(detectLanguage({ search: '?lang=en', stored: 'fr', preferred: ['fr-CH'] }), 'en');
  assert.equal(detectLanguage({ search: '?lang=EN-us' }), 'en');
  assert.equal(detectLanguage({ search: '?lang=de', stored: 'en', preferred: ['fr'] }), 'en', 'langue inconnue dans l’adresse : choix mémorisé');
  assert.equal(detectLanguage({ stored: 'fr', preferred: ['en-US'] }), 'fr');
  assert.equal(detectLanguage({ preferred: ['fr-CH', 'en'] }), 'fr');
  assert.equal(detectLanguage({ preferred: ['de-CH', 'fr-CH', 'en'] }), 'fr', 'première langue disponible dans l’ordre du visiteur');
  assert.equal(detectLanguage({ preferred: ['de-CH', 'it'] }), 'en', 'ni français ni anglais : anglais');
  assert.equal(detectLanguage(), 'fr', 'sans aucune information : la langue de référence');
  assert.deepEqual(LANGUAGES, ['fr', 'en']); assert.equal(lang, 'fr', 'les tests s’exécutent dans la langue de référence');
});

test('les deux dictionnaires ont exactement les mêmes clés et les mêmes variables', () => {
  assert.deepEqual(Object.keys(EN).sort(), Object.keys(FR).sort());
  for (const key of Object.keys(FR)) {
    assert.ok(FR[key].trim() && EN[key].trim(), `${key} : texte vide`);
    assert.deepEqual(placeholders(EN[key]), placeholders(FR[key]), `${key} : variables différentes`);
  }
  assert.equal(DICTIONARIES.fr, FR); assert.equal(DICTIONARIES.en, EN);
});

test('une traduction remplace ses variables et se replie sur le français puis sur la clé', () => {
  assert.equal(translate(EN, 'mission.hud.limit', { limit: 40 }), 'limit 40');
  assert.equal(translate(FR, 'mission.hud.limit', { limit: 40 }), 'limite 40');
  assert.equal(translate({}, 'mission.start'), FR['mission.start']);
  assert.equal(translate(EN, 'clé.inconnue'), 'clé.inconnue');
  assert.equal(translate(EN, 'mission.hud.limit', {}), 'limit {limit}', 'variable absente : laissée visible plutôt qu’effacée');
  assert.equal(t('mission.start'), 'Démarrer');
});

test('typographie française : espace insécable avant les signes doubles et le pourcentage', () => {
  for (const [key, text] of Object.entries(FR)) assert.doesNotMatch(text, / [?!:;%]/, `${key} : espace sécable avant un signe double`);
  assert.match(FR['mission.result.title'], / %/);
});

test('chaque clé citée dans le document existe dans les deux langues', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const keys = [...html.matchAll(/data-i18n(?:-html|-aria-label|-title|-content|-placeholder)?="([^"]+)"/g)].map(match => match[1]);
  assert.ok(keys.length > 40, `${keys.length} clés dans index.html`);
  for (const key of keys) { assert.ok(key in FR, `clé absente du français : ${key}`); assert.ok(key in EN, `clé absente de l’anglais : ${key}`); }
});
