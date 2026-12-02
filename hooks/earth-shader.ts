// The Earth seen from orbit, on the GPU. A globe traced pixel by pixel (no mesh),
// its land read from the vector map under the shader (`scene`, see gen-photo.py),
// with a painted ocean, a scattering atmosphere, sun glint, two cloud layers that
// turn on their own, a faint glow in the night clouds, an aurora, the Moon, the Sun and its flare.
// Six camera sequences play in a loop, each fading in and out of black.
// The pointer winds the clouds into a cyclone under it; a click raises a
// thunderstorm there, lightning inside, that dies down over a few seconds.
// It follows the app's mode: in light the Earth shows half veiled over a white page.
// While Claude works, storms build up on the globe (the click's storms), more and
// more often the longer it works; each tool call strikes the newest one; the
// answer winds the clouds into a cyclone (the pointer's) in the middle of them.
import {
  abs, atan, buffer, clamp, cos, dot, dt, exp, first, floor, fract, fwidth, int, length, max, min, mix, mod,
  composer, normalize, picture, pointers, pow, scene, shader, sin, size, smoothstep, sqrt, step, table,
  time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer, int as Int, vec2 as V2, vec3 as V3 } from 'claude-code/shader'

const v = values({
  play: [0, 20],      // sequence + 7 x pace: sequence 0 cycles, 1-6 holds one; pace 0 slow, 1 normal, 2 fast
  fill: [0, 1.2],     // context against the thread's relaunch threshold (1 = threshold)
  clouds: [0, 1.5],   // cloud cover
  shine: [0, 11],     // glow + 3 x night glow, by level: glow (atmosphere, sun glare, lens flare)
                      // soft, normal, strong; night glow (clouds on the night side) off, soft, normal, bright
  mind: [0, 2],       // Claude at work: 0 idle, 1 thinking or calling tools, 0.55 writing, 2 for 300 ms at a tool call (the app glides between them)
  extras: [0, 1023],  // +1 stars, +2 aurora, +4 pointer storms, +8 cold cache (ice), +16 context gauge,
                      // +32 light forced, +64 dark forced (else the app's mode, read off the scene),
                      // +128 x presence: 0 auto (100% in dark, 50% in light), 1 100%, 2 70%, 3 50%, 4 30%,
                      // 5 -100% (the photographic negative)
  exposure: [0.3, 1.2],
  scale: [0.2, 1.2],  // size of the Earth on screen: 1 the framing as designed, 0.5 half
})

// Per sequence, four rows:
//   camera: distance, pitch, yaw drift over the sequence, tan(half field of view)
//   aim:    look-at point in the orbit frame (right, up, back), longitude facing the camera (deg)
//   sun:    yaw from behind the camera, pitch, pitch drift over the sequence, Earth spin over it
//   extra:  lens flare, Moon, aurora, night glow boost
const SHOTS = table([
  // 1. Glint: close and oblique, the sun's reflection crossing the sea
  [2.0, 0.25, 0.2, 0.47], [0.45, 0.45, 0, -25], [0.35, 0.3, 0, 0.3], [0.35, 0, 0, 0],
  // 2. Disc: the whole lit Earth, high in the frame
  [4.2, 0.18, 0.15, 0.38], [0, -0.22, 0, 15], [-0.45, 0.22, 0, 0.4], [0.25, 0, 0, 0],
  // 3. Quarter: half lit, the terminator straight down the middle
  [3.1, 0.06, 0.15, 0.42], [-0.55, 0, 0, -95], [1.62, 0.12, 0, 0.35], [0.2, 0, 0, 0.6],
  // 4. Limb: skimming low over the horizon
  [1.15, 0, 0.3, 0.62], [0, 1.7, 0.09, 140], [0.9, 0.35, 0, 0.9], [0.15, 0, 0, 0],
  // 5. Night: a thin crescent, glowing clouds, aurora and the Moon
  [2.4, 0.5, 0.15, 0.47], [0.3, 0.25, 0, 20], [2.55, -0.05, 0, 0.3], [0.2, 1, 1, 1],
  // 6. Sunrise: the Sun climbs out from behind the limb
  [2.2, 0.1, 0.07, 0.51], [0, 1.15, 0, -60], [3.1416, 0.4, 0.26, 0.25], [1, 0, 0, 0.6],
])


function hash(n: Int): Int {
  let x = int(n)
  x = int(x ^ (x >>> 16))
  x = int(x * 73244475)
  x = int(x ^ (x >>> 16))
  x = int(x * 73244475)
  x = int(x ^ (x >>> 16))
  return x
}

function h3(x: number, y: number, z: number): number {
  return unsigned(hash(int(int(x) * 73856093 ^ int(y) * 19349663 ^ int(z) * 83492791))) / 4294967296
}

// Value noise in 3D, smooth, 0 to 1.
function noise(p: V3): number {
  const i = vec3(floor(p))
  const f = vec3(p - i)
  const u = vec3(f * f * (3 - f * 2))
  const a = h3(i.x, i.y, i.z)
  const b = h3(i.x + 1, i.y, i.z)
  const c = h3(i.x, i.y + 1, i.z)
  const d = h3(i.x + 1, i.y + 1, i.z)
  const e = h3(i.x, i.y, i.z + 1)
  const g = h3(i.x + 1, i.y, i.z + 1)
  const h = h3(i.x, i.y + 1, i.z + 1)
  const k = h3(i.x + 1, i.y + 1, i.z + 1)
  return mix(mix(mix(a, b, u.x), mix(c, d, u.x), u.y), mix(mix(e, g, u.x), mix(h, k, u.x), u.y), u.z)
}

function cross(a: V3, b: V3): V3 {
  return vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
}

