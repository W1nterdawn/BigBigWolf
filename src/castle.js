import * as T from 'three'
import {
  group,
  box,
  ball,
  cyl,
  ring,
  rod,
  curve,
  face,
  mesh,
  rand,
  shade,
  batch,
  paint,
  arch,
} from './kit.js'

const stone = 0x705684,
  slate = 0x493860,
  trim = 0x302445,
  red = 0xa14065,
  black = 0x150e29
const gold = new T.MeshBasicMaterial({ color: 0xffe6a0 })
const glow = new T.SpriteMaterial({
  map: paint(
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
      g.addColorStop(0, '#ffdc85aa')
      g.addColorStop(0.36, '#ff9a373b')
      g.addColorStop(1, '#ffb75000')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    },
    256,
    256,
  ),
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
})
function windowArch(p, x, y, z, w = 19, lit = false) {
  const g = group(p, x, y, z, 0, w / 19)
  arch(g, trim, 0, -1, 0, 23, 24, 3)
  arch(g, lit ? gold : black, 0, 0, 3, 19, 21, 1)
  box(g, slate, 0, -1, 3, 24, 3, 6, 1)
  if (w < 35) {
    for (let j = -1; j <= 1; j++) box(g, stone, j * 7, 0, 5, 3.3, 4, 4, 0.6)
  }
  if (lit) {
    const halo = new T.Sprite(glow)
    halo.position.set(0, 10, 12)
    halo.scale.set(98, 98, 1)
    g.add(halo)
  }
}
function battlement(p, y, z, w, n, color) {
  const step = w / (2 * n - 1)
  box(p, color, 0, y - 5, z, w, 10, 19, 1)
  for (let i = 0; i < n; i++)
    box(p, color, (2 * i - n + 1) * step, y + step * 0.39, z, step, step * 0.88, 18, 1.1)
}
function spire(root, x, y, z, h, lean) {
  const p = group(root, x, y, z, 0, 1, '尖塔')
  p.rotation.z = lean
  cyl(p, slate, 0, h / 2, 0, 22, 19, h, 16)
  cyl(p, stone, 0, h - 23, 0, 25, 22, 47, 16)
  for (let i = 0; i < 8; i++) {
    const g = group(p, 0, 0, 0, (i * Math.PI) / 4)
    box(g, slate, 0, h - 49, 21, 10, 21, 3, 1)
  }
  windowArch(p, 0, h - 30, 23, 16)
  cyl(p, trim, 0, h - 2, 0, 30, 30, 5)
  cyl(p, red, 0, h + 32, 0, 0.5, 31, 65, 20)
  for (const [i, t] of [
    [0, 8],
    [1, 17],
    [2, 29],
    [3, 37],
  ]) {
    const g = group(p, 0, h + t, 0, [0.1, -0.32, 0.34, -0.21][i])
    box(
      g,
      [0x581d42, 0xdf8d96, 0x752341, 0x792e4f][i],
      0,
      0,
      31 - t * 0.47,
      14 - i * 2,
      6,
      1.4,
      0.6,
    ).rotation.x = -0.45
  }
}
function paw(p, x, y, z, r) {
  const g = group(p, x, y, z, 0, r)
  ball(g, black, 0, -4, 0, 12, 7.6, 3, 24)
  for (const d of [-1, 1]) {
    ball(g, black, 4 * d, 9, 0, 3.6, 6.5, 2.4, 16)
    ball(g, black, 12 * d, 5, 0, 3.6, 5.5, 2.4, 16).rotation.z = -d * 0.34
  }
}
function portal(p) {
  const outline = [
    [-21, 0],
    [-21, 49],
    [-13, 57],
    [0, 65],
    [13, 57],
    [21, 49],
    [21, 0],
  ]
  face(p, trim, 0, 0, 43, outline, 5, 1.4)
  face(
    p,
    0x585577,
    0,
    0,
    48,
    outline.map(([x, y]) => [x * 0.89, y * 0.94]),
    2,
    1,
  )
  box(p, trim, 0, 31, 52, 1.7, 62, 2)
  for (const d of [-1, 1]) {
    ball(p, trim, 7 * d, 38, 52, 4.5, 7, 1.4).rotation.z = -d * 0.22
    ball(p, trim, 13 * d, 29, 52, 2, 4, 1.3).rotation.z = -d * 0.48
  }
  ball(p, trim, 0, 23, 52, 8, 7, 1.7)
  paw(p, -3, 110, 46, 1.09)
}
// Anchor at (395,640) in the night view. The right wing is visible in the daylight view.
export function castle(scene) {
  const p = group(scene, 0, 0, 0, 0, 1, '狼堡')
  const keep = group(p, 0, 0, -90, 0, 1, '主楼')
  box(keep, stone, 0, 222, 0, 193, 449, 145, 3)
  battlement(keep, 447, 67, 196, 6, stone)
  box(keep, 0x523b69, 0, 433, 74, 192, 4, 5, 1)
  spire(keep, -37, 439, 0, 132, 0.033)
  spire(keep, 37, 439, 0, 97, -0.024)
  for (const [x, y] of [
    [-53, 384],
    [45, 381],
    [-43, 278],
    [43, 249],
  ])
    windowArch(keep, x, y, 72)
  windowArch(keep, 24, 169, 72, 45)
  box(p, 0x795d8b, 0, 81, 0, 170, 165, 88, 2)
  battlement(p, 163, 39, 174, 6, 0x795d8b)
  box(p, 0x5a416c, 0, 151, 45, 168, 4, 5, 0.8)
  for (const d of [-1, 1]) {
    const side = group(p, d * 118, 0, -75)
    box(side, slate, 0, 52, 0, 50, 104, 84, 2)
    box(side, trim, 0, 95, 0, 57, 11, 94, 2)
    box(side, red, 0, 118, 0, 67, 36, 102, 1.6)
    battlement(side, 135, 42, 68, 3, red)
    spire(p, d * 104, 122, -51, d < 0 ? 117 : 128, -d * 0.096)
    windowArch(p, d * 51, 121, 44, 18, true)
    for (const [x, y] of [
      [-11, 114],
      [4, 124],
      [6, 72],
    ])
      box(side, y > 92 ? 0x702846 : trim, d * x, y, y > 92 ? 51 : 42, 17, 9, 3, 1)
  }
  for (const [x, y] of [
    [-69, 338],
    [-61, 321],
    [64, 297],
    [51, 280],
    [-70, 224],
    [-77, 240],
    [63, 228],
    [-48, 406],
    [68, 393],
  ]) {
    box(keep, y % 2 ? 0x593053 : slate, x, y, 73, 25, 17, 3, 1.6)
  }
  for (const [x, y] of [
    [-61, 101],
    [-54, 90],
    [52, 82],
    [65, 91],
    [-61, 42],
    [-51, 31],
    [63, 35],
    [-29, 144],
    [70, 135],
  ]) {
    box(p, y % 2 ? 0x583356 : 0x594576, x, y, 44, 22, 11, 3, 1.1)
  }
  portal(p)
  shade(p, 0, 0, -50, 235, 187)
  const moonlight = new T.PointLight(0x96afff, 9800, 238, 2)
  moonlight.position.set(0, 80, 131)
  p.add(moonlight)
  for (const d of [-1, 1]) {
    for (let i = 0; i < 45; i++) {
      const x = 188 + rand() * 470,
        z = rand() * 590 - 270
      const h = (x - 100) * 0.48 + rand() * 85
      ball(p, z < 0 ? 0x27345a : 0x181f3f, d * x, 0, z, 55 + rand() * 41, h, 79, 16)
      for (let k = -2; k <= 2; k++)
        ball(
          p,
          z < 0 ? 0x27345a : 0x181f3f,
          d * x + k * 23,
          h * (1 - Math.abs(k) * 0.1) - 22,
          z + 19,
          32,
          32 + rand() * 19,
          39,
        )
    }
    for (let i = 0; i < 30; i++)
      ball(p, 0x39446c, d * (120 + i * 29), 0, -380 - rand() * 150, 95, 100 + rand() * 140, 90)
  }
  // Side branches frame the silhouette without covering the windows.
  for (const d of [-1, 1]) {
    const g = group(p, d * 368, 0, 230)
    g.scale.y = d === 1 ? 1.1 : 0.88
    for (const chain of [
      [
        [0, 0, 54],
        [63, 156, 31],
        [42, 340, 19],
        [74, 478, 8],
        [42, 564, 2],
      ],
      [
        [42, 340, 17],
        [120, 389, 9],
        [155, 477, 6],
        [191, 499, 1],
      ],
      [
        [120, 389, 9],
        [182, 381, 6],
        [193, 404, 1],
      ],
      [
        [63, 156, 22],
        [148, 228, 10],
        [173, 306, 1],
      ],
    ]) {
      for (let i = 1; i < chain.length; i++) {
        const [x, y, r] = chain[i - 1],
          [u, v, t] = chain[i]
        rod(g, 0x101129, [-d * x, y, 0], [-d * u, v, 0], r, t, 10)
        ball(g, 0x101129, -d * x, y, 0, r)
      }
    }
  }
  batch(p)
  return p
}
