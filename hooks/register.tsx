import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { EARTH_MAP } from './scene'

// Four dark palettes over the black of space, three light ones over a white page
// where the Earth shows half veiled. The Earth carries the color; the interface
// stays quiet around it.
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

// Light: pale pages over the white page and its half-veiled Earth. In light
// makeColors requires surface-2 and surface-3 to match: the fourth surface repeats.
const PAPER: Record<string, Palette> = {
  // Stratus: high cloud, a cool grey-blue page, an atmosphere-blue accent
  stratus: {
    label: 'Stratus',
    accent: '#1f5fa8',
    danger: '#b3261e',
    success: '#2d7a48',
    warning: '#8a5a00',
    pro: '#6b4bc4',
    surfaces: ['#e3e9f0', '#edf1f6', '#f6f8fb', '#f6f8fb'],
    text: ['#14202e', '#43536a', '#5d6c80'],
    glass: '#f3f6fa',
    user: { bg: '#dde8f5', border: '#8eaad0' },
    assistant: '#f8fafc',
    tool: '#e9eef4',
    heading: { fontFamily: ['sans'], fontWeight: 'semibold', letterSpacing: 0.5, color: '#14202e' },
  },
  // Albedo: the white the Earth reflects; graphite ink, a burnt-orange accent (the
  // complement of the atmosphere's blue)
  albedo: {
    label: 'Albedo',
    accent: '#a84a14',
    danger: '#b3261e',
    success: '#2d7a48',
    warning: '#8a5a00',
    pro: '#6b4bc4',
    surfaces: ['#e9e9e7', '#f2f2f0', '#fafaf9', '#fafaf9'],
    text: ['#1c1c1e', '#4a4a50', '#64646b'],
    glass: '#f6f6f4',
    user: { bg: '#f1e6dc', border: '#c8916a' },
    assistant: '#fbfbfa',
    tool: '#eeeeec',
    heading: { fontFamily: ['serif'], fontWeight: 'semibold', color: '#1c1c1e' },
  },
  // Cyanotype: the blueprint print, itself a negative; Prussian-blue ink
  cyanotype: {
    label: 'Cyanotype',
    accent: '#1b4f8a',
    danger: '#b3261e',
    success: '#2d7a48',
    warning: '#8a5a00',
    pro: '#5d47b8',
    surfaces: ['#e6ebee', '#eff3f5', '#f8fafb', '#f8fafb'],
    text: ['#0f2a44', '#3c5570', '#566e88'],
    glass: '#f4f7f9',
    user: { bg: '#dce6ef', border: '#7f9dbf' },
    assistant: '#fafbfc',
    tool: '#e8eef2',
    heading: { fontFamily: ['mono'], fontWeight: 'medium', letterSpacing: 1.5, color: '#0f2a44' },
  },
}
const ALBEDO = PAPER.albedo as Palette

type Mode = 'auto' | 'dark' | 'light'

const roles = (p: Palette) => ({ accent: p.accent, danger: p.danger, success: p.success, warning: p.warning, pro: p.pro })
const anchors = (p: Palette, light: boolean) => ({
  'surface-0': p.surfaces[0],
  'surface-1': p.surfaces[1],
  'surface-2': p.surfaces[2],
  'surface-3': light ? p.surfaces[2] : p.surfaces[3],
  'text-primary': p.text[0],
  'text-secondary': p.text[1],
  'text-muted': p.text[2],
})

