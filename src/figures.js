import { sin, cos, PI, tau, group, ball, rod, curve, face, shade, ring, batch } from './kit.js'

const white = 0xfffdf6,
  ink = 0x1f1821,
  skin = 0xffd7a8,
  navy = 0x204a95,
  fur = 0x717171
function eye(p, x, y, z, r, wolf = false) {
  ball(p, ink, x, y, z, r + 0.65, r + 0.65, 3, 36)
  ball(p, white, x, y, z + 0.58, r, r, 3.5, 36)
  const pupil = wolf ? 1.95 : r * 0.53
  ball(p, ink, x, y, z + 4, pupil, pupil, 0.85, 32)
  if (!wolf) ball(p, white, x - 2.6, y + 2.5, z + 4.88, 1.25, 1.25, 0.32, 16)
}
function sheep(p) {
  const s = group(p, 58, 0, 0, -0.03, 1, '喜羊羊')
  shade(s, 0, 0, 0, 43, 20)
  for (const d of [-1, 1]) {
    rod(s, skin, [d * 10, 7, 0], [d * 10, 24, 0], 2.8)
    const shoe = group(s, d * 11, 0, 1, d * 0.59)
    ball(shoe, white, 0, 1.9, 3, 7, 1.9, 11, 24)
    ball(shoe, navy, 0, 5, 2, 7, 5.6, 10, 24)
    ball(shoe, white, 0, 4.6, 9, 6.4, 4.1, 5, 20)
    curve(
      s,
      skin,
      [
        [d * 17, 50, 0],
        [d * 23, 38, 2],
        [d * 25, 29, 6],
      ],
      3,
    )
    ball(s, skin, d * 25, 28, 6, 3.6, 4, 3.6)
    for (let i = 0; i < 3; i++) ball(s, skin, d * (23 + i * 2), 25, 7, 1.36, 3.1, 1.9)
  }
  ball(s, white, 0, 38, 0, 23.4, 23, 19, 32)
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13
    ball(s, white, 16 * cos(a), 37 + 16 * sin(a), 1, 8, 9, 10, 18)
  }
  ring(s, navy, 0, 53, 0, 16, 2.9)
  ball(s, 0xffb71f, 0, 48, 20, 6.7, 6.8, 6, 32)
  ball(s, ink, 0, 48, 25.9, 2, 2, 0.6)
  rod(s, ink, [0, 48, 26], [1, 43, 24.6], 0.75)
  const head = group(s, 0, 92, 0)
  ball(head, white, 0, 2, -5, 40, 39, 30, 48)
  ball(head, skin, 0, -6, 9, 36, 32, 27, 48)
  for (const d of [-1, 1]) {
    ball(head, skin, d * 43, 6, 5, 10, 5, 5).rotation.z = -d * 0.36
    const point = (t) => [d * (26 + 28 * t), 22 + 28 * t - 14 * t * t, 3]
    for (let j = 0; j < 15; j++)
      rod(
        head,
        j % 5 === 0 ? 0x542d21 : 0x945b2c,
        point(j / 15),
        point((j + 1) / 15),
        8 - j * 0.46,
        8 - (j + 1) * 0.46,
        16,
      )
    ball(head, 0x66331c, ...point(1), 1.4)
    eye(head, d * 14, -3, 35.2, 8.2)
    curve(
      head,
      ink,
      [
        [d * 8, 9.5, 31.8],
        [d * 15, 10.4, 29.8],
        [d * 21, 9.3, 27],
      ],
      1,
    )
    ball(head, 0xffae97, d * 21, -11, 30, 3.8, 1.3, 1)
  }
  // A single scalloped fleece frames the cheeks, with one curl over the forehead.
  const edge = (outer) => {
    const pts = []
    for (let i = -140; i <= 140; i++) {
      const a = (i / 140) * 2.31
      const r = (outer ? 45 : 28) + (outer ? 1 : -1) * 1.9 * Math.abs(sin(a * 12.3))
      pts.push([r * sin(a), r * cos(a) + (outer ? 1 : -4)])
    }
    return pts
  }
  const outer = edge(true),
    inner = edge(false)
  const end = (i, d) => {
    const [x, y] = outer[i],
      [u, v] = inner[i]
    const mid = [(x + u) / 2, (y + v) / 2]
    return Array.from({ length: 11 }, (_, k) => {
      const a = (PI * (k + 1)) / 12
      return [mid[0] + (x - mid[0]) * cos(a) - d * 4 * sin(a), mid[1] + (y - mid[1]) * cos(a) - 6 * sin(a)]
    })
  }
  const outline = [...outer, ...end(280, 1), ...inner.slice().reverse(), ...end(0, -1).reverse()]
  face(head, white, 0, 0, 1, outline, 25, 1.25)
  curve(
    head,
    0x4a3932,
    [...outline, outline[0]].map(([x, y]) => [x, y, 27.25]),
    0.46,
    550,
  )
  ball(head, white, 0, 25, 27, 13, 12, 7, 40)
  curve(
    head,
    0x62463f,
    [
      [-11, 31, 31],
      [-11, 23, 33],
      [-6, 16, 32],
      [1, 14, 32],
      [9, 16, 32],
      [12, 23, 31],
      [8, 20, 33],
      [5, 21, 34],
      [4, 26, 34],
    ],
    0.57,
    48,
  )
  ball(head, ink, 0, -14, 36, 6.4, 4, 2.5, 32)
  ball(head, white, -2.9, -13, 38.1, 1.54, 1, 0.6)
  curve(
    head,
    ink,
    [
      [-11, -22, 30],
      [0, -23, 32.3],
      [11, -22, 30],
    ],
    0.73,
  )
  batch(s)
}
function wolf(p) {
  const s = group(p, -58, 0, 0, 0.03, 1, '灰太狼')
  shade(s, 0, 0, 0, 49, 23)
  ball(s, fur, 0, 42, 0, 24, 26, 18, 32)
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
    rod(s, fur, [12 * d, 28, 0], [16 * d, 6, 0], 3.1)
    const foot = group(s, d * 17, 0, 1, d * 0.5)
    ball(foot, fur, 0, 4, 2, 9, 5, 12, 24)
    for (let i = -1; i <= 1; i++) ball(foot, fur, i * 5, 3.8, 9, 3.5, 3.7, 5.6, 20)
    curve(
      s,
      fur,
      [
        [d * 15, 55, 0],
        [d * 26, 45, 0],
        [d * 32, 31, 4],
      ],
      3.4,
    )
    ball(s, fur, d * 32, 29, 4, 4.3, 5.8, 4.2)
    for (let i = 0; i < 3; i++) ball(s, fur, d * (29 + i * 2.6), 25, 5, 1.6, 3.5, 2.4)
  }
  curve(
    s,
    fur,
    [
      [10, 24, -11],
      [21, 14, -14],
      [31, 17, -14],
    ],
    6.3,
  )
  rod(s, 0xccc6c6, [28, 15, -14], [37, 23, -14], 6, 0.5)
  face(
    s,
    0xffb644,
    0,
    58,
    17,
    [
      [-22, 2],
      [3, -10],
      [21, 2],
      [0, 5],
    ],
    2,
    1,
  )
  const h = group(s, 0, 97, 0)
  ball(h, fur, 0, 0, 0, 48, 41, 36, 48)
  ball(h, fur, 0, -13, 3, 41, 31, 33, 40)
  for (const d of [-1, 1]) {
    const xy = (a) => a.map(([x, y]) => [d * x, y])
    const ear = [
      [18, 32],
      [49, 44],
      [43, 26],
      [41, 20],
      [36, 12],
    ]
    if (d === 1) ear.splice(2, 0, [46, 34], [42, 31], [44, 29])
    face(h, fur, 0, 0, 2, xy(ear), 9, 1.7)
    face(
      h,
      0xafa6a8,
      0,
      0,
      12,
      xy([
        [31, 25],
        [48, 43],
        [d === 1 ? 41 : 39, 24],
        [38, 17],
      ]),
      1,
    )
    face(
      h,
      fur,
      0,
      0,
      0,
      xy([
        [29, 25],
        [46, 13],
        [54, -1],
        [50, -4],
        [52, -8],
        [37, -12],
        [24, -22],
      ]),
      9,
      1.8,
    )
    eye(h, 19 * d, 3, 35.1, 10.1, true)
    face(
      h,
      ink,
      0,
      0,
      37,
      xy([
        [7, 10],
        [29, 17],
        [29, 20],
        [7, 13],
      ]),
      1,
      0.48,
    )
    for (let k = 0; k < 4; k++) {
      const x = d * (6 + 6 * k)
      const y = -13 - 31 * Math.sqrt(1 - (x / 41) ** 2 - (14 / 33) ** 2)
      rod(h, ink, [x, y + 2, 21], [x + d * 1.4, y - 3, 13], 0.62)
    }
  }
  ball(h, ink, 0, -8, 37, 9, 5.3, 5, 32)
  ball(h, white, -3, -7, 41.6, 2.5, 1.39, 0.7)
  const grin = (x) => {
    const y = -27 + 0.009 * x * x
    return [x, y, 3.5 + 33 * Math.sqrt(1 - (x / 41) ** 2 - ((y + 13) / 31) ** 2)]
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
      3 + 33 * Math.sqrt(Math.max(0, 1 - (x / 41) ** 2 - ((y + 13) / 31) ** 2)),
    )
    return [x, y, z + 0.35]
  }
  curve(h, ink, [0, 0.3, 0.6, 1].map(seam), 0.61)
  for (let i = 0; i < 6; i++) {
    const [x, y, z] = seam(0.07 + i * 0.16)
    rod(h, ink, [x - 3, y - 1, z - 1.6], [x + 3, y + 1, z + 2.2], 0.55)
  }
  const cap = group(h, -4, 38, 12)
  cap.rotation.z = 0.24
  cap.rotation.x = 0.43
  ball(cap, 0xffac81, 0, -1, 0, 27, 6, 22, 36)
  ball(cap, 0xe96023, 0, 2, 0, 27, 10, 21, 36)
  ball(cap, 0xffd86a, 8, 7.4, 7, 11, 4.9, 10, 28)
  for (let i = 0; i < 7; i++) {
    const x = i * 2.35
    const z = 17.6 - (x - 8) ** 2 * 0.045
    rod(cap, 0x944426, [x, 5, z + 2.3], [x + 1, 9.1, z - 1.2], 0.44)
  }
  batch(s)
}
export function figures(scene) {
  const root = group(scene, 0, 0, 0, 0, 1, '角色合影')
  wolf(root)
  sheep(root)
  return root
}
