# Blue Marble

*[English version](README.md) (fait foi)*

![Gros plan sur le limbe avec un fil dans la palette par défaut Limb, Terre gelée au cache froid, face nocturne avec aurore, lever de soleil ; anneau de contexte partout](docs/preview.png?v=2026-11-30)

Un mod Claude Code qui place la Terre, vue d'orbite, derrière l'app Claude pour ordinateur. Le globe est
calculé pixel par pixel sur le GPU :
- une fine atmosphère au limbe ;
- le reflet du soleil sur les océans ;
- deux couches de nuages qui tournent indépendamment du sol ;
- une légère phosphorescence des nuages et une aurore côté nuit ;
- la Lune, et le Soleil qui se lève derrière la planète avec ses reflets d'objectif.

Six séquences de caméra lentes s'enchaînent, chacune par un fondu au noir : **glint, disc, quarter, limb, night,
sunrise**. La conversation s'affiche sur un verre sombre par-dessus.

Le pointeur promène un orage sur le globe, avec des éclairs qui s'allument dans les nuages. Un clic fait naître
un cyclone autour d'un œil dégagé, qui se défait en une demi-minute ; jusqu'à quatre peuvent coexister.

Hommage indirect à Gaia, le visualiseur musical Terre réalisé par Q-Games pour la PlayStation 3 (firmware 2.10,
2007), qui s'appuyait sur l'imagerie NASA Blue Marble. Œuvre indépendante : rien n'en est repris, ni image, ni code.

## Installation

Dans un terminal, avec Claude Code 2.1.275 ou ultérieur :

```sh
claude plugin marketplace add MoebiuS451/claude-desktop-blue-marble
claude plugin install blue-marble@blue-marble
```

Ou, à l'invite de Claude Code : `/plugin install blue-marble --marketplace MoebiuS451/claude-desktop-blue-marble`.

Ouvrez ensuite une nouvelle session dans l'app Claude pour ordinateur. Un autre mod de thème qui dessine le fond
(comme matrix-rain) entre en concurrence avec celui-ci : désactivez-le d'abord.

Mises à jour : une marketplace tierce ne se met pas à jour seule par défaut. Deux réglages sont nécessaires :
- activer `"autoUpdate": true` sur la marketplace ;
- ajouter `"env": { "FORCE_AUTOUPDATE_PLUGINS": "1" }` dans `~/.claude/settings.json`, car l'app pour
  ordinateur lance Claude Code avec `DISABLE_AUTOUPDATER=1`.

À défaut, lancez `claude plugin marketplace update blue-marble` à la main.

## Réglages

`claude plugin configure blue-marble@blue-marble`, ou les réglages du plugin dans l'app. Les noms et les
valeurs restent en anglais.

| Réglage | Valeurs | Défaut | Effet |
| --- | --- | --- | --- |
| `palette` | `limb`, `terminator`, `mission`, `aurora` | `limb` | Couleurs de l'interface : bleu d'atmosphère ; ambre du lever avec titres serif ; graphite neutre avec titres mono ; sarcelle profond, vert d'aurore et violet |
| `sequence` | `cycle`, `glint`, `disc`, `quarter`, `limb`, `night`, `sunrise` | `cycle` | Les six à la suite, ou une seule fixe |
| `pace` | `slow`, `normal`, `fast` | `normal` | Environ 80, 48 ou 30 secondes par séquence |
| `clouds` | `none`, `light`, `normal`, `heavy` | `heavy` | Couverture nuageuse |
| `glow` | `soft`, `normal`, `strong` | `normal` | Atmosphère, éblouissement, reflets d'objectif |
| `nightglow` | `off`, `soft`, `normal`, `bright` | `normal` | Légère phosphorescence des nuages côté nuit |
| `brightness` | `dim`, `normal`, `bright` | `normal` | Exposition de la Terre derrière le texte |
| `scale` | `large`, `medium`, `small`, `smaller`, `tiny` | `small` | Taille de la Terre à l'écran : 1, ~0,7, 0,5, ~0,35, 0,25 du cadrage d'origine. Plus étroite que 1,5 fois la colonne de discussion, elle se centre sur le bord gauche ou droit de la colonne, au hasard à chaque séquence |
| `veil` | `transparent`, `clear`, `normal`, `frosted` | `normal` | Assombrissement de la Terre par le verre sombre derrière la conversation (flou identique) : environ 70 %, 55 %, 38 %, 22 % de l'image transparaît |
| `gauge` | `true`, `false` | `true` | Jauge de contexte : un fin anneau d'orbite qui se remplit à l'approche du seuil de relance du fil (Opus ~250K, Sonnet ~200K, Haiku 70 %) ; vert, ambre dès 60 %, rouge au-delà avec un second tour et une pulsation lente. Masqué pendant la séquence du limbe |
| `pointer` | `true`, `false` | `true` | Orages sous le pointeur, cyclones au clic |

