import * as T from 'three'
import {
  PI,
  tau,
  cos,
  sin,
  group,
  box,
  ball,
  cyl,
  ring,
  rod,
  curve,
  face,
  arch,
  shade,
  batch,
  mesh,
  paint,
} from './kit.js'
import { laboratory } from './buildings.js'

const oak = 0xc1844f,
  wood = 0x83482c,
  honey = 0xeeb661,
  ivory = 0xfff7df,
  pink = 0xf37895,
  rose = 0xce4c73,
  leaf = 0x579448,
  ink = 0x2c2934,
  sky = 0x7ecafb
const both = [-1, 1]
const glow = (color) => new T.MeshBasicMaterial({ color })
// Build the visible walls as an open set. The front stays open in exported models.
function walls(p, wall, floor, trim) {
  box(p, floor, 0, -2, 28, 240, 4, 254)
  box(p, wall, 0, 70, -101, 240, 140, 2)
  box(p, trim, 0, 3, -99, 240, 6, 2)
  for (const s of both) {
    box(p, wall, 120 * s, 70, 28, 2, 140, 256)
    box(p, trim, 118 * s, 3, 28, 2, 6, 256)
  }
}
function pane(p, x, y, z, w, h, c = wood) {
  box(p, c, x, y, z, w + 5, h + 5, 3)
  box(p, glow(sky), x, y, z + 2, w, h, 1)
  for (const d of both) {
    ball(p, glow(ivory), x + d * w * 0.26, y + h * 0.27, z + 3, w * 0.09, 2, 0.4)
    ball(p, glow(0xaedb67), x + d * w * 0.2, y - h * 0.425, z + 3, w * 0.29, h * 0.07, 0.3)
  }
  box(p, c, x, y, z + 4, 2, h, 2)
  box(p, c, x, y, z + 4, w, 2, 2)
  box(p, c, x, y - h / 2 - 2, z + 3, w + 8, 3, 8)
}
function clock(p, x, y, z) {
  ball(p, wood, x, y, z, 10, 10, 2, 36)
  ball(p, ivory, x, y, z + 1.4, 9, 9, 2, 36)
  for (let i = 0; i < 12; i++) ball(p, ink, x + 7 * sin((i * PI) / 6), y + 7 * cos((i * PI) / 6), z + 3, 0.49)
  rod(p, ink, [x, y, z + 3.7], [x + 4, y + 2, z + 3.7], 0.55)
  rod(p, ink, [x, y, z + 3.7], [x - 2, y + 6, z + 3.7], 0.44)
  ball(p, rose, x, y, z + 4, 0.87)
}
function flower(p, x, y, z, r, c = pink) {
  for (let i = 0; i < 5; i++) ball(p, c, x + r * cos((tau * i) / 5), y + r * sin((tau * i) / 5), z, r * 0.72)
  ball(p, honey, x, y, z + 0.5, r * 0.6)
}
function frame(p, x, y, z, w, h, c) {
  box(p, c, x, y, z, w, h, 2, 0.75)
  box(p, sky, x, y, z + 1, w - 3, h - 3, 1)
  ball(p, 0xffeda2, x + w * 0.2, y + h * 0.19, z + 2, w * 0.09, w * 0.09, 0.5)
  for (const d of both)
    ball(
      p,
      d === 1 ? 0x83bd58 : 0x639947,
      x + d * w * 0.17,
      y - h * 0.21,
      z + 2 + d * 0.3,
      w * 0.26,
      h * 0.21,
      0.4,
    )
  for (let i = 0; i < 3; i++)
    ball(p, ivory, x - w * 0.2 + i * w * 0.08, y + h * 0.17, z + 2, w * 0.088, h * 0.044, 0.4)
}
// Classroom: front dais, three rows of wooden desks, globe and rounded rear board.
function school(p) {
  walls(p, 0xffedc4, 0xadc948, oak)
  box(p, wood, 0, 5, -81, 237, 10, 38)
  box(p, oak, 0, 10, -81, 237, 2, 38)
  box(p, honey, 0, 67, -96, 145, 61, 5, 2.5)
  box(p, 0x252631, 0, 67, -93, 133, 53, 4, 2)
  box(p, oak, 0, 38, -90, 144, 2, 6)
  const chalk = paint(
    (ctx, w, h) => {
      ctx.fillStyle = '#252631'
      ctx.fillRect(0, 0, w, h)
      ctx.lineCap = 'round'
      ctx.strokeStyle = '#ffffff0d'
      ctx.lineWidth = 19
      ctx.beginPath()
      ctx.moveTo(337, h)
      ctx.lineTo(680, 47)
      ctx.lineTo(790, 80)
      ctx.lineTo(920, 0)
      ctx.stroke()
      ctx.fillStyle = '#fff9ed'
      ctx.font = 'bold 45px sans-serif'
      ctx.textAlign = 'center'
      ;['喜羊羊', '沸羊羊', '美羊羊'].forEach((name, i) => ctx.fillText(name, 236 + 283 * i, 239))
      ctx.font = '30px sans-serif'
      ctx.fillText('正 正 正 正', 547, 283)
      ctx.fillText('正 正 一', 527, 319)
    },
    1024,
    408,
  )
  mesh(p, new T.PlaneGeometry(128, 50), new T.MeshBasicMaterial({ map: chalk }), 0, 67, -90.92)
  for (const x of [-63, 63]) {
    cyl(p, wood, x, 106, -97, 0.6, 0.6, 17)
    ball(p, wood, x, 97, -95, 2.3)
  }
  clock(p, 0, 114, -96)
  const lectern = group(p, -54, 11, -68)
  box(lectern, wood, 0, 15, 0, 23, 30, 12, 1)
  box(lectern, oak, 0, 30, 0, 35, 3, 19, 1)
  box(lectern, oak, 0, 1, 0, 30, 2, 17, 1)
  box(lectern, 0xffbb38, 0, 37, 0, 16, 12, 1.4, 0.7)
  ball(lectern, ivory, 0, 37, 1, 3.7, 3.7, 0.5)
  for (const x of [-64, 0, 64])
    for (const z of [-30, 22, 74]) {
      const g = group(p, x, 0, z)
      shade(g, 0, 0.1, 6, 32, 25)
      for (const d of both) {
        for (const k of both) rod(g, oak, [16 * d, 0, 6 * k], [13 * d, 19, 4 * k], 1.7, 2.1)
        box(g, oak, d * 9, 20, 0, 21, 3.4, 15, 1.6)
        ball(g, oak, d * 13, 20, -6, 7, 1.7, 6)
      }
      box(g, 0xd59552, 0, 20, 5, 38, 3.5, 9, 1.7)
      cyl(g, wood, 10, 21.9, 0, 2.7, 2.7, 0.4)
      const seat = group(g, 0, 0, 16)
      cyl(seat, honey, 0, 11, 0, 9, 9, 2, 20)
      for (const k of [-1, 1]) {
        for (const d of both) rod(seat, oak, [k * 7, 0.2, d * 6], [k * 5, 11, d * 5], 1.36)
        ball(seat, honey, k * 7, 26, 7, 5, 5, 2)
      }
      box(seat, honey, 0, 21, 7, 15, 18, 4, 1.8)
      ball(seat, ivory, 0, 20, 9, 4.5, 5, 1)
    }
  for (const z of [-45, 43]) {
    pane(group(p, -117, 0, z, PI / 2), 0, 67, 0, 50, 56)
    const wall = group(p, 117, 0, z, -PI / 2)
    box(wall, 0xd9ad75, 0, 67, 0, 63, 46, 2)
    for (const x of [-19, 0, 19]) {
      box(wall, ivory, x, 67, 2, 16, 25, 1)
      flower(wall, x, 69, 3, 2.7, x === 0 ? pink : leaf)
      rod(wall, leaf, [x, 58, 3], [x, 67, 3], 0.6)
    }
  }
  const back = group(p, 0, 0, 154, PI)
  for (const s of both) ball(back, oak, s * 31, 81, 0, 13, 13, 3)
  ball(back, oak, 0, 56, 0, 46, 42, 3, 48)
  ball(back, 0x163e36, 0, 56, 2, 42, 38, 3, 48)
  box(back, wood, -77, 24, 7, 49, 48, 14)
  for (let j = 0; j < 2; j++) {
    box(back, oak, -77, 4 + j * 22, 15, 48, 2, 14)
    for (let i = 0; i < 6; i++)
      box(back, [leaf, rose, honey, sky][i % 4], -95 + i * 6, 13 + j * 22, 15, 5, 15 + (i % 3), 9)
  }
  cyl(back, wood, -76, 50, 8, 9, 10, 2)
  rod(back, wood, [-76, 50, 8], [-76, 60, 8], 1)
  ball(back, 0x389de0, -76, 65, 8, 13, 13, 13, 36)
  ring(back, honey, -76, 65, 8, 15, 1, false).rotation.z = 0.4
  ring(back, wood, -76, 65, 8, 13.5, 0.6).rotation.y = 0.36
  box(back, 0xa7daef, 76, 28, 7, 26, 56, 22)
  cyl(back, 0xe9916b, 76, 68, 7, 0.1, 22, 25, 4)
  return { rear: back }
}
// Green stepped bed, yellow latch and blocks in the early bedroom still.
function happy(p) {
  walls(p, 0xffe4bc, 0xe6d087, 0xb08048)
  const olive = 0xb9ae61
  // Keep the original room door separate from the static draw batches.
  const hinge = group(p, -22, 0, -98)
  const door = group(hinge, 36)
  const edge = 0x54472c
  const contour = [
    [-32, 0],
    [-36, 83],
    [-21, 91],
    [0, 92],
    [21, 91],
    [36, 83],
    [32, 0],
  ]
  face(door, edge, 0, 0, 0, contour, 1.7, 0.5)
  face(
    door,
    olive,
    0,
    0.6,
    1.7,
    contour.map(([x, y]) => [x * 0.977, y * 0.983]),
    0.6,
    0.2,
  )
  // Pair of curved grooves either side of the inset window.
  for (const path of [
    [
      [-33, 52],
      [-17, 43],
      [-5, 21],
      [-2, 1],
    ],
    [
      [-33, 40],
      [-24, 33],
      [-20, 19],
      [-19, 1],
    ],
    [
      [3, 60],
      [8, 44],
      [20, 29],
      [32, 21],
    ],
    [
      [13, 60],
      [18, 49],
      [24, 42],
      [33, 38],
    ],
  ])
    curve(
      door,
      0x8f803e,
      path.map(([x, y]) => [x, y, 2.6]),
      0.34,
    )
  box(door, edge, 0, 69, 3, 50, 23, 1.4, 0.6)
  box(door, 0xb6c9ed, 0, 69, 3.8, 47, 20, 0.6)
  face(door, 0xe5f4ff, 0, 69, 4.13, [
    [-17, 9.9],
    [-9, 9.9],
    [15, -9.9],
    [2, -9.9],
  ])
  face(door, 0xd9eeff, 0, 69, 4.13, [
    [-23.4, 1],
    [-16, -9.9],
    [-23.4, -9.9],
  ])
  ball(door, 0xab7b2e, 26, 35, 3, 4.7, 4.7, 1)
  ball(door, 0xffdf48, 26, 35, 4, 4, 4, 2.7, 24)
  ball(door, edge, 26, 34, 6.65, 0.38, 0.9, 0.18)
  ball(door, ivory, 24.6, 36.7, 6.26, 0.74, 0.55, 0.25)
  const dial = group(p, 13, 109, -96, 0, 1.3)
  clock(dial, 0, 0, 0)
  for (const x of [81, 104]) {
    box(p, edge, x, 80, -98, 23, 51, 2)
    box(p, olive, x, 80, -96.9, 21.8, 49.7, 1.1)
    for (const y of [65, 80, 95]) {
      box(p, edge, x, y, -96, 16, 13, 1)
      box(p, 0x99b7d9, x, y, -95.4, 14.5, 11.5, 0.6)
      face(p, 0xd3e8f8, x, y, -95, [
        [-6, -5.6],
        [-1, -5.6],
        [6, 5.6],
        [2, 5.6],
      ])
    }
  }
  frame(p, -61, 75, -97, 45, 47, wood)
  const g = group(p, -75, 0, -17)
  box(g, 0xbd723b, 0, 13, 0, 76, 26, 95, 2)
  box(g, 0x94c538, 0, 29, 0, 78, 10, 96, 4)
  box(g, 0xbd723b, 11, 6, 59, 56, 12, 28, 2)
  box(g, 0xaad84a, 11, 14, 59, 57, 7, 30, 3)
  box(g, pink, 12, 21, 61, 33, 9, 34, 4)
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++) ball(g, ivory, 12 + i * 9, 25.4, 61 + j * 9, 1.8, 0.5, 1.8)
  box(p, leaf, -33, 7, 79, 14, 14, 14)
  ball(p, 0x46a9cc, -18, 7, 74, 7)
  cyl(p, 0xffcb42, -33, 20, 79, 0.1, 7, 13, 4)
  box(p, 0xa861ba, -17, 4, 88, 18, 8, 9, 1)
  box(p, wood, -7, 4, 65, 12, 8, 22)
  const machine = group(p, 66, 0, -20, -0.24)
  box(machine, oak, 0, 9, 0, 36, 18, 26, 1)
  box(machine, 0x536077, 0, 36, 0, 44, 36, 28, 2)
  for (const x of [-18, 18]) {
    box(machine, 0x333b4d, x, 36, 14, 3, 37, 2)
    for (const y of [20, 28, 43, 52]) ball(machine, 0xa3b2cc, x, y, 15, 1)
  }
  for (const y of [25, 46]) box(machine, 0x42475e, 0, y, 14, 46, 4, 1)
  for (const d of both) {
    const wheel = group(machine, 24 * d, 36, 0, (d * PI) / 2)
    cyl(wheel, 0x435267, 0, 0, 0, 13, 13, 6).rotation.x = PI / 2
    ring(wheel, 0xe59435, 0, 0, 3, 7, 1.5, false)
    ball(wheel, 0x85b7d3, 0, 0, 5, 4)
  }
  curve(
    machine,
    ink,
    [
      [2, 52, 2],
      [22, 57, 2],
      [34, 48, 2],
      [34, 28, 5],
      [28, 22, 5],
    ],
    1.3,
  )
  for (const [i, c] of [0x4a9e55, 0x4776b4, 0xe4ad49].entries())
    curve(
      machine,
      c,
      [
        [-19 + i * 6, 51, 0],
        [-28 + i * 5, 82 - i * 11, -4],
        [-39, 69 - i * 9, 0],
        [-38, 30, 6],
        [-19, 30, 6],
      ],
      1.1,
    )
  return { hinge }
}
function beauty(p) {
  walls(p, 0xffc49a, 0xf59397, 0xad5845)
  for (let i = -5; i <= 5; i++) box(p, 0xe35e68, 21 * i, 0.08, 27, 10, 0.12, 251)
  pane(p, 0, 75, -97, 63, 66)
  for (const d of both) {
    for (let k = 0; k < 5; k++) {
      const x = d * (22 + k * 4)
      curve(
        p,
        k % 2 ? pink : rose,
        [
          [x, 115, -88],
          [x + d * 4, 96, -87],
          [d * (34 + k * 2), 74, -88],
          [x + d * 8, 39, -86],
        ],
        3.2,
      )
    }
    ball(p, rose, d * 18, 111, -85, 23, 10, 6)
    ball(p, honey, d * 37, 74, -83, 4)
    rod(p, rose, [d * 63, 93, -99], [d * 63, 93, -87], 1.4)
    ball(p, 0xffffad, d * 63, 86, -87, 5)
    cyl(p, rose, d * 63, 91, -87, 3, 6, 5)
    for (let j = 0; j < 16; j++)
      ball(p, leaf, d * (104 + 6 * cos(j * 0.7)), 134 - j * 3, -92, 4, 2, 2).rotation.z = sin(j)
  }
  box(p, rose, -69, 12, -72, 73, 24, 34, 1)
  for (const [x, y, w] of [
    [-86, 17, 31],
    [-52, 17, 31],
    [-69, 6, 66],
  ]) {
    box(p, 0xffb9ad, x, y, -54, w, 9, 2, 1)
    ball(p, rose, x, y, -52, 2, 1, 1)
  }
  frame(p, -81, 33, -71, 13, 17, honey)
  frame(p, -85, 66, -96, 24, 26, wood)
  const bed = group(p, 52, 0, 10)
  box(bed, 0xd57e4b, 0, 8, 0, 81, 15, 111, 3)
  box(bed, pink, 0, 17, 0, 83, 9, 112, 4)
  box(bed, 0xffced3, 0, 24, 12, 84, 12, 94, 5)
  box(bed, 0xfff9ea, 0, 28, -33, 54, 12, 24, 5)
  for (let i = -1; i <= 1; i++)
    for (let j = 0; j < 3; j++) {
      const petal = group(bed, 25 * i, 30, 10 + j * 17)
      petal.rotation.x = -PI / 2
      flower(petal, 0, 0, 0, 3)
    }
  cyl(p, oak, 96, 9, -69, 13, 9, 18)
  for (let j = 0; j < 9; j++)
    ball(p, leaf, 96 + 9 * sin(j * 3), 24 + j, -69 + 8 * cos(j), 6, 13, 4).rotation.z = sin(j) * 0.8
}
function lazy(p) {
  walls(p, 0x9499a4, 0xb68657, wood)
  pane(p, -35, 79, -97, 109, 73)
  const sash = group(p, 21, 0, -91, -0.74)
  for (const y of [42, 79, 116]) box(sash, wood, -11, y, 0, 22, 2, 2)
  box(sash, wood, -22, 79, 0, 2, 74, 2)
  const photo = group(p, 65, 87, -96)
  photo.rotation.z = -0.15
  frame(photo, 0, 0, 0, 24, 30, honey)
  for (let i = -9; i <= 9; i++) box(p, i % 2 ? 0x9f7756 : 0x896345, i * 12.5, 0.09, 26, 12.4, 0.18, 248)
  const toy = group(p, 41, 0.4, 45, 0.14)
  box(toy, 0xb8bcbf, 0, 0, 0, 33, 0.4, 26)
  const metal = 0x91a0b1
  box(toy, metal, 0, 10, 0, 16, 12, 9, 2)
  for (const d of both) {
    cyl(toy, 0xc6d5dd, d * 6, 4, 0, 4, 4, 12).rotation.x = PI / 2
    ring(toy, metal, d * 6, 4, 6, 2.7, 0.6, false)
  }
  ball(toy, metal, -5, 17, 0, 5)
  ball(toy, metal, -10, 16, 0, 4, 2.5, 3)
  ball(toy, ink, -7, 18, 4, 1)
  ball(toy, 0x596777, -4, 18, 4, 2, 5, 1)
  rod(toy, oak, [5, 15, 0], [3, 23, 0], 2.8, 0.4)
  box(p, oak, 5, 10, -28, 162, 20, 79, 2)
  box(p, 0x8fa6cd, 5, 21, -28, 163, 9, 80, 4)
  box(p, 0x596da2, 62, 32, -28, 38, 19, 65, 9)
  box(p, 0x7d99c0, -16, 32, -28, 123, 22, 80, 10)
  box(p, 0xa6bedc, 32, 38, -28, 23, 15, 81, 7)
  for (let i = 0; i < 6; i++) {
    const x = -79 + i * 17
    cyl(p, i % 2 ? oak : 0x4689b9, x, 47, -91, 4, 3, 7)
    rod(p, leaf, [x, 50, -91], [x, 57, -91], 0.55)
    flower(p, x, 57, -91, 1.8, i % 2 ? pink : honey)
  }
}

