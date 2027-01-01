import * as T from 'three'
import { group, box, ball, rod, arch, cyl, curve, mesh, paint, shade } from './kit.js'
import { castleRooms, stairs, passages } from './castle-plan.js'

const sides = [-1, 1]
const violet = 0x564d81,
  plum = 0x342945,
  dusk = 0x211d35,
  silver = 0xb1a6d2,
  gold = 0xd7a263
const glow = (color) => new T.MeshBasicMaterial({ color })
const ice = glow(0xacfbff)
export function castleShell(p, id, wall, floor) {
  const { half, back, front, ceiling } = castleRooms[id]
  const center = (front + back) / 2,
    depth = front - back
  box(p, floor, 0, -2, center, half * 2, 4, depth)
  box(p, wall, 0, ceiling / 2, back - 1, half * 2, ceiling, 2)
  for (const s of sides) {
    box(p, wall, s * (half + 1), ceiling / 2, center, 2, ceiling, depth)
    for (const y of [4, ceiling - 6]) box(p, violet, s * (half - 1), y, center, 2, 8, depth)
  }
  for (const y of [4, ceiling - 6]) box(p, violet, 0, y, back + 1, half * 2, 8, 2)
}

// Tall curtained window, recessed wall and hanging fabric seen in the castle.
function windowBay(p, x, y, z, yaw = 0) {
  const w = group(p, x, y, z, yaw)
  box(w, dusk, 0, 51, 0, 78, 106, 4)
  const sky = paint(
    (c, width, h) => {
      const gradient = c.createLinearGradient(0, 0, 0, h)
      gradient.addColorStop(0, '#5668ac')
      gradient.addColorStop(1, '#d5eaff')
      c.fillStyle = gradient
      c.fillRect(0, 0, width, h)
      c.fillStyle = '#fff5c7'
      c.beginPath()
      c.arc(width * 0.62, h * 0.33, 34, 0, Math.PI * 2)
      c.fill()
      c.fillStyle = '#ecf7ff8a'
      for (const [cx, cy] of [
        [42, 254],
        [87, 238],
        [115, 260],
        [203, 328],
        [246, 318],
      ]) {
        c.beginPath()
        c.ellipse(cx, cy, 48, 18, 0, 0, Math.PI * 2)
        c.fill()
      }
    },
    288,
    400,
  )
  mesh(w, new T.PlaneGeometry(70, 98), new T.MeshBasicMaterial({ map: sky }), 0, 51, 2.1)
  rod(w, gold, [-49, 105, 5], [49, 105, 5], 1.5)
  box(w, violet, 0, 1, 3, 83, 4, 9, 1)
  for (const s of sides) {
    ball(w, gold, s * 50, 105, 5, 2.4)
    for (let j = 0; j < 5; j++) {
      const k = 2 * j
      curve(
        w,
        j % 2 ? 0x51466e : 0x655687,
        [
          [s * (5 + k * 4), 103, 6],
          [s * (17 + k * 2.6), 76, 8],
          [s * (33 + k), 55, 9],
          [s * (30 + k * 1.6), 27, 10],
          [s * (28 + k * 2), 1, 9],
        ],
        3,
        24,
      )
    }
    box(w, gold, 37 * s, 55, 10, 15, 3, 6, 1)
  }
}

// The stairs are gameplay connections. The deck and rail openings use the same
// dimensions as the solid collision volumes and the continuous walking slope.
function gallery(p) {
  const { half, back } = castleRooms.hall
  const { center, width, top, foot, rise, steps } = stairs
  const depth = (foot - top) / steps,
    h = rise / steps
  box(p, plum, 0, (rise - 6) / 2, (top + back) / 2, half * 2, rise - 6, top - back)
  box(p, 0x695788, 0, rise - 3, (top + back) / 2, half * 2, 6, top - back)
  box(p, silver, 0, rise - 5, top, half * 2, 3, 3)
  box(p, 0x3b2b4e, 0, rise + 0.18, top - 45, center * 2 + width, 0.32, 66)
  for (const d of sides) box(p, gold, 0, rise + 0.4, top - 45 + d * 31, center * 2 + width, 0.18, 0.8)
  for (const s of sides) {
    const x = s * center
    for (let i = 0; i < steps; i++) {
      const y = h * (i + 1),
        z = foot - (i + 0.5) * depth
      box(p, 0x51476c, x, y / 2, z, width, y, depth)
      box(p, 0x877da8, x, y - 0.65, z, width + 1, 1.3, depth + 0.5)
      box(p, 0x763e63, x, y - 0.05, z, width - 20, 0.35, depth + 0.2)
      box(p, 0x5b3453, x, y - h / 2, z + depth / 2, width - 20, h, 0.3)
      for (const side of sides) box(p, gold, x + side * (width / 2 - 12), y + 0.15, z, 1.4, 0.3, depth)
    }
    for (const side of sides) {
      const edge = x + (side * width) / 2
      for (let j = 0; j <= steps; j += 2) {
        const z = foot - j * depth,
          y = j * h
        box(p, violet, edge, y + 10, z, 3, 24, 3)
        if (j % 8 === 0) {
          box(p, plum, edge, y + 11, z, 5, 24, 5)
          box(p, gold, edge, y + 21, z, 6, 2, 6)
          ball(p, ice, edge, y + 26, z, 3.7, 5, 3.7)
        }
      }
      rod(p, gold, [edge, 21, foot], [edge, rise + 21, top], 1.6)
    }
    windowBay(p, 120 * s, rise + 11, back + 2)
    windowBay(p, (half - 2) * s, 112, -77, (-s * Math.PI) / 2)
  }
  for (const [a, b] of [
    [-half, -center - width / 2],
    [-center + width / 2, center - width / 2],
    [center + width / 2, half],
  ]) {
    for (let x = a; x <= b; x += 10) box(p, plum, x, rise + 10, top, 2, 20, 2)
    rod(p, gold, [a, rise + 20, top], [b, rise + 20, top], 1.6)
  }
}
function plaque(p, label, y) {
  const map = paint(
    (c, w, h) => {
      c.fillStyle = '#261e3a'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ffe8aa'
      c.font = 'bold 70px sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(label, w / 2, h / 2, w - 30)
    },
    288,
    100,
  )
  box(p, gold, 0, y, 8, 48, 17, 3, 1)
  mesh(p, new T.PlaneGeometry(46, 15.5), new T.MeshBasicMaterial({ map }), 0, y, 9.6)
}