Quand le cache de prompt est froid (aucune requête dans le fil depuis une heure, sa durée de vie), toute la
planète se change en glace : une seule gamme de bleu froid à la place de ses couleurs. Elle dégèle à la requête
suivante.
| `aurora` | `true`, `false` | `true` | Aurore pendant la séquence de nuit |
| `stars` | `true`, `false` | `true` | Étoiles discrètes (l'original n'en montrait pas) |

## Prérequis

L'app Claude pour ordinateur, avec un GPU qui exécute les shaders de thème. Le shader coûte environ 9 ms par
image à 30 images/s sur un GPU rapide.

Dans les cas suivants, l'app affiche la carte du monde à plat :
- GPU faible ;
- option « Réduire les animations » activée ;
- shaders désactivés.

La carte y apparaît en silhouette sombre : c'est aussi ce qu'on entrevoit une fraction de seconde à l'ouverture d'un fil, avant que le globe démarre.

Indisponible sur mobile : les apps Claude pour mobile n'installent pas de plugin.

## Ce que le mod modifie

| Hook | Effet |
| --- | --- |
| `session.start` | Pose le thème : couleurs, style des messages, verre au-dessus du fond ; relit l'heure de la dernière requête du fil |
| `session.measure` | Lit la taille du contexte, pour la jauge |
| `turn.step` | Note l'heure de chaque requête du fil principal (glace du cache froid) dans le stockage propre du mod |
| `classic.SessionStart` | Sur un fil repris, lit le temps écoulé depuis sa dernière réponse |
| `ui.render` sur `Backdrop` | Dessine le shader du globe au-dessus de la carte vectorielle |

Aucun accès réseau, aucun processus lancé, aucun fichier lu ni écrit sauf un cas : pour un fil dont il ne connaît pas l'heure de dernière requête, le mod lit l'heure de modification (jamais le contenu) du transcript de ce fil, pour savoir si le cache est froid. Seule l'heure de la dernière requête de chaque fil est conservée, dans le stockage propre du mod, et oubliée après trois jours.

## Fabrication

Le fond de l'app n'accepte pas d'image bitmap. Il n'admet que du SVG vectoriel (131 072 caractères au plus) et
un shader qui peut lire ce SVG. La carte est donc construite ainsi :
1. La mosaïque NASA Blue Marble Next Generation est réduite à quelques couleurs, puis tracée en couches
   vectorielles (`gen-photo.py`).
2. Ces couches sont découpées le long des côtes Natural Earth au 1:50m.
3. La mer reste transparente : le shader la peint lui-même, puis enroule la carte sur une sphère.

Les nuages, les éclairs et les cyclones sont procéduraux, c'est-à-dire calculés par le shader.

- `hooks/earth-shader.ts` : le shader (TypeScript, sur `claude-code/shader`).
- `hooks/register.tsx` : le thème et le fond.
- `hooks/scene.ts` : la carte générée ; `docs/map-preview.svg` est la même carte, à regarder.
- `gen-photo.py` : construit la carte (Pillow, NumPy, SciPy, scikit-image).
- `tools/preview.html`, `tools/shoot.ps1` : copie WebGL du shader, pour rendre des images hors de l'app.

## Crédits et licence

- Imagerie des terres : NASA Earth Observatory, *Blue Marble: Next Generation* (juillet 2004), domaine public.
- Côtes : [Natural Earth](https://www.naturalearthdata.com/) 1:50m, domaine public, lues dans le TopoJSON
  [world-atlas](https://github.com/topojson/world-atlas).
- `hooks/make-colors.js` : utilitaire de couleurs issu de la skill plugin-authoring de Claude Code.

Code : MIT, © Olivier BERTHIER Msc.
