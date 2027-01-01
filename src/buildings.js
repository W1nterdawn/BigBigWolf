import * as T from 'three'
import {
  PI,
  sin,
  cos,
  group,
  ball,
  cyl,
  rod,
  curve,
  face,
  arch,
  box,
  ring,
  mesh,
  paint,
  shade,
} from './kit.js'

const cream = 0xffefd1,
  milk = 0xfffaf0,
  wood = 0x905038,
  oak = 0xd68b4d,
  glass = 0x77cde6,
  gold = 0xffc441,
  pink = 0xf67999,
  blue = 0x3972a5,
  dark = 0x513c39
const sides = [-1, 1]
function windowPane(p, x, y, z, w = 13, h = 16, c = wood, arched = false) {
  const g = group(p, x, y, z)
  if (arched) {
    arch(g, c, 0, -h / 2, 0, w, h, 1)
    arch(g, glass, 0, -h / 2 + 1, 1, w - 2, h - 2, 1)
  } else {
    box(g, c, 0, 0, 0, w, h, 2)
    box(g, glass, 0, 0, 1, w - 2, h - 2, 1)
  }
  box(g, c, 0, 0, 2, 1, h - 1, 1)
  box(g, c, 0, 0, 2, w - 1, 1, 1)
  box(g, c, 0, -h / 2, 1, w + 3, 1.8, 4)
}
function door(p, x, z, w = 18, h = 25, c = wood) {
  const g = group(p, x, 0, z)
  box(g, c, 0, h / 2, 0, w, h, 2)
  for (const d of sides) {
    box(g, oak, d * w * 0.23, h / 2, 1, w * 0.43, h - 2, 1)
    ball(g, gold, d * 1.7, h * 0.46, 2, 1)
  }
  box(g, cream, 0, 1, 3, w + 4, 2, 7)
}
function pitched(p, x, y, z, w, h, d, c, wall = milk) {
  face(
    p,
    wall,
    x,
    y,
    z - d / 2,
    [
      [-w / 2, 0],
      [0, h],
      [w / 2, 0],
    ],
    d,
  )
  for (const s of sides) {
    const a = Math.atan2(h, w / 2),
      len = Math.hypot(w / 2, h)
    const g = group(p, x + (s * w) / 4, y + h / 2, z)
    g.rotation.z = -s * a
    box(g, c, 0, 1, 0, len + 6, 4, d + 6, 1)
    for (const k of sides) box(g, c, 0, 0, k * (d / 2 + 3), len + 7, 5, 2, 0.7)
  }
}
// Elliptical barrel roofs with a solid wall below the arched ridge.
function vault(p, x, y, z, w, h, d, c, wall = cream) {
  const edge = (t, extra = 0) => [(w / 2 + extra) * cos(PI * t), (h + extra) * sin(PI * t)]
  const arc = Array.from({ length: 25 }, (_, i) => edge(i / 24))
  face(p, wall, x, y, z - d / 2, arc, d)
  const shell = [...arc.map((_, i) => edge(i / 24, 3)), ...arc.reverse()]
  face(p, c, x, y, z - d / 2 - 2, shell, d + 4, 0.2)
  for (const s of sides)
    curve(
      p,
      c,
      arc.map(([u, v]) => [x + u, y + v, z + s * (d / 2 + 2)]),
      1.3,
      32,
    )
}
function balcony(p, x, y, z, w, c) {
  box(p, cream, x, y, z, w, 2, 10)
  box(p, c, x, y + 10, z + 5, w + 1, 2, 2)
  for (let i = 0; i <= 6; i++) box(p, c, x + (i / 6 - 0.5) * (w - 2), y + 5, z + 5, 1.45, 10, 1.45)
  for (const s of sides) box(p, c, x + (s * w) / 2, y + 10, z, 1.5, 2, 10)
}
function trim(p, w, d, c) {
  box(p, c, 0, 1, 0, w + 1, 2, d + 1)
  shade(p, 0, 0.4, 0, w * 0.96, d * 0.95)
}
export function happy(p) {
  box(p, cream, 0, 31, 0, 63, 62, 83)
  trim(p, 63, 83, oak)
  pitched(p, 0, 62, 0, 66, 28, 85, gold, cream)
  const side = group(p, -31.5, 0, 0, -PI / 2)
  for (const x of [-18, 18]) windowPane(side, x, 16, 0, 13, 16)
  balcony(side, 0, 32, 6, 81, 0xd3985d)
  box(side, oak, -12, 46, 0, 18, 26, 2)
  ball(side, 0x49615c, 17, 49, 1, 9, 9, 1)
  for (const s of sides) ball(side, 0x49615c, 17 + s * 4, 51, 1, 6, 7, 1)
  rod(side, wood, [17, 56, 1], [19, 61, 1], 1)
  box(side, oak, 0, 80, -12, 32, 18, 23)
  for (const x of [-7, 7]) box(side, 0x37435d, x, 80, 0.1, 12, 15, 2)
  for (let i = 0; i < 6; i++) {
    const awning = group(side, i * 5.6 - 14, 89, -9)
    awning.rotation.x = 0.35
    box(awning, i % 2 ? 0x9dafe7 : pink, 0, 0, 0, 5.7, 2, 28)
    ball(awning, i % 2 ? 0x9dafe7 : pink, 0, -1, 14, 2.85, 2.2, 1)
  }
  windowPane(p, 0, 62, 42, 18, 16)
  for (let i = 0; i < 6; i++) box(p, 0x659239, 0, 56 + i * 2.3, 45, 16, 2, 2)
  box(p, cream, 0, 14, 49, 34, 28, 17)
  pitched(p, 0, 28, 49, 36, 13, 20, gold, cream)
  arch(p, oak, 0, 0, 58, 22, 25, 2)
  for (let i = 0; i < 13; i++) {
    const a = (PI * i) / 12
    ball(p, milk, 12 * cos(a), 14 + 12 * sin(a), 60, 4)
  }
  for (const d of sides) {
    for (let i = 0; i < 3; i++) ball(p, milk, d * 12, i * 4 + 3, 60, 3.6)
    rod(p, 0x9aaadc, [12 * d, 18, 60], [18 * d, 24, 60], 3.4, 0.4)
  }
  box(p, oak, 0, 1, 63, 25, 2, 8)
}
export function beauty(p) {
  const blush = 0xffe3e1
  box(p, blush, -17, 29, 0, 61, 58, 63)
  const side = group(p, -17, 0, 0, -PI / 2)
  vault(side, 0, 58, 0, 64, 25, 62, pink, blush)
  windowPane(side, 0, 17, 31, 52, 22, milk)
  arch(side, pink, 0, 43, 31, 21, 28, 1)
  balcony(side, 0, 43, 36, 56, wood)
  box(p, blush, -17, 66, 23, 20, 14, 18)
  vault(p, -17, 73, 23, 21, 9, 18, pink, blush)
  windowPane(p, -17, 69, 32, 14, 18, milk, true)
  windowPane(p, -19, 44, 32, 23, 17, milk)
  windowPane(p, -32, 15, 32, 16, 28, wood, true)
  arch(p, pink, -9, 0, 32, 21, 29, 2)
  arch(p, milk, -9, 1, 34, 18, 26, 1)
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3
    ball(p, pink, -9 + 5 * sin(a), 15 + 6 * cos(a), 35, 2.1, 5, 0.8).rotation.z = -a
  }
  ball(p, gold, -9, 15, 36, 2)
  box(p, blush, 30, 18, 3, 46, 36, 72)
  vault(p, 30, 36, 3, 46, 19, 72, pink, blush)
  windowPane(p, 30, 19, 39, 22, 26, milk, true)
  ball(p, pink, 30, 32, 40, 12, 5, 8)
  windowPane(group(p, 7, 0, 3, -PI / 2), 24, 18, 0, 16, 14, milk)
  box(p, wood, 40, 52, -17, 9, 23, 8)
  box(p, pink, 40, 64, -17, 12, 4, 11, 1)
  for (const s of sides) cyl(p, wood, s * 20 - 11, 12, 53, 0.75, 0.9, 24)
  rod(p, wood, [-31, 23, 53], [9, 23, 53], 0.3)
  shade(p, 0, 0.4, 0, 85, 60)
}
export function lazy(p) {
  const tan = 0xffda88,
    brown = 0xb55836
  box(p, tan, -17, 19, 0, 60, 38, 57)
  vault(p, -17, 38, 0, 61, 14, 58, 0xf4b757)
  box(p, milk, -17, 59, 0, 56, 24, 53, 4)
  ball(p, milk, -17, 70, 0, 28, 6, 26)
  for (const d of sides) ball(p, milk, -17 + d * 25, 70, 16, 5, 3, 5)
  windowPane(p, -17, 62, 27, 24, 13, dark)
  for (let i = 0; i < 6; i++) box(p, i % 2 ? milk : gold, -29.5 + i * 5, 70, 29, 5, 2, 10).rotation.x = 0.33
  ball(p, cream, -17, 54, 32, 14, 5.5, 4, 24)
  for (const d of sides) ball(p, 0xc89683, -17 + d * 4, 54, 36, 1.4, 3, 0.6)
  windowPane(p, -17, 41, 31, 21, 9)
  box(p, oak, -34, 11, 30, 14, 22, 2)
  windowPane(p, -6, 12, 29, 26, 15)
  ball(p, brown, -17, 24, 31, 28, 6, 8)
  box(p, 0xeab971, 31, 13, -3, 39, 26, 48)
  vault(group(p, 31, 0, -3, PI / 2), 0, 26, 0, 49, 13, 40, brown)
  windowPane(p, 32, 13, 22, 31, 9)
  box(p, brown, 32, 19, 24, 35, 4, 5)
  const chimney = group(p, 39, 39, -7)
  chimney.rotation.z = -0.24
  box(chimney, cream, 0, 0, 0, 9, 18, 9)
  box(chimney, 0x787065, 0, 9, 0, 11, 4, 11)
  rod(p, dark, [18, 36, -6], [16, 56, -6], 0.6)
  for (let i = 0; i < 4; i++) box(p, dark, 17, 52 - i * 3, -6, 10 - i, 0.7, 0.7).rotation.z = 0.3
  shade(p, 0, 0.4, 0, 87, 57)
}
export function strong(p) {
  box(p, 0xe2e5ea, -18, 28, 0, 62, 56, 56)
  pitched(p, -18, 56, 0, 64, 21, 56, blue, 0xe2e5ea)
  windowPane(p, -18, 61, 29, 10, 10, dark)
  windowPane(p, -18, 43, 29, 34, 17)
  balcony(p, -18, 33, 34, 43, wood)
  door(p, -18, 29, 22, 23)
  box(p, wood, -18, 24, 31, 27, 3, 4).rotation.z = -0.06
  windowPane(p, -39, 14, 29, 10, 14)
  box(p, dark, 1, 11, 30, 12, 8, 2).rotation.z = 0.16
  box(p, 0xe2e5ea, 32, 12, -3, 38, 24, 49)
  vault(group(p, 32, 0, -3, PI / 2), 0, 24, 0, 50, 11, 39, 0x7394b9)
  windowPane(p, 32, 13, 22, 19, 13)
  box(p, 0xb1b1b8, -39, 62, -12, 8, 17, 9)
  box(p, cream, -39, 71, -12, 11, 3, 11)
  for (let i = 0; i < 6; i++)
    box(p, 0xc3b1a2, i * 17 - 42, 2, i < 4 ? 29 : 22, 9, 4, 2).rotation.z = ((i % 2) - 0.5) * 0.3
  shade(p, 0, 0.4, 0, 86, 52)
}
export function elder(p) {
  const sand = 0xf5bd90
  box(p, sand, 19, 21, 0, 81, 42, 62)
  box(p, sand, -29, 21, 0, 38, 42, 62)
  box(p, 0xd99667, 6, 43, 0, 113, 4, 67, 1)
  ball(p, 0x699ace, 6, 44, 0, 50, 16, 32, 36)
  cyl(p, oak, 6, 59, 0, 11, 12, 3)
  curve(
    p,
    dark,
    [
      [-12, 58, 0],
      [-8, 65, 0],
      [6, 66, 0],
      [20, 65, 0],
      [24, 58, 0],
    ],
    2.6,
  )
  for (const x of [-32, -6]) windowPane(p, x, 20, 32, 15, 19, oak)
  door(p, 36, 32, 24, 29)
  for (const s of sides) box(p, glass, 36 + s * 5.6, 19, 34, 9, 13, 1)
  for (let i = 0; i < 8; i++) {
    const a = (PI * i) / 8
    mesh(p, new T.SphereGeometry(19, 6, 8, a, PI / 8, 0, PI / 2), i % 2 ? blue : gold, 36, 29, 32).scale.set(
      1,
      0.28,
      0.65,
    )
  }
  for (let i = 0; i < 3; i++) box(p, wood, 36, 1 + i, 41 - i * 3, 26, 2, 4)
  shade(p, 5, 0.4, 0, 85, 56)
}

