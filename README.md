# Desktop Blue Marble
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Open Source](https://img.shields.io/badge/Open%20Source-yes-brightgreen.svg)](https://github.com/MoebiuS451/claude-desktop-blue-marble)
[![Claude Code mod](https://img.shields.io/badge/Claude%20Code-mod-d97757.svg)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-0.1.26-blue.svg)](.claude-plugin/plugin.json)
[![Claude desktop](https://img.shields.io/badge/app-Claude%20desktop-555.svg)](#install)
[![Light + dark](https://img.shields.io/badge/theme-light%20%2B%20dark-2b5d8a.svg)](#light-and-dark)

*The Earth seen from orbit behind the Claude desktop app.* A Claude Code mod.

English | [Français](README.fr.md)

![Close-up over the limb with a thread in the default Limb palette, the frozen Earth on a cold cache, the night side with an aurora, sunrise; all with the context ring](docs/preview.png?v=2026-11-30)

**Try it in a browser**: [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-blue-marble/main/web-version/index.html) runs the same shader live in a page, with the pointer, dark by default (`?mode=light` for the light mode, `?mode=auto` to follow the system).

## What it does

- **A globe traced on the GPU**, pixel by pixel: a thin scattering atmosphere at the limb, the sun's glint on the oceans, two layers of clouds that turn apart from the ground, a faint cold glow in the night clouds and an aurora, the Moon, the Sun rising from behind the planet with its lens flare.
- **Six slow camera sequences** in a loop, each fading through black: **glint, disc, quarter, limb, night, sunrise**; or hold one.
- **The app's light or dark mode, followed** (see [Light and dark](#light-and-dark)): in light, the Earth shows half veiled over a white page, calmer behind the text.
- **Four dark palettes and three light ones** for the conversation over the Earth, with a glass of adjustable transparency.
- **The context gauge, an orbit ring.** A thin ring round the Earth fills as the context nears the thread's relaunch threshold (Opus ~250K, Sonnet ~200K, Haiku 70% of the window): green, amber from 60%, red past it, with a second lap and a slow pulse. Hidden on the limb sequence.
- **Cold cache.** After an hour without a request (the prompt cache's lifetime) the whole planet turns to ice: one cold blue scale instead of its colours, or blue ink on pale paper in light. It thaws at the next request.
- **The pointer.** It winds the clouds into a cyclone round a clear eye, which follows it over the globe. A click raises a thunderstorm there, lightning flickering inside the clouds, which dies down over a few seconds; up to four live at once.
- **Claude at work.** While Claude thinks or calls tools, storms build up on the Earth, lightning inside, more and more often the longer it works (slower while it writes); each tool call strikes the newest storm with one bright bolt. When the answer comes, the clouds wind into a cyclone in the middle of the storms, then unwind.

An indirect homage to Gaia, the Earth music visualizer that Q-Games made for the PlayStation 3 (firmware 2.10, 2007), which used NASA's Blue Marble imagery. This is an independent work: no image or code from it.

## The conversation over the Earth

Mockups of the thread in each palette, over a real render of the Earth (the app's own layout differs in detail):

![The four dark palettes (limb, terminator, mission, aurora) and the three light ones over the veiled Earth (stratus, albedo, cyanotype)](docs/mockup-palettes.png?v=2026-12-01)

The four glass settings, from `transparent` to `frosted`, in dark (limb) and light (albedo):

![The glass behind the conversation: transparent, clear, normal, frosted, in dark and light](docs/mockup-glass.png?v=2026-12-01)

## Install

Requirements: Claude Code 2.1.275 or later, through the Claude desktop app or the CLI. The repository is public: no GitHub account is needed. The plugin is named `desktop-blue-marble`; it is listed, with the other Desktop themes, in the `moebius451` marketplace, `MoebiuS451/claude-plugins`.

Already installed from this repository's own marketplace (`desktop-blue-marble@desktop-blue-marble`)? It keeps working and updating; to move to `moebius451`, uninstall it, then install as below (your settings are kept by the plugin's name).

### In the Claude desktop app (Code tab)

`/plugin` does not run in the desktop app's prompt box: install through the app's menus.

1. Click **+** next to the prompt box, then **Plugins**.
2. Choose **Add marketplace** and enter `MoebiuS451/claude-plugins`.
3. Choose **Add plugin**, then **desktop-blue-marble**, and accept the user scope.
4. Quit the app completely (including its notification-area icon) and reopen it: each thread keeps the plugin version it started with.

### In a terminal (PowerShell, or a shell on macOS or Linux)

1. Add the marketplace:

```
claude plugin marketplace add MoebiuS451/claude-plugins
```

2. Install the plugin (user scope):

```
claude plugin install desktop-blue-marble@moebius451
```

3. Check:

```
claude plugin list
```

Expected: `desktop-blue-marble@moebius451`, `Scope: user`, `Status: enabled`.

4. Quit the Claude app completely and reopen it, or start a new terminal session.

Installed at the user scope from a terminal, the mod also loads in the desktop app's threads.

**Inside a Claude Code terminal session**, the same in one line: `/plugin install desktop-blue-marble --marketplace MoebiuS451/claude-plugins`. If you use the two `/plugin` commands instead (`/plugin marketplace add …`, then `/plugin install …`), send them **one at a time**: wait for the first to finish (answer `y` to *Add marketplace?*); pasted together, the second line is not run.

Use one background mod at a time: turn off any other background theme (such as matrix-rain).

### Update

```
claude plugin marketplace update moebius451
```

```
claude plugin update desktop-blue-marble@moebius451
```

Then restart the app. The **Update** button on the plugin's page in the desktop app compares with the local copy of the marketplace, not with GitHub: it stays greyed out until the first command above has run.

### Automatic updates

For a third-party marketplace, automatic updates are off by default. To turn them on, merge into `~/.claude/settings.json` (`%USERPROFILE%\.claude\settings.json` on Windows):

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

`FORCE_AUTOUPDATE_PLUGINS` is needed with the desktop app, which starts Claude Code with auto-updates off.

### Uninstall

```
claude plugin uninstall desktop-blue-marble@moebius451
```

## Settings

Two ways to change them:

1. **The settings dialog.** Desktop app: click **+** next to the prompt box, **Plugins**, then **desktop-blue-marble** and its settings; save, then start a new thread. Terminal session: `/plugin`, **Installed**, **desktop-blue-marble**, **Configure**. From a shell: `claude plugin configure desktop-blue-marble@moebius451`. These are kept by Claude Code and apply to every new thread.
2. **The command, live.** In any thread, `/desktop-blue-marble` lists the settings and their current values; `/desktop-blue-marble <setting> <value>` changes one at once, for example `/desktop-blue-marble sequence night`, `/desktop-blue-marble palette aurora`, `/desktop-blue-marble veil frosted`. The change is kept by the mod across threads and overrides the dialog until `/desktop-blue-marble reset`. Three previews last for the thread only: `/desktop-blue-marble cold on` (the frozen Earth) `/desktop-blue-marble fill 1.05` (the ring past the threshold) and `/desktop-blue-marble think demo` (Claude at work: 36 s of thinking, tool calls, writing and the answer; also `think on`, `tool`, `answer`, `off`, `auto`). The command also works where the app shows no settings page, such as a mod loaded for one session.

| Setting (command name) | Values (default in bold) | What it does |
| :-- | :-- | :-- |
| Light or dark (`mode`) | **auto**, dark, light | auto follows the app. dark or light forces one and tints the glass to the palette. |
| Dark palette (`palette`) | **limb**, terminator, mission, aurora | The conversation in dark mode. limb: blue-black, atmosphere-blue accent. terminator: warmer, sunrise-amber accent, serif headings. mission: neutral graphite, mono headings. aurora: deep teal-black, aurora-green accent, violet highlights. |
| Light palette (`paper`) | stratus, **albedo**, cyanotype | The conversation in light mode. stratus: cool grey-blue page, atmosphere-blue accent. albedo: white page, graphite ink, burnt-orange accent, serif headings. cyanotype: blueprint white, Prussian-blue ink, mono headings. |
| Sequence (`sequence`) | **cycle**, glint, disc, quarter, limb, night, sunrise | Play all six in turn, or hold one. |
| Pace (`pace`) | slow, **normal**, fast | About 80, 48 or 30 seconds a sequence. |
| Clouds (`clouds`) | none, light, normal, **heavy** | Cloud cover. |
| Glow (`glow`) | soft, **normal**, strong | Atmosphere, sun glare, lens flare. |
| Night glow (`nightglow`) | off, soft, **normal**, bright | Faint phosphorescence of the clouds on the night side. |
| Brightness (`brightness`) | dim, **normal**, bright | Exposure of the Earth behind the text. |
| Earth size (`scale`) | large, medium, **small**, smaller, tiny | 1, ~0.7, 0.5, ~0.35, 0.25 of the framing as designed. Once it is narrower than 1.5 times the conversation column, its centre sits on the column's left or right edge, a side drawn at random for each sequence. |
| Glass (`veil`) | transparent, clear, **normal**, frosted | How much the glass veils the Earth behind the conversation, same blur (see the mockups above). |
| Earth presence (`presence`) | **auto**, 100, 70, 50, 30, -100 | How much of the Earth shows, as if partly see-through over the white page in light or over black in dark; the lower, the paler and greyer. auto: 100 in dark, 50 in light. A number sets it in both modes. -100: the photographic negative of the whole scene (white space, a sand-and-amber Earth, dark stars). |
| Aurora (`aurora`) | **on**, off | Aurora round the north pole during the night sequence. |
| Context gauge (`gauge`) | **on**, off | The orbit ring. |
| Pointer storms (`pointer`) | **on**, off | A cyclone under the pointer, storms on click. |
| Stars (`stars`) | **on**, off | Faint stars (the original showed none). |
| Claude at work (`thinking`) | **on**, off | Storms while Claude works, a bolt at each tool call, a cyclone at the answer. |

### Light and dark

With `mode` at **auto** (the default) the mod follows the light or dark mode chosen in the app and never imposes one. Dark mode is the Earth in true colours over the black of space. Light mode puts the Earth on a white page, half veiled, as if it were partly see-through: its colours paler and a little greyer, its night side mid grey rather than black, no stars; the context ring keeps its own colours. `presence` sets how much of the Earth shows. Each mode has its own palettes, chosen separately (`palette`, `paper`). `dark` or `light` forces one mode whatever the app shows. Under Reduce Motion or on a weak GPU, the flat map shows in true colours in both modes.

## Requirements

The Claude desktop app with a GPU that plays theme shaders: the shader costs about 10 ms a frame at 30 fps on a fast GPU. On a weak GPU, under Reduce Motion, or where shaders are off, the app shows the flat world map instead, as a faint dark silhouette. Not available on mobile: the Claude mobile apps do not install plugins.

## How it works

The app's backdrop takes no bitmap: only pure-vector SVG (at most 131 072 characters) and a shader that can read that SVG. So the land is NASA's Blue Marble Next Generation mosaic, posterized to a few colors and traced to vector layers (`gen-photo.py`), cut along Natural Earth 1:50m coastlines; the sea is left transparent and painted by the shader, which wraps the map on a sphere. Clouds, lightning and cyclones are procedural. The shader learns the app's light or dark mode by reading two specks at the poles of that map, which turn white in light mode.

| Hook | Effect |
| --- | --- |
| `session.start` | Sets the theme (colors, message styles, the glass over the backdrop), registers `/desktop-blue-marble`, reads the settings it keeps and the last request time kept for the thread |
| `session.measure` | Reads the context size, for the gauge |
| `turn.start`, `turn.complete` | Claude at work: the main thread's turn starts or ends (sub-agents left out) |
| `turn.step` | Notes the time of each main-thread request (cold-cache ice) in the mod's own store; reads whether Claude is thinking, writing or calling a tool (only the kind of each piece, never its content) |
| `classic.SessionStart` | On a resumed thread, reads how long since its last reply |
| `command.run` | Answers `/desktop-blue-marble` |
| `ui.render` on `Backdrop` | Draws the globe shader over the vector world map |

No network access, no process, no file read or written but one: for a thread the mod has no request time for, it reads the last-modified time (never the content) of that thread's own transcript, to tell a cold cache. The only state kept is the settings changed by `/desktop-blue-marble` and the time of each thread's last request, in the mod's own store; request times are forgotten after three days.

- `hooks/earth-shader.ts`: the shader (TypeScript against `claude-code/shader`), checked by `claude plugin validate`.
- `hooks/register.tsx`: the theme, the settings, the command and the backdrop.
- `hooks/scene.ts`: the generated map; `docs/map-preview.svg` is the same map, to look at.
- `gen-photo.py`: builds the map (Pillow, NumPy, SciPy, scikit-image).
- `tools/preview.html`: a WebGL copy of the shader to render frames outside the app (`light=1` the light mode, `presence=0-4`); `shoot.ps1` renders stills, `mockups.ps1` the mockups above, `make-web.ps1` builds `web-version/index.html` from it.

## Credits and licence

- Author: **Olivier BERTHIER Msc** ([MoebiuS451](https://github.com/MoebiuS451)).
- Code: MIT, © Olivier BERTHIER Msc 2026. See [LICENSE](LICENSE).
- Land imagery: NASA Earth Observatory, *Blue Marble: Next Generation* (July 2004), public domain.
- Coastlines: [Natural Earth](https://www.naturalearthdata.com/) 1:50m land, public domain, read from the [world-atlas](https://github.com/topojson/world-atlas) TopoJSON.
- `hooks/make-colors.js`: color helper from the Claude Code plugin-authoring skill.

## Links

- Repository: [MoebiuS451/claude-desktop-blue-marble](https://github.com/MoebiuS451/claude-desktop-blue-marble)
- Live web version: [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-blue-marble/main/web-version/index.html)
- Other Claude desktop themes by the same author: [claude-desktop-fourfiveone](https://github.com/MoebiuS451/claude-desktop-fourfiveone), [claude-desktop-event-horizon](https://github.com/MoebiuS451/claude-desktop-event-horizon), [claude-desktop-matrix-rain](https://github.com/MoebiuS451/claude-desktop-matrix-rain)
- Claude Code: [plugins](https://code.claude.com/docs/en/plugins), [plugin marketplaces](https://code.claude.com/docs/en/plugin-marketplaces), [discover plugins](https://code.claude.com/docs/en/discover-plugins)