// A star's brightness at a pixel: about one pixel in seven thousand, most faint.
function starAt(x: number, y: number): number {
  const r = unsigned(hash(int(int(x) * 7919 + int(y) * 104729))) / 4294967296
  return r > 0.99985 ? 0.15 + 0.85 * pow((r - 0.99985) / 0.00015, 2) : 0
}
// Turns a direction by an angle about an axis (Rodrigues).
function turn(p: V3, ax: V3, a: number): V3 {
  const c = cos(a)
  const s = sin(a)
  return vec3(p * c + cross(ax, p) * s + ax * (dot(ax, p) * (1 - c)))
}
// The unit direction of a point of an equirectangular map, in the Earth's frame.
function dirOf(uvx: number, uvy: number): V3 {
  const lon = (uvx - 0.5) * 6.2832
  const lat = (uvy - 0.5) * 3.1416
  return vec3(cos(lat) * sin(lon), sin(lat), cos(lat) * cos(lon))
}

// Map coordinates of a direction in the Earth's frame.
function uvOf(ne: V3): V2 {
  return vec2(atan(ne.x, ne.z) / 6.2832 + 0.5, atan(ne.y, length(vec2(ne.x, ne.z))) / 3.1416 + 0.5)
}

// Which sequence plays, and how far into it.
function seq(): V3 {
  const shot = mod(floor(v.play + 0.5), 7)
  const paceIdx = floor((v.play + 0.5) / 7)
  const pace = paceIdx < 0.5 ? 0.6 : paceIdx < 1.5 ? 1 : 1.6
  const hold = shot >= 0.5 ? 1 : 0
  const dur = (48 / pace) * (hold > 0.5 ? 3 : 1)
  const idx = hold > 0.5 ? clamp(shot - 1, 0, 5) : mod(floor(time / dur), 6)
  return vec3(idx, mod(time, dur) / dur, dur)
}

// The camera of a sequence: position, axes, the Earth's spin, and a sideways shift
// of the picture (in screen units) that brings a small Earth out from behind the
// conversation.
function camera(idx: number, ph: number, dur: number) {
  const cam = SHOTS.at(idx * 4)
  const aim = SHOTS.at(idx * 4 + 1)
  const sunp = SHOTS.at(idx * 4 + 2)
  const yaw = idx * 1.3 + cam.z * ph
  const pitch = cam.y
  const back = vec3(cos(pitch) * sin(yaw), sin(pitch), cos(pitch) * cos(yaw))
  const right = vec3(normalize(vec3(back.z, 0, -back.x)))
  const up = vec3(cross(back, right))
  // Earth size: the camera moves back (or in) until the Earth's apparent radius is
  // `scale` times the one framed, with the lens unchanged, so the globe shrinks
  // without the stretch of a wide angle. The aim point moves with it, so the
  // Earth keeps its place in the frame. The limb sequence is left as framed.
  const s = abs(idx - 3) < 0.5 ? 1 : clamp(v.scale, 0.2, 1.2)
  const tan0 = 1 / sqrt(max(cam.x * cam.x - 1, 0.0001))
  const tan1 = tan0 * s
  const d = sqrt(1 + tan1 * tan1) / tan1
  const k = d / cam.x
  const ro = vec3(back * d)
  const target = vec3(right * (aim.x * k) + up * (aim.y * k) + back * aim.z)
  const fwd = vec3(normalize(vec3(target - ro)))
  const uc = vec3(normalize(cross(right, fwd)))
  const rc = vec3(cross(fwd, uc))
  // Sunrise: the Sun's height is set against the Earth's apparent size, so it
  // still climbs out from behind the limb on a smaller Earth.
  const rise = abs(idx - 5) < 0.5 ? atan(tan1, 1) / atan(tan0, 1) : 1
  const sp = (sunp.y + sunp.z * ph) * rise
  const L = vec3(normalize(vec3(back * (cos(sp) * cos(sunp.x)) + right * (cos(sp) * sin(sunp.x)) + up * sin(sp))))
  const spin = aim.w * 0.01745 + sunp.w * ph + time * 0.002
  const th = cam.w
  // Once the Earth is narrower than 1.5 times the conversation column (taken from
  // the prompt box's edges), its centre moves onto the column's left or right
  // edge, a side drawn at random for each sequence; larger, it stays as framed.
  const aspect = size.x / max(size.y, 1)
  const colL = composer.z - composer.x > 0.05 ? composer.x : 0.3
  const colR = composer.z - composer.x > 0.05 ? composer.z : 0.7
  const colW = (colR - colL) * 2 * aspect
  const dist = length(ro)
  const ce = vec3(ro / max(-dist, -1000))
  const ez = max(dot(ce, fwd), 0.05)
  const ex = dot(ce, rc) / (ez * th)
  const rq = 1 / (sqrt(max(dist * dist - 1, 0.01)) * th)
  const small = 1 - smoothstep(1.3, 1.7, (2 * rq) / max(colW, 0.01))
  const side = h3(floor(time / dur), 5, 7) > 0.5 ? colL : colR
  const shift = ((side - 0.5) * 2 * aspect - ex) * small
  return { ro, fwd, rc, uc, th, L, spin, shift }
}

// Screen point (in points) to a ray direction, the picture shifted sideways.
function rayOf(at: V2, fwd: V3, rc: V3, uc: V3, th: number, shift: number): V3 {
  const q = vec2((at - size * 0.5) / max(size.y * 0.5, 1) - vec2(shift, 0))
  return vec3(normalize(vec3(fwd + (rc * q.x + uc * q.y) * th)))
}

// Where a ray meets the globe, in the Earth's frame; w is 1 on a hit.
function surface(ro: V3, rd: V3, spin: number) {
  const b = dot(ro, rd)
  const disc = b * b - (dot(ro, ro) - 1)
  const t = -b - sqrt(max(disc, 0))
  const n = vec3(normalize(vec3(ro + rd * max(t, 0))))
  const cs = cos(spin)
  const sn = sin(spin)
  const ne = vec3(n.x * cs - n.z * sn, n.y, n.x * sn + n.z * cs)
  return { n, ne, hit: disc > 0 && t > 0 ? 1 : 0, b }
}