function villageLab(p) {
  walls(p, 0x91a5ca, 0xc4d7ee, 0x6a83b5)
  const g = group(p, 0, 0, -21, 0, 1.18)
  laboratory(g)
  // Panel lines and the test-tube rack beside the flasks.
  for (const x of [-91, -72, -14, 68, 84]) {
    box(g, 0x889bc2, x, 58, -59, 1, 87, 0.5)
    for (const y of [27, 80]) box(g, 0x889bc2, x + 5, y, -59, 10, 1, 1)
  }
  for (const x of [-28, -24, -20, -16]) {
    cyl(g, 0xbfe6ff, x, 29, 40, 1.3, 1.3, 9)
    ring(g, 0x5d76ad, x, 34, 40, 1.4, 0.36)
  }
  for (const y of [25, 31]) box(g, oak, -22, y, 42, 18, 1, 1)
  for (const x of [-31, -13]) box(g, wood, x, 28, 42, 1, 7, 2)
}
const purple = 0x564d81,
  midnight = 0x171326,
  mauve = 0x39324c
function paw(p, x, y, z, r, c) {
  ball(p, c, x, y - r * 0.25, z, r * 0.52, r * 0.43, 0.5)
  for (let i = 0; i < 4; i++) {
    const a = (i - 1.5) * 0.76
    ball(p, c, x + sin(a) * r * 0.73, y + cos(a) * r * 0.65, z, r * 0.17, r * 0.23, 0.5)
  }
}
function lamp(p, x, z) {
  cyl(p, 0x855789, x, 25, z, 1, 2.5, 50)
  cyl(p, purple, x, 4, z, 4, 6, 8)
  cyl(p, 0xb292c8, x, 49, z, 6, 1.4, 9)
  ball(p, glow(0xacfbff), x, 57, z, 5, 8, 5, 24)
  const light = new T.PointLight(0x76dcff, 4800, 95, 2)
  light.position.set(x, 59, z + 7)
  p.add(light)
}
function archway(p) {
  arch(p, purple, 0, 0, 0, 49, 104, 3)
  arch(p, 0x7976a0, 0, 0, 3, 39, 96, 2)
  arch(p, 0x0c0c19, 0, 0, 5, 32, 89, 2)
}
function hall(p) {
  walls(p, 0x392c40, 0x231930, purple)
  for (const s of both) {
    const doorway = group(p, 116 * s, 0, 0, (-PI / 2) * s)
    archway(doorway)
    for (const panel of doorway.children) panel.userData.passage = s < 0 ? 'kitchen' : 'wolfLab'
    for (let i = 0; i < 6; i++) {
      const pts = []
      for (let j = 0; j <= 18; j++) {
        const t = j / 18
        pts.push([s * (11 + t * 110), 136 - (36 + i * 8) * sin(PI * t) - i * 2, -92 + i * 2])
      }
      curve(p, i % 2 ? 0x403852 : 0x322c47, pts, 6, 32)
    }
    lamp(p, s * 49, -54)
  }
  face(
    p,
    purple,
    0,
    0,
    -89,
    [
      [-34, 0],
      [-23, 87],
      [0, 128],
      [23, 87],
      [34, 0],
    ],
    8,
  )
  arch(p, midnight, 0, 0, -80, 43, 95, 4)
  ball(p, 0xb9b5ce, 0, 104, -79, 9, 9, 1, 24)
  paw(p, 0, 104, -77, 8, midnight)
  for (let i = 0; i < 3; i++) box(p, 0x5b6376, 0, 2 + i * 3, -69, 82 - 10 * i, 4, 32 - i * 6, 1)
  const throne = group(p, 0, 11, -69)
  box(throne, midnight, 0, 26, 0, 26, 51, 8, 2)
  for (let j = 0; j < 5; j++)
    for (let i = -1; i <= 1; i++) box(throne, 0x9c5979, i * 7, 20 + j * 6, 5, 6.8, 6, 4, 1)
  box(throne, 0x915471, 0, 14, 9, 26, 5, 19, 1)
  for (const s of both) box(throne, midnight, 13 * s, 10, 10, 4, 20, 19, 1)
  const rug = group(p, 0, 0.5, 42)
  rug.rotation.x = -PI / 2
  paw(rug, 0, 0, 0, 68, 0x68597e)
  paw(rug, 0, 0, 0.4, 61, 0x34263d)
}
function wolfLab(p) {
  walls(p, 0x28253b, 0x302941, 0x211e34)
  const blue = 0x2d4369
  for (const y of [4, 43, 83, 123]) box(p, blue, -44, y, -72, 138, 5, 32, 1)
  for (const x of [-108, 19]) box(p, blue, x, 62, -72, 6, 124, 32)
  function flask(x, y, z, c, r) {
    ball(p, 0xa3bbd2, x, y + r * 0.55, z, r, r * 0.6, r * 0.85, 20)
    cyl(p, 0x839cb6, x, y + r * 1.43, z, r * 0.29, r * 0.24, r * 0.9)
    ring(p, 0xbad9f0, x, y + r * 1.88, z, r * 0.3, 0.63)
    ball(p, c, x, y + r * 0.48, z + r * 0.12, r * 0.98, r * 0.49, r * 0.87, 22)
    ball(p, glow(0xffffff), x - r * 0.48, y + r * 0.67, z + r * 0.86, r * 0.1, r * 0.14, 0.45)
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 5; i++) {
      const x = -94 + i * 24,
        y = 7 + j * 40
      const c = [0x356def, 0x8874d8, 0xf89573, 0xf296bc, 0x2966da][(j * 2 + i) % 5]
      if (i === 2 || i === 4) {
        cyl(p, 0x7083a4, x, y + 10, -66, 3, 3, 20)
        ring(p, 0xacc9eb, x, y + 20, -66, 3, 0.8)
        cyl(p, c, x, y + 3, -66, 3.1, 3.1, 6)
      } else flask(x, y, -67, c, 8 + i * 0.6)
    }
  for (let i = 1; i <= 4; i++) {
    rod(p, 0xb4c1d9, [15, 120, -55], [15 - 10 * i, 120 - (5 - i) * 9, -55], 0.27)
    curve(
      p,
      0xb4c1d9,
      [
        [15 - i * 9, 120, -55],
        [15 - i * 6, 120 - 6 * i, -55],
        [15, 120 - i * 9, -55],
      ],
      0.25,
    )
  }
  box(p, 0x734962, 27, 19, 9, 151, 38, 48, 2)
  box(p, 0xaa7081, 27, 39, 9, 155, 4, 50, 1)
  for (let j = 0; j < 6; j++)
    for (let k = 0; k < 4; k++) box(p, 0x332a45, 35 + j * 15 + (k % 2) * 7, 12 + k * 10, -99, 14.6, 9.6, 1)
  for (let i = 0; i < 3; i++) {
    cyl(p, 0x808ab0, 6 + i * 8, 51, 10, 2.5, 2.5, 20)
    ring(p, 0xb5c7ee, 6 + i * 8, 61, 10, 2.5, 0.7)
    cyl(p, [0xaad153, pink, honey][i], 6 + i * 8, 44, 10, 2.6, 2.6, 6)
  }
  const gold = glow(0xffdc23)
  flask(-24, 57, 14, gold, 13)
  cyl(p, ink, -24, 42, 14, 17, 17, 2)
  ring(p, 0x9093a8, -24, 58, 14, 12, 1)
  for (const s of both) cyl(p, 0xb2c9d4, -24 + 12 * s, 51, 14, 0.7, 0.7, 16)
  cyl(p, blue, -24, 46, 14, 4, 6, 6)
  ball(p, gold, -24, 52, 14, 2, 4, 2)
  flask(64, 41, 20, 0x375cca, 12)
  flask(83, 41, 3, 0xbd7133, 9)
}
function kitchen(p) {
  walls(p, 0x494151, 0x312938, 0x211c31)
  for (let i = -4; i <= 4; i++)
    for (let j = -3; j <= 5; j++) if ((i + j) % 2 === 0) box(p, 0x3c344a, 26 * i, 0.1, 26 * j, 26, 0.2, 26)
  const kettle = group(p, 0, 0, -24)
  ball(kettle, 0x544459, 0, 36, 0, 58, 34, 52, 48)
  cyl(kettle, 0x544459, 0, 52, 0, 49, 56, 28, 48)
  ring(kettle, 0x282337, 0, 66, 0, 48, 3, true, 48)
  cyl(kettle, 0x211e30, 0, 65, 0, 48, 48, 1, 48)
  for (let j = 0; j < 18; j++) {
    const t = (tau * j) / 18
    const g = group(kettle, 52 * sin(t), 61, 52 * cos(t), t)
    face(
      g,
      0x413955,
      0,
      0,
      0,
      [
        [-9, 2],
        [9, 2],
        [0, -10],
      ],
      1,
    )
    ball(g, ink, 0, 0, 1, 1)
  }
  for (let i = -2; i <= 2; i++)
    ball(kettle, glow(i % 2 ? 0xff9828 : 0xee572a), i * 6, 8, 40, 6, 10 + 5 * cos(i * 3), 5)
  const light = new T.PointLight(0xff6325, 6300, 102, 2)
  light.position.set(0, 13, 28)
  p.add(light)
  cyl(p, oak, 81, 40, -16, 17, 17, 5)
  for (let i = 0; i < 4; i++)
    rod(
      p,
      wood,
      [81 + 16 * cos((i * PI) / 2), 0, -16 + 16 * sin((i * PI) / 2)],
      [81 + 11 * cos((i * PI) / 2), 40, -16 + 11 * sin((i * PI) / 2)],
      2,
    )
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 3 - j; i++) cyl(p, 0x272338, -95 + i * 14 + j * 7, 9 + j * 17, -68, 7, 7, 18)
  box(p, midnight, -57, 95, -97, 38, 32, 4, 1)
  ring(p, honey, -57, 95, -93, 13, 1.4, false)
  for (let i = 0; i < 6; i++)
    ball(p, oak, -57 + 7 * cos((i * PI) / 3), 95 + 7 * sin((i * PI) / 3), -93, 6, 2, 1).rotation.z =
      (i * PI) / 3 + 0.6
}