export function school(p) {
  const roof = 0xe57b51
  box(p, milk, 0, 18, 0, 140, 36, 42)
  vault(group(p, 0, 0, 0, PI / 2), 0, 36, 0, 45, 16, 142, roof)
  for (const s of sides) {
    for (const x of [31, 53]) windowPane(p, x * s, 19, 21, 13, 18, wood, true)
    const wing = group(p, 92 * s, 0, 28)
    box(wing, milk, 0, 32, 0, 38, 64, 67)
    vault(group(wing, 0, 0, 0, PI / 2), 0, 64, 0, 68, 13, 40, roof)
    for (let j = 0; j < 3; j++) {
      windowPane(wing, 0, 12 + j * 20, 34, 11, 14)
      const wall = group(wing, -s * 19, 0, 0, (-s * PI) / 2)
      for (const x of [-21, 0, 21]) windowPane(wall, x, 12 + j * 20, 0, 10, 14)
    }
    shade(wing, 0, 0.5, 0, 44, 62)
  }
  box(p, milk, -38, 55, -3, 28, 18, 22)
  box(p, roof, -38, 65, -3, 34, 4, 26)
  windowPane(p, -38, 56, 9, 12, 12)
  box(p, milk, 0, 19, 21, 37, 38, 17)
  pitched(p, 0, 38, 21, 37, 18, 17, roof)
  door(p, 0, 30, 21, 26)
  for (let i = 0; i < 3; i++) box(p, 0xb8a59a, 0, 1 + i, 37 - i * 2, 28, 2, 3)
  const clock = group(p, 0, 41, 31)
  ring(clock, dark, 0, 0, 0, 6.3, 0.9, false)
  ball(clock, milk, 0, 0, 0, 6, 6, 1, 32)
  for (let i = 0; i < 12; i++) ball(clock, dark, 5 * sin((i * PI) / 6), 5 * cos((i * PI) / 6), 0.8, 0.38)
  for (const [x, y] of [
    [-2.5, 2.5],
    [2, 1],
  ])
    rod(clock, dark, [0, 0, 1.1], [x, y, 1], 0.5)
  box(p, 0xf2cb90, 0, 0.1, 56, 148, 0.35, 68)
  for (const s of sides) {
    const x = 42 * s
    cyl(p, oak, x, 25, 88, 2.8, 3.3, 50)
    ball(p, oak, x, 50, 88, 3.8)
    curve(
      p,
      oak,
      [
        [x, 50, 88],
        [x - s * 6, 55, 88],
        [x - s * 8, 69, 88],
        [x - s * 12, 75, 88],
        [x - s * 16, 75, 88],
      ],
      1.4,
    )
    const gate = group(p, x - s * 3, 0, 88, s * 0.99)
    for (let j = 0; j <= 7; j++) {
      const h = 39 - j * 1.5
      rod(gate, dark, [-s * j * 4, 1, 0], [-s * j * 4, h, 0], 0.53)
      cyl(gate, dark, -s * j * 4, h, 0, 0.02, 1, 3)
    }
    for (const y of [4, 26]) box(gate, dark, -s * 14, y, 0, 29, 1, 1)
  }
  box(p, 0xffbc6a, 0, 62, 88, 85, 18, 4, 1)
  const map = paint(
    (ctx, w, h) => {
      ctx.fillStyle = '#ffbc6a'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#843813'
      ctx.font = '900 160px sans-serif'
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.fillText('大肥羊学校', w / 2, h * 0.53)
    },
    1024,
    216,
  )
  mesh(p, new T.PlaneGeometry(83, 17), new T.MeshBasicMaterial({ map }), 0, 62, 90.1)
  const fountain = group(p, 0, 0, 60)
  for (const [r, y] of [
    [11, 2],
    [6, 10],
  ]) {
    cyl(fountain, 0xa5acb4, 0, y, 0, r, r - 2, 3)
    cyl(fountain, 0x63d7ff, 0, y + 1.6, 0, r - 1, r - 1, 0.4)
    ring(fountain, 0xe0e2e6, 0, y + 1.5, 0, r - 0.45, 0.65)
  }
  cyl(fountain, 0x8798aa, 0, 7, 0, 1.5, 2, 8)
  for (const s of sides)
    curve(
      fountain,
      0xc2faff,
      [
        [0, 11, 0],
        [s * 1, 16, 0],
        [s * 3, 17, 0],
        [s * 5, 12, 0],
      ],
      0.54,
    )
  shade(p, 0, 0.5, 0, 141, 53)
}