const pointerOn = () => mod(floor(v.extras / 4), 2)
// The two glows, set by level and packed in `shine` (a shader takes 8 values at most)
const shineAt = () => floor(v.shine + 0.5)
const glowOf = () => 0.6 + 0.4 * mod(shineAt(), 3)
const nightglowOf = () => {
  const n = floor(shineAt() / 3)
  return n < 0.5 ? 0 : n < 1.5 ? 0.6 : n < 2.5 ? 1 : 1.5
}

// Fixed fine detail (relief, texture) baked once: it breaks the flat map areas up
// close and roughens the cloud edges.
const detailMap = buffer({ size: [2048, 1024], once: true, filter: 'linear' }, p => {
  const d = vec3(dirOf(p.uv.x, p.uv.y))
  const detail = noise(vec3(d * 90)) * 0.6 + noise(vec3(d * 240 + 3.3)) * 0.4
  return vec4(0, detail, 0, 1)
})

// Clouds, redrawn each frame on an equirectangular texture far smaller than the
// screen. Red: dense decks (warped fractal noise, banded by latitude). Green: a thin
// high veil, broad and streaky. Each layer turns on its own in the picture.
const cloudMap = buffer({ size: [768, 384], filter: 'linear', wrap: 'repeat' }, p => {
  const ne = vec3(dirOf(p.uv.x, p.uv.y))
  const lat = (p.uv.y - 0.5) * 3.1416
  const al = abs(lat)
  const band = 0.6 + 0.3 * exp(-(lat * lat) / 0.02) - 0.32 * exp(-((al - 0.45) * (al - 0.45)) / 0.015) + 0.2 * exp(-((al - 0.95) * (al - 0.95)) / 0.03)
  const cp = vec3(ne * 3.2 + vec3(time * 0.003, 0, time * 0.002))
  const wp = vec3(cp * 0.6)
  const w = vec3(noise(vec3(wp + 1.3)) - 0.5, noise(vec3(wp + 7.9)) - 0.5, noise(vec3(wp + 4.1)) - 0.5)
  const cq = vec3(cp + w * 2.2)
  let fbm = 0
  let amp = 0.5
  let fq = 1
  for (const o of [0, 1, 2, 3, 4, 5]) {
    fbm = fbm + noise(vec3(cq * fq + o * 3.7)) * amp
    amp = amp * 0.5
    fq = fq * 2.1
  }
  const base = fbm * band * 1.2
  const deck = clamp(smoothstep(0.46, 0.62, base) + smoothstep(0.38, 0.56, base) * 0.3, 0, 1)
  const vp = vec3(ne * vec3(1.6, 5.0, 1.6) + vec3(0, 0, time * 0.002) + 11.0)
  let vf = 0
  let va = 0.5
  let vq = 1
  for (const o of [0, 1, 2, 3]) {
    vf = vf + noise(vec3(vp * vq + o * 5.1)) * va
    va = va * 0.5
    vq = vq * 2.2
  }
  const veil = smoothstep(0.38, 0.7, vf) * (0.55 + 0.45 * band)
  return vec4(deck, veil, 0, 1)
})

// The last four click storms, one a texel: where a press landed on the globe
// (Earth frame) and when. A new press takes the oldest slot.
const storm: Buffer = buffer({ size: [4, 1], float: 32, filter: 'nearest' }, p => {
  const slot = floor(p.cell.x)
  const prev = vec4(storm.at(vec2(slot, 0)))
  let oldest = 0
  let oldT = storm.at(vec2(0, 0)).w
  let latest = oldT
  for (const j of [1, 2, 3]) {
    const tj = storm.at(vec2(j, 0)).w
    if (tj < oldT) {
      oldT = tj
      oldest = j
    }
    latest = max(latest, tj)
  }
  const s = vec3(seq())
  const c = camera(s.x, s.y, s.z)
  let next = prev
  for (const ptr of pointers) {
    const hit = surface(c.ro, rayOf(ptr.at, c.fwd, c.rc, c.uc, c.th, c.shift), c.spin)
    // A press lasts a frame or two: only the first one writes
    const fresh = time - latest > 0.15 ? 1 : 0
    if (ptr.down > 0.5 && ptr.age < 0.05 && hit.hit > 0.5 && pointerOn() > 0.5 && fresh > 0.5 && abs(slot - oldest) < 0.5) {
      next = vec4(hit.ne, time)
    }
  }
  return next
})

