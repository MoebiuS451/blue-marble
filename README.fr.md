# Desktop Blue Marble
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Open Source](https://img.shields.io/badge/Open%20Source-yes-brightgreen.svg)](https://github.com/MoebiuS451/claude-desktop-blue-marble)
[![Claude Code mod](https://img.shields.io/badge/Claude%20Code-mod-d97757.svg)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-0.1.26-blue.svg)](.claude-plugin/plugin.json)
[![Claude desktop](https://img.shields.io/badge/app-Claude%20desktop-555.svg)](#installation)
[![Light + dark](https://img.shields.io/badge/theme-light%20%2B%20dark-2b5d8a.svg)](#clair-et-sombre)

*La Terre vue d'orbite derrière l'app Claude pour ordinateur.* Un mod Claude Code.

[English](README.md) (fait foi) | Français

![Gros plan sur le limbe avec un fil dans la palette par défaut Limb, Terre gelée au cache froid, face nocturne avec aurore, lever de soleil ; anneau de contexte partout](docs/preview.png?v=2026-11-30)

**Essayer dans un navigateur** : [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-blue-marble/main/web-version/index.html) fait tourner le même shader en direct dans une page, avec le pointeur, en mode sombre par défaut (`?mode=light` pour le mode clair, `?mode=auto` pour suivre le système).

## Ce qu'il fait

- **Un globe calculé sur le GPU**, pixel par pixel : une fine atmosphère au limbe, le reflet du soleil sur les océans, deux couches de nuages qui tournent indépendamment du sol, une légère phosphorescence des nuages et une aurore côté nuit, la Lune, le Soleil qui se lève derrière la planète avec ses reflets d'objectif.
- **Six séquences de caméra lentes** en boucle, chacune par un fondu au noir : **glint, disc, quarter, limb, night, sunrise** ; ou une seule tenue.
- **Le mode clair ou sombre de l'app, suivi** (voir [Clair et sombre](#clair-et-sombre)) : en clair, la Terre s'affiche à moitié voilée sur une page blanche, plus calme derrière le texte.
- **Quatre palettes sombres et trois claires** pour la conversation au-dessus de la Terre, avec un verre de transparence réglable.
- **La jauge de contexte, un anneau d'orbite.** Un fin anneau autour de la Terre se remplit à mesure que le contexte approche du seuil de relance du fil (Opus ~250K, Sonnet ~200K, Haiku 70 % de la fenêtre) : vert, ambre dès 60 %, rouge au-delà, avec un second tour et une pulsation lente. Masqué sur la séquence limb.
- **Cache froid.** Après une heure sans requête (la durée de vie du cache de prompt), toute la planète gèle : une seule gamme de bleu glacé au lieu de ses couleurs, ou une encre bleue sur papier pâle en clair. Elle dégèle à la requête suivante.
- **Le pointeur.** Il enroule les nuages en un cyclone autour d'un œil dégagé, qui le suit sur le globe. Un clic y fait naître un orage, avec des éclairs dans les nuages, qui s'apaise en quelques secondes ; jusqu'à quatre à la fois.
- **Claude au travail.** Pendant que Claude réfléchit ou appelle des outils, des orages se forment sur la Terre, éclairs à l'intérieur, de plus en plus souvent à mesure qu'il travaille (plus lentement quand il écrit) ; chaque appel d'outil frappe l'orage le plus récent d'un éclair vif. À la réponse, les nuages s'enroulent en un cyclone au centre des orages, puis se défont.

Hommage indirect à Gaia, le visualiseur musical Terre réalisé par Q-Games pour la PlayStation 3 (firmware 2.10, 2007), qui s'appuyait sur l'imagerie NASA Blue Marble. Œuvre indépendante : rien n'en est repris, ni image, ni code.

## La conversation sur la Terre

Maquettes du fil dans chaque palette, sur un vrai rendu de la Terre (la mise en page de l'app diffère dans le détail) :

![Les quatre palettes sombres (limb, terminator, mission, aurora) et les trois claires sur la Terre voilée (stratus, albedo, cyanotype)](docs/mockup-palettes.png?v=2026-12-01)

Les quatre réglages du verre, de `transparent` à `frosted`, en sombre (limb) et en clair (albedo) :

![Le verre derrière la conversation : transparent, clear, normal, frosted, en sombre et en clair](docs/mockup-glass.png?v=2026-12-01)

## Installation

Prérequis : Claude Code 2.1.275 ou ultérieur, par l'app Claude pour ordinateur ou en ligne de commande. Le dépôt est public : aucun compte GitHub n'est nécessaire. Le plugin s'appelle `desktop-blue-marble` ; il figure, avec les autres thèmes Desktop, dans la marketplace `moebius451`, `MoebiuS451/claude-plugins`.

Déjà installé depuis la marketplace propre à ce dépôt (`desktop-blue-marble@desktop-blue-marble`) ? Il continue de marcher et de se mettre à jour ; pour passer à `moebius451`, le désinstaller, puis l'installer comme ci-dessous (les réglages suivent le nom du plugin).

### Dans l'app Claude pour ordinateur (onglet Code)

`/plugin` ne fonctionne pas dans la zone de saisie de l'app : installer par les menus.

1. Cliquer sur **+** à côté de la zone de saisie, puis **Plugins**.
2. Choisir **Add marketplace** et saisir `MoebiuS451/claude-plugins`.
3. Choisir **Add plugin**, puis **desktop-blue-marble**, et accepter la portée utilisateur.
4. Quitter complètement l'app (icône de la zone de notification comprise) et la rouvrir : chaque fil garde la version du plugin de son démarrage.

### Dans un terminal (PowerShell, ou un shell sous macOS ou Linux)

1. Ajouter la marketplace :

```
claude plugin marketplace add MoebiuS451/claude-plugins
```

2. Installer le plugin (portée utilisateur) :

```
claude plugin install desktop-blue-marble@moebius451
```

3. Vérifier :

```
claude plugin list
```

Attendu : `desktop-blue-marble@moebius451`, `Scope: user`, `Status: enabled`.

4. Quitter complètement l'app Claude et la rouvrir, ou ouvrir une nouvelle session de terminal.

Installé en portée utilisateur depuis un terminal, le mod se charge aussi dans les fils de l'app.

**Dans une session Claude Code en terminal**, la même chose en une ligne : `/plugin install desktop-blue-marble --marketplace MoebiuS451/claude-plugins`. Avec les deux commandes `/plugin` (`/plugin marketplace add …`, puis `/plugin install …`), les envoyer **une par une** : attendre la fin de la première (répondre `y` à *Add marketplace?*) ; collées ensemble, la seconde ligne n'est pas exécutée.

Un seul mod de fond à la fois : désactiver tout autre thème de fond (matrix-rain par exemple).

### Mise à jour

```
claude plugin marketplace update moebius451
```

```
claude plugin update desktop-blue-marble@moebius451
```

Puis redémarrer l'app. Le bouton **Update** de la page du plugin dans l'app compare avec la copie locale de la marketplace, pas avec GitHub : il reste grisé tant que la première commande n'a pas tourné.

### Mises à jour automatiques

Pour une marketplace tierce, elles sont désactivées par défaut. Pour les activer, fusionner dans `~/.claude/settings.json` (`%USERPROFILE%\.claude\settings.json` sous Windows) :

```json
{
  "env": { "FORCE_AUTOUPDATE_PLUGINS": "1" },
  "extraKnownMarketplaces": {
    "moebius451": {
      "source": { "source": "github", "repo": "MoebiuS451/claude-plugins" },
      "autoUpdate": true
    }
  }
}
```

`FORCE_AUTOUPDATE_PLUGINS` est nécessaire avec l'app, qui lance Claude Code mises à jour automatiques désactivées.

### Désinstallation

```
claude plugin uninstall desktop-blue-marble@moebius451
```

## Réglages

Deux voies :

1. **La boîte de dialogue.** App : **+** à côté de la zone de saisie, **Plugins**, puis **desktop-blue-marble** et ses réglages ; enregistrer, puis ouvrir un nouveau fil. Session en terminal : `/plugin`, **Installed**, **desktop-blue-marble**, **Configure**. Depuis un shell : `claude plugin configure desktop-blue-marble@moebius451`. Ces réglages sont gardés par Claude Code et valent pour tout nouveau fil.
2. **La commande, en direct.** Dans n'importe quel fil, `/desktop-blue-marble` liste les réglages et leur valeur ; `/desktop-blue-marble <réglage> <valeur>` en change un aussitôt, par exemple `/desktop-blue-marble sequence night`, `/desktop-blue-marble palette aurora`, `/desktop-blue-marble veil frosted`. Le changement est gardé par le mod d'un fil à l'autre et prime sur la boîte de dialogue jusqu'à `/desktop-blue-marble reset`. Trois aperçus ne valent que pour le fil : `/desktop-blue-marble cold on` (la Terre gelée), `/desktop-blue-marble fill 1.05` (l'anneau au-delà du seuil) et `/desktop-blue-marble think demo` (Claude au travail : 36 s de réflexion, d'appels d'outils, d'écriture et la réponse ; aussi `think on`, `tool`, `answer`, `off`, `auto`). La commande marche aussi là où l'app n'affiche pas de page de réglages, comme un mod chargé pour une session.

| Réglage (nom de commande) | Valeurs (défaut en gras) | Effet |
| :-- | :-- | :-- |
| Clair ou sombre (`mode`) | **auto**, dark, light | auto suit l'app. dark ou light en impose un et teinte le verre à la palette. |
| Palette sombre (`palette`) | **limb**, terminator, mission, aurora | La conversation en mode sombre. limb : noir bleuté, accent bleu atmosphère. terminator : plus chaud, accent ambre de lever de soleil, titres à empattements. mission : graphite neutre, titres à chasse fixe. aurora : noir sarcelle, accent vert d'aurore, touches violettes. |
| Palette claire (`paper`) | stratus, **albedo**, cyanotype | La conversation en mode clair. stratus : page gris-bleu froid, accent bleu atmosphère. albedo : page blanche, encre graphite, accent orange brûlé, titres à empattements. cyanotype : blanc de bleu d'architecte, encre bleu de Prusse, titres à chasse fixe. |
| Séquence (`sequence`) | **cycle**, glint, disc, quarter, limb, night, sunrise | Les six à tour de rôle, ou une seule tenue. |
| Rythme (`pace`) | slow, **normal**, fast | Environ 80, 48 ou 30 secondes par séquence. |
| Nuages (`clouds`) | none, light, normal, **heavy** | Couverture nuageuse. |
| Halo (`glow`) | soft, **normal**, strong | Atmosphère, éblouissement du soleil, reflets d'objectif. |
| Lueur nocturne (`nightglow`) | off, soft, **normal**, bright | Légère phosphorescence des nuages côté nuit. |
| Luminosité (`brightness`) | dim, **normal**, bright | Exposition de la Terre derrière le texte. |
| Taille de la Terre (`scale`) | large, medium, **small**, smaller, tiny | 1, ~0,7, 0,5, ~0,35, 0,25 du cadrage d'origine. Moins large que 1,5 fois la colonne de conversation, son centre se cale sur le bord gauche ou droit de la colonne, un côté tiré au sort à chaque séquence. |
| Verre (`veil`) | transparent, clear, **normal**, frosted | Combien le verre voile la Terre derrière la conversation, à flou égal (voir les maquettes). |
| Présence de la Terre (`presence`) | **auto**, 100, 70, 50, 30, -100 | Part de Terre visible, comme si elle était en partie transparente sur la page blanche en clair ou sur le noir en sombre ; plus le chiffre est bas, plus elle est pâle et grise. auto : 100 en sombre, 50 en clair. Un chiffre s'applique aux deux modes. -100 : le négatif photographique de toute la scène (espace blanc, Terre sable et ambre, étoiles sombres). |
| Aurore (`aurora`) | **on**, off | Aurore autour du pôle Nord pendant la séquence de nuit. |
| Jauge de contexte (`gauge`) | **on**, off | L'anneau d'orbite. |
| Orages du pointeur (`pointer`) | **on**, off | Un cyclone sous le pointeur, des orages au clic. |
| Étoiles (`stars`) | **on**, off | Étoiles discrètes (l'original n'en montrait pas). |
| Claude au travail (`thinking`) | **on**, off | Orages pendant que Claude travaille, un éclair à chaque appel d'outil, un cyclone à la réponse. |

### Clair et sombre

Avec `mode` sur **auto** (par défaut), le mod suit le mode clair ou sombre choisi dans l'app et n'en impose aucun. En sombre, la Terre en couleurs vraies sur le noir de l'espace. En clair, la Terre sur une page blanche, à moitié voilée, comme si elle était en partie transparente : couleurs plus pâles et un peu plus grises, côté nuit gris moyen plutôt que noir, sans étoiles ; l'anneau de contexte garde ses couleurs. `presence` règle la part de Terre visible. Chaque mode a ses palettes, choisies séparément (`palette`, `paper`). `dark` ou `light` impose un mode quel que soit celui de l'app. Sous Réduire les animations ou sur GPU faible, la carte plate s'affiche en couleurs vraies dans les deux modes.

## Prérequis

L'app Claude pour ordinateur avec un GPU qui fait tourner les shaders de thème : environ 10 ms par image à 30 i/s sur un GPU rapide. Sur un GPU faible, sous Réduire les animations, ou sans shaders, l'app affiche à la place la carte du monde à plat, en silhouette sombre et discrète. Pas de version mobile : les apps Claude mobiles n'installent pas de plugins.

## Fonctionnement

Le fond de l'app n'accepte aucune image matricielle : seulement du SVG vectoriel pur (131 072 caractères au plus) et un shader qui peut lire ce SVG. Les terres viennent donc de la mosaïque NASA Blue Marble Next Generation, postérisée en quelques couleurs et tracée en couches vectorielles (`gen-photo.py`), découpée sur les côtes Natural Earth au 1:50m ; la mer est laissée transparente et peinte par le shader, qui enroule la carte sur une sphère. Nuages, éclairs et cyclones sont procéduraux. Le shader apprend le mode clair ou sombre de l'app en lisant deux points aux pôles de cette carte, qui passent au blanc en mode clair.

| Hook | Effet |
| --- | --- |
| `session.start` | Pose le thème (couleurs, styles des messages, verre sur le fond), enregistre `/desktop-blue-marble`, lit les réglages gardés et l'heure de la dernière requête du fil |
| `session.measure` | Lit la taille du contexte, pour la jauge |
| `turn.start`, `turn.complete` | Claude au travail : début ou fin du tour du fil principal (sous-agents exclus) |
| `turn.step` | Note l'heure de chaque requête du fil principal (glace du cache froid) dans le stockage du mod ; lit si Claude réfléchit, écrit ou appelle un outil (la nature de chaque morceau seulement, jamais son contenu) |
| `classic.SessionStart` | Sur un fil repris, lit le temps écoulé depuis sa dernière réponse |
| `command.run` | Répond à `/desktop-blue-marble` |
| `ui.render` sur `Backdrop` | Dessine le globe par-dessus la carte vectorielle |

Aucun accès réseau, aucun processus, aucun fichier lu ni écrit sauf un : pour un fil dont le mod ne connaît pas l'heure de requête, il lit la date de dernière modification (jamais le contenu) du transcript de ce fil, pour reconnaître un cache froid. Seuls sont gardés les réglages changés par `/desktop-blue-marble` et l'heure de la dernière requête de chaque fil, dans le stockage du mod ; ces heures sont oubliées au bout de trois jours.

- `hooks/earth-shader.ts` : le shader (TypeScript sur `claude-code/shader`), contrôlé par `claude plugin validate`.
- `hooks/register.tsx` : le thème, les réglages, la commande et le fond.
- `hooks/scene.ts` : la carte générée ; `docs/map-preview.svg` est la même carte, à regarder.
- `gen-photo.py` : construit la carte (Pillow, NumPy, SciPy, scikit-image).
- `tools/preview.html` : copie WebGL du shader pour rendre des images hors de l'app (`light=1` le mode clair, `presence=0-4`) ; `shoot.ps1` rend des vues fixes, `mockups.ps1` les maquettes ci-dessus, `make-web.ps1` en tire `web-version/index.html`.

## Crédits et licence

- Auteur : **Olivier BERTHIER Msc** ([MoebiuS451](https://github.com/MoebiuS451)).
- Code : MIT, © Olivier BERTHIER Msc 2026. Voir [LICENSE](LICENSE).
- Imagerie des terres : NASA Earth Observatory, *Blue Marble: Next Generation* (juillet 2004), domaine public.
- Côtes : [Natural Earth](https://www.naturalearthdata.com/) 1:50m land, domaine public, lues dans le TopoJSON [world-atlas](https://github.com/topojson/world-atlas).
- `hooks/make-colors.js` : outil de couleurs de la skill plugin-authoring de Claude Code.

## Liens

- Dépôt : [MoebiuS451/claude-desktop-blue-marble](https://github.com/MoebiuS451/claude-desktop-blue-marble)
- Version web en direct : [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-blue-marble/main/web-version/index.html)
- Autres thèmes Claude desktop du même auteur : [claude-desktop-fourfiveone](https://github.com/MoebiuS451/claude-desktop-fourfiveone), [claude-desktop-event-horizon](https://github.com/MoebiuS451/claude-desktop-event-horizon), [claude-desktop-matrix-rain](https://github.com/MoebiuS451/claude-desktop-matrix-rain)
- Claude Code : [plugins](https://code.claude.com/docs/en/plugins), [marketplaces de plugins](https://code.claude.com/docs/en/plugin-marketplaces), [découvrir des plugins](https://code.claude.com/docs/en/discover-plugins)
