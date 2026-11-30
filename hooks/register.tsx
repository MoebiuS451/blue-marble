import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { EARTH_MAP } from './scene'

// Four dark palettes over the black of space. The Earth carries the color; the
// interface stays cool and quiet around it.
type Hex = `#${string}`

type Palette = {
  label: string
  accent: Hex
  danger: Hex
  success: Hex
  warning: Hex
  pro: Hex
  surfaces: [Hex, Hex, Hex, Hex]
  text: [Hex, Hex, Hex]
  glass: Hex
  user: { bg: Hex; border: Hex }
  assistant: Hex
  tool: Hex
  heading: ThemeSetArgs['style'] extends infer S ? (S extends { Heading?: infer H } ? H : never) : never
}

// Limb: the thin blue line of air at the edge of the Earth.
const LIMB: Palette = {
    label: 'Limb',
    accent: '#5cb8ff',
    danger: '#ff6b6b',
    success: '#5fd39a',
    warning: '#ffc66b',
    pro: '#b59cff',
    surfaces: ['#04060b', '#070b13', '#0b1220', '#101a2c'],
    text: ['#e4ecf5', '#a9b8cc', '#7f90a8'],
    glass: '#04070d',
    user: { bg: '#0b1626', border: '#1f4670' },
    assistant: '#060a12',
    tool: '#08101c',
    heading: { fontFamily: ['sans'], fontWeight: 'semibold', letterSpacing: 0.5, color: '#e4ecf5' },
}

const PALETTES: Record<string, Palette> = {
  limb: LIMB,
  // Terminator: the warm edge between day and night, at sunrise.
  terminator: {
    label: 'Terminator',
    accent: '#ff9f4a',
    danger: '#ff6161',
    success: '#7ccf8a',
    warning: '#ffd166',
    pro: '#6aa9e8',
    surfaces: ['#05060a', '#0a0d14', '#10141d', '#151b26'],
    text: ['#ece7df', '#b8b0a4', '#8d877e'],
    glass: '#06070b',
    user: { bg: '#17130f', border: '#6b4524' },
    assistant: '#08090d',
    tool: '#0d0f15',
    heading: { fontFamily: ['serif'], fontWeight: 'semibold', color: '#ece7df' },
  },
  // Mission: control-room graphite; the planet is the only color.
  mission: {
    label: 'Mission',
    accent: '#9ecbff',
    danger: '#ff5c5c',
    success: '#6fd38f',
    warning: '#f2c94c',
    pro: '#c9a7ff',
    surfaces: ['#050505', '#0c0c0d', '#141416', '#1a1a1d'],
    text: ['#f2f2f2', '#a3a3a8', '#7c7c82'],
    glass: '#060606',
    user: { bg: '#121214', border: '#3a3a40' },
    assistant: '#09090a',
    tool: '#0e0e10',
    heading: { fontFamily: ['mono'], fontWeight: 'medium', letterSpacing: 1.5, color: '#f2f2f2' },
  },
  // Aurora: the polar night, green curtains fading to violet over a deep teal-black.
  aurora: {
    label: 'Aurora',
    accent: '#5fe3b0',
    danger: '#ff6b7a',
    success: '#8be08f',
    warning: '#ffd27a',
    pro: '#b28cff',
    surfaces: ['#03080a', '#061012', '#0a181b', '#0f2226'],
    text: ['#e2f2ee', '#a3bfb8', '#7a968f'],
    glass: '#030a0b',
    user: { bg: '#0a1a1a', border: '#1f5a4c' },
    assistant: '#050c0e',
    tool: '#081416',
    heading: { fontFamily: ['sans'], fontWeight: 'medium', letterSpacing: 0.8, color: '#e2f2ee' },
  },
}