// Claude at work. Texels 0-5: the storms the turn raises (point on the globe in the
// Earth's frame, birth time; 0 none). Texel 6: seconds of work, countdown to the
// next storm, seconds since the answer, 1 while busy. Texel 7: the slot written
// last, 1 the frame a storm is due, 1 while a tool call is on. Every texel reads
// the frame before, so a texel-7 event is taken up one frame later.
const work: Buffer = buffer({ size: [8, 1], float: 32, filter: 'nearest' }, p => {
  const i = floor(p.cell.x)
  const me = vec4(work.at(vec2(i, 0)))
  const st = vec4(work.at(vec2(6, 0)))
  const ev = vec4(work.at(vec2(7, 0)))
  const h = dt > 0 ? min(dt, 0.1) : 0.033
  // busy past 0.3, idle again under 0.2 (the glide from writing to idle crosses once)
  const busy = st.w > 0.5 ? (v.mind > 0.2 ? 1 : 0) : v.mind > 0.3 ? 1 : 0
  const starting = busy > 0.5 && st.w < 0.5 ? 1 : 0
  const ending = busy < 0.5 && st.w > 0.5 ? 1 : 0
  const since = starting > 0.5 ? 0 : st.x + h * busy
  // a storm every 4.5 s at first, every 1.2 s by 30 s of work; slower while writing
  const gap = mix(4.5, 1.2, min(since / 30, 1)) * (v.mind > 0.8 ? 1 : 1.8)
  let count = starting > 0.5 ? 0.3 : st.y - h * busy
  // a tool call raises a storm at once when the newest one is gone or old, so the
  // stroke has somewhere to fall
  const knockOn = v.mind > 1.3 ? 1 : 0
  const last = vec4(work.at(vec2(ev.x, 0)))
  const stale = last.w <= 0 || time - last.w > 5.5 ? 1 : 0
  const due = (busy > 0.5 && count <= 0) || (knockOn > 0.5 && ev.z < 0.5 && stale > 0.5) ? 1 : 0
  if (due > 0.5) {
    count = gap
  }
  const ans = ending > 0.5 ? 0 : min(st.z + h, 99)
  const state = vec4(since, count, ans, busy)
  const events = vec4(due > 0.5 ? mod(ev.x + 1, 6) : ev.x, due, knockOn, 0)
  // a storm slot: a new storm near the last one (a cluster), else anywhere the
  // camera sees the globe
  let next = me
  if (ev.y > 0.5 && abs(i - ev.x) < 0.5) {
    const s = vec3(seq())
    const c = camera(s.x, s.y, s.z)
    const cs = cos(c.spin)
    const sn = sin(c.spin)
    const prev = vec4(work.at(vec2(mod(ev.x + 5, 6), 0)))
    const grouped = prev.w > 0 && time - prev.w < 8 ? 1 : 0
    let found = 0
    let pt = vec3(0, 0, 1)
    for (const k of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const r1 = h3(i + k * 7, floor(time * 13), 3)
      const r2 = h3(i + k * 5, floor(time * 7), 9)
      const r3 = h3(i + k * 3, floor(time * 11), 17)
      const tg = vec3(normalize(vec3(cross(vec3(prev.xyz), vec3(r1 - 0.5, r2 - 0.5, r3 - 0.5)))))
      const a = 0.07 + 0.14 * r3
      const nearby = vec3(normalize(vec3(vec3(prev.xyz) * cos(a) + tg * sin(a))))
      const hitA = surface(c.ro, rayOf(vec2(r1 * size.x, r2 * size.y), c.fwd, c.rc, c.uc, c.th, c.shift), c.spin)
      const cluster = k < 4 && grouped > 0.5 ? 1 : 0
      const cand = vec3(cluster > 0.5 ? nearby : vec3(hitA.ne))
      // seen by the camera: the point, back in the world frame, faces it
      const nw = vec3(cand.x * cs + cand.z * sn, cand.y, -cand.x * sn + cand.z * cs)
      const ok = dot(nw, c.ro) > 1.1 && (cluster > 0.5 ? 1 : hitA.hit) > 0.5 ? 1 : 0
      if (found < 0.5 && ok > 0.5) {
        pt = cand
        found = 1
      }
    }
    next = found > 0.5 ? vec4(pt, time) : vec4(0)
  }
  const out = vec4(i > 6.5 ? events : i > 5.5 ? state : next)
  return first ? (i > 5.5 && i < 6.5 ? vec4(0, 0, 99, 0) : vec4(0)) : out
})

