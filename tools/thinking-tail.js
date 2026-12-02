// ---- Claude at work (tools/make-thinking.py) ----
// The turn is simulated here: `mind` as the mod would send it (0 idle, 1 thinking or
// tools, 0.55 writing, 2 for 300 ms at a tool call), glided as the app does, and the
// shader's work buffer run in JavaScript: six storm slots on the globe (Earth frame),
// placed through the same camera as the shader, so they turn with the Earth.
const $ = id => document.getElementById(id)
let light = 0
let resizing; addEventListener('resize', () => { clearTimeout(resizing); resizing = setTimeout(() => location.reload(), 400) })
let ptr = [-1, -1], cyc = [-1, -1], pressAt = -99
const at = (e) => [e.clientX * W / innerWidth, (innerHeight - e.clientY) * H / innerHeight]
const onPanel = (e) => e.target.closest && e.target.closest('#panel')
addEventListener('pointermove', e => { ptr = onPanel(e) ? [-1, -1] : at(e) })
addEventListener('pointerdown', e => { if (onPanel(e)) return; ptr = at(e); cyc = ptr; pressAt = tt })
document.documentElement.addEventListener('pointerleave', () => { ptr = [-1, -1] })
let tt = 0, last = performance.now()

// The shader's camera, in JavaScript (main() in the GLSL above)
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
}
V.norm = (a) => V.mul(a, 1 / Math.hypot(a[0], a[1], a[2]))
const fr = (x) => x - Math.floor(x)
const h3js = (x, y, z) => { let p = [fr(x * 0.1031), fr(y * 0.1031), fr(z * 0.1031)]; const d = p[0] * (p[2] + 31.32) + p[1] * (p[1] + 31.32) + p[2] * (p[0] + 31.32); p = p.map(c => c + d); return fr((p[0] + p[1]) * p[2]) }
const sstep = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t) }
function camera(idx, ph, time) {
  const cam = SHOTS[idx * 4], aim = SHOTS[idx * 4 + 1], sunp = SHOTS[idx * 4 + 2]
  const yaw = idx * 1.3 + cam[2] * ph, pitch = cam[1]
  const back = [Math.cos(pitch) * Math.sin(yaw), Math.sin(pitch), Math.cos(pitch) * Math.cos(yaw)]
  const right = V.norm([back[2], 0, -back[0]]), up = V.cross(back, right)
  const s = idx === 3 ? 1 : Math.min(Math.max(num('scale', 0.5), 0.2), 1.2)
  const tan0 = 1 / Math.sqrt(Math.max(cam[0] * cam[0] - 1, 1e-4)), tan1 = tan0 * s
  const dd = Math.sqrt(1 + tan1 * tan1) / tan1, kk = dd / cam[0]
  const ro = V.mul(back, dd)
  const target = V.add(V.add(V.mul(right, aim[0] * kk), V.mul(up, aim[1] * kk)), V.mul(back, aim[2]))
  const fwd = V.norm(V.sub(target, ro)), uc = V.norm(V.cross(right, fwd)), rc = V.cross(fwd, uc), th = cam[3]
  const aspect = W / H, colL = num('colL', 0.3), colR = num('colR', 0.7), colW = (colR - colL) * 2 * aspect
  const dist = Math.hypot(...ro), ce = V.mul(ro, -1 / dist), ez = Math.max(V.dot(ce, fwd), 0.05), ecx = V.dot(ce, rc) / (ez * th)
  const rq = 1 / (Math.sqrt(Math.max(dist * dist - 1, 0.01)) * th), small = 1 - sstep(1.3, 1.7, 2 * rq / colW)
  const side = h3js(Math.floor(time / 48), 5, 7) > 0.5 ? colL : colR
  const shift = ((side - 0.5) * 2 * aspect - ecx) * small
  const spin = aim[3] * 0.01745 + sunp[3] * ph + time * 0.002
  return { ro, fwd, rc, uc, th, shift, spin, aspect }
}
// Earth frame <-> world frame (the spin about the axis)
const toEarth = (n, sp) => { const c = Math.cos(sp), s = Math.sin(sp); return [n[0] * c - n[2] * s, n[1], n[0] * s + n[2] * c] }
const toWorld = (e, sp) => { const c = Math.cos(sp), s = Math.sin(sp); return [e[0] * c + e[2] * s, e[1], -e[0] * s + e[2] * c] }
// Is this Earth point on the side facing the camera, inside the screen?
function seen(e, c) {
  const n = toWorld(e, c.spin), d = V.sub(n, c.ro)
  if (V.dot(n, c.ro) < 1.05) return false
  const z = V.dot(d, c.fwd); if (z <= 0) return false
  const qx = V.dot(d, c.rc) / (z * c.th) + c.shift, qy = V.dot(d, c.uc) / (z * c.th)
  return Math.abs(qx) < c.aspect * 0.95 && Math.abs(qy) < 0.95
}
// A random point of the globe the camera sees
function anyPoint(c) {
  for (let i = 0; i < 60; i++) {
    const q = [(Math.random() * 2 - 1) * c.aspect * 0.9 - c.shift, Math.random() * 1.8 - 0.9]
    const d = V.norm(V.add(c.fwd, V.mul(V.add(V.mul(c.rc, q[0]), V.mul(c.uc, q[1])), c.th)))
    const b = V.dot(c.ro, d), disc = b * b - (V.dot(c.ro, c.ro) - 1)
    if (disc <= 0) continue
    const n = V.norm(V.add(c.ro, V.mul(d, -b - Math.sqrt(disc))))
    if (V.dot(n, c.ro) > 1.1) return toEarth(n, c.spin)
  }
  return null
}
// Turn point e about the tangent axis by a (radians), along direction t
const along = (e, t, a) => V.norm(V.add(V.mul(e, Math.cos(a)), V.mul(t, Math.sin(a))))
const tangent = (e) => { const r = V.norm(V.cross(e, [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5])); return r }