export function grandHall(p) {
  castleShell(p, 'hall', 0x39334a, 0x221d34)
  gallery(p)
  for (const { x, z, y = 0, yaw, room, label } of passages) {
    const portal = group(p, x, y, z, yaw)
    arch(portal, violet, 0, 0, 0, 62, 110, 3)
    arch(portal, 0x918cb4, 0, 0, 3, 50, 100, 2)
    arch(portal, 0x100e20, 0, 0, 5, 40, 88, 2)
    plaque(portal, label, 96)
    for (const part of portal.children) part.userData.passage = room
  }
  for (const s of sides) {
    box(p, 0x58496f, 88 * s, 0.1, -4, 3, 0.2, 310)
    // Scalloped folds framing the throne.
    for (let j = 0; j < 6; j++) {
      const points = []
      for (let i = 0; i <= 20; i++) {
        const t = i / 20
        points.push([s * (4 + 93 * t), 131 - (28 + 6 * j) * Math.sin(t * Math.PI) - j * 1.9, -216 + j * 1.8])
      }
      curve(p, j % 2 ? 0x443e60 : 0x514972, points, 5.3, 24)
    }
  }
}

export function bedroom(p) {
  castleShell(p, 'bedroom', 0x433949, 0x2d2944)
  const { back, half } = castleRooms.bedroom
  windowBay(p, -half + 2, 17, 42, Math.PI / 2)
  // Rosy quilt, scalloped violet bed skirt and the two-tone folded blanket.
  const bed = group(p, -48, 0, -59)
  shade(bed, 0, 0, 0, 105, 74)
  box(bed, dusk, 0, 9, 0, 129, 17, 94, 3)
  box(bed, 0x796190, 0, 16, 0, 136, 20, 98, 6)
  box(bed, 0xca80a6, 0, 28, 0, 137, 27, 101, 9)
  for (let j = -5; j <= 5; j++) {
    const x = j * 11.7
    ball(bed, 0x82649e, x, 10, 48, 8, 5, 3)
    ball(bed, 0xc581a6, x, 21 + 2 * Math.sin(j * 1.8), 48, 9, 9, 3)
  }
  for (const z of [-21, 21]) box(bed, 0xf7ca64, 43, 43, z, 34, 9, 37, 4)
  box(bed, 0xaabc50, 35, 47, 0, 26, 5, 70, 2.4).rotation.y = -0.09
  box(bed, 0x761951, 19, 49, 0, 18, 7, 87, 3).rotation.y = 0.08
  const rug = group(p, -28, 0.2, -19)
  box(rug, 0x886f9e, 0, 0, 0, 206, 0.35, 164)
  for (let i = -2; i <= 2; i++) ball(rug, 0xc5a5c3, i * 40, 0.2, 63, 17, 0.14, 12, 24)
  // Two wall shelves from the bedside shot.
  for (const y of [71, 111]) {
    box(p, dusk, -46, y, back + 9, 108, 2, 15)
    for (const s of sides) ball(p, silver, -46 + 54 * s, y + 2, back + 16, 3.2)
  }
  for (let i = 0; i < 12; i++) {
    const h = 21 + (i % 3)
    box(p, [0x855174, 0x4f4560, 0x766989][i % 3], -83 + 7 * i, 112 + h / 2, back + 10, 6, h, 11).rotation.z =
      i === 11 ? -0.16 : 0
  }
  for (let i = 0; i < 5; i++) box(p, 0xd6e1fa, -62 + 12 * i, 77, back + 10, 7, 7 + (i % 2) * 3, 8, 1)
  cyl(p, 0x9783b6, -84, 77, back + 9, 2, 3, 11)
  for (let i = -1; i <= 1; i++) {
    rod(p, 0x85a467, [-84, 82, back + 9], [-84 + 4 * i, 93 - i * i * 2, back + 9], 0.5)
    ball(p, 0xfff3c8, -84 + 4 * i, 93 - i * i * 2, back + 9, 2.8)
  }
  box(p, 0x281d37, 109, 54, -121, 63, 108, 36, 2)
  for (const s of sides) {
    box(p, 0x3c2d4a, 109 + 15 * s, 64, -103, 29, 84, 3, 1)
    ball(p, silver, 109 + 6 * s, 62, -100, 1.8)
  }
  box(p, plum, 109, 11, -103, 58, 15, 4)
  ball(p, silver, 109, 11, -100, 2)
}
