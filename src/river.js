import * as T from 'three'
import { ball, box, cyl, mesh, group, rand, pick, rod, PI, batch, paint } from './kit.js'
import { bridges, bankStep, riverAt, deckHeight, falls } from './route.js'
import { palm } from './village.js'

const waterY = -19
const sides = [-1, 1]
const slate = [0x52747c, 0x526873, 0x789195, 0x435761]
const basalt = new T.DodecahedronGeometry(1)
const foam = new T.MeshBasicMaterial({ color: 0xd6fbff })
function rock(p, x, y, z, w, h, d) {
  const stone = mesh(p, basalt, pick(slate), x, y, z)
  stone.scale.set(w, h, d)
  stone.rotation.set(rand() * 0.45, rand() * PI, 0.18 - rand() * 0.36)
}
// Split the crest, sandstone, and wet edge into contiguous faceted bands.
function banks(p) {
  const positions = [],
    colors = []
  const add = (v, c) => {
    positions.push(...v)
    colors.push(...c.toArray())
  }
  for (const side of sides) {
    let prev
    for (let x = -2000; x <= 2000; x += bankStep) {
      const { near, far } = riverAt(x)
      const z = side === 1 ? near : far
      const row = [
        [x, 0, z],
        [x, -1.9 - rand(), z + side],
        [x, -5, z],
        [x, -16, z + side * (1 + rand() * 3)],
        [x, -21, z + 5 * side],
      ]
      if (prev) {
        const ochre = pick([0xe9b764, 0xf1c775, 0xe0a457])
        for (let j = 0; j < 4; j++) {
          const col = new T.Color([0x80b934, 0xd59248, ochre, 0xab804c][j])
          for (const v of [prev[j], row[j], row[j + 1]]) add(v, col)
          col.multiplyScalar(0.85)
          for (const v of [prev[j], row[j + 1], prev[j + 1]]) add(v, col)
        }
      }
      prev = row
      if (Math.abs(x) > 780 || bridges.some((b) => Math.abs(b.x - x) <= b.half + 9)) continue
      // Grassy tufts on the lip and reeds among the wet stones.
      for (let i = 0; i < 4; i++) {
        const xx = x + rand() * 18 - 9
        const edge = side === 1 ? riverAt(xx).near : riverAt(xx).far
        const grass = pick([0x82b52c, 0x508933, 0x6b9d2c])
        for (let k = -1; k < 2; k++) {
          const h = 1.7 + rand() * 2.6
          cyl(p, grass, xx + k, 0.31 * h, edge - 2 * side, 0.025, 0.77, h, 4).rotation.z = k * 0.45
        }
      }
      if (rand() < 0.39 || Math.abs(x) > 470) {
        const xx = x + rand() * 8,
          zz = z + 11 * side
        for (let k = 0; k < 3; k++)
          rock(p, xx - 6 + 6 * k, waterY, zz + rand() * 5, 5 + rand() * 7, 3 + rand() * 10, 6 + rand() * 5)
        ball(p, foam, xx, waterY + 0.08, zz + 4 * side, 17, 0.1, 8, 10)
        for (let k = -4; k < 5; k++) {
          const h = 6 + rand() * 7
          const start = [xx + k * 0.65, waterY, zz + side * 8]
          const tip = [xx + k * 1.7, waterY + h, zz + side * (8 + Math.sin(k) * 2)]
          rod(p, 0x307042, start, tip, 0.65, 0.05, 5)
          if (k % 3 === 0) rod(p, 0x8b4926, tip, [tip[0] + k * 0.14, tip[1] + 2.35, tip[2]], 0.45, 0.39, 6)
        }
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.computeVertexNormals()
  mesh(p, g, new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }), 0, 0, 0)
}
function bridge(p, b) {
  const { x, half, near, far } = b
  const g = group(p, x, 0, near, 0, 1, '木板吊桥')
  const length = far - near,
    n = Math.ceil(length / 4)
  const deck = (t) => deckHeight(x, near + length * t)
  const rope = (t) => deck(t) + 8 + 5 * (2 * t - 1) ** 2
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n,
      z = t * length,
      h = deck(t)
    const plank = box(
      g,
      pick([0xc38754, 0xd89956, 0xe1a562, 0xc58649]),
      0,
      h - 0.55,
      z,
      2 * half + 2 + rand(),
      1.25,
      length / n - 0.11,
    )
    plank.rotation.x = -Math.atan(((deck((i + 1) / n) - deck(i / n)) * n) / length)
    for (const d of sides) {
      cyl(g, 0x583a2f, d * (half - 1.8), h + 0.13, z, 0.26, 0.32, 0.12, 7)
      if (i % 3 === 0)
        box(g, 0x9f6746, d * half * 0.4, h + 0.1, z, half * 0.5, 0.045, 0.12).rotation.x = plank.rotation.x
    }
  }
  for (const d of sides) {
    const xx = d * half
    const point = (t, h) => [xx, h, t * length]
    for (const t of [0, 1]) {
      const z = t * length
      cyl(g, 0x7a4532, xx, 4, z, 1.46, 1.92, 24, 9)
      cyl(g, 0xf1c480, xx, 16.12, z, 1.47, 1.47, 0.26, 9)
      for (const y of [3, 12, 13, 14]) cyl(g, 0xe2b063, xx, y, z, 1.87, 1.87, 0.85, 10)
      rod(g, 0x694235, [xx, -9, z + 3 * (1 - 2 * t)], [xx, -1, z + 16 * (1 - 2 * t)], 1.35)
    }
    for (let i = 1; i <= 16; i++) {
      const t = i / 16,
        a = (i - 1) / 16
      rod(g, 0x75452a, point(a, rope(a)), point(t, rope(t)), 0.57)
      rod(g, 0x593627, point(a, deck(a) - 1), point(t, deck(t) - 1), 0.81)
      if (i % 2 === 1) {
        rod(g, 0x945b38, point(t, deck(t) - 1), point(t, rope(t)), 0.33)
        ball(g, 0xc69357, xx, rope(t), length * t, 0.78, 0.78, 0.98, 7)
      }
      if (i % 4 === 2)
        for (let j = 0; j < 3; j++)
          rod(
            g,
            0x233d32,
            [xx, deck(t) - 0.86, t * length + 1.5 * j],
            [xx, deck(t) - 5 - rand() * 7, t * length + j * 1.8],
            0.92,
            0.01,
            4,
          )
    }
  }
}

