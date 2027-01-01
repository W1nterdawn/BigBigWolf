import * as T from 'three'
import { group, ball, rod, curve, face, ring, batch } from './kit.js'

const white = 0xfffdf6,
  ink = 0x130f19,
  fur = 0x747380
const outline = new T.MeshBasicMaterial({ color: 0x2b2435, side: T.BackSide })
function lined(part, width = 0.64) {
  const edge = part.clone()
  edge.material = outline
  part.geometry.computeBoundingBox()
  const bounds = part.geometry.boundingBox
  const center = bounds.getCenter(new T.Vector3())
  const size = bounds.getSize(new T.Vector3())
  for (const key of ['x', 'y', 'z']) {
    const grow = (2 * width) / (part.scale[key] * size[key])
    edge.position[key] -= center[key] * grow * part.scale[key]
    edge.scale[key] *= 1 + grow
  }
  part.parent.add(edge)
}

function eye(p, x, y, z, r) {
  const socket = group(p, x, y, z, Math.sign(x) * 0.32)
  ball(socket, ink, 0, 0, 0, r + 0.65, r + 0.65, 3, 36)
  ball(socket, white, 0, 0, 0.58, r, r, 3.5, 36)
  const pupil = 1.95
  ball(socket, ink, -Math.sign(x) * 1.25, 0, 4, pupil, pupil, 0.85, 32)
}
// Shape the sides in depth as well as in silhouette. Each ear tapers backwards
// from its broad base and the cheek tufts sweep out behind the muzzle.
function taper(part, warp) {
  const geo = part.geometry
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i)
    pos.setZ(i, warp(Math.abs(x), y, pos.getZ(i)))
  }
  geo.computeVertexNormals()
}

function brushTail(parent) {
  const path = new T.CatmullRomCurve3([
    new T.Vector3(0, 0, 0),
    new T.Vector3(7, -3, -8),
    new T.Vector3(16, -5, -15),
    new T.Vector3(26, -4, -19),
    new T.Vector3(37, 6, -23),
  ])
  const segments = 32,
    sides = 24
  const geo = new T.TubeGeometry(path, segments, 1, sides, false)
  const pos = geo.attributes.position
  const point = new T.Vector3()
  // Offset the colour boundary around the tube to form the pointed light tufts.
  for (let j = 0; j <= sides; j++) {
    const split = 0.64 + 0.105 * Math.cos((6 * j * 2 * Math.PI) / sides)
    for (let i = 0; i <= segments; i++) {
      const k = i * (sides + 1) + j
      const t = i < 20 ? (split * i) / 20 : split + ((1 - split) * (i - 20)) / 12
      const r = (5.4 + 3.2 * Math.sin(Math.PI * t)) * (1 - Math.pow(t, 6))
      point
        .fromBufferAttribute(pos, k)
        .sub(path.getPointAt(i / segments))
        .multiplyScalar(r)
        .add(path.getPointAt(t))
      pos.setXYZ(k, ...point.toArray())
    }
  }
  geo.computeVertexNormals()
  geo.addGroup(0, 20 * sides * 6, 0)
  geo.addGroup(20 * sides * 6, 12 * sides * 6, 1)
  parent.add(
    new T.Mesh(
      geo,
      [fur, 0xc4c1cd].map((color) => new T.MeshStandardMaterial({ color })),
    ),
  )
}

// Keep pivots separate so that a stride never moves the ground contact or the camera.
function gait(run) {
  const period = run ? 0.36 : 0.54
  const times = Array.from({ length: 17 }, (_, i) => (i * period) / 16)
  const tracks = []
  function track(path, sample) {
    tracks.push(
      new T.NumberKeyframeTrack(
        path,
        times,
        times.map((t) => sample((t * Math.PI * 2) / period)),
      ),
    )
  }
  const swing = run ? 0.92 : 0.62
  for (const d of [-1, 1]) {
    const side = d < 0 ? 'L' : 'R'
    const angle = (t) => d * swing * Math.sin(t)
    track('hip' + side + '.rotation[x]', angle)
    // Keep the support foot planted, then lift it on the forward swing.
    track('hip' + side + '.position[y]', (t) => {
      const lift = Math.max(0, -d * Math.cos(t)) ** 2 * (run ? 7 : 4)
      const drop = 20 * (1 - Math.cos(angle(t))) + Math.sin(angle(t))
      return 24 + lift - Math.min(4, drop)
    })
    track('ankle' + side + '.rotation[x]', (t) => -angle(t))
    track('arm' + side + '.rotation[x]', (t) => -d * (run ? 1.02 : 0.56) * Math.sin(t))
  }
  track('spine.position[y]', (t) => (run ? 4 : 1.7) * Math.sin(t) ** 2)
  track('spine.rotation[z]', (t) => 0.036 * Math.sin(t))
  track('head.rotation[y]', (t) => 0.058 * Math.sin(t + 0.45))
  track('head.rotation[x]', (t) => (run ? 0.1 : 0.02) + 0.034 * Math.cos(t * 2))
  track('tail.rotation[y]', (t) => (run ? 0.41 : 0.29) * Math.cos(t))
  track('tail.rotation[x]', (t) => (run ? 0.23 : 0) + 0.12 * Math.sin(t * 2))
  return new T.AnimationClip(run ? 'Run' : 'Walk', period, tracks)
}