const earth = picture(px => {
  const s = vec3(seq())
  const idx = s.x
  const ph = s.y
  const fade = smoothstep(0, 0.06, ph) * smoothstep(1, 0.94, ph)
  const fx = SHOTS.at(idx * 4 + 3)
  const c = camera(idx, ph, s.z)
  const ro = c.ro
  const L = c.L
  const th = c.th

  const q = vec2((px.point - size * 0.5) / max(size.y * 0.5, 1) - vec2(c.shift, 0))
  const rd = vec3(rayOf(px.point, c.fwd, c.rc, c.uc, th, c.shift))
  const hitp = surface(ro, rd, c.spin)
  const hit = hitp.hit
  const b = hitp.b
  const starsOn = mod(floor(v.extras), 2)
  const auroraOn = mod(floor(v.extras / 2), 2)

  let col = vec3(0)

  if (hit > 0.5) {
    const n = vec3(hitp.n)
    const ne = vec3(hitp.ne)
    const uv = vec2(uvOf(ne))
    const lon = (uv.x - 0.5) * 6.2832
    const lat = (uv.y - 0.5) * 3.1416

    // The map is land only: its alpha is the coastline, the sea is painted here
    const mapc = vec4(scene.sample(uv))
    const land = smoothstep(0.15, 0.85, mapc.a)
    // The map is stored at 15% brightness (gen-photo.py, DIM) so it never flashes up
    // full screen before the shader starts: brighten it back here.
    const alb = vec3(min(vec3(mapc.rgb / max(mapc.a, 0.02) / 0.15), 1))
    const albQ = vec3(alb * alb)
    const albL = vec3(max(vec3(mix(vec3(dot(albQ, vec3(0.2126, 0.7152, 0.0722))), albQ, 1.2)), 0))
    const fine = vec2(detailMap.sample(uv).rg)
    const sea = vec3(0.004, 0.017, 0.05)
    const tex = vec3(mix(sea, vec3(albL * (0.8 + 0.4 * fine.y)), land))

    const ndl = dot(n, L)
    const diff = max(ndl, 0)
    const day = smoothstep(-0.08, 0.2, ndl)
    const night = 1 - smoothstep(-0.12, 0.04, ndl)
    const view = max(dot(n, vec3(-rd)), 0)
    const sunCol = vec3(mix(vec3(1.0, 0.5, 0.28), vec3(1.0, 0.97, 0.92), smoothstep(0, 0.35, ndl)))

    // Cyclones: the real clouds wind round a clear eye. Each one turns the cloud
    // lookup about its own axis, so neighbours wind into one another. No spiral is
    // drawn on top: the winding alone makes the storm.
    let rot = vec3(ne)
    let arms = 0
    let eye = 1
    // Under the pointer: the clouds wind up as it comes over the globe and follow it
    for (const ptr of pointers) {
      const live = (1 - clamp(ptr.gone, 0, 1)) * pointerOn()
      const ph2 = surface(ro, rayOf(ptr.at, c.fwd, c.rc, c.uc, th, c.shift), c.spin)
      const pe = vec3(ph2.ne)
      const power = live * ph2.hit
      const sd = length(vec3(ne - pe))
      rot = vec3(turn(rot, vec3(normalize(vec3(pe + 0.0001))), power * exp(-(sd * sd) / 0.03) * 3.2))
      arms = max(arms, power * exp(-(sd * sd) / 0.05) * smoothstep(0.015, 0.05, sd))
      eye = eye * (1 - power * (1 - smoothstep(0.01, 0.03, sd)))
    }
    // The answer: a cyclone spins up in the middle of the storms of the turn, then
    // unwinds over a few seconds
    const wst = vec4(work.at(vec2(6, 0)))
    const ansAge = wst.z
    if (ansAge < 9) {
      let mid = vec3(0)
      for (const j of [0, 1, 2, 3, 4, 5]) {
        const cw = vec4(work.at(vec2(j, 0)))
        const born = time - cw.w - ansAge
        mid = vec3(mid + vec3(cw.xyz) * (cw.w > 0 && born > 0 && born < 8 ? 1 : 0))
      }
      const has = length(mid) > 0.01 ? 1 : 0
      const ac = vec3(normalize(vec3(mid + vec3(0, 0, 0.0001))))
      const power = smoothstep(0, 1.2, ansAge) * (1 - smoothstep(4.5, 9, ansAge)) * has
      const sd = length(vec3(ne - ac))
      rot = vec3(turn(rot, ac, power * exp(-(sd * sd) / 0.035) * (2.8 + ansAge * 0.5)))
      arms = max(arms, power * exp(-(sd * sd) / 0.06) * smoothstep(0.015, 0.05, sd))
      eye = eye * (1 - power * (1 - smoothstep(0.01, 0.03, sd)))
    }
    const cuv = vec2(uvOf(rot))

    // Clouds turn on their own, apart from the ground: decks east, the veil slower, west
    const deck = cloudMap.sample(vec2(cuv.x + time * 0.0007, cuv.y)).r
    const veil = cloudMap.sample(vec2(cuv.x - time * 0.0004 + 0.37, cuv.y)).g
    // Click storms: a cluster of towering cumulus where each of the last four clicks
    // landed, lit from inside by a few lightning strokes at a time (soft glows that
    // flicker twice), one wide burst at the press; gone after 6 to 9 s. The loop runs
    // only while one lives (the same answer for every pixel).
    let thunder = 0
    let flash = 0
    let clickLive = 0
    for (const j of [0, 1, 2, 3]) {
      const st = vec4(storm.at(vec2(j, 0)))
      clickLive = max(clickLive, st.w > 0 && time - st.w < 9 ? 1 : 0)
    }
    if (clickLive * pointerOn() > 0.5) {
      // Billowing tops: small round cells, packed toward the centre
      const tops = noise(vec3(ne * 70 + time * 0.04)) * 0.7 + noise(vec3(ne * 160 - time * 0.06)) * 0.3
      for (const j of [0, 1, 2, 3]) {
        const st = vec4(storm.at(vec2(j, 0)))
        const age = time - st.w
        const life = (st.w > 0 ? 1 : 0) * smoothstep(0, 0.5, age) * (1 - smoothstep(6, 9, age))
        const pe = vec3(st.xyz)
        const dd = length(vec3(ne - pe))
        const near = exp(-(dd * dd) / 0.005) * life
        thunder = max(thunder, near * smoothstep(0.3, 0.62, tops + near * 0.2))
        const t1 = vec3(normalize(vec3(cross(pe, vec3(0.0, 1.0, 0.001)))))
        const t2 = vec3(cross(pe, t1))
        for (const k of [0, 1, 2]) {
          const clk = time * 1.7 + k * 0.37 + j * 0.53
          const tk = floor(clk)
          const f = clk - tk
          const fire = h3(tk, k, j + 37) > 0.3 ? 1 : 0
          const spot = vec3(normalize(vec3(pe + (t1 * (h3(tk, k, j + 11) - 0.5) + t2 * (h3(tk, k, j + 23) - 0.5)) * 0.1)))
          const dk = length(vec3(ne - spot))
          const flick = (f < 0.06 ? 1 : 0) + (f > 0.1 && f < 0.14 ? 0.55 : 0) + (f > 0.2 && f < 0.22 ? 0.3 : 0)
          // A small, ragged patch of cloud lit from inside, with a faint glow round it
          const ragged = smoothstep(0.3, 0.75, noise(vec3(ne * 260 + tk * 3.1)))
          flash = flash + (exp(-(dk * dk) / 0.00008) * (0.4 + 1.6 * ragged) + exp(-(dk * dk) / 0.0008) * 0.18) * flick * fire * life
        }
        // The press: one wide burst through the storm
        flash = flash + (st.w > 0 ? exp(-max(age, 0) * 4) : 0) * exp(-(dd * dd) / 0.005) * 0.8
      }
    }

    // Claude at work: the storms of the turn, each a cluster of towering cumulus lit
    // from inside, building up over 1.5 s and gone after 6 to 8 s, or within 1.5 s
    // of the answer; a tool call strikes the newest one. The storm loop runs only
    // while a storm lives (the same answer for every pixel).
    const knock = clamp(v.mind - 1, 0, 1)
    let alive = 0
    for (const j of [0, 1, 2, 3, 4, 5]) {
      const cw = vec4(work.at(vec2(j, 0)))
      alive = max(alive, cw.w > 0 && time - cw.w < 8.5 ? 1 : 0)
    }
    let tow = 0
    let tsh = 0
    if (alive > 0.5) {
      const tops = noise(vec3(ne * 28 + time * 0.05)) * 0.65 + noise(vec3(ne * 64 - time * 0.07)) * 0.35
      const ragged = smoothstep(0.3, 0.75, noise(vec3(ne * 260 + floor(time * 2) * 3.1)))
      const cs = cos(c.spin)
      const sn = sin(c.spin)
      const newest = floor(vec4(work.at(vec2(7, 0))).x + 0.5)
      for (const j of [0, 1, 2, 3, 4, 5]) {
        const cw = vec4(work.at(vec2(j, 0)))
        const age = time - cw.w
        const cut = age > ansAge + 0.01 ? 1 - smoothstep(0, 1.5, ansAge) : 1
        const life = (cw.w > 0 ? 1 : 0) * smoothstep(0, 1.5, age) * (1 - smoothstep(6, 8, age)) * cut
        const cp = vec3(cw.xyz)
        const sdc = length(vec3(ne - cp))
        const near = exp(-(sdc * sdc) / 0.008) * life
        const tw = near * smoothstep(0.25, 0.6, tops + near * 0.35)
        tow = max(tow, tw)
        // the towers' shade, on the side away from the Sun
        const pw = vec3(cp.x * cs + cp.z * sn, cp.y, -cp.x * sn + cp.z * cs)
        const dv = vec3(n - pw)
        const dl = length(dv)
        tsh = max(tsh, tw * clamp(-dot(vec3(dv / max(dl, 0.0001)), L), 0, 1) * smoothstep(0.01, 0.06, dl))
        // lightning: three strokes at a time in each storm, faster the longer Claude works
        const t1 = vec3(normalize(vec3(cross(cp, vec3(0.0, 1.0, 0.001)))))
        const t2 = vec3(cross(cp, t1))
        for (const k of [0, 1, 2]) {
          const clk = time * (1.3 + 0.9 * min(wst.x / 30, 1)) + k * 0.37 + j * 0.53
          const tk = floor(clk)
          const f = clk - tk
          const fire = h3(tk, k, j + 37) > 0.35 ? 1 : 0
          const spot = vec3(normalize(vec3(cp + (t1 * (h3(tk, k, j + 11) - 0.5) + t2 * (h3(tk, k, j + 23) - 0.5)) * 0.1)))
          const dk = length(vec3(ne - spot))
          const flick = (f < 0.06 ? 1 : 0) + (f > 0.1 && f < 0.14 ? 0.55 : 0) + (f > 0.2 && f < 0.22 ? 0.3 : 0)
          flash = flash + (exp(-(dk * dk) / 0.00008) * (0.4 + 1.6 * ragged) + exp(-(dk * dk) / 0.0008) * 0.18) * flick * fire * life
        }
        // a tool call: one bright stroke through the newest storm, the others answer faintly
        const isNew = abs(j - newest) < 0.5 ? 1 : 0
        flash = flash + (exp(-(sdc * sdc) / 0.0006) * 2.4 + exp(-(sdc * sdc) / 0.006) * 0.6) * knock * isNew * (cw.w > 0 ? 1 : 0)
        flash = flash + near * knock * 0.5 * (1 - isNew)
      }
    }
    const cover0 = clamp((max(deck * (0.7 + 0.6 * fine.y), veil * 0.4) + arms * deck * 0.9 + thunder * 0.7) * eye * v.clouds, 0, 1)
    const cover = clamp(max(cover0, tow * 0.95 * v.clouds), 0, 1)

    // Sea: sun glint and a sky reflection at grazing angles
    const H = vec3(normalize(vec3(L - rd)))
    const nh = max(dot(n, H), 0)
    const glint = (pow(nh, 220) * 3 + pow(nh, 22) * 0.1) * (1 - land) * day * (1 - cover)
    const fres = pow(1 - view, 5)

    // Sunlight, plus a cold faint earthshine on the dark side (not a brown glow)
    const shade = vec3(vec3(0.4, 0.5, 0.8) * 0.006)
    const ground = vec3(tex * (sunCol * diff * 1.1 + shade) + vec3(0.02, 0.05, 0.12) * fres * day * (1 - land))
    const cloudLit = vec3(vec3(0.92, 0.94, 0.98) * (sunCol * diff * 1.0 + shade * 1.5))
    // Storm towers cast a little shade on themselves
    const cloud = vec3(cloudLit * (1 - thunder * 0.12))
    col = vec3(mix(ground, cloud, cover) + sunCol * glint)
    // Claude's storms: sunlit tops, shade on the far side
    col = vec3(col * (1 - 0.45 * tsh * day) + cloud * (tow * 0.3 * day))

    // Lightning, blue-white inside the clouds
    col = vec3(col + vec3(0.8, 0.86, 1.0) * flash * (0.25 + cover) * 1.4)

    // Night side: the cloud veil keeps a faint cold phosphorescence, brighter on
    // thick decks, breathing slowly (no city lights)
    const breathe = 0.85 + 0.15 * sin(time * 0.4 + fine.y * 6)
    const glowN = cover * (0.55 + 0.45 * deck) * night * breathe * nightglowOf() * (0.7 + 0.5 * fx.w)
    col = vec3(col + vec3(0.32, 0.55, 0.72) * glowN * 0.05)

    // Aurora: broken curtains round the north pole on the dark side
    const ring = lat - 1.15 - 0.04 * sin(lon * 3 + time * 0.05) - 0.02 * sin(lon * 11 - time * 0.08)
    const curtain = smoothstep(0.35, 0.8, noise(vec3(lon * 14, time * 0.15, 0.5))) * (0.5 + noise(vec3(lon * 40, lat * 60, time * 0.3)))
    const aurOn = curtain * night * fx.z * auroraOn
    col = vec3(col + vec3(0.2, 1.0, 0.5) * exp(-(ring * ring) / 0.0009) * aurOn * 0.6 + vec3(0.55, 0.2, 0.85) * exp(-((ring - 0.03) * (ring - 0.03)) / 0.0006) * aurOn * 0.2)

    // Atmosphere seen through: a thin blue rim, warm at the terminator
    const haze = pow(1 - view, 4)
    const atmo = vec3(mix(vec3(1.0, 0.45, 0.2), vec3(0.28, 0.52, 1.0), smoothstep(-0.05, 0.3, ndl)))
    col = vec3(col * (1 - haze * 0.35) + atmo * haze * clamp(ndl + 0.15, 0, 1) * 0.65 * glowOf())
  } else {
    // Off the globe: the thin shell of air lit at the limb
    const tc = max(-b, 0)
    const pc = vec3(ro + rd * tc)
    const m = length(pc)
    const dens = exp(-max(m - 1, 0) / 0.011)
    const nl = dot(vec3(pc / max(m, 0.001)), L)
    const lit = smoothstep(-0.25, 0.25, nl)
    const tint = vec3(mix(vec3(1.0, 0.42, 0.16), vec3(0.32, 0.58, 1.0), smoothstep(-0.05, 0.35, nl)))
    const fwdS = pow(max(dot(rd, L), 0), 6) * 2.6 * smoothstep(-0.45, 0.1, nl)
    col = vec3(tint * dens * (lit * 0.8 + fwdS) * glowOf())

    // The Moon, on the night sequence only
    // Kept near the middle of the frame: at the edge of a wide view it would stretch
    const mdir = vec3(normalize(vec3(c.fwd + c.rc * (0.5 * c.th) + c.uc * (0.3 * c.th))))
    const mc = vec3(ro + mdir * 20)
    const mo = vec3(ro - mc)
    const mb = dot(mo, rd)
    const md = mb * mb - (dot(mo, mo) - 0.55)
    if (md > 0 && fx.y > 0.5) {
      const mp = vec3(ro + rd * (-mb - sqrt(md)))
      const mn = vec3(normalize(vec3(mp - mc)))
      const maria = 0.42 + 0.22 * noise(vec3(mn * 3.2 + 1.7))
      col = vec3(vec3(0.9, 0.88, 0.84) * maria * (max(dot(mn, L), 0) * 1.3 + 0.006))
    }

    // Faint stars, fixed to the screen, on real pixels: most are one pixel; the
    // brighter ones are a cross, a light centre and its four neighbours dimmer.
    const pc0 = vec2(floor(px.pixel))
    let star = starAt(pc0.x, pc0.y)
    const nb = max(max(starAt(pc0.x + 1, pc0.y), starAt(pc0.x - 1, pc0.y)), max(starAt(pc0.x, pc0.y + 1), starAt(pc0.x, pc0.y - 1)))
    star = max(star, nb > 0.45 ? nb * 0.3 : 0)
    col = vec3(col + star * starsOn * (1 - min(length(col) * 4, 1)))
  }

  // The Sun: its disc where the sky is open, a glare that spills over the limb
  const sd2 = dot(rd, L)
  const lb = dot(ro, L)
  const miss = sqrt(max(dot(ro, ro) - lb * lb, 0)) - 1
  const vis = lb > 0 ? 1 : smoothstep(-0.006, 0.012, miss)
  const sdc = max(sd2, 0)
  const sunDisc = smoothstep(0.99985, 0.99993, sd2) * (1 - hit) * 4
  const glare = (pow(sdc, 2400) * 3 + pow(sdc, 140) * 0.3 + pow(sdc, 30) * 0.02) * vis * glowOf()
  col = vec3(col + vec3(1.0, 0.96, 0.9) * (sunDisc + glare))

  // Faint rays and lens ghosts from the Sun's place on screen
  const lz = dot(L, c.fwd)
  const sx = dot(L, c.rc) / max(lz * th, 0.05)
  const syy = dot(L, c.uc) / max(lz * th, 0.05)
  const on = (lz > 0.1 ? 1 : 0) * vis * fx.x * glowOf()
  const dq = vec2(q.x - sx, q.y - syy)
  const dl = length(dq)
  const ang = atan(dq.y, dq.x)
  const rays = pow(abs(cos(ang * 3 + 0.3)), 200) * exp(-dl * 5) * 0.08
  let ghosts = vec3(0)
  for (const k of [-0.35, -0.7, -1.15, 0.45]) {
    const gp = vec2(sx * k, syy * k)
    const gr = 0.04 + abs(k) * 0.06
    const gd = length(vec2(q - gp))
    const g = smoothstep(gr, gr * 0.6, gd) * 0.05 + exp(-gd * gd / (gr * gr * 0.15)) * 0.03
    const gtint = vec3(k < 0 ? vec3(1.0, 0.45, 0.25) : vec3(0.3, 0.8, 0.9))
    ghosts = vec3(ghosts + gtint * g)
  }
  col = vec3(col + (vec3(1.0, 0.9, 0.75) * rays + ghosts) * on)

  // Light mode: forced by the mod (+32, or +64 for dark), or read off the two specks
  // at the poles of the map under the shader, which turn white when the app shows
  // light (scene.ts). In light the Earth shows veiled over a white page (presence, below).
  const sceneLight = step(0.5, min(scene.sample(vec2(0.0028, 0.0028)).r, scene.sample(vec2(0.0028, 0.9972)).r))
  const light = max(mod(floor(v.extras / 32), 2), sceneLight) * (1 - mod(floor(v.extras / 64), 2))

  // Cold cache: the whole planet freezes. Every colour goes to one icy blue scale,
  // from deep navy in the shadows to a pale cyan white on the brightest clouds.
  const coldOn = mod(floor(v.extras / 8), 2)
  const lum = dot(col, vec3(0.2126, 0.7152, 0.0722))
  const ice = vec3(mix(vec3(vec3(0.42, 0.68, 1.0) * lum * 1.15), vec3(vec3(0.86, 0.95, 1.0) * lum), smoothstep(0.25, 1.1, lum)))
  col = vec3(mix(col, ice, coldOn))

  // Context gauge: a thin orbit ring round the Earth, drawn as an arc that fills
  // with the context, green to 60% of the relaunch threshold, amber to it, red
  // past it. Past the threshold a second, outer lap fills up and both pulse
  // slowly. The ring hides behind the globe and fades out when the camera is too
  // close (limb). It keeps its colours on a frozen Earth.
  const gaugeOn = mod(floor(v.extras / 16), 2)
  const camD = length(ro)
  const ringR = 1.38
  const nrm = vec3(normalize(vec3(c.uc * 0.94 - c.fwd * 0.34)))
  const den = dot(rd, nrm)
  const tr = -dot(ro, nrm) / (abs(den) > 0.0001 ? den : 0.0001)
  const rp = vec3(ro + rd * tr)
  const rr = length(rp)
  const bE = dot(ro, rd)
  const tE = hit > 0.5 ? -bE - sqrt(max(bE * bE - (dot(ro, ro) - 1), 0)) : 100000
  const front = tr > 0 && tr < tE ? 1 : 0
  const e1 = vec3(normalize(vec3(c.rc - nrm * dot(c.rc, nrm))))
  const e2 = vec3(cross(nrm, e1))
  // 0 at the front-left of the ring, growing counterclockwise seen from above
  const arc = fract(atan(dot(rp, e2), dot(rp, e1)) / 6.2832 + 0.75)
  const fl = v.fill
  const green = vec3(0.32, 0.86, 0.55)
  const amber = vec3(1.0, 0.76, 0.28)
  const red = vec3(1.0, 0.3, 0.22)
  const tint0 = vec3(mix(vec3(mix(green, amber, smoothstep(0.55, 0.65, fl))), red, smoothstep(0.95, 1.0, fl)))
  // In the negative (presence -100) the ring is drawn in its complement, so it shows in its own colours
  const gaugeTint = vec3(mix(tint0, vec3(vec3(1) - tint0), floor((v.extras + 0.5) / 128) > 4.5 ? 1 : 0))
  const pulse = fl >= 1 ? 0.75 + 0.25 * sin(time * 1.6) : 1
  const aa = max(fwidth(rr), 0.0001)
  const lap1 = (1 - smoothstep(aa * 0.7, aa * 1.7, abs(rr - ringR))) + exp(-abs(rr - ringR) / (aa * 5)) * 0.25
  const lap2 = (1 - smoothstep(aa * 0.5, aa * 1.4, abs(rr - ringR * 1.05))) + exp(-abs(rr - ringR * 1.05) / (aa * 4)) * 0.2
  const done1 = arc < min(fl, 1) ? 1 : 0
  const done2 = arc < clamp((fl - 1) / 0.2, 0, 1) ? 1 : 0
  // Only near the ring: far off, the ring's plane seen edge-on would smear a line
  const near = rr < ringR * 1.25 && tr < camD + 3 ? 1 : 0
  const ringShow = gaugeOn * front * near * smoothstep(1.7, 2.1, camD) * fade
  const ringInk = (lap1 * mix(0.08, 0.9, done1) + lap2 * done2 * 0.8) * ringShow
  col = vec3(col + (gaugeTint * (lap1 * mix(0.08, 0.9, done1) + lap2 * done2 * 0.8) * pulse + vec3(0.6, 0.7, 0.8) * lap1 * (1 - done1) * 0.06) * ringShow)

  // Exposure, a gentle tone curve, back to display gamma, and the fade
  const exposed = vec3(col * v.exposure)
  const toned = vec3(vec3(1) - vec3(exp(vec3(-exposed * 1.5))))
  const shown = vec3(sqrt(max(toned, 0)))
  // Presence: how much of the Earth shows, as if it were partly see-through over a
  // white page in light, or over black in dark. Only the colours are computed (no
  // real transparency): at 50% a black square shows mid grey on white. The lower
  // the presence, the greyer the colours too. auto: 100% in dark, 50% in light.
  // Off the globe in light: the page, the air a faint blue halo, no stars; the
  // context ring keeps its colours. -100%: the photographic negative of the whole
  // scene (white space, dark stars), the ring drawn in its complement.
  const pres = floor((v.extras + 0.5) / 128)
  const negOn = pres > 4.5 ? 1 : 0
  const level = pres < 0.5 ? mix(1, 0.5, light) : pres < 1.5 ? 1 : pres < 2.5 ? 0.7 : pres < 3.5 ? 0.5 : 0.3
  const paper = vec3(0.98, 0.98, 0.976)
  const base = vec3(mix(vec3(0), paper, light))
  const ml = dot(shown, vec3(0.2126, 0.7152, 0.0722))
  const soft = vec3(mix(shown, vec3(mix(vec3(ml), shown, 0.75)), clamp((1 - level) * 2, 0, 1)))
  const keep = clamp(ringInk * 1.5, 0, 1)
  const globe = vec3(mix(vec3(mix(base, soft, level)), shown, keep))
  const air = clamp(ml * 1.6, 0, 1)
  const skyL = vec3(mix(vec3(mix(paper, vec3(0.62, 0.74, 0.9), air * 0.45 * level)), shown, keep))
  const sky = vec3(mix(shown, skyL, light))
  const disc0 = bE * bE - (dot(ro, ro) - 1)
  const edge = smoothstep(0, max(fwidth(disc0) * 1.5, 0.00001), disc0) * (bE < 0 ? 1 : 0)
  const out = vec3(mix(vec3(mix(sky, globe, edge)), vec3(vec3(1) - shown), negOn))
  // The fade goes to black, or to the page in light (to white for the negative)
  return vec4(vec3(mix(vec3(mix(base, vec3(1), negOn)), out, fade)), 1)
})

export default shader({ fps: 30, passes: [detailMap, cloudMap, storm, work, earth] })