export function laboratory(p) {
  const steel = 0x7688bb,
    slate = 0x495a88,
    ice = 0xccdafa
  box(p, steel, 0, -2, 0, 200, 4, 126)
  for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) box(p, ice, i * 22, 0, j * 25, 21.7, 0.6, 24.7)
  for (let i = -3; i <= 3; i++) box(p, 0xabbbde, i * 28.5, 52, -61, 28, 104, 3)
  for (const x of [-65, -33]) {
    cyl(p, 0x94e48a, x, 33, -38, 13, 13, 51)
    for (const y of [6, 60]) {
      cyl(p, steel, x, y, -38, 13, 14, 6)
      ring(p, slate, x, y, -38, 13, 1.5)
    }
    curve(
      p,
      0x979ba8,
      [
        [x, 62, -38],
        [x - 4, 74, -38],
        [x + 5, 80, -38],
        [x + 5, 103, -38],
      ],
      4.7,
    )
    rod(p, 0xd9ffdf, [x + 7, 30, -27], [x + 7, 55, -27], 1)
    for (let i = 0; i < 7; i++) ball(p, 0xc5ffce, x - 5 + 3 * sin(i * 3), 13 + 6 * i, -26, 1.6)
  }
  box(p, steel, 31, 7, -36, 82, 14, 27, 1)
  box(p, 0xa6aebe, 31, 43, -42, 78, 58, 12, 3)
  box(p, 0x77c9fb, 31, 43, -35, 67, 48, 4, 2)
  for (const s of sides) {
    rod(p, slate, [31 + s * 10, 70, -42], [31 + s * 22, 83, -42], 0.7)
    ball(p, slate, 31 + s * 22, 83, -42, 4, 1, 2)
  }
  for (let i = 0; i < 3; i++)
    curve(
      p,
      0xcafaff,
      [
        [8, 39, -32],
        [17, 40, -32],
        [28, 55 - i * 10, -32],
        [51, 55 - i * 10, -32],
      ],
      0.62,
    )
  for (let i = 0; i < 16; i++) box(p, [pink, blue, cream, gold][i % 4], -5 + i * 4.6, 14, -28, 3, 2, 4)
  box(p, steel, -4, 11, 39, 114, 22, 29)
  box(p, ice, -4, 23, 39, 118, 3, 31)
  for (const [x, c] of [
    [-47, blue],
    [-37, 0x58b9fb],
    [-13, 0xf27846],
    [0, blue],
  ]) {
    cyl(p, c, x, 28, 40, 2, 4, 7)
    cyl(p, ice, x, 33, 40, 1.3, 1.3, 4)
    ring(p, slate, x, 35, 40, 1.4, 0.4)
  }
}