function waterfall(p, landscape) {
  const { x, z } = falls
  const g = group(p, x, 0, z, 0, 1, '林间瀑布')
  for (let i = -3; i <= 3; i++) {
    const h = 48 + rand() * 16 - 6 * Math.abs(i)
    const dx = i * 13
    landscape.trunks.push([x + dx, z - 16, 18])
    rock(g, dx, h * 0.28, -16, 24, h * 0.86, 24)
    rock(g, dx, h * 0.81, -9, 20, 11, 17)
    for (let j = 0; j < 3; j++)
      ball(g, pick([0x2a7451, 0x4c8a38, 0x67a938]), dx + j * 5, h * 0.9, -9, 12, 10, 12, 8)
    if (Math.abs(i) < 2) continue
    for (let j = 0; j < 4; j++) rock(g, dx + rand() * 15 - 7, -8 + j * 7, rand() * 13 + 6, 14, 14, 14)
  }
  const curtain = paint(
    (ctx, w, h) => {
      ctx.fillStyle = '#6edbff'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 125; i++) {
        ctx.fillStyle = pick(['#ecffff99', '#409be75c', '#e6fbffd4'])
        ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 14, 18 + rand() * 154)
      }
    },
    512,
    1024,
  )
  curtain.wrapT = T.RepeatWrapping
  const flow = new T.MeshBasicMaterial({ map: curtain, side: T.DoubleSide })
  const gWater = new T.PlaneGeometry(34, 1, 10, 24)
  const { position, uv } = gWater.attributes
  for (let i = 0; i < position.count; i++) {
    const t = 1 - uv.getY(i)
    position.setY(i, 33 - 54 * t * t)
    position.setZ(i, 1 + 25 * t + Math.cos(position.getX(i) * 0.59))
  }
  mesh(g, gWater, flow, 0, 0, 0).castShadow = false
  for (let i = 0; i < 45; i++)
    ball(
      g,
      foam,
      rand() * 39 - 19,
      waterY + rand() * 3,
      23 + rand() * 11,
      3 + rand() * 4,
      2 + rand() * 3,
      5,
      8,
    )
  for (let i = 0; i < 4; i++) ball(g, foam, 0, waterY + 0.09, 31 + i * 4, 28 - i * 3, 0.13, 6, 10)
  return curtain
}

export function river(scene, landscape) {
  const p = group(scene, 0, 0, 0, 0, 1, '河谷')
  const current = paint(
    (ctx, w, h) => {
      ctx.fillStyle = '#259ed7'
      ctx.fillRect(0, 0, w, h)
      ctx.lineCap = 'round'
      for (let i = 0; i < 190; i++) {
        ctx.strokeStyle = pick(['#85e7ff93', '#087bc04d', '#52d6e98a', '#f2ffffc9'])
        ctx.lineWidth = 1 + rand() ** 3 * 9
        ctx.beginPath()
        const x = rand() * w,
          y = rand() * h,
          l = 7 + rand() ** 3 * 105
        for (let k = 0; k <= 8; k++) ctx.lineTo(x + (l * k) / 8, y + Math.cos(k * 0.9) * l * 0.02)
        ctx.stroke()
      }
    },
    1024,
    512,
  )
  current.wrapS = current.wrapT = T.RepeatWrapping
  current.repeat.set(16, 2)
  const water = mesh(
    p,
    new T.PlaneGeometry(4000, 250),
    new T.MeshBasicMaterial({ map: current }),
    0,
    waterY,
    580,
  )
  water.rotation.x = -PI / 2
  water.castShadow = false
  // Blue-green shoals hug both shores under the ripples.
  const shoal = new T.MeshBasicMaterial({
    color: 0x69e0de,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  })
  for (const side of sides) {
    const ribbon = new T.PlaneGeometry(1680, 1, 1680 / bankStep, 1)
    const { position } = ribbon.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        { near, far } = riverAt(x)
      const width = position.getY(i) > 0 ? 0 : 14 + 6 * Math.sin(x / 23 + side)
      position.setY(i, -(side === 1 ? near + width : far - width))
    }
    const rim = mesh(p, ribbon, shoal, 0, waterY + 0.04, 0)
    rim.rotation.x = -PI / 2
    rim.castShadow = false
    rim.material.side = T.DoubleSide
  }
  banks(p)
  for (const b of bridges) bridge(p, b)
  for (const [x, z, h, bend] of [
    [54, 679, 75, -88],
    [85, 690, 60, 74],
    [-68, 493, 61, 94],
  ]) {
    palm(p, x, z, h, bend)
    landscape.trunks.push([x, z, 4])
  }
  const curtain = waterfall(p, landscape)
  batch(p)
  return (time) => {
    current.offset.x = -(time / 26000) % 1
    curtain.offset.y = (time / 1150) % 1
  }
}
