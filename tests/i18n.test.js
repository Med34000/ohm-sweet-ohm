// 2026-12-01 ≈21:50 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 :
// langues : choix, repli, parité des dictionnaires et balises du document.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { LANGUAGES, DICTIONARIES, detectLanguage, isRobot, translate, lang, t } from '../js/i18n/index.js';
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

test('les robots indexent la page de référence en français, et l’anglais sous son adresse', async () => {
  assert.equal(isRobot('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), true);
  assert.equal(isRobot('Twitterbot/1.0'), true); assert.equal(isRobot('facebookexternalhit/1.1'), true);
  assert.equal(isRobot('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15'), false);
  assert.equal(isRobot(undefined), false);
  assert.equal(detectLanguage({ preferred: ['en-US'], robot: true }), 'fr');
  assert.equal(detectLanguage({ stored: 'en', preferred: ['en-US'], robot: true }), 'fr');
  assert.equal(detectLanguage({ search: '?lang=en', robot: true }), 'en', 'l’adresse explicite reste prioritaire');
  // Le script du document (avant l’affichage) applique la même liste de robots que le module.
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const source = await readFile(new URL('../js/i18n/index.js', import.meta.url), 'utf8');
  const pattern = /\/bot\|crawl[^/]+\/i/;
  assert.equal(html.match(pattern)?.[0], source.match(pattern)?.[0], 'même expression dans index.html et js/i18n/index.js');
  assert.ok(html.includes('hreflang="en" href="https://ohm-sweet-ohm.netlify.app/?lang=en"'));
});

async function documentKeys() {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  return [...html.matchAll(/data-i18n(?:-html|-aria-label|-title|-content|-placeholder)?="([^"]+)"/g)].map(match => match[1]);
}

test('l’anglais couvre tout le français, plus les textes écrits dans le document', async () => {
  const fromDocument = new Set(await documentKeys());
  for (const key of Object.keys(FR)) {
    assert.ok(key in EN, `clé absente de l’anglais : ${key}`);
    assert.ok(FR[key].trim() && EN[key].trim(), `${key} : texte vide`);
    assert.deepEqual(placeholders(EN[key]), placeholders(FR[key]), `${key} : variables différentes`);
  }
  // Aucune traduction orpheline : chaque clé anglaise sert au script (donc existe en français) ou au document.
  for (const key of Object.keys(EN)) assert.ok(key in FR || fromDocument.has(key), `clé anglaise sans usage : ${key}`);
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

test('chaque clé citée dans le document est traduite, et chaque clé appelée par les scripts existe', async () => {
  const keys = await documentKeys();
  assert.ok(keys.length > 120, `${keys.length} clés dans index.html`);
  for (const key of keys) assert.ok(key in EN, `clé du document absente de l’anglais : ${key}`);
  // Appels t('clé') littéraux dans les scripts : la clé doit exister en français.
  for (const file of ['main.js', 'mission-ui.js', 'scene.js']) {
    const source = await readFile(new URL(`../js/${file}`, import.meta.url), 'utf8');
    for (const [, key] of source.matchAll(/\bt\('([a-z0-9.\-]+)'/gi)) assert.ok(key in FR, `${file} : clé inconnue ${key}`);
  }
});

test('le contenu pédagogique anglais reflète exactement la structure française', async () => {
  const { STORY_EN, MODES_EN, PARTS_EN, LESSONS_EN, QUESTIONS_EN, STOPS_EN, PIECES_EN } = await import('../js/i18n/content-en.js');
  const { STORY_STEPS } = await import('../js/story.js');
  const { TECHNICAL_PARTS, LESSONS } = await import('../js/data/technical-lessons.js');
  const { ENERGY_ROUTES } = await import('../js/data/energy-routes.js');
  assert.deepEqual(Object.keys(STORY_EN), STORY_STEPS.map(step => step.id));
  for (const words of Object.values(STORY_EN)) assert.ok(words.kicker && words.title && words.text);
  assert.deepEqual(Object.keys(MODES_EN), ['charge', 'drive', 'regen']);
  for (const key of Object.keys(TECHNICAL_PARTS)) {
    const fr = TECHNICAL_PARTS[key], en = PARTS_EN[key];
    assert.ok(en, `fiche ${key} traduite`);
    assert.equal(en.diagram.length, fr.diagram.length, `${key} : schéma`);
    const paragraphs = html => (html.match(/<p\b/g) || []).length, notes = html => (html.match(/class="tech-note"/g) || []).length;
    assert.equal(paragraphs(en.technical), paragraphs(fr.technical), `${key} : même nombre de paragraphes`);
    assert.equal(notes(en.technical), notes(fr.technical), `${key} : la réserve « illustratif » est conservée`);
  }
  for (const key of ['chargePort', 'reduction', 'wheel']) assert.ok(PARTS_EN[key]?.name && PARTS_EN[key].technical, `fiche ${key}`);
  assert.deepEqual(Object.keys(LESSONS_EN).sort(), Object.keys(LESSONS).sort());
  for (const [part, steps] of Object.entries(LESSONS)) {
    assert.equal(LESSONS_EN[part].length, steps.length, `${part} : même nombre d’étapes`);
    steps.forEach((step, index) => assert.equal(LESSONS_EN[part][index].labels.length, step.labels.length, `${part}/${step.id} : mêmes repères`));
  }
  assert.equal(QUESTIONS_EN.length, 3);
  for (const question of QUESTIONS_EN) { assert.equal(question.options.length, 3); assert.ok(!('correct' in question), 'la bonne réponse reste celle du français'); }
  for (const [route, { stops }] of Object.entries(ENERGY_ROUTES)) assert.deepEqual(Object.keys(STOPS_EN[route]), stops.map(stop => stop.id), `étapes ${route}`);
  // Les chiffres cités dans une fiche ne changent pas d’une langue à l’autre.
  const digits = text => (text.replace(/<[^>]+>/g, '').match(/\d[\d\s.,]*\d|\d/g) || []).map(value => value.replace(/[\s.,\u00a0\u202f]/g, '')).sort();
  for (const key of Object.keys(TECHNICAL_PARTS)) assert.deepEqual(digits(PARTS_EN[key].technical), digits(TECHNICAL_PARTS[key].technical), `${key} : mêmes valeurs`);
  assert.ok(Object.keys(PIECES_EN).length > 150);
  for (const [fr, en] of Object.entries(PIECES_EN)) assert.ok(fr.trim() && en.trim());
});

test('hors de l’anglais, le contenu d’origine est renvoyé tel quel', async () => {
  const { localizeModes, localizeParts, localizeLessons, localizeQuestions, storyCopy, stopCopy, pieceLabel } = await import('../js/i18n/content.js');
  const sample = { a: { title: 'Titre' } }, list = [{ text: 'Question' }];
  assert.equal(localizeModes(sample), sample); assert.equal(localizeParts(sample), sample); assert.equal(localizeLessons(sample), sample); assert.equal(localizeQuestions(list), list);
  assert.deepEqual(storyCopy({ id: 'intro', kicker: 'K', title: 'T', text: 'X' }), { kicker: 'K', title: 'T', text: 'X' });
  assert.deepEqual(stopCopy('drive', { id: 'motor', label: 'Moteur', detail: 'courant → rotation' }), { label: 'Moteur', detail: 'courant → rotation' });
  assert.equal(pieceLabel('Disque de frein'), 'Disque de frein');
});

// 2026-12-02 ≈09:05 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 :
// le tableau de bord d’Énergie réserve deux lignes au texte d’aide (environ 196 px à côté du curseur sur un écran de
// 1440 px). Un texte plus long passerait à trois lignes : ce garde-fou le signale avant la mise en ligne.
test('les textes d’aide d’Énergie tiennent dans la place réservée du tableau de bord', () => {
  const limits = { 'drive.hint.': 56, 'regen.hint.': 60, 'charge.hint.': 72 };
  for (const [name, table] of [['fr', FR], ['en', EN]]) {
    for (const [prefix, limit] of Object.entries(limits)) {
      const keys = Object.keys(table).filter(key => key.startsWith(prefix));
      assert.ok(keys.length >= 3, `${name} : textes ${prefix}* présents`);
      for (const key of keys) { const text = table[key].replace('{speed}', '130'); assert.ok(text.length <= limit, `${name} ${key} : ${text.length} caractères, ${limit} au plus`); }
    }
  }
});