const W6 = [0, 1, 2, 3, 4, 5]
const S = { phase: 0, knockAt: -99, kC: [0, 0, 1], mind: 0, demo: true, clock: 0,
  slots: W6.map(() => ({ e: [0, 0, 1], t: -99, life: 0, on: false, end: 99 })),
  since: 0, count: 0, ansAt: -99, ansC: [0, 0, 1], busy: false, next: 0, line: null, newest: -1 }
const PHASES = ['idle', 'thinking', 'writing']
const tool = () => {
  S.phase = 1; S.knockAt = tt
  const n = S.slots[S.newest]
  S.kC = n && n.on ? n.e : (anyPoint(S.cam) || S.kC)
}
// 36 s, as /desktop-blue-marble think demo: thinking from 0 s, tool calls at 6, 10,
// 10.6 and 16 s, writing from 21 s, the answer at 27 s, idle to 36 s
const DEMO = [[0, () => (S.phase = 1)], [6, tool], [10, tool], [10.6, tool], [16, tool], [21, () => (S.phase = 2)], [27, () => (S.phase = 0)]]
function demoStep(dt) {
  const a = S.clock, b = (S.clock + dt) % 36
  for (const [atT, fn] of DEMO) if (b >= a ? atT > a && atT <= b : atT > a || atT <= b) fn()
  if (a === 0) DEMO[0][1]()
  S.clock = b
}
function spawn(tv, c) {
  let e = null
  if (tv === 2) {
    // B: each storm next to the last one, along one great circle: the front marches
    if (S.line) { const nxt = along(S.line.e, S.line.t, 0.085); if (seen(nxt, c)) { S.line.t = V.norm(V.sub(S.line.t, V.mul(nxt, V.dot(S.line.t, nxt)))); S.line.e = nxt; e = nxt } }
    if (!e) { e = anyPoint(c); if (e) S.line = { e, t: tangent(e) } }
  } else if (tv === 1) {
    // A: a cluster round the first storm of the turn
    const live = S.slots.filter(s => s.on)
    if (live.length) {
      const base = live[Math.floor(Math.random() * live.length)].e
      for (let i = 0; i < 12 && !e; i++) { const p = along(base, tangent(base), 0.07 + Math.random() * 0.14); if (seen(p, c)) e = p }
    }
    if (!e) e = anyPoint(c)
  } else e = anyPoint(c)
  if (!e) return
  const s = S.slots[S.next]; S.newest = S.next; S.next = (S.next + 1) % 6
  Object.assign(s, { e, t: tt, on: true, end: 99 })
}
// The rendering of 0.1.26: storm cells (the click's), a bolt at a tool call, a cyclone at the answer (the hover's)
const params = () => ({ tv: 1, tk: 1, av: 1 })
const CELLS = new Float32Array(24), CELLT = new Float32Array(6)