export function wolf() {
  const model = new T.Group()
  model.name = '灰太狼'
  const s = group(model)
  s.name = 'spine'
  lined(ball(s, fur, 0, 42, 0, 24, 26, 18, 32))
  ball(s, 0x8b8589, 0, 39, 6, 17, 19, 13, 24)
  curve(
    s,
    ink,
    [
      [-1, 30, 18],
      [0, 32, 18],
      [1, 31, 18],
    ],
    0.57,
  )
  for (const d of [-1, 1]) {
    const side = d < 0 ? 'L' : 'R'
    const hip = group(model, 12 * d, 24, 0)
    hip.name = 'hip' + side
    curve(
      hip,
      fur,
      [
        [0, 0, 0],
        [5 * d, -11, 3],
        [2 * d, -20, -1],
      ],
      2.5,
    )
    const ankle = group(hip, 2 * d, -20, -1)
    ankle.name = 'ankle' + side
    const foot = group(ankle, d * 3, 0, 2, d * 0.72)
    lined(ball(foot, fur, 0, 0, 3, 9, 4.7, 12, 24))
    for (let i = -1; i <= 1; i++) ball(foot, fur, i * 5, -0.2, 9, 3.6, 3.9, 5.6, 20)
    const arm = group(s, d * 18, 54, 0)
    arm.name = 'arm' + side
    curve(
      arm,
      fur,
      [
        [0, 0, 0],
        [d * 7, -10, 0],
        [d * 10, -22, 3],
      ],
      3.5,
    )
    ball(arm, fur, d * 10, -24, 4, 5.8, 6, 4.2, 20)
    for (let i = -1; i <= 1; i++) ball(arm, fur, d * (10 + i * 3.4), -28, 5, 2.1, 3.7, 2.8)
    ball(arm, fur, d * 5, -24, 7, 2.3, 4.1, 2.3)
    batch(arm)
    batch(foot)
  }
  const tail = group(s, 0, 34, -12)
  tail.name = 'tail'
  brushTail(tail)
  lined(tail.children[0])

  // Rolled neckerchief, with the knot and both loose ends visible from behind.
  const band = ring(s, 0xffbe45, 0, 56, 0, 19, 3.1)
  band.scale.y = 0.91
  ball(s, 0xffc24a, 0, 55, -19, 5.3, 4, 4, 24)
  for (const d of [-1, 1]) {
    const knot = ball(s, 0xffcf63, d * 6, 55 + d * 3, -19, 6.4, 2.8, 2.2, 20)
    knot.rotation.z = 0.52
  }
  const bib = face(
    s,
    0xffb644,
    0,
    54,
    21,
    [
      [-20, 2],
      [-10, -6],
      [2, -12],
      [10, -6],
      [20, 2],
      [0, 5],
    ],
    2,
    1,
  )
  taper(bib, (x, y, z) => z - x * x * 0.023)
  lined(bib, 0.43)
  const h = group(s, 0, 100, 0)
  h.name = 'head'
  lined(ball(h, fur, 0, 0, 0, 48, 41, 36, 48))
  lined(ball(h, fur, 0, -13, 6, 41, 31, 35, 40))
  for (const d of [-1, 1]) {
    const xy = (a) => a.map(([x, y]) => [d * x, y])
    const ear = [
      [18, 32],
      [53, 45],
      [43, 26],
      [41, 20],
      [36, 12],
    ]
    if (d === 1) ear.splice(2, 0, [48, 34], [45, 34], [42, 32], [42, 29], [45, 27])
    const outer = face(h, fur, 0, 0, 0, xy(ear), 10, 0.7)
    const slope = (x, y, z) => (z - 5) * T.MathUtils.clamp((47 - y) / 12, 0.14, 1.65) + (30 - y) * 0.65
    taper(outer, slope)
    const inner = face(
      h,
      0xbcb5bb,
      0,
      0,
      0,
      xy([
        [31, 25],
        [51, 43],
        [40, 24],
        [38, 17],
      ]),
      0.45,
    )
    taper(inner, (x, y, z) => slope(x, y, z + 11))
    const cheek = face(
      h,
      fur,
      0,
      0,
      0,
      xy([
        [26, 24],
        [43, 17],
        [51, 9],
        [57, 0],
        [59, -6],
        [55, -7],
        [53, -9],
        [56, -12],
        [39, -18],
        [24, -22],
      ]),
      10,
      0.75,
    )
    taper(cheek, (x, y, z) => (z - 5) * T.MathUtils.clamp((60 - x) / 6, 0.14, 2.4) - (x - 38) * 0.76)
    eye(h, 20 * d, 5, 33.5, 10)
    lined(outer)
    lined(cheek)
    const brow = face(
      h,
      ink,
      0,
      0,
      33,
      xy([
        [6, 16 + d * 2],
        [32, 16 + d * 2],
        [32, 20 + d * 2],
        [6, 20 + d * 2],
      ]),
      1,
      0.48,
    )
    taper(brow, (x, y, z) => z + 1 - x * x * 0.0082)
    for (let k = 0; k < 4; k++) {
      const x = d * (6 + 6 * k)
      const y = -13 - 31 * Math.sqrt(1 - (x / 41) ** 2 - (14 / 33) ** 2)
      rod(h, ink, [x, y + 2, 21], [x + d * 1.4, y - 3, 13], 0.62)
    }
  }
  ball(h, ink, 0, -8, 41, 10, 5.5, 5.5, 32)
  ball(h, white, -3, -7, 46.1, 2.5, 1.39, 0.7)
  const grin = (x) => {
    const y = -27 + 0.009 * x * x
    return [x, y, 6.5 + 35 * Math.sqrt(1 - (x / 41) ** 2 - ((y + 13) / 31) ** 2)]
  }
  curve(h, ink, [-25, -21, -14, -6, 0, 6, 14, 21, 25].map(grin), 0.54, 42)
  for (const d of [-1, 1]) {
    const [x, y, z] = grin(d * 18)
    face(
      h,
      white,
      x,
      y,
      z + 1.7,
      [
        [-1.7, 0],
        [1.7, 0],
        [-d, 4.4],
      ],
      0.8,
      0.18,
    )
  }
  const seam = (t) => {
    const x = -34 + 12 * t,
      y = 6 - 31 * t
    const z = Math.max(
      36 * Math.sqrt(Math.max(0, 1 - (x / 48) ** 2 - (y / 41) ** 2)),
      6 + 35 * Math.sqrt(Math.max(0, 1 - (x / 41) ** 2 - ((y + 13) / 31) ** 2)),
    )
    return [x, y, z + 0.35]
  }
  curve(h, ink, [0, 0.3, 0.6, 1].map(seam), 0.61)
  for (let i = 0; i < 6; i++) {
    const [x, y, z] = seam(0.07 + i * 0.16)
    rod(h, ink, [x - 3, y - 1, z - 1.6], [x + 3, y + 1, z + 2.2], 0.55)
  }
  const cap = group(h, -2, 38, 2)
  cap.rotation.z = 0.19
  cap.rotation.x = 0.12
  lined(ball(cap, 0xffab85, 0, -1, 0, 27, 6, 23, 36))
  lined(ball(cap, 0xf16a23, 0, 2, 0, 27, 11, 23, 36))
  // The patch wraps over the crown, so the same seam is visible front and back.
  const patch = group(cap, 0, 2, 0)
  patch.scale.set(27.35, 11.35, 23.35)
  const start = 0.15,
    end = 1.09
  const cloth = new T.SphereGeometry(1, 36, 16, 0, Math.PI, start + Math.PI / 2, end - start)
  cloth.rotateZ(Math.PI / 2)
  cloth.rotateX(-Math.PI / 2)
  const panel = new T.Mesh(cloth, new T.MeshStandardMaterial({ color: 0xffd47b, side: T.DoubleSide }))
  patch.add(panel)
  function stitch(a, b) {
    return [27.6 * Math.sin(a), 2 + 11.65 * Math.cos(a) * Math.cos(b), 23.65 * Math.cos(a) * Math.sin(b)]
  }
  for (const a of [start, end]) {
    curve(
      cap,
      ink,
      Array.from({ length: 17 }, (_, i) => stitch(a, (i - 8) * 0.18)),
      0.31,
      32,
    )
    for (let i = -7; i <= 7; i++)
      rod(cap, ink, stitch(a - 0.06, i * 0.19 - 0.035), stitch(a + 0.06, i * 0.19 + 0.035), 0.34)
  }
  batch(h)
  model.animations = [gait(false), gait(true)]
  return model
}