function themeOf(n: Palette, l: Palette, veil: number, mode: Mode): { base: ThemeSetArgs; look: ThemeSetArgs; problems: string[] } {
  const { theme, problems } = makeColors({
    label: `Desktop Blue Marble · ${n.label} / ${l.label}`,
    ...(mode === 'auto' ? {} : { only: mode }),
    dark: { roles: roles(n), gray: { anchors: anchors(n, false) } },
    light: { roles: roles(l), gray: { anchors: anchors(l, true) } },
  })
  if (mode === 'auto') {
    // Message colors that differ by mode, added after makeColors (it does not take them)
    const t = theme as unknown as { inputs: { light?: Record<string, string>; dark?: Record<string, string> } }
    const colors = {
      ...theme,
      inputs: {
        ...t.inputs,
        light: { ...t.inputs.light, 'bg-user-message': l.user.bg, 'bg-assistant-message': l.assistant },
        dark: { ...t.inputs.dark, 'bg-user-message': n.user.bg, 'bg-assistant-message': n.assistant },
      },
    } as unknown as ThemeSetArgs['colors']
    // The glass follows the app's mode untinted (a tint is one raw color); the
    // headings keep the dark palette's face, in the mode's own text color
    const base: ThemeSetArgs = { colors, backdrop: { scene: 'blue-marble', glass: { blur: 8, opacity: veil } } }
    const { color: _color, ...heading } = n.heading
    const look: ThemeSetArgs = {
      ...base,
      style: {
        Heading: heading,
        UserMessage: { backgroundColor: 'bg-user-message', radius: 8, padding: 12 },
        AssistantMessage: { backgroundColor: 'bg-assistant-message', radius: 8, padding: 12 },
        ToolUse: { backgroundColor: 'surface-1', radius: 6, paddingX: 8 },
      },
    }
    return { base, look, problems }
  }
  const p = mode === 'dark' ? n : l
  const base: ThemeSetArgs = {
    colors: theme,
    overrideColorScheme: mode,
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
// The two glows by level, packed in one shader value (shine = glow + 3 x night glow):
// glow 0.6, 1, 1.4; night glow 0, 0.6, 1, 1.5 (earth-shader.ts)
const GLOW: Record<string, number> = { soft: 0, normal: 1, strong: 2 }
const NIGHTGLOW: Record<string, number> = { off: 0, soft: 1, normal: 2, bright: 3 }
const BRIGHTNESS: Record<string, number> = { dim: 0.45, normal: 0.62, bright: 0.85 }
const VEIL: Record<string, number> = { transparent: 0.3, clear: 0.45, normal: 0.62, frosted: 0.78 }
// How much of the Earth shows, as if partly see-through over the page (light) or
// black (dark); auto is 100% in dark, 50% in light; -100 the photographic negative
// (shader value extras, +128 x level)
const PRESENCE: Record<string, number> = { auto: 0, '100': 1, '70': 2, '50': 3, '30': 4, '-100': 5 }
// The Earth's size against the framing as designed (large): about 1, 0.7, 0.5, 0.35, 0.25
const SCALE: Record<string, number> = { large: 1, medium: 0.7, small: 0.5, smaller: 0.35, tiny: 0.25 }

export const register: Register = (on, options) => {
  const pick = (table: Record<string, number>, key: unknown, fallback: number) =>
    typeof key === 'string' ? (table[key] ?? fallback) : fallback

  // The settings, overridden by /desktop-blue-marble (kept in the store across sessions): a
  // mod loaded for a session has no settings page, and the command lets anyone try
  // every look without reinstalling.
  const CHOICES: Record<string, readonly string[]> = {
    mode: ['auto', 'dark', 'light'],
    palette: Object.keys(PALETTES),
    paper: Object.keys(PAPER),
    sequence: Object.keys(SEQUENCE),
    pace: Object.keys(PACE),
    clouds: Object.keys(CLOUDS),
    glow: Object.keys(GLOW),
    nightglow: Object.keys(NIGHTGLOW),
    brightness: Object.keys(BRIGHTNESS),
    scale: Object.keys(SCALE),
    veil: Object.keys(VEIL),
    presence: Object.keys(PRESENCE),
    aurora: ['on', 'off'],
    gauge: ['on', 'off'],
    pointer: ['on', 'off'],
    stars: ['on', 'off'],
    thinking: ['on', 'off'],
  }
  let tune: Record<string, string> = {}
  // Preview only, never stored: force the cold cache, or a context fill (0 to 1.2)
  let coldForce: number | undefined
  let fillForce: number | undefined
  const opt = (k: string): unknown => tune[k] ?? options[k]
  const on_ = (k: string) => opt(k) !== false && opt(k) !== 'off'

  let gaugeOn = on_('gauge')
  let problems: string[] = []
  let base: ThemeSetArgs = {}
  let look: ThemeSetArgs = {}
  let tuning = { play: 7, clouds: 1.35, shine: 7, extras: 0, exposure: 0.62, scale: 0.5 }
  const rebuild = () => {
    const nk = opt('palette')
    const pk = opt('paper')
    const night = (typeof nk === 'string' && PALETTES[nk]) || LIMB
    const paper = (typeof pk === 'string' && PAPER[pk]) || ALBEDO
    const mode: Mode = opt('mode') === 'dark' || opt('mode') === 'light' ? (opt('mode') as Mode) : 'auto'
    const t = themeOf(night, paper, pick(VEIL, opt('veil'), 0.62), mode)
    base = t.base
    look = t.look
    problems = t.problems
    gaugeOn = on_('gauge')
    tuning = {
      // Sequence and pace share one value (a shader takes 8 at most)
      play: pick(SEQUENCE, opt('sequence'), 0) + 7 * pick(PACE, opt('pace'), 1),
      clouds: pick(CLOUDS, opt('clouds'), 1.35),
      // Glow and night glow share one value (a shader takes 8 at most)
      shine: pick(GLOW, opt('glow'), 1) + 3 * pick(NIGHTGLOW, opt('nightglow'), 2),
      // Switches in one value (a shader takes 8 at most): +1 stars, +2 aurora, +4 pointer
      // storms, +16 context gauge, +32 light and +64 dark when the mode is forced;
      // +8 cold cache is added when drawing.
      extras:
        (on_('stars') ? 1 : 0) +
        (on_('aurora') ? 2 : 0) +
        (on_('pointer') ? 4 : 0) +
        (gaugeOn ? 16 : 0) +
        (mode === 'light' ? 32 : 0) +
        (mode === 'dark' ? 64 : 0) +
        128 * pick(PRESENCE, opt('presence'), 0),
      exposure: pick(BRIGHTNESS, opt('brightness'), 0.62),
      scale: pick(SCALE, opt('scale'), 0.5),
    }
  }
  rebuild()

  // Context against the relaunch threshold: 0 to 1, then up to 1.2 past it. No
  // figure before the first reply or right after a compaction: 0.
  let fill = 0
  const measure = async (model: () => Promise<string>, ctx: { tokens?: number; window: number }): Promise<boolean> => {
    const next = ctx.tokens === undefined ? 0 : Math.min(ctx.tokens / relaunchAt(await model(), ctx.window), 1.2)
    const moved = Math.abs(next - fill) > 0.004
    fill = next
    return moved
  }
  on('session.measure', async ($, e, next) => {
    if (gaugeOn && e.changed.includes('context') && (await measure(() => $.session.model(), e.context))) {
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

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

  // Claude at work: the phase of the main loop's turn (0 idle, 1 thinking or
  // calling tools, 2 writing text) and a flag raised for 300 ms at each tool call,
  // at most one every 350 ms (no flashing). Only a state is sent; the shader
  // raises the storms, times the strokes and the answer's cyclone from it.
  let phase = 0
  let knocking = false
  let toolAt = 0
  let phaseForce: number | undefined
  let demo = 0
  const toPhase = (p: number): boolean => {
    const moved = p !== phase
    phase = p
    return moved
  }
  const knockAt = (now: number): boolean => {
    if (now - toolAt < 350) {
      return false
    }
    toolAt = now
    knocking = true
    return true
  }
  const mind = () => (on_('thinking') || phaseForce !== undefined ? (knocking ? 2 : ([0, 1, 0.55][phaseForce ?? phase] ?? 0)) : 0)

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined && on_('thinking') && toPhase(1)) {
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined && toPhase(0)) {
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const main = e.agentId === undefined
    if (main) {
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
    const stream = next(e)
    for (;;) {
      const s = await stream.next()
      if (s.done) {
        return s.value
      }
      if (main && on_('thinking')) {
        const kind = s.value.kind
        if (kind === 'thinking') {
          if (toPhase(1)) {
            $.ui.invalidate('ui.render')
          }
        } else if (kind === 'text') {
          if (toPhase(2)) {
            $.ui.invalidate('ui.render')
          }
        } else if (kind === 'tool') {
          const knocked = knockAt(await $.clock.now())
          if (toPhase(1) || knocked) {
            $.ui.invalidate('ui.render')
          }
          if (knocked) {
            $.clock.after(300, () => {
              knocking = false
              $.ui.invalidate('ui.render')
            })
          }
        }
      }
      yield s.value
    }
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
    try {
      const saved = await $.store.get('tune')
      if (saved && typeof saved === 'object') {
        tune = saved as Record<string, string>
        rebuild()
      }
      await $.command.register({ name: 'desktop-blue-marble', description: 'Change the Earth and palettes now: /desktop-blue-marble <setting> <value>, /desktop-blue-marble reset, /desktop-blue-marble with nothing lists them.' })
    } catch (error) {
      $.ui.log(String(error))
    }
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

  // /desktop-blue-marble: lists the settings, sets one (kept), resets them; `cold` and `fill`
  // preview the frozen Earth and the context gauge (this session only).
  on('command.run', { command: 'desktop-blue-marble' }, async ($, e) => {
    const [key = '', value = ''] = e.args.trim().toLowerCase().split(/\s+/)
    const show = () =>
      Object.entries(CHOICES)
        .map(([k, vs]) => `${k}: ${opt(k) === true ? 'on' : opt(k) === false ? 'off' : String(opt(k) ?? '(default)')}  [${vs.join(', ')}]`)
        .concat([
          `cold: ${coldForce === undefined ? 'auto' : coldForce ? 'on' : 'off'}  [auto, on, off]`,
          `fill: ${fillForce ?? 'auto'}  [auto, 0 to 1.2; 1 = the relaunch threshold]`,
          `think: ${phaseForce === undefined ? 'auto' : ['off', 'on', 'answer'][phaseForce]}  [auto, demo, on, tool, answer, off]`,
        ])
        .join('\n')
    let text: string
    if (key === '') {
      text = `Desktop Blue Marble settings (/desktop-blue-marble <setting> <value>, /desktop-blue-marble reset):\n${show()}`
    } else if (key === 'reset') {
      tune = {}
      coldForce = undefined
      fillForce = undefined
      phaseForce = undefined
      demo++
      text = 'Back to the plugin settings.'
    } else if (key === 'cold') {
      coldForce = value === 'on' ? 1 : value === 'off' ? 0 : undefined
      text = `Frozen Earth (cold cache): ${value === 'on' || value === 'off' ? value : 'auto'}.`
    } else if (key === 'fill') {
      const n = Number(value)
      fillForce = value === 'auto' || value === '' || !Number.isFinite(n) ? undefined : Math.min(Math.max(n, 0), 1.2)
      text = fillForce === undefined ? 'Context gauge: live.' : `Context gauge at ${Math.round(fillForce * 100)}% of the relaunch threshold.`
    } else if (key === 'think') {
      // Preview of Claude at work, this session only: hold a phase, or one tool call.
      // Only the shader's values change: the theme is not set again (that would
      // restart the scene and empty its buffers).
      if (value === 'demo') {
        // 36 s: thinking from 0 s (storms more and more often), tool calls at 6,
        // 10, 10.6 and 16 s, writing from 21 s, the answer at 27 s, live at 36 s.
        // A new demo cancels the last one.
        const run = ++demo
        const at = (sec: number, fn: () => void) =>
          $.clock.after(sec * 1000, () => {
            if (run === demo) {
              fn()
              $.ui.invalidate('ui.render')
            }
          })
        phaseForce = 1
        for (const sec of [6, 10, 10.6, 16]) {
          at(sec, () => {
            toolAt = 0
            knockAt(350)
          })
          at(sec + 0.3, () => (knocking = false))
        }
        at(21, () => (phaseForce = 2))
        at(27, () => (phaseForce = 0))
        at(36, () => (phaseForce = undefined))
      } else if (value === 'tool') {
        phaseForce = 1
        if (knockAt(await $.clock.now())) {
          $.clock.after(300, () => {
            knocking = false
            $.ui.invalidate('ui.render')
          })
        }
      } else {
        demo++
        phaseForce = value === 'on' ? 1 : value === 'answer' ? 0 : value === 'off' ? 0 : undefined
      }
      text = value === 'demo'
        ? 'Claude at work, 36 s demo: thinking from 0 s, tool calls at 6, 10, 10.6 and 16 s, writing from 21 s, the answer at 27 s, live again at 36 s.'
        : value === 'answer'
          ? 'Claude at work: the answer (after a thinking phase, the clouds wind into a cyclone in the middle of the storms).'
          : `Claude at work: ${phaseForce === undefined ? 'live' : ['off', 'thinking'][phaseForce]}${value === 'tool' ? ', a tool call' : ''}.`
      $.ui.invalidate('ui.render')
      return { text }
    } else if (CHOICES[key]?.includes(value)) {
      tune = { ...tune, [key]: value }
      text = `${key}: ${value}.`
    } else {
      return { text: `Unknown: ${key} ${value}. ${key in CHOICES ? `Values: ${CHOICES[key]?.join(', ')}.` : `Settings: ${Object.keys(CHOICES).join(', ')}, cold, fill, think, reset.`}` }
    }
    rebuild()
    try {
      await $.store.set('tune', tune)
      await $.theme.set(look)
    } catch (error) {
      $.ui.log(String(error))
    }
    $.ui.invalidate('ui.render')
    return { text }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    // The shader wraps the map below on a globe; the flat map shows alone under
    // Reduce Motion, on an app without shaders, or when the shader is refused.
    // A previewed fill shows the ring even when the gauge is off.
    const ring = fillForce !== undefined && !gaugeOn ? 16 : 0
    return (
      <Shader module="./earth-shader.ts" values={{ ...tuning, fill: fillForce ?? fill, extras: tuning.extras + ring + (coldForce ?? cold) * 8, mind: mind() }}>
        <Svg source={EARTH_MAP} alt="A map of the Earth: deep blue oceans, green and sand-colored continents, white poles" />
      </Shader>
    )
  })
}