function themeOf(p: Palette, veil: number): { base: ThemeSetArgs; look: ThemeSetArgs; problems: string[] } {
  const { theme, problems } = makeColors({
    label: `Blue Marble · ${p.label}`,
    only: 'dark',
    roles: { accent: p.accent, danger: p.danger, success: p.success, warning: p.warning, pro: p.pro },
    dark: {
      gray: {
        anchors: {
          'surface-0': p.surfaces[0],
          'surface-1': p.surfaces[1],
          'surface-2': p.surfaces[2],
          'surface-3': p.surfaces[3],
          'text-primary': p.text[0],
          'text-secondary': p.text[1],
          'text-muted': p.text[2],
        },
      },
    },
  })
  const base: ThemeSetArgs = {
    colors: theme,
    backdrop: { scene: 'blue-marble', glass: { blur: 8, tint: p.glass, opacity: veil } },
  }
  const look: ThemeSetArgs = {
    ...base,
    style: {
      Heading: p.heading,
      UserMessage: { backgroundColor: p.user.bg, borderColor: p.user.border, borderWidth: 1, radius: 8, padding: 12 },
      AssistantMessage: { backgroundColor: p.assistant, radius: 8, padding: 12 },
      ToolUse: { color: p.text[1], backgroundColor: p.tool, radius: 6, paddingX: 8 },
    },
  }
  return { base, look, problems }
}

const SEQUENCE: Record<string, number> = { cycle: 0, glint: 1, disc: 2, quarter: 3, limb: 4, night: 5, sunrise: 6 }
const PACE: Record<string, number> = { slow: 0, normal: 1, fast: 2 }

// The thread's relaunch threshold (roll-thread doctrine), not the whole window:
// Opus ~250K, Sonnet ~200K, Haiku 70%; any other model 75% of the window.
function relaunchAt(model: string, window: number): number {
  const m = model.toLowerCase()
  const at = m.includes('opus') ? 250_000 : m.includes('sonnet') ? 200_000 : m.includes('haiku') ? window * 0.7 : window * 0.75
  return Math.max(Math.min(at, window), 1)
}
const CLOUDS: Record<string, number> = { none: 0, light: 0.6, normal: 1, heavy: 1.35 }
const GLOW: Record<string, number> = { soft: 0.6, normal: 1, strong: 1.4 }
const NIGHTGLOW: Record<string, number> = { off: 0, soft: 0.6, normal: 1, bright: 1.5 }
const BRIGHTNESS: Record<string, number> = { dim: 0.45, normal: 0.62, bright: 0.85 }
const VEIL: Record<string, number> = { transparent: 0.3, clear: 0.45, normal: 0.62, frosted: 0.78 }
// The Earth's size against the framing as designed (large): about 1, 0.7, 0.5, 0.35, 0.25
const SCALE: Record<string, number> = { large: 1, medium: 0.7, small: 0.5, smaller: 0.35, tiny: 0.25 }

