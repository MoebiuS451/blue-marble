# Blue Marble

*[Version française](README.fr.md)*

![Close-up over the limb with a thread in the default Limb palette, the frozen Earth on a cold cache, the night side with an aurora, sunrise; all with the context ring](docs/preview.png?v=2026-11-30)

A Claude Code mod that puts the Earth, seen from orbit, behind the Claude desktop app. The globe is traced on
the GPU pixel by pixel: a thin scattering atmosphere at the limb, the sun's glint on the oceans, two layers of
clouds that turn apart from the ground, a faint cold glow in the night clouds and an aurora, the Moon, the Sun
rising from behind the planet with its lens flare. Six slow camera sequences play in a loop, each fading
through black: **glint, disc, quarter, limb, night, sunrise**. The conversation sits on dark glass over it.

Move the pointer over the globe and a thunderstorm follows it, lightning flickering inside the clouds. Click
and a cyclone winds up round a clear eye, then unwinds over half a minute; up to four live at once.

An indirect homage to Gaia, the Earth music visualizer that Q-Games made for the PlayStation 3 (firmware 2.10,
2007), which used NASA's Blue Marble imagery. This is an independent work: no image or code from it.

## Install

In a terminal, with Claude Code 2.1.275 or later:

```sh
claude plugin marketplace add MoebiuS451/claude-desktop-blue-marble
claude plugin install blue-marble@blue-marble
```

Or, at the Claude Code prompt: `/plugin install blue-marble --marketplace MoebiuS451/claude-desktop-blue-marble`.

Then start a new session in the Claude desktop app. Another theme mod that draws the backdrop (such as
matrix-rain) competes with this one: disable it first.

Updates: a third-party marketplace does not update itself by default. Turn it on with `"autoUpdate": true`
on the marketplace; the desktop app also starts Claude Code with `DISABLE_AUTOUPDATER=1`, and
`"env": { "FORCE_AUTOUPDATE_PLUGINS": "1" }` in `~/.claude/settings.json` restores plugin updates. Or run
`claude plugin marketplace update blue-marble` by hand.

## Settings

`claude plugin configure blue-marble@blue-marble`, or the app's plugin settings.

| Setting | Values | Default | Effect |
| --- | --- | --- | --- |
| `palette` | `limb`, `terminator`, `mission`, `aurora` | `limb` | Interface colors: atmosphere blue; sunrise amber with serif headings; neutral graphite with mono headings; deep teal with aurora green and violet |
| `sequence` | `cycle`, `glint`, `disc`, `quarter`, `limb`, `night`, `sunrise` | `cycle` | Play all six in turn, or hold one |
| `pace` | `slow`, `normal`, `fast` | `normal` | About 80, 48 or 30 seconds a sequence |
| `clouds` | `none`, `light`, `normal`, `heavy` | `heavy` | Cloud cover |
| `glow` | `soft`, `normal`, `strong` | `normal` | Atmosphere, sun glare, lens flare |
| `nightglow` | `off`, `soft`, `normal`, `bright` | `normal` | Faint phosphorescence of the clouds on the night side |
| `brightness` | `dim`, `normal`, `bright` | `normal` | Exposure of the Earth behind the text |
| `scale` | `large`, `medium`, `small`, `smaller`, `tiny` | `small` | Size of the Earth on screen: 1, ~0.7, 0.5, ~0.35, 0.25 of the framing as designed. Once it is narrower than 1.5 times the conversation column, its centre sits on the column's left or right edge, a side drawn at random for each sequence |
| `veil` | `transparent`, `clear`, `normal`, `frosted` | `normal` | How much the dark glass behind the conversation dims the Earth (same blur): about 70%, 55%, 38%, 22% of the picture shows through |
| `gauge` | `true`, `false` | `true` | Context gauge: a thin orbit ring that fills as the context nears the thread's relaunch threshold (Opus ~250K, Sonnet ~200K, Haiku 70%); green, amber from 60%, red past it with a second lap and a slow pulse. Hidden on the limb sequence |
| `pointer` | `true`, `false` | `true` | Storms under the pointer, cyclones on click |

When the prompt cache has gone cold (no request in the thread for an hour, the cache's lifetime), the whole
planet turns to ice: one cold blue scale instead of its colours. It thaws at the next request.
| `aurora` | `true`, `false` | `true` | Aurora during the night sequence |
| `stars` | `true`, `false` | `true` | Faint stars (the original showed none) |

## Requirements

The Claude desktop app with a GPU that plays theme shaders: the shader costs about 9 ms a frame at 30 fps on a
fast GPU. On a weak GPU, under Reduce Motion, or where shaders are off, the app shows the flat world map
instead, as a faint dark silhouette. Not available on mobile: the Claude mobile apps do not install plugins.

## What the mod changes

| Hook | Effect |
| --- | --- |
| `session.start` | Sets the theme: colors, message styles, the glass over the backdrop; reads the last request time kept for the thread |
| `session.measure` | Reads the context size, for the gauge |
| `turn.step` | Notes the time of each main-thread request (cold-cache ice) in the mod's own store |
| `classic.SessionStart` | On a resumed thread, reads how long since its last reply |
| `ui.render` on `Backdrop` | Draws the globe shader over the vector world map |

No network access, no process, no file read or written but one: for a thread the mod has no request time for, it reads the last-modified time (never the content) of that thread's own transcript, to tell a cold cache. The only state kept is the time of each thread's last request, in the mod's own store, forgotten after three days.

## How it is made

The app's backdrop takes no bitmap: only pure-vector SVG (at most 131 072 characters) and a shader that can
read that SVG. So the land is NASA's Blue Marble Next Generation mosaic, posterized to a few colors and traced
to vector layers (`gen-photo.py`), cut along Natural Earth 1:50m coastlines; the sea is left transparent and
painted by the shader, which wraps the map on a sphere. Clouds, lightning and cyclones are procedural.

- `hooks/earth-shader.ts`: the shader (TypeScript against `claude-code/shader`).
- `hooks/register.tsx`: the theme and the backdrop.
- `hooks/scene.ts`: the generated map; `docs/map-preview.svg` is the same map, to look at.
- `gen-photo.py`: builds the map (Pillow, NumPy, SciPy, scikit-image).
- `tools/preview.html`, `tools/shoot.ps1`: a WebGL copy of the shader to render frames outside the app.

## Credits and licence

- Land imagery: NASA Earth Observatory, *Blue Marble: Next Generation* (July 2004), public domain.
- Coastlines: [Natural Earth](https://www.naturalearthdata.com/) 1:50m land, public domain, read from the
  [world-atlas](https://github.com/topojson/world-atlas) TopoJSON.
- `hooks/make-colors.js`: color helper from the Claude Code plugin-authoring skill.

Code: MIT, © Olivier BERTHIER Msc.