// Each camera is [eye x,y,z, look-at x,y,z]. Presets stay on the photographed side.
const front = [0, 64, 146, 0, 40, -37]
export const rooms = {
  school: {
    title: '大肥羊学校',
    build: school,
    shots: {
      教室: [0, 72, 133, 0, 47, -62],
      讲台: [-9, 49, 36, -17, 53, -90],
      教室后方: [0, 58, -54, 0, 41, 126],
    },
  },
  happy: {
    title: '喜羊羊家',
    build: happy,
    shots: { 全景: front, 台阶床: [6, 62, 110, -60, 23, 14], 工作台: [-6, 57, 75, 65, 35, -15] },
  },
  beauty: {
    title: '美羊羊家',
    build: beauty,
    shots: { 卧室: front, 窗台: [-36, 55, 24, -13, 68, -93], 床头: [-27, 58, 85, 49, 25, -17] },
  },
  lazy: {
    title: '懒羊羊家',
    build: lazy,
    shots: {
      卧室: [-16, 70, 136, 0, 35, -35],
      窗边: [32, 61, -1, -27, 67, -95],
      床边: [-64, 61, 82, 18, 30, -25],
      玩具: [20, 33, 96, 43, 12, 42],
    },
  },
  lab: {
    title: '慢羊羊实验室',
    build: villageLab,
    shots: { 全景: front, 培养罐: [-13, 49, 23, -60, 43, -71], 控制台: [14, 54, 37, 38, 43, -62] },
  },
  hall: {
    title: '狼堡大厅',
    build: hall,
    shots: { 大厅: [0, 66, 151, 0, 44, -41], 王座: [-3, 42, 47, 0, 46, -60], 爪印: [0, 115, 117, 0, 0, 32] },
  },
  kitchen: {
    title: '狼堡厨房',
    build: kitchen,
    shots: { 厨房: [-20, 79, 143, 0, 42, -13], 锅台: [78, 107, 80, 4, 49, -18] },
  },
  wolfLab: {
    title: '灰太狼实验室',
    build: wolfLab,
    shots: { 实验室: front, 实验台: [25, 70, 98, -8, 57, 8], 药架: [-51, 61, 21, -50, 61, -70] },
  },
}
export function inside(id) {
  const room = rooms[id],
    scene = new T.Scene()
  const dark = ['hall', 'kitchen', 'wolfLab'].includes(id)
  scene.background = new T.Color(dark ? 0x221c36 : 0xffedd8)
  const model = group(scene, 0, 0, 0, 0, 1, room.title)
  const parts = room.build(model) ?? {}
  for (const part of Object.values(parts)) part.removeFromParent()
  batch(model)
  for (const part of Object.values(parts)) model.add(part)
  const key = new T.DirectionalLight(dark ? 0xbccfff : 0xffedcb, dark ? 1.15 : 1.65)
  key.position.set(-74, 186, 101)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 2, far: 510 })
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.normalBias = 0.26
  scene.add(
    key,
    new T.HemisphereLight(dark ? 0xd8d6ff : 0xfffaff, dark ? 0xd4aadf : 0xffe1c6, dark ? 1.5 : 1.83),
  )
  return { ...parts, id, model, scene, camera: new T.PerspectiveCamera(50, 1, 0.35, 660), dark }
}
export function composeRoom(view, aspect) {
  const { camera, shot, yaw, pitch, zoom } = view
  const [x, y, z, tx, ty, tz] = Object.values(rooms[view.id].shots)[shot]
  camera.position.set(x, y, z)
  camera.rotation.order = 'YXZ'
  camera.lookAt(tx, ty, tz)
  camera.rotation.y += yaw
  camera.rotation.x += pitch
  camera.aspect = aspect
  camera.fov =
    (2 *
      Math.atan(
        Math.max(
          shot === 0 ? (view.id === 'hall' ? 0.65 : 0.56) : 0.46,
          Math.min(shot === 0 ? 1.02 : 0.92, 0.7 / aspect),
        ) / zoom,
      ) *
      180) /
    PI
  camera.updateProjectionMatrix()
}