export const register: Register = (on, options) => {
  const pick = (table: Record<string, number>, key: unknown, fallback: number) =>
    typeof key === 'string' ? (table[key] ?? fallback) : fallback

  const gaugeOn = options.gauge !== false

  // Context against the relaunch threshold: 0 to 1, then up to 1.2 past it. No
  // figure before the first reply or right after a compaction: 0.
  let fill = 0
  const measure = async (model: () => Promise<string>, ctx: { tokens?: number; window: number }): Promise<boolean> => {
    const next = ctx.tokens === undefined ? 0 : Math.min(ctx.tokens / relaunchAt(await model(), ctx.window), 1.2)
    const moved = Math.abs(next - fill) > 0.004
    fill = next
    return moved
  }
  if (gaugeOn) {
    on('session.measure', async ($, e, next) => {
      if (e.changed.includes('context') && (await measure(() => $.session.model(), e.context))) {
        $.ui.invalidate('ui.render')
      }
      return next(e)
    })
  }

  const palette = PALETTES[typeof options.palette === 'string' ? options.palette : 'limb'] ?? LIMB
  const { base, look, problems } = themeOf(palette, pick(VEIL, options.veil, 0.62))

  const tuning = {
    // Sequence and pace share one value (a shader takes 8 at most)
    play: pick(SEQUENCE, options.sequence, 0) + 7 * pick(PACE, options.pace, 1),
    clouds: pick(CLOUDS, options.clouds, 1.35),
    glow: pick(GLOW, options.glow, 1),
    nightglow: pick(NIGHTGLOW, options.nightglow, 1),
    // Switches in one value (a shader takes 8 at most): +1 stars, +2 aurora, +4 pointer
    // storms, +16 context gauge; +8 cold cache is added when drawing.
    extras: (options.stars === false ? 0 : 1) + (options.aurora === false ? 0 : 2) + (options.pointer === false ? 0 : 4) + (gaugeOn ? 16 : 0),
    exposure: pick(BRIGHTNESS, options.brightness, 0.62),
    scale: pick(SCALE, options.scale, 0.5),
  }

  // Cold cache: no main-thread request for the cache's lifetime (1 h in the sessions
  // observed), as in matrix-rain. The Earth then turns to ice. The last request's
  // time is kept per session in $.store, so a thread reopened after a long pause
  // shows cold at once.
  const CACHE_TTL = 3_600_000
  const KEEP = 3 * 86_400_000
  let lastAt: number | undefined
  let cold = 0
  const flip = (next: number): boolean => {
    const moved = next !== cold
    cold = next
    return moved
  }

  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined) {
      lastAt = await $.clock.now()
      if (flip(0)) {
        $.ui.invalidate('ui.render')
      }
      try {
        await $.store.set(`last:${await $.session.id()}`, lastAt)
      } catch (error) {
        $.ui.log(String(error), { to: 'debug' })
      }
    }
    return yield* next(e)
  })

  // A resumed or forked thread: the app says how long since its last reply.
  on('classic.SessionStart', async ($, e, next) => {
    const r = await next(e)
    try {
      if ((e.source === 'resume' || e.source === 'fork') && typeof e.seconds_since_last_response === 'number') {
        const now = await $.clock.now()
        lastAt = now - e.seconds_since_last_response * 1000
        if (flip(now - lastAt > CACHE_TTL ? 1 : 0)) {
          $.ui.invalidate('ui.render')
        }
      }
    } catch (error) {
      $.ui.log(String(error), { to: 'debug' })
    }
    return r
  }).catch(($, e, next) => next(e))

  on('session.start', async ($, e, next) => {
    if (gaugeOn) {
      try {
        await measure(() => $.session.model(), (await $.session.usage()).context)
      } catch (error) {
        $.ui.log(String(error))
      }
    }
    try {
      const now = await $.clock.now()
      const stored = await $.store.get(`last:${await $.session.id()}`)
      if (lastAt === undefined && typeof stored === 'number') {
        lastAt = stored
      }
      // A thread the mod never saw a request in (older than the mod, or last used
      // with another version) and that the app did not announce as resumed: its
      // transcript's last write is its last activity. Only the file's time is read.
      if (lastAt === undefined) {
        try {
          const { transcriptPath } = await $.session.info()
          if (typeof transcriptPath === 'string' && transcriptPath !== '') {
            lastAt = (await $.fs.stat(transcriptPath)).mtimeMs
          }
        } catch (error) {
          $.ui.log(String(error), { to: 'debug' })
        }
      }
      // Housekeeping: forget sessions with no request for three days.
      for (const key of await $.store.keys()) {
        const at = key.startsWith('last:') ? await $.store.get(key) : undefined
        if (typeof at === 'number' && now - at > KEEP) {
          await $.store.delete(key)
        }
      }
      const check = async () => {
        if (lastAt !== undefined && flip((await $.clock.now()) - lastAt > CACHE_TTL ? 1 : 0)) {
          $.ui.invalidate('ui.render')
        }
      }
      await check()
      $.clock.every(30_000, () => void check())
    } catch (error) {
      $.ui.log(String(error))
    }

    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }

    let set
    try {
      set = await $.theme.set(look)
    } catch (error) {
      // A build without `style`, or a refused value: the theme without message styling.
      $.ui.log(String(error))
      set = await $.theme.set(base)
    }
    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }
    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    // The shader wraps the map below on a globe; the flat map shows alone under
    // Reduce Motion, on an app without shaders, or when the shader is refused.
    return (
      <Shader module="./earth-shader.ts" values={{ ...tuning, fill, extras: tuning.extras + cold * 8 }}>
        <Svg source={EARTH_MAP} alt="A map of the Earth: deep blue oceans, green and sand-colored continents, white poles" />
      </Shader>
    )
  })
}