const loop = (now) => {
  const dt = Math.min((now - last) / 1000, 0.05); last = now
  if (!document.hidden) {
    tt += dt
    const { tv, tk, av } = params()
    const idx = +$('seq').value - 1
    const ph = 0.5 + 0.3 * Math.sin(tt / 50)
    S.cam = camera(idx, ph, tt)
    if (S.demo) demoStep(dt)
    const target = tt - S.knockAt < 0.3 ? 2 : [0, 1, 0.55][S.phase]
    S.mind += (target - S.mind) * (1 - Math.exp(-dt / 0.08))
    const m = S.mind
    const busy = S.busy ? m > 0.2 : m > 0.3
    const starting = busy && !S.busy, ending = !busy && S.busy
    S.since = starting ? 0 : S.since + (busy ? dt : 0)
    if (starting) S.line = null
    // a storm every 4.5 s at first, every 1.2 s by 30 s of work (lightning only: 1.5 to 0.35 s); slower while writing
    const g0 = tv === 3 ? 1.5 : 4.5, g1 = tv === 3 ? 0.35 : 1.2
    const gap = (g0 + (g1 - g0) * Math.min(S.since / 30, 1)) * (m > 0.8 ? 1 : 1.8)
    S.count = starting ? 0.3 : S.count - (busy ? dt : 0)
    if (busy && S.count <= 0) { S.count = gap; spawn(tv, S.cam) }
    if (ending) {
      S.ansAt = tt
      // the answer gathers at the middle of the live storms
      let sum = [0, 0, 0]
      for (const s of S.slots) if (s.on) { sum = V.add(sum, s.e); s.end = tt }
      S.ansC = Math.hypot(...sum) > 0.01 ? V.norm(sum) : (anyPoint(S.cam) || S.ansC)
    }
    S.busy = busy
    const ans = tt - S.ansAt
    // each storm: builds up over 1.5 s, lives 6-8 s (lightning only: 1.2 s), ends quickly once answered
    S.slots.forEach((s, i) => {
      const age = tt - s.t
      let life = tv === 3 ? sstep(0, 0.15, age) * (1 - sstep(0.8, 1.3, age)) : sstep(0, 1.5, age) * (1 - sstep(6, 8, age))
      if (s.end < 99) life *= 1 - sstep(av === 2 ? 0.5 : 0, av === 2 ? 2.2 : 1.5, tt - s.end)
      if (age > 8 || (s.end < 99 && tt - s.end > 2.5)) s.on = false
      s.life = s.on ? life : 0
      CELLS.set([...s.e, s.life], i * 4); CELLT[i] = age + i * 3.7
    })
    const kAge = tt - S.knockAt
    const burst = av === 2 && ans < 3 ? Math.exp(-((ans - 0.15) ** 2) / 0.01) + 0.7 * Math.exp(-((ans - 0.45) ** 2) / 0.008) : 0
    window.CELLS = CELLS; window.CELLT = CELLT
    window.EXTRA3 = { kC: S.kC, ansC: S.ansC }
    window.EXTRA = { tv, tk, av, kAge: Math.min(kAge, 99), knock: Math.exp(-kAge * 9) * (kAge >= 0 ? 1 : 0),
      ans: Math.min(ans, 99), burst, work: Math.min(S.since / 30, 1) * (busy ? 1 : 0) }
    $('st').textContent = `${PHASES[S.phase]}${kAge < 0.3 ? ' + tool call' : ''} · mind ${m.toFixed(2)} · work ${S.since.toFixed(0)} s · storms ${S.slots.filter(s => s.on).length}`
    DRAW({ time: tt, ph, idx, ptr, cyc, page: tt - pressAt, fade: 1, light })
  }
  requestAnimationFrame(loop)
}
const stopDemo = () => { S.demo = false; $('demo').textContent = 'Demo, 36 s: stopped' }
$('demo').onclick = () => { S.demo = !S.demo; S.clock = 0; $('demo').textContent = S.demo ? 'Demo, 36 s: running' : 'Demo, 36 s: stopped' }
$('bThink').onclick = () => { stopDemo(); S.phase = 1 }
$('bTool').onclick = () => { stopDemo(); tool() }
$('bWrite').onclick = () => { stopDemo(); S.phase = 2 }
$('bAnswer').onclick = () => { stopDemo(); S.phase = 0 }
$('seq').onchange = () => { for (const s of S.slots) s.on = false; S.line = null; cyc = [-1, -1] }
$('light').onchange = () => { light = $('light').checked ? 1 : 0; document.body.classList.toggle('light', light === 1); document.body.style.background = light ? '#fff' : '#000' }
let DRAW
const img = new Image()
img.onload = () => { DRAW = setup(img); if (DRAW) requestAnimationFrame(loop) }
img.src = MAP
