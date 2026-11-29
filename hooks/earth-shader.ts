// The Earth seen from orbit, on the GPU. A globe traced pixel by pixel (no mesh),
// its land read from the vector map under the shader (`scene`, see gen-photo.py),
// with a painted ocean, a scattering atmosphere, sun glint, two cloud layers that
// turn on their own, city lights, an aurora, the Moon, the Sun and its flare.
// Six camera sequences play in a loop, each fading in and out of black.
// The pointer brings storms: lightning under it, a cyclone where it clicks.
import {
  abs, atan, buffer, clamp, cos, dot, exp, floor, fract, int, length, log, max, min, mix, mod,
  normalize, picture, pointers, pow, scene, shader, sin, size, smoothstep, sqrt, table,
  time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer, int as Int, vec2 as V2, vec3 as V3 } from 'claude-code/shader'

const v = values({
  shot: [0, 6],       // 0: cycle the sequences; 1-6: hold one
  pace: [0.5, 2],     // sequence speed
  clouds: [0, 1.5],   // cloud cover
  glow: [0, 1.5],     // atmosphere, sun glare, lens flare
  lights: [0, 1.5],   // city lights
  extras: [0, 7],     // +1 stars, +2 aurora, +4 pointer storms
  exposure: [0.3, 1.2],
})

// Per sequence, four rows:
//   camera: distance, pitch, yaw drift over the sequence, tan(half field of view)
//   aim:    look-at point in the orbit frame (right, up, back), longitude facing the camera (deg)
//   sun:    yaw from behind the camera, pitch, pitch drift over the sequence, Earth spin over it
//   extra:  lens flare, Moon, aurora, city light boost
const SHOTS = table([
  // 1. Glint: close and oblique, the sun's reflection crossing the sea
  [2.0, 0.25, 0.2, 0.47], [0.45, 0.45, 0, -25], [0.35, 0.3, 0, 0.3], [0.35, 0, 0, 0],
  // 2. Disc: the whole lit Earth, high in the frame
  [4.2, 0.18, 0.15, 0.38], [0, -0.22, 0, 15], [-0.45, 0.22, 0, 0.4], [0.25, 0, 0, 0],
  // 3. Quarter: half lit, the terminator straight down the middle
  [3.1, 0.06, 0.15, 0.42], [-0.55, 0, 0, -95], [1.62, 0.12, 0, 0.35], [0.2, 0, 0, 0.6],
  // 4. Limb: skimming low over the horizon
  [1.15, 0, 0.3, 0.62], [0, 1.7, 0.09, 140], [0.9, 0.35, 0, 0.9], [0.15, 0, 0, 0],
  // 5. Night: a thin crescent, city lights, aurora and the Moon
  [2.4, 0.5, 0.15, 0.47], [0.3, 0.25, 0, 20], [2.55, -0.05, 0, 0.3], [0.2, 1, 1, 1],
  // 6. Sunrise: the Sun climbs out from behind the limb
  [2.2, 0.1, 0.07, 0.51], [0, 1.15, 0, -60], [3.1416, 0.4, 0.26, 0.25], [1, 0, 0, 0.6],
])

