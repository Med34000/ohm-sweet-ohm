# Ohm Sweet Ohm : l'électrique, de l'intérieur

[![CI](https://github.com/Med34000/ohm-sweet-ohm/actions/workflows/ci.yml/badge.svg)](https://github.com/Med34000/ohm-sweet-ohm/actions/workflows/ci.yml)
[![Licence MIT](https://img.shields.io/badge/code-MIT-b9f35c.svg)](LICENSE)
![Sans build](https://img.shields.io/badge/build-aucun-3ad6ff.svg)
![Langues](https://img.shields.io/badge/langues-FR%20%C2%B7%20EN-ffad3a.svg)

Simulation 3D pédagogique pour comprendre comment fonctionne une voiture électrique : recharge, batterie, onduleur, moteur, traction et **freinage régénératif** (« et si ralentir rechargeait la batterie ? »).

**Démo en ligne : https://ohm-sweet-ohm.netlify.app** · [English version](https://ohm-sweet-ohm.netlify.app/?lang=en)

![Voiture électrique vue en transparence : l'énergie circule entre la batterie, le moteur et les roues](assets/social/og-image.jpg)

*English: an interactive 3D educational simulation of how an electric car works (charging, battery pack, inverter, permanent-magnet motor, regenerative braking), with a driving mission over a mountain pass. Runs in the browser, no build step, no account, no tracking. The interface is available in French (reference) and English; the code is MIT. See [English summary](#english-summary).*

## Ce que tu peux faire

- **Voir l'histoire en 51 secondes** : 9 chapitres guidés, de la recharge au freinage régénératif.
- **Explorer librement** trois dispositions : **Voiture**, **Chaîne électrique**, **Éclaté technique** (151 pièces explorables).
- **Recharger** : brancher le câble et suivre l'énergie de la borne à la batterie (AC puis DC).
- **Rouler** : de 0 à 130 km/h, avec la conduite à une pédale. La route défile à la vitesse réelle ; pied levé, le moteur devient générateur et renvoie de l'énergie vers la batterie.
- **Lire ton bilan** : ce que tu as dépensé, ce que tes ralentissements ont récupéré, et la part rendue à la batterie.
- **Le secret du moteur** : trois courants, champ magnétique tournant, rotor à aimants, puis fonctionnement en générateur.
- **Relever le défi** : la mission de conduite **« Le col de l'Ohm »** ou un quiz de trois questions.
- **Écouter** : moteur, récupération, recharge et contacteurs, synthétisés en direct (son coupé par défaut).

Les explications partent de zéro, avec plus de détails à la demande.

## La mission : le col de l'Ohm

![Passage du col : la batterie baisse en montée, puis remonte dès que la pente entraîne le moteur](docs/media/col-de-l-ohm.gif)

620 m à gravir, puis à redescendre. En montée, la batterie paie chaque mètre gagné ; en descente, la pente entraîne le moteur et la jauge **remonte**. À l'arrivée, le bilan répond à la question du projet avec tes propres chiffres : combien d'énergie la descente t'a rendue, et ce qui serait parti en chaleur dans des freins classiques.

Trois étoiles à décrocher, une par idée à retenir :

1. **Arriver** au village, de l'autre côté du col.
2. **Garder les freins froids** : lever le pied avant les lacets, pour que ce soit le moteur qui freine.
3. **Rester sobre** sans traîner : inutile de rouler à la limite, l'air coûte cher.

| En descente | Le bilan | Sur téléphone |
|---|---|---|
| ![Descente du col : le moteur retient la voiture, la batterie remonte](docs/media/mission-descente.jpg) | ![Carte de résultat avec trois étoiles](docs/media/mission-resultat.jpg) | ![Accueil, mission et résultat sur téléphone](docs/media/mobile.jpg) |

Le parcours est fictif (le sommet culmine à 1 827 m : l'année où Georg Ohm publie sa loi) et le trajet est accéléré 25 fois. Le bilan d'énergie, lui, se referme à chaque pas de calcul : c'est vérifié par les tests.

## Dans le laboratoire

| Le courant en conduite, avec le bilan | Le secret du moteur |
|---|---|
| ![Mode Courant : 71 kW sortent de la batterie, bilan dépensé et récupéré](docs/media/courant.jpg) | ![Moteur en coupe : champ magnétique tournant et rotor](docs/media/moteur.jpg) |

## Lancer en local

Aucune dépendance à installer : c'est du JavaScript natif (modules ES) avec Three.js r164 fourni dans `libs/`.

```sh
npm start            # serveur statique local sur http://127.0.0.1:8131
npm test             # 125 tests (node --test)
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
| `?part=motor`, `battery`, `bms`, `inverter`, `charger`, `hv`, `reduction`, `wheel` | Ouvre la fiche d'une pièce |
| `?lang=fr`, `?lang=en` | Choisit la langue (sinon : celle du navigateur) |
| `?story=1`, `?story=0` | Force ou empêche le démarrage de l'histoire |
| `?story=clip&from=5&to=8` | Histoire sans interface, sur les chapitres voulus (enregistrement d'écran) |
| `?motion=reduce` | Mouvements réduits, comme le réglage du système |
| `?debug` | Expose `window.__elan` pour les mesures |

## Raccourcis clavier

| Touche | Action |
|---|---|
| `1` `2` `3` | Recharger · Rouler · Récupérer |
| `↑` `↓` (ou `W` `S`) | Accélérer · lever le pied |
| `0` | Lever complètement le pied |
| `Espace` | Pause |
| `C` | Voir le courant |
| `M` | Son |
| `H` | Histoire |
| `G` | Le col de l'Ohm |
| `?` | Afficher les raccourcis |
| `Échap` | Fermer, revenir |

## Structure

| Dossier | Contenu |
|---|---|
| `index.html`, `css/` | Interface |
| `js/main.js`, `js/scene.js`, `js/story.js` | Déroulement, scène 3D, histoire guidée |
| `js/mission.js`, `js/mission-ui.js` | Mission du col : logique pure, puis tableau de bord |
| `js/simulation/` | Physique simplifiée : laboratoire (`vehicle.js`) et parcours en pente (`route.js`) |
| `js/models/`, `js/data/` | Maquettes 3D procédurales, topologie électrique, leçons |
| `js/visuals/` | Flux d'énergie, hologramme, route, ambiance, qualité adaptative |
| `js/audio/` | Son procédural (Web Audio, aucun fichier) |
| `js/i18n/` | Langues : choix, dictionnaires FR et EN, contenu pédagogique anglais |
| `assets/web/` | Modèles 3D optimisés (carrosserie, roues, borne, carters moteur) |
| `assets/icons/`, `assets/social/` | Icônes de l'application, image d'aperçu des partages |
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
- Détail complet et à jour dans [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). Ce fichier décrit aussi des modèles historiques qui ne sont pas inclus dans ce dépôt.
- Les roues, la borne et les carters moteur sont des créations originales du projet.

## Auteur

Médéric Morin, [IAtelier](https://iatelier.ch) : accompagnement digital et IA pour TPE et PME. Projet réalisé avec l'aide de l'IA, sans être développeur de formation.

Suivre le projet sur X : [@Med_34000](https://x.com/Med_34000)

## English summary

**Ohm Sweet Ohm** is a free, browser-based 3D model that explains how an electric car works, for anyone aged 12 and up.

- **Watch the story in 51 seconds**: nine guided chapters, from the plug to regenerative braking.
- **Explore freely**: car, electric drivetrain or exploded view, with 151 parts to inspect.
- **Charge, drive, recover**: follow the energy in real time and read your own energy balance.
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

---

*Dernière mise à jour : 2026-12-01 ≈ 22:25 (Europe/Zurich) — Claude (Cowork) — Anthropic, Claude Fable 5.2, pour Médéric Morin.*
