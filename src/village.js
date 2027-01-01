import * as T from 'three'
import {
  PI,
  tau,
  sin,
  cos,
  group,
  box,
  ball,
  cyl,
  ring,
  curve,
  rod,
  face,
  mesh,
  rand,
  pick,
  shade,
  batch,
} from './kit.js'

// Gate front elevation. Relative to (620, 525) in the 1110 × 572 reference.
const iron = 0x203142,
  wood = 0xdf9557,
  dark = 0x68391e,
  ivory = 0xfff6d7
function sign(p) {
  const s = group(p, 0, 144, 26, 0, 1, '羊角木牌')
  const path = new T.Shape()
  path.moveTo(0, 90)
  for (const side of [1, -1]) {
    const pts = [
      [0, 90],
      [34, 89],
      [50, 78],
      [55, 68],
      [69, 56],
      [68, 48],
      [63, 47],
      [55, 52],
      [49, 24],
      [52, 16],
      [48, 9],
      [24, 4],
      [5, 2],
      [0, -2],
    ]
    const v = new T.SplineCurve((side > 0 ? pts : pts.reverse()).map(([x, y]) => new T.Vector2(x * side, y)))
    for (const pt of v.getPoints(72)) path.lineTo(pt.x, pt.y)
  }
  mesh(
    s,
    new T.ExtrudeGeometry(path, { depth: 10, bevelThickness: 3, bevelSize: 2, bevelSegments: 5 }),
    wood,
    0,
    0,
    0,
  )
  for (const line of [
    [
      [-46, 78],
      [-44, 61],
      [-48, 46],
      [-54, 42],
    ],
    [
      [-31, 86],
      [-30, 56],
      [-36, 27],
      [-50, 16],
    ],
    [
      [-16, 89],
      [-17, 53],
      [-26, 16],
      [-41, 8],
    ],
    [
      [8, 89],
      [-3, 65],
      [-6, 31],
      [5, 9],
      [18, 3],
    ],
    [
      [28, 87],
      [16, 69],
      [22, 37],
      [31, 20],
      [50, 17],
    ],
    [
      [42, 81],
      [34, 61],
      [40, 30],
      [50, 38],
    ],
  ]) {
    curve(
      s,
      0xac693c,
      line.map(([x, y]) => [x, y, 13]),
      0.66,
    )
  }
  for (const d of [-1, 1]) {
    curve(
      s,
      0x352421,
      [
        [d * 15, 38, 13],
        [d * 27, 39, 13],
        [d * 39, 38, 13],
      ],
      0.97,
    )
    ball(s, 0x241d1d, d * (d === 1 ? 34 : 19), 37, 13.7, 1.95, 2.1, 1.3)
    const sample = (t) => [d * (49 + 33 * t), 72 + 30 * t - 14 * t * t, 6 + 8 * t]
    for (let i = 0; i < 16; i++) {
      const a = i / 16,
        b = (i + 1) / 16
      rod(s, i % 4 === 0 ? dark : 0x89532c, sample(a), sample(b), 13 - 11.5 * a, 13 - 11.5 * b, 20)
    }
    ball(s, dark, ...sample(1), 1.6)
    curve(
      p,
      wood,
      [
        [d * 44, 159, 27],
        [d * 63, 143, 29],
        [d * 74, 121, 26],
      ],
      4.1,
    )
  }
}
function pillar(p, d) {
  const s = group(p, d * 84, 0, 24, 0, 1, '面具图腾')
  shade(s, 0, 0, 0, 43, 39)
  const colors = d < 0 ? [0xbb3927, 0x194239, 0xb96a48] : [0x1b4037, 0xb56242, 0x384784]
  colors.forEach((c, i) => {
    const y = i * 40 + 20
    cyl(s, c, 0, y, 0, 19.5, 19.5, 40, 36)
    ring(s, 0x573124, 0, y - 19, 0, 19, 0.95)
    const detail =
      (d === 1 && i === 1) || (d === -1 && i === 2) ? 0xb3251a : c === 0x194239 ? 0x08191c : ivory
    for (const side of [-1, 1]) {
      const eye = group(s, 0, y, 0, side * 0.46)
      const brow = box(eye, detail, 0, 8, 19, 12, 3, 2, 0.7)
      brow.rotation.z = side * (i === 0 && d === 1 ? 0 : 0.33)
      ball(eye, ivory, 0, 0, 19, 3.1, 3.6, 1.5)
    }
    if (c !== 0x384784) box(s, c === 0x1b4037 ? 0x08191c : detail, 0, 4, 20, 3.5, 13, 3, 1)
    if (c === 0x384784) {
      face(
        s,
        ivory,
        0,
        y - 14,
        18,
        [
          [-14, 0],
          [14, 0],
          [14, 8],
          [9, 4],
          [4, 8],
          [0, 4],
          [-5, 8],
          [-10, 4],
          [-14, 8],
        ],
        2,
      )
      box(s, ivory, 0, y - 2, 20, 5, 4, 2)
    } else
      curve(
        s,
        c === 0x194239 || c === 0xbb3927 ? ivory : detail,
        [
          [-11, y - 10, 17],
          [0, y - 10 + (c === 0xb96a48 ? -3 : 3), 20],
          [11, y - 10, 17],
        ],
        2.35,
      )
  })
  cyl(s, dark, 0, 120, 0, 21, 20, 4)
  for (let i = -2; i <= 2; i++) {
    const leaf = group(s, i * 4, 120, 0, i * 0.3)
    face(
      leaf,
      i % 2 ? 0x517a19 : 0x67931a,
      0,
      0,
      0,
      [
        [-6, 0],
        [i * 10, 23 + rand() * 9],
        [6, 0],
      ],
      2,
      0.6,
    )
  }
}
// Attach the leaves after static batching so the bars can pivot together.
export function gateLeaves(p) {
  const leaves = []
  for (const d of [-1, 1]) {
    const hinge = group(p, d * 65, 0, 15, 0, 1, '羊村铁门')
    const g = group(hinge, -d * 65, 0, -15)
    const height = (x) => 121 - 14 * (x / 63) ** 2
    for (let i = 0; i < 6; i++) {
      const x = i * 12 + 3,
        h = height(x)
      box(g, iron, d * x, h / 2, 15, 4.5, h, 6, 1)
    }
    curve(
      g,
      iron,
      Array.from({ length: 9 }, (_, i) => [d * (i * 8 + 2), height(i * 8), 15]),
      3.7,
    )
    box(g, iron, d * 33, 3, 15, 66, 5, 6, 1)
    batch(hinge)
    // The static shadow map cannot follow the swinging leaves.
    hinge.traverse((part) => {
      part.castShadow = false
    })
    leaves.push({ hinge, d })
  }
  return (amount) => {
    for (const { hinge, d } of leaves) hinge.rotation.y = (d * amount * Math.PI) / 2
  }
}
function gate(p) {
  const g = group(p)
  for (const d of [-1, 1]) pillar(g, d)
  sign(g)
}
function fence(p, d) {
  const steel = 0x8398b2
  const s = group(p, 0, 0, -12)
  for (let i = 0; i < 5; i++) {
    const x = d * (82 + i * 236)
    box(s, steel, x + d * 118, 29, 0, 240, 55, 22, 2)
    box(s, 0x5d748c, x + d * 118, 9, 1, 240, 17, 24, 2)
    box(s, steel, x, 37, 0, 41, 74, 24, 2)
    cyl(s, steel, x, 122, 0, 5, 12, 146, 8)
    ring(s, 0x52697f, x, 184, 0, 6, 1.4)
    for (let j = 0; j < 3; j++) cyl(s, steel, x, 193 + j * 7, 0, 0, 8, 10, 6)
    for (let j = 0; j < 7; j++) rod(s, 0x647788, [x, 75 + j * 15, 0], [x + d * 236, 75 + j * 15, 0], 2.6)
    for (let j = 0; j < 4; j++) {
      const x0 = x + d * j * 59,
        y = 76 + j * 24
      curve(
        s,
        iron,
        [
          [x0, y, 4],
          [x0 + d * 42, y - 3, 4],
          [x0 + d * 111, y + 34, 4],
        ],
        0.8,
      )
      for (let k = 0; k < 4; k++) {
        const a = (k * PI) / 4
        rod(
          s,
          iron,
          [x0 + d * 59 - 8 * cos(a), y + 4 - 8 * sin(a), 4],
          [x0 + d * 59 + 8 * cos(a), y + 4 + 8 * sin(a), 4],
          1,
          1,
          5,
        )
      }
    }
  }
  for (const [x, w, h] of [
    [95, 220, 118],
    [344, 197, 98],
  ]) {
    const pts = [
      [x, 166, 9],
      [x + 22, 102, 16],
      [x + w * 0.55, h - 76, 19],
      [x + w * 0.91, 83, 16],
      [x + w, 166, 7],
    ]
    curve(
      s,
      0x684021,
      pts.map(([a, b, c]) => [a * d, b, c]),
      2.6,
      36,
    )
    curve(
      s,
      0x423529,
      [
        [d * (x + 30), 90, 14],
        [d * (x + 58), 34, 13],
        [d * (x + 57), 13, 10],
      ],
      1,
    )
  }
}
function tower(parent, x, z, scale) {
  const p = group(parent, x, 0, z, 0, scale, '茅草瞭望台')
  shade(p, 0, 0, 0, 95)
  for (const d of [-1, 1]) {
    for (const back of [-1, 1]) {
      rod(p, 0x874820, [d * 56, 0, 42 * back], [-d * 49, 178, 42 * back], 6.2)
      rod(p, 0x744521, [d * 43, 174, 39 * back], [d * 46, 272, 39 * back], 5)
      box(p, 0x80804b, back * 51, 195, 0, 6, 45, 94, 1)
    }
    box(p, 0x83824a, 0, 195, d * 48, 108, 45, 7, 2)
    box(p, 0x64532b, 0, 218, d * 48, 112, 4, 9, 1)
  }
  box(p, 0x693b1c, 0, 171, 0, 111, 10, 103, 2)
  cyl(p, 0xdb902a, 0, 292, 0, 3, 88, 88, 32)
  for (let i = 0; i < 88; i++) {
    const a = (i * tau) / 88
    rod(
      p,
      pick([0xffba3c, 0xe89d2c, 0xf3ac38, 0xf4ac3e]),
      [85 * sin(a), 249 + rand() * 4, 85 * cos(a)],
      [sin(a) * 3, 337 + rand() * 6, 3 * cos(a)],
      4.7,
      1.3,
    )
  }
  for (let i = 0; i < 10; i++)
    rod(p, 0xffbf56, [0, 331, 0], [rand() * 17 - 8, 348 + rand() * 5, rand() * 13 - 7], 2)
}
export function palm(parent, x, z, h, bend) {
  const p = group(parent, x, 0, z, 0, h / 400, '椰树')
  shade(p, 0, 0, 0, 100, 65)
  const at = (t) => [bend * (2 * t - t * t), 400 * t, 0]
  for (let i = 0; i < 11; i++) {
    const t = i / 11
    rod(p, 0xd2b16c, at(t), at(t + 1 / 11), 21 - t * 10, 18 - t * 10, 16)
    rod(p, 0xab8246, at(t), at(t + 0.009), 21.4 - t * 10, 21.4 - t * 10, 16)
  }
  for (let i = 0; i < 5; i++)
    ball(p, 0x9d652f, bend + 21 * cos(i * 1.256), 382 + rand() * 12, 19 * sin(i * 1.256), 14, 18, 15)
  for (let i = 0; i < 10; i++) {
    const len = 125 + rand() * 60,
      peak = i % 2 ? 60 : 22,
      drop = 65 + rand() * 66
    const g = group(p, bend, 398, 0, i * 2.4)
    const pos = [],
      indices = []
    for (let row = 0; row <= 32; row++) {
      const t = row / 32
      for (let j = -1; j <= 1; j++) {
        const width = Math.max(0.001, sin(PI * t)) ** 0.64 * (row % 4 === 2 && row > 10 ? 22 : 40)
        pos.push(t * len, peak * 4 * t * (1 - t) - drop * t * t - Math.abs(j) * width * 0.6, j * width)
        const k = row * 3 + j + 1
        if (row && j < 1) indices.push(k - 3, k - 2, k, k, k - 2, k + 1)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const m = mesh(g, geo, pick([0x76ad32, 0x99c848, 0x649c36, 0x49873b]), 0, 0, 0)
    m.material.side = T.DoubleSide
  }
}
export function village(scene) {
  const p = group(scene, 0, 0, 0, 0, 1, '羊村入口')
  gate(p)
  fence(p, 1)
  fence(p, -1)
  tower(p, -169, -185, 1.04)
  tower(p, 221, -198, 0.8)
  for (const args of [
    [-450, 113, 502, -97],
    [-431, -290, 417, 75],
    [-297, -410, 185, 62],
    [340, -265, 219, -54],
    [470, -84, 160, 26],
    [-620, -190, 167, 25],
    [604, -368, 209, -73],
  ])
    palm(p, ...args)
  cyl(p, 0x825238, -119, 11, 119, 18, 19, 22, 14)
  cyl(p, 0xcc9357, -119, 22, 119, 17, 17, 1, 14)
  shade(p, -119, 0, 119, 39)
  shade(p, 263, 0, 65, 61, 38)
  for (let i = 0; i < 29; i++)
    ball(p, pick([0x866438, 0x745531]), 232 + rand() * 55, rand() * 8, 55 + rand() * 26, 10, 8, 8, 7)
  for (const [x, z] of [
    [-332, 274],
    [-525, 152],
    [410, 336],
    [546, 210],
    [-385, 590],
    [315, 550],
  ]) {
    for (let k = 0; k < 14; k++)
      ball(
        p,
        pick([0x80bd37, 0x79b637, 0x679e31]),
        x + rand() * 95,
        0,
        z + rand() * 58,
        31,
        23 + rand() * 27,
        31,
      )
  }
  for (const [x, z] of [
    [-384, 175],
    [388, 151],
    [-197, 87],
  ]) {
    rod(p, 0x623016, [x, 0, z], [x + 18, 59, z], 5, 3)
    rod(p, 0x623016, [x + 16, 49, z], [x + 10, 62, z], 3, 2)
  }
  batch(p)
  return p
}
