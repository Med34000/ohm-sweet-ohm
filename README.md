# Ohm Sweet Ohm : l'électrique, de l'intérieur

[![CI](https://github.com/Med34000/ohm-sweet-ohm/actions/workflows/ci.yml/badge.svg)](https://github.com/Med34000/ohm-sweet-ohm/actions/workflows/ci.yml)
[![Licence MIT](https://img.shields.io/badge/code-MIT-b9f35c.svg)](LICENSE)
![Sans build](https://img.shields.io/badge/build-aucun-3ad6ff.svg)
![Langues](https://img.shields.io/badge/langues-FR%20%C2%B7%20EN-ffad3a.svg)

Simulation 3D pédagogique pour comprendre comment fonctionne une voiture électrique : recharge, batterie, onduleur, moteur, traction et **freinage régénératif** (« et si ralentir rechargeait la batterie ? »).

**Démo en ligne : https://ohm-sweet-ohm.netlify.app** · [English version](https://ohm-sweet-ohm.netlify.app/?lang=en)

![Voiture électrique démontée : la carrosserie s'écarte au-dessus de l'habitacle, de la batterie et des roues](assets/social/og-image.jpg)

*English: an interactive 3D educational simulation of how an electric car works (charging, battery pack, inverter, permanent-magnet motor, regenerative braking), with a driving mission over a mountain pass. Runs in the browser, no build step, no account, no tracking. The interface is available in French (reference) and English; the code is MIT. See [English summary](#english-summary).*

## Ce que tu peux faire

Trois destinations, toujours au même endroit (en haut sur ordinateur, sous le pouce sur téléphone) :

- **Énergie** : le studio s'assombrit, la carrosserie devient un hologramme et l'énergie se suit des yeux. **Recharger** (de la borne à la batterie, AC puis DC), **Rouler** (de 0 à 130 km/h, conduite à une pédale, la route défile à la vitesse réelle), **Récupérer** (la voiture est lancée à 110 km/h, tu freines : le moteur devient générateur). Ton bilan s'affiche en direct : dépensé, récupéré, part rendue à la batterie. Le tableau de bord garde une largeur fixe : rien ne bouge sous le doigt quand un texte ou un chiffre change.
- **Anatomie** : un curseur, et la voiture **se démonte pour de bon**. La carrosserie s'écarte par familles (vitrage, capot, coffre, portes, caisse, boucliers, habitacle), puis la chaîne électrique s'ouvre à son tour. Chaque pièce porte un numéro, dans l'ordre du trajet de l'énergie, de la prise aux roues ; un clic ouvre sa fiche et ses étapes.
- **Défi** : la mission de conduite **« Le col de l'Ohm »** ou un quiz de trois questions.

Et aussi : **l'histoire en 51 secondes** (9 chapitres guidés, de la recharge au freinage régénératif), le **son** synthétisé en direct (coupé par défaut), quatre teintes de carrosserie et quatre points de vue.

Les explications partent de zéro, avec plus de détails à la demande.

## L'éclaté

![La voiture se démonte : carrosserie par familles, puis chaîne électrique](docs/media/eclate.gif)

| La planche, sur ordinateur | Sur téléphone |
|---|---|
| ![Éclaté légendé : familles de carrosserie à gauche, pièces numérotées de la chaîne électrique à droite](docs/media/anatomie.jpg) | ![Accueil, Énergie et Anatomie sur téléphone](docs/media/mobile.jpg) |

Les positions sont **illustratives**, comme sur une planche technique : ce n'est pas un plan de montage. Les 147 éléments de la carrosserie restent opaques pendant qu'ils s'écartent ; ils ne s'effacent qu'au second temps du curseur, pour laisser la place aux organes.

## La mission : le col de l'Ohm

![Du sommet à la descente : dès que la pente entraîne le moteur, la batterie remonte](docs/media/col-de-l-ohm.gif)

620 m à gravir, puis à redescendre. En montée, la batterie paie chaque mètre gagné ; en descente, la pente entraîne le moteur et la jauge **remonte**. À l'arrivée, le bilan répond à la question du projet avec tes propres chiffres : combien d'énergie la descente t'a rendue, et ce qui serait parti en chaleur dans des freins classiques.

Trois étoiles à décrocher, une par idée à retenir :

1. **Arriver** au village, de l'autre côté du col.
2. **Garder les freins froids** : lever le pied avant les lacets, pour que ce soit le moteur qui freine.
3. **Rester sobre** sans traîner : inutile de rouler à la limite, l'air coûte cher.

| En descente | Le bilan |
|---|---|
| ![Descente du col : le moteur retient la voiture, la batterie remonte](docs/media/mission-descente.jpg) | ![Carte de résultat avec trois étoiles](docs/media/mission-resultat.jpg) |

Le parcours est fictif (le sommet culmine à 1 827 m : l'année où Georg Ohm publie sa loi) et le trajet est accéléré 25 fois. Le bilan d'énergie, lui, se referme à chaque pas de calcul : c'est vérifié par les tests.

## L'énergie, les pièces

| Le courant en conduite, avec le bilan | Le moteur, pas à pas |
|---|---|
| ![Énergie, en conduite : la puissance sort de la batterie, le bilan dépensé et récupéré s'affiche](docs/media/courant.jpg) | ![Moteur en coupe : champ magnétique tournant et rotor](docs/media/moteur.jpg) |

## Lancer en local

Aucune dépendance à installer : c'est du JavaScript natif (modules ES) avec Three.js r164 fourni dans `libs/`.

```sh
npm start            # serveur statique local sur http://127.0.0.1:8131
npm test             # 138 tests (node --test)
npm run build:check  # contrôle du dossier de publication, sans rien écrire
npm run build        # prépare dist/ pour la mise en ligne
```

Il faut Node.js 22.15 ou plus récent (pour les tests) et Python 3 (pour le serveur local et le script de publication). Tu peux aussi servir le dossier avec n'importe quel serveur statique : les modules ES et les modèles `.glb` ne fonctionnent pas en ouvrant `index.html` directement depuis le disque.

## Liens directs

Ajoute ces paramètres à l'adresse du site pour arriver directement au bon endroit (pratique pour partager) :

| Paramètre | Effet |
|---|---|
| `?mission=col` | Ouvre la mission « Le col de l'Ohm » |
| `?mode=charge`, `?mode=drive`, `?mode=regen` | Ouvre un scénario : Recharger, Rouler, Récupérer |
| `?view=anatomy` | Ouvre l'Anatomie : la voiture se démonte |
| `?part=motor`, `battery`, `bms`, `inverter`, `charger`, `hv`, `reduction`, `wheel`, `chargePort` | Ouvre la fiche d'une pièce |
| `?lang=fr`, `?lang=en` | Choisit la langue (sinon : celle du navigateur) |
| `?story=1`, `?story=0` | Force ou empêche le démarrage de l'histoire |
| `?story=clip&from=5&to=8` | Histoire sans interface, sur les chapitres voulus (enregistrement d'écran) |
| `?motion=reduce` | Mouvements réduits, comme le réglage du système |
| `?debug` | Expose `window.__elan` pour les mesures |

## Raccourcis clavier

| Touche | Action |
|---|---|
| `1` `2` `3` | Recharger, rouler, récupérer |
| `↑` `↓` (ou `W` `S`) | Accélérer, lever le pied |
| `0` | Lever complètement le pied |
| `Espace` | Pause |
| `M` | Son |
| `H` | Histoire |
| `G` | Le col de l'Ohm |
| `?` | Afficher les raccourcis |
| `Échap` | Fermer, revenir |

## Structure

| Dossier | Contenu |
|---|---|
| `index.html`, `css/styles.css`, `css/overlays.css` | Interface : écrans principaux, puis histoire, mission, défis et dialogues |
| `js/callouts.js`, `js/visuals/exploded-body.js` | Éclaté : légende numérotée et traits de rappel, démontage de la carrosserie |
| `js/main.js`, `js/scene.js`, `js/story.js` | Déroulement, scène 3D, histoire guidée |
| `js/mission.js`, `js/mission-ui.js` | Mission du col : logique pure, puis tableau de bord |
| `js/simulation/` | Physique simplifiée : laboratoire (`vehicle.js`) et parcours en pente (`route.js`) |
| `js/models/`, `js/data/` | Maquettes 3D procédurales, topologie électrique, leçons |
| `js/visuals/` | Flux d'énergie, hologramme, route, ambiance, qualité adaptative |
| `js/audio/` | Son procédural (Web Audio, aucun fichier) |
| `js/i18n/` | Langues : choix, dictionnaires FR et EN, contenu pédagogique anglais |
| `assets/web/` | Modèles 3D optimisés (carrosserie, roues, borne, carters moteur) |
| `assets/icons/`, `assets/social/` | Icônes de l'application, image d'aperçu des partages |
| `assets/fonts/` | Bricolage Grotesque (police variable, licence OFL), servie par le site lui-même |
| `libs/` | Three.js r164 et chargeurs (MIT) |
| `tests/` | Tests automatisés |
| `tools/` | Scripts Blender de préparation des modèles, script de publication, outils de présentation |
| `docs/media/` | Captures utilisées par ce README |

## Mettre en ligne

Le site est statique. Deux façons de publier :

- **Dépôt manuel** : `npm run build` prépare `dist/` (liste de fichiers autorisés, références vérifiées), à déposer dans Netlify.
- **Depuis GitHub** : si le site Netlify est relié à ce dépôt, `netlify.toml` lance le même script à chaque fusion sur `main` et fournit une adresse d'aperçu pour chaque demande de fusion.

Les balises d'aperçu (Open Graph, adresse canonique, `sitemap.xml`, `robots.txt`) citent `https://ohm-sweet-ohm.netlify.app` : à remplacer si le site change de domaine. L'intégration continue (`.github/workflows/ci.yml`) lance les tests et le contrôle de publication à chaque envoi.

## Important : ce que c'est, et ce que ce n'est pas

- C'est une **maquette pédagogique**. Les valeurs sont **illustratives** : formes, quantités et proportions servent à expliquer, pas à reproduire une configuration technique exacte.
- Les effets (champ magnétique, flux d'énergie, route) sont des **annotations stylisées**, pas un calcul électromagnétique.
- La recharge est accélérée 120 fois et le trajet du col 25 fois. Le col de l'Ohm n'existe pas.
- Le son est synthétisé pour accompagner la lecture de la scène : ce n'est pas l'enregistrement d'un véhicule.
- Projet indépendant, **non affilié à Tesla**, ni à aucun constructeur. « Tesla » et « Model 3 » sont des marques de leurs titulaires.
- C'est un projet en cours : pas parfait, des choses à améliorer. Les retours sont bienvenus dans les [Issues](../../issues).

## Licences et crédits

- **Code** : [MIT](LICENSE) © 2026 Médéric Morin.
- **Carrosserie et habitacle** (`assets/web/elan-sedan.glb`) : dérivé de *Tesla 2018 Model 3* par **Ameer Studio**, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) ([source](https://sketchfab.com/3d-models/tesla-2018-model-3-5ef9b845aaf44203b6d04e2c677e444f)). Modifié (retrait des roues et du châssis, matériaux remplacés, simplification, compression). Cette licence ne couvre que ce modèle, pas le reste du projet.
- **Three.js** r164 : MIT, © three.js authors.
- **Bricolage Grotesque** (police de l'interface) : SIL Open Font License 1.1, © The Bricolage Grotesque Project Authors.
- Détail complet et à jour dans [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). Ce fichier décrit aussi des modèles historiques qui ne sont pas inclus dans ce dépôt.
- Les roues, la borne et les carters moteur sont des créations originales du projet.

## Auteur

Médéric Morin, [IAtelier](https://iatelier.ch) : accompagnement digital et IA pour TPE et PME. Projet réalisé avec l'aide de l'IA, sans être développeur de formation.

Suivre le projet sur X : [@Med_34000](https://x.com/Med_34000)

## English summary

**Ohm Sweet Ohm** is a free, browser-based 3D model that explains how an electric car works, for anyone aged 12 and up.

- **Watch the story in 51 seconds**: nine guided chapters, from the plug to regenerative braking.
- **Energy**: charge, drive, recover. Follow the energy in real time and read your own energy balance.
- **Anatomy**: drag one slider and the car really comes apart, bodywork first, then the electric drivetrain, with numbered parts to open.
- **Drive Ohm Pass**: climb 620 m, come back down, and see how much energy the descent gives back.
- **Keyboard, sound and deep links**: see the tables above (`?lang=en` switches the interface to English).

Everything is illustrative: values are chosen to explain, not to reproduce a specific vehicle. The project is independent and not affiliated with any manufacturer. Code is MIT; the body model is CC BY 4.0 (see credits above).

```sh
npm start   # http://127.0.0.1:8131
npm test    # node --test, no dependencies to install
```

## Historique des contributions

Registre central du projet : une ligne par série cohérente de modifications.

- 2026-10-05 vers 08:40 (Europe/Zurich) — Claude (Cowork) — Anthropic, variante exacte non exposée par l'environnement : mise à jour précédente de ce README pour la publication du dépôt.
- 2026-12-01 vers 22:25 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 : mission de conduite « Le col de l'Ohm » (physique en pente avec bilan fermé, profil d'altitude, étoiles, partage) ; route défilante et inclinaison selon la pente ; bilan d'énergie en direct ; raccourcis clavier ; son procédural ; version anglaise complète ; aperçu social, manifeste et icônes ; avancement réel du chargement ; intégration continue et `netlify.toml` ; 31 tests ajoutés (125 au total).
- 2026-12-02 vers 07:20 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 : refonte visuelle. Navigation en trois destinations (Énergie, Anatomie, Défi) et tableau de bord sur une rangée ; scène 3D plein écran cadrée dans la zone libre ; éclaté complet de la voiture (`js/visuals/exploded-body.js` : les 147 éléments de carrosserie s'écartent par familles, sans transparence, puis la chaîne électrique s'ouvre) avec légende numérotée et traits de rappel (`js/callouts.js`) ; fiches de pièce en une étape, avec pièce précédente et suivante ; peinture, vitrage et rendu des teintes revus ; police Bricolage Grotesque servie localement (OFL) ; disposition compacte pour téléphone et tablette tenue debout ; histoire, mission et défis repris dans le même style ; libellés sans capitales ni pictogrammes de police ; 10 tests ajoutés (135 au total).
- 2026-12-02 vers 08:00 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 : retours de Médéric sur l'Énergie. Récupérer : freinage régénératif plus progressif (environ 25 s d'arrêt au réglage par défaut, contre moins de 10 s) et mise en vitesse à 110 km/h à l'entrée du scénario ou sur « Relancer », l'énergie de cet élan étant prélevée dans la batterie et comptée au bilan. Rouler : un texte près de la pédale explique l'allure visée et la conduite à une pédale (lever le pied recharge). 2 tests ajoutés (137 au total).
- 2026-12-02 vers 09:05 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2 : retour de Médéric, tout se décalait en bougeant l'accélérateur. Cause : le tableau de bord d'Énergie se dimensionnait sur son contenu, donc chaque changement de texte d'aide, l'apparition du bilan ou un chiffre de plus déplaçait le curseur sous le doigt (70 px mesurés à 1440 px). Correction : largeur fixe, curseur de 150 px, places réservées pour la vitesse, la batterie et le bilan (affiché à zéro dès Rouler, part rendue intégrée à « Récupéré »), hauteur de rangée figée ; sur téléphone, les trois gestes ont la même silhouette et « Relancer » ne rajoute plus de rangée. Textes d'aide raccourcis et test de longueur. Le bandeau de puissance garde la largeur de trois chiffres (il ne tremble plus à chaque kilowatt). Au passage : les commandes du bas ne font plus sortir de la fiche des liaisons haute tension. Mesuré de 320 à 1920 px, français et anglais : position du tableau de bord, des onglets et du curseur identique dans tous les états.

---

*Dernière mise à jour : 2026-12-02 ≈ 08:00 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2, pour Médéric Morin.*