// Major cities, packed: ((lon + 180) * 200 + (lat + 90)) * 2 + big (gen-cities.mjs).
const CITIES = table([
  [128253, 126251, 123055, 118661],
  [120643, 117427, 117825, 103039],
  [101419, 107427, 108229, 99031],
  [101845, 112609, 114969, 120611],
  [84641, 73395, 83863, 87493],
  [72285, 73079, 75083, 42663],
  [25049, 37065, 32619, 53333],
  [48911, 54935, 92653, 120630],
  [115040, 113842, 117842, 115848],
  [121464, 123072, 127050, 124248],
  [128666, 123850, 115002, 114622],
  [112986, 113782, 117366, 103406],
  [104206, 103414, 101426, 104634],
  [106232, 91030, 94230, 89846],
  [85460, 99862, 103066, 105490],
  [96694, 84300, 84680, 80684],
  [77486, 78676, 75870, 77064],
  [70660, 73062, 68658, 74284],
  [79498, 81856, 82668, 79874],
  [73454, 69048, 85412, 87798],
  [86978, 78172, 77362, 83328],
  [79312, 72192, 70590, 65410],
  [75804, 87766, 40668, 42672],
  [43864, 41458, 38648, 40232],
  [34240, 33446, 30260, 27446],
  [23456, 23476, 39064, 35070],
  [36258, 32232, 31022, 39426],
  [42590, 41356, 43714, 45400],
  [54540, 52948, 58164, 51720],
  [132512, 130104, 133326, 118516],
  [142106, 99850, 104194, 110614],
  [114204, 125066, 92286, 91892],
  [88274, 92260, 87822, 101448],
  [106236, 101818, 102634, 119844],
  [119058, 120252, 117850, 117436],
  [113430, 120240, 71486, 69886],
  [77492, 83488, 77880, 77076],
  [74272, 76288, 73882, 80270],
  [86244, 86646, 70692, 82300],
  [81466, 0, 0, 0],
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
  const hold = v.shot >= 0.5 ? 1 : 0
  const dur = (48 / v.pace) * (hold > 0.5 ? 3 : 1)
  const idx = hold > 0.5 ? clamp(floor(v.shot - 0.5), 0, 5) : mod(floor(time / dur), 6)
  return vec3(idx, mod(time, dur) / dur, dur)
}

// The camera of a sequence: position, axes, and the Earth's spin.
function camera(idx: number, ph: number) {
  const cam = SHOTS.at(idx * 4)
  const aim = SHOTS.at(idx * 4 + 1)
  const sunp = SHOTS.at(idx * 4 + 2)
  const yaw = idx * 1.3 + cam.z * ph
  const pitch = cam.y
  const back = vec3(cos(pitch) * sin(yaw), sin(pitch), cos(pitch) * cos(yaw))
  const right = vec3(normalize(vec3(back.z, 0, -back.x)))
  const up = vec3(cross(back, right))
  const ro = vec3(back * cam.x)
  const target = vec3(right * aim.x + up * aim.y + back * aim.z)
  const fwd = vec3(normalize(vec3(target - ro)))
  const uc = vec3(normalize(cross(right, fwd)))
  const rc = vec3(cross(fwd, uc))
  const sp = sunp.y + sunp.z * ph
  const L = vec3(normalize(vec3(back * (cos(sp) * cos(sunp.x)) + right * (cos(sp) * sin(sunp.x)) + up * sin(sp))))
  const spin = aim.w * 0.01745 + sunp.w * ph + time * 0.002
  return { ro, fwd, rc, uc, th: cam.w, L, spin }
}

// Screen point (in points) to a ray direction.
function rayOf(at: V2, fwd: V3, rc: V3, uc: V3, th: number): V3 {
  const q = vec2((at - size * 0.5) / max(size.y * 0.5, 1))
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

const pointerOn = () => (v.extras >= 3.5 ? 1 : 0)

// City lights, baked once into an equirectangular texture: a pin-sharp core per
// city and a scatter of small towns around it, so it reads like the night side seen
// from orbit, not like glowing blobs. Green: fixed fine detail for the land.
const lightsMap = buffer({ size: [2048, 1024], once: true, filter: 'linear' }, p => {
  const lon = (p.uv.x - 0.5) * 360
  const lat = (p.uv.y - 0.5) * 180
  const shrink = max(cos(lat * 0.01745), 0.2)
  let core = 0
  let region = 0
  for (let i = 0; i < 40; i++) {
    const row = CITIES.at(i)
    for (const c of [row.x, row.y, row.z, row.w]) {
      const big = mod(c, 2)
      const rest = floor(c / 2)
      const la = mod(rest, 200) - 90
      const lo = floor(rest / 200) - 180
      let dl = abs(lon - lo)
      dl = min(dl, 360 - dl) * shrink
      const dy = lat - la
      const d2 = dl * dl + dy * dy
      const on = c > 0 ? 1 : 0
      const s = 0.1 + big * 0.12
      core = core + exp(-d2 / (s * s)) * (0.45 + big * 0.55) * on
      const r = 2.2 + big * 2.5
      region = region + exp(-d2 / (r * r)) * (0.5 + big * 0.5) * on
    }
  }
  const d = vec3(dirOf(p.uv.x, p.uv.y))
  const towns = smoothstep(0.62, 0.86, noise(vec3(d * 420))) * min(region, 1)
  const grain = smoothstep(0.3, 0.8, noise(vec3(d * 300 + 7.7)))
  const detail = noise(vec3(d * 90)) * 0.6 + noise(vec3(d * 240 + 3.3)) * 0.4
  return vec4(min(core * grain * 0.9 + towns * 0.35, 1), detail, 0, 1)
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

// The last four cyclones, one a texel: where a press landed on the globe (Earth
// frame) and when. A new press takes the oldest slot.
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
  const c = camera(s.x, s.y)
  let next = prev
  for (const ptr of pointers) {
    const hit = surface(c.ro, rayOf(ptr.at, c.fwd, c.rc, c.uc, c.th), c.spin)
    // A press lasts a frame or two: only the first one writes
    const fresh = time - latest > 0.15 ? 1 : 0
    if (ptr.down > 0.5 && ptr.age < 0.05 && hit.hit > 0.5 && pointerOn() > 0.5 && fresh > 0.5 && abs(slot - oldest) < 0.5) {
      next = vec4(hit.ne, time)
    }
  }
  return next
})

const earth = picture(px => {
  const s = vec3(seq())
  const idx = s.x
  const ph = s.y
  const fade = smoothstep(0, 0.06, ph) * smoothstep(1, 0.94, ph)
  const fx = SHOTS.at(idx * 4 + 3)
  const c = camera(idx, ph)
  const ro = c.ro
  const L = c.L
  const th = c.th

  const q = vec2((px.point - size * 0.5) / max(size.y * 0.5, 1))
  const rd = vec3(rayOf(px.point, c.fwd, c.rc, c.uc, th))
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
    const alb = vec3(min(vec3(mapc.rgb / max(mapc.a, 0.02)), 1))
    const albQ = vec3(alb * alb)
    const albL = vec3(max(vec3(mix(vec3(dot(albQ, vec3(0.2126, 0.7152, 0.0722))), albQ, 1.2)), 0))
    const fine = vec2(lightsMap.sample(uv).rg)
    const sea = vec3(0.004, 0.017, 0.05)
    const tex = vec3(mix(sea, vec3(albL * (0.8 + 0.4 * fine.y)), land))

    const ndl = dot(n, L)
    const diff = max(ndl, 0)
    const day = smoothstep(-0.08, 0.2, ndl)
    const night = 1 - smoothstep(-0.12, 0.04, ndl)
    const view = max(dot(n, vec3(-rd)), 0)
    const sunCol = vec3(mix(vec3(1.0, 0.5, 0.28), vec3(1.0, 0.97, 0.92), smoothstep(0, 0.35, ndl)))

    // Cyclones of the last four clicks: clouds wind into a spiral round a clear eye,
    // spin up over a few seconds, then unwind over half a minute. Each one turns
    // the cloud lookup about its own axis, so neighbours wind into one another.
    let rot = vec3(ne)
    let arms = 0
    let eye = 1
    for (const j of [0, 1, 2, 3]) {
      const st = vec4(storm.at(vec2(j, 0)))
      const age = time - st.w
      const power = smoothstep(0, 3, age) * (1 - smoothstep(18, 32, age)) * pointerOn() * (st.w > 0 ? 1 : 0)
      const sv = vec3(ne - vec3(st.xyz))
      const sd = length(sv)
      const swirl = power * exp(-(sd * sd) / 0.03) * (2.5 + age * 0.35)
      const ax = vec3(normalize(vec3(st.xyz) + 0.0001))
      const cw = cos(swirl)
      const sw = sin(swirl)
      rot = vec3(rot * cw + cross(ax, rot) * sw + ax * (dot(ax, rot) * (1 - cw)))
      // Two spiral bands (log spiral, turning with the storm)
      const e1 = vec3(normalize(vec3(cross(ax, vec3(0.0, 1.0, 0.001)))))
      const e2 = vec3(cross(ax, e1))
      const theta = atan(dot(sv, e2), dot(sv, e1))
      const band2 = 0.5 + 0.5 * sin(theta * 2 + log(max(sd, 0.003)) * 7 - age * 0.9)
      arms = max(arms, power * exp(-(sd * sd) / 0.06) * smoothstep(0.015, 0.045, sd) * smoothstep(0.25, 0.85, band2))
      eye = eye * (1 - power * (1 - smoothstep(0.01, 0.03, sd)))
    }
    const cuv = vec2(uvOf(rot))

    // Clouds turn on their own, apart from the ground: decks east, the veil slower, west
    const deck = cloudMap.sample(vec2(cuv.x + time * 0.0007, cuv.y)).r
    const veil = cloudMap.sample(vec2(cuv.x - time * 0.0004 + 0.37, cuv.y)).g

    // Pointer storms: a cluster of towering cumulus under each pointer, lit from
    // inside by a few lightning strokes at a time: soft glows that flicker twice
    let thunder = 0
    let flash = 0
    for (const ptr of pointers) {
      const live = (1 - clamp(ptr.gone, 0, 1)) * pointerOn()
      const ph2 = surface(ro, rayOf(ptr.at, c.fwd, c.rc, c.uc, th), c.spin)
      const pe = vec3(ph2.ne)
      const dd = length(vec3(ne - pe))
      const near = exp(-(dd * dd) / 0.005) * live * ph2.hit
      // Billowing tops: small round cells, packed toward the centre
      const tops = noise(vec3(ne * 70 + time * 0.04)) * 0.7 + noise(vec3(ne * 160 - time * 0.06)) * 0.3
      thunder = max(thunder, near * smoothstep(0.3, 0.62, tops + near * 0.2))
      const t1 = vec3(normalize(vec3(cross(pe, vec3(0.0, 1.0, 0.001)))))
      const t2 = vec3(cross(pe, t1))
      for (const k of [0, 1, 2]) {
        const clk = time * 1.7 + k * 0.37
        const tk = floor(clk)
        const f = clk - tk
        const fire = h3(tk, k, 37) > 0.3 ? 1 : 0
        const spot = vec3(normalize(vec3(pe + (t1 * (h3(tk, k, 11) - 0.5) + t2 * (h3(tk, k, 23) - 0.5)) * 0.1)))
        const dk = length(vec3(ne - spot))
        const flick = (f < 0.06 ? 1 : 0) + (f > 0.1 && f < 0.14 ? 0.55 : 0) + (f > 0.2 && f < 0.22 ? 0.3 : 0)
        // A small, ragged patch of cloud lit from inside, with a faint glow round it
        const ragged = smoothstep(0.3, 0.75, noise(vec3(ne * 260 + tk * 3.1)))
        flash = flash + (exp(-(dk * dk) / 0.00008) * (0.4 + 1.6 * ragged) + exp(-(dk * dk) / 0.0008) * 0.18) * flick * fire * live * ph2.hit
      }
      // A press: one wide burst through the storm
      flash = flash + (ptr.down > 0.5 ? exp(-ptr.age * 4) : 0) * near * 0.8
    }

    const cover = clamp((max(deck * (0.7 + 0.6 * fine.y), veil * 0.4) + arms * (0.35 + 0.9 * deck) * (0.6 + 0.5 * fine.y) + thunder * 0.7) * eye * v.clouds, 0, 1)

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

    // Lightning, blue-white inside the clouds
    col = vec3(col + vec3(0.8, 0.86, 1.0) * flash * (0.25 + cover) * 1.4)

    // Night side: city lights, small and warm, dimmed under clouds
    const city = fine.x * land * night * (1 - cover * 0.85) * v.lights * (0.6 + fx.w)
    col = vec3(col + vec3(1.0, 0.72, 0.4) * city * 0.8)

    // Aurora: broken curtains round the north pole on the dark side
    const ring = lat - 1.15 - 0.04 * sin(lon * 3 + time * 0.05) - 0.02 * sin(lon * 11 - time * 0.08)
    const curtain = smoothstep(0.35, 0.8, noise(vec3(lon * 14, time * 0.15, 0.5))) * (0.5 + noise(vec3(lon * 40, lat * 60, time * 0.3)))
    const aurOn = curtain * night * fx.z * auroraOn
    col = vec3(col + vec3(0.2, 1.0, 0.5) * exp(-(ring * ring) / 0.0009) * aurOn * 0.6 + vec3(0.55, 0.2, 0.85) * exp(-((ring - 0.03) * (ring - 0.03)) / 0.0006) * aurOn * 0.2)

    // Atmosphere seen through: a thin blue rim, warm at the terminator
    const haze = pow(1 - view, 4)
    const atmo = vec3(mix(vec3(1.0, 0.45, 0.2), vec3(0.28, 0.52, 1.0), smoothstep(-0.05, 0.3, ndl)))
    col = vec3(col * (1 - haze * 0.35) + atmo * haze * clamp(ndl + 0.15, 0, 1) * 0.65 * v.glow)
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
    col = vec3(tint * dens * (lit * 0.8 + fwdS) * v.glow)

    // The Moon, on the night sequence only
    const mdir = vec3(normalize(vec3(c.fwd + c.rc * (0.95 * th) + c.uc * (0.55 * th))))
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

    // Faint stars, fixed to the screen
    const cell = vec2(floor(px.point / 2.5))
    const sr = unsigned(hash(int(int(cell.x) * 7919 + int(cell.y) * 104729))) / 4294967296
    const star = sr > 0.9978 ? pow((sr - 0.9978) / 0.0022, 3) * 0.6 : 0
    col = vec3(col + star * starsOn * (1 - min(length(col) * 4, 1)))
  }

  // The Sun: its disc where the sky is open, a glare that spills over the limb
  const sd2 = dot(rd, L)
  const lb = dot(ro, L)
  const miss = sqrt(max(dot(ro, ro) - lb * lb, 0)) - 1
  const vis = lb > 0 ? 1 : smoothstep(-0.006, 0.012, miss)
  const sdc = max(sd2, 0)
  const sunDisc = smoothstep(0.99985, 0.99993, sd2) * (1 - hit) * 4
  const glare = (pow(sdc, 2400) * 3 + pow(sdc, 140) * 0.3 + pow(sdc, 30) * 0.02) * vis * v.glow
  col = vec3(col + vec3(1.0, 0.96, 0.9) * (sunDisc + glare))

  // Faint rays and lens ghosts from the Sun's place on screen
  const lz = dot(L, c.fwd)
  const sx = dot(L, c.rc) / max(lz * th, 0.05)
  const syy = dot(L, c.uc) / max(lz * th, 0.05)
  const on = (lz > 0.1 ? 1 : 0) * vis * fx.x * v.glow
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

  // Exposure, a gentle tone curve, back to display gamma, and the fade
  const exposed = vec3(col * v.exposure)
  const toned = vec3(vec3(1) - vec3(exp(vec3(-exposed * 1.5))))
  const out = vec3(sqrt(max(toned, 0)) * fade)
  return vec4(out, 1)
})

export default shader({ fps: 30, passes: [lightsMap, cloudMap, storm, earth] })
