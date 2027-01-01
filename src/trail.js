import * as T from 'three'
import { ball, box, cyl, mesh, group, paint, batch, rand, pick, rod, PI } from './kit.js'
import { castle } from './castle.js'
import { castleZ, castleScale, dusk, gateZ, pathAt, verge, smooth } from './route.js'

const sides = [-1, 1]
const grass = [0x82be37, 0x6cb539, 0x5d9c37]
const leaves = [0x529e38, 0x619f32, 0x398849, 0x7bb934]
const pine = [0x193e45, 0x254e49, 0x245955]
const thicket = [0x1b2744, 0x2b3857, 0x202942]
function greens(z) {
  return z < 640 ? leaves : z < 930 ? pine : thicket
}

function road(p, landscape) {
  const verts = [],
    colors = [],
    indices = []
  const day = new T.Color(0xfbd183),
    night = new T.Color(0xb38990)
  const points = []
  for (let z = gateZ; z <= castleZ; z += 4) {
    const { x, half } = pathAt(z)
    points.push({ x, z })
    const tint = day.clone().lerp(night, dusk(z))
    for (const side of sides) {
      const edge = x + side * (half + rand() * 1.5)
      verts.push(edge, 0.145, z)
      colors.push(...tint.toArray())
      const outside = edge + side * (3 + rand() * 3)
      if (z < 1020)
        ball(
          p,
          pick(z < 650 ? grass : greens(z)),
          outside,
          0.33,
          z,
          2 + rand() * 2,
          0.34 + rand() * 0.98,
          3.3,
          7,
        )
      if (rand() < 0.55) {
        const pebble = pick(z > 820 ? [0x735f6e, 0xd29585] : [0xf7c276, 0xe7b165, 0xffe5a8])
        ball(
          p,
          pebble,
          edge - side * (1 + rand() * 9),
          0.15,
          z,
          0.45 + rand() * 1.4,
          0.14,
          0.5 + rand() * 0.6,
          6,
        ).castShadow = false
      }
    }
    const i = 2 * (points.length - 1)
    if (i) indices.push(i - 2, i, i + 1, i - 2, i + 1, i - 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(p, geo, new T.MeshStandardMaterial({ vertexColors: true }), 0, 0, 0).castShadow = false
  landscape.paths.push({ width: 38, points })
}

function tree(p, landscape, x, z, h, evergreen) {
  const palette = greens(z)
  const r = h / 55
  const g = group(p, x, 0, z, rand() * PI, r)
  landscape.trunks.push([x, z, (evergreen ? 10 : 3.6) * r])
  const bark = z < 680 ? 0x734535 : 0x3a2839
  cyl(g, bark, 0, 13, 0, 2, 3, 26, 8)
  if (evergreen) {
    for (let j = 0; j < 3; j++) cyl(g, palette[j], 0, 21 + 11 * j, 0, 0.6, 15 - 2 * j, 28, 10)
    return
  }
  const c = pick(palette)
  ball(g, c, 0, 38, 0, 18, 21, 18)
  for (const side of sides) {
    rod(g, bark, [0, 12, 0], [side * 10, 24, 0], 1.8, 1)
    ball(g, c, side * 13, 28, 0, 12, 13 + rand() * 6, 13)
    ball(g, c, 0, 28, side * 12, 15, 13, 12)
  }
}

function meadow(p, landscape) {
  for (const d of sides) {
    for (let z = 420; z < 1450; z += 90) {
      const x = d * (verge(z) + 185 + rand() * 88)
      ball(p, pick(z < 740 ? grass : greens(z)), x, -24, z, 164, 65 + rand() * 92, 175, 20).castShadow = false
    }
    // A meadow at the gate gives way to two overlapping layers of woodland.
    for (let z = 396; z < 1170; z += 14) {
      const x = d * (verge(z) + rand() * 48 + 16)
      tree(p, landscape, x, z, 58 + rand() * 63, z < 970 && rand() < 0.35)
    }
    for (let z = 436; z < 1140; z += 27 + rand() * 24) {
      const { x, half } = pathAt(z)
      const nearSign = (Math.abs(z - 765) < 61 && d === 1) || (Math.abs(z - 1080) < 77 && d === -1)
      const offset = z < 645 ? 70 + rand() * 110 : 21 + rand() * 26 + (nearSign ? 32 : 0)
      tree(p, landscape, x + d * (half + offset), z, 40 + rand() * 52, z > 670 && rand() < 0.35)
    }
    for (let z = 402; z < 1170; z += 9) {
      const { x, half } = pathAt(z)
      const gap = (1 - smooth(570, 890, z)) * 90
      const size = 8 + rand() * 12
      const pos = x + d * (half + gap + size + 14 + rand() * 10)
      ball(p, pick(greens(z)), pos, 2, z, size, size * (0.74 + rand() * 0.52), size, 10)
      if (z > 645) landscape.trunks.push([pos, z, size * 0.84])
    }
    for (let j = 0; j < 116; j++) {
      const z = 321 + rand() * 443
      const { x, half } = pathAt(z)
      const xx = x + d * (half + 6 + rand() ** 2 * 82)
      const petals = pick([0xfff9de, 0xffec7a, 0xffb2a0, 0xfff9de])
      for (let k = 0; k < 4; k++) {
        const g = group(p, xx + rand() * 9, 0, z + rand() * 10, rand() * PI, 0.6 + rand() * 0.65)
        ball(g, 0x6eac2c, 0, 0.8, 0, 1.8, 1.2, 1.5, 6)
        if (k > 1) continue
        for (let a = 0; a < 5; a++) {
          const t = (a * 2 * PI) / 5
          ball(g, petals, Math.cos(t) * 0.86, 2.4 + Math.sin(t) * 0.45, Math.sin(t) * 0.7, 0.7, 0.55, 0.7, 6)
        }
        ball(g, 0xffab30, 0, 2.74, -0.2, 0.61, 0.57, 0.61, 6)
      }
    }
  }
}

function margins(p) {
  // Short clumps between the flower banks, with exposed stones at the forest edge.
  for (const d of sides) {
    for (let z = 286; z < 1160; z += 5 + rand() * 10) {
      const { x, half } = pathAt(z)
      const xx = x + d * (half + 4 + rand() * 12)
      const color = pick(z < 650 ? grass : greens(z))
      for (let i = -2; i <= 2; i++) {
        const blade = cyl(p, color, xx + i * 0.72, 0.85, z + rand() * 2, 0.04, 0.54, 1.8 + rand() * 2.4, 4)
        blade.rotation.z = -i * 0.27
        blade.castShadow = false
      }
      if (z < 670 || rand() < 0.48) continue
      for (let i = 0; i < 4; i++) {
        const size = 0.75 + rand() * 2.6
        ball(
          p,
          pick([0x635b72, 0x756580, 0x544964]),
          xx + d * (3 + rand() * 3),
          0.1,
          z + i * 1.7,
          size,
          size * 0.72,
          size,
          6,
        )
      }
    }
  }
}

// Each waypost has a separate face for each direction of travel.
function signs(p, landscape) {
  const faces = sides.map((d) => {
    const map = paint(
      (ctx, w, h) => {
        ctx.fillStyle = d === 1 ? '#155741' : '#46376b'
        ctx.fillRect(0, 0, w, h)
        ctx.strokeStyle = '#ffe6a8'
        ctx.lineWidth = 7
        ctx.strokeRect(10, 10, w - 20, h - 20)
        ctx.fillStyle = '#fff5ce'
        ctx.font = 'bold 132px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(d === 1 ? '羊村' : '狼堡', 198, 115)
        ctx.lineWidth = 22
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(406, 166)
        ctx.lineTo(406, 58)
        ctx.moveTo(365, 99)
        ctx.lineTo(406, 58)
        ctx.lineTo(447, 99)
        ctx.stroke()
      },
      512,
      224,
    )
    return new T.MeshBasicMaterial({ map })
  })
  const plate = new T.PlaneGeometry(20, 8.75)
  const glow = new T.MeshBasicMaterial({ color: 0xffdc79 })
  for (const [z, side] of [
    [315, 1],
    [552, -1],
    [798, 1],
    [1080, -1],
  ]) {
    const { x, half } = pathAt(z)
    const xx = x + side * (half + 15)
    const g = group(p, xx, 0, z)
    landscape.trunks.push([xx, z, 2.3])
    cyl(g, 0x85522e, 0, 5.5, 0, 1.18, 1.55, 11, 9)
    box(g, 0x975632, 0, 15, 0, 21.5, 10, 1.9, 0.65)
    for (let j = 0; j < 2; j++) {
      mesh(g, plate, faces[j], 0, 15, sides[j]).rotation.y = j ? 0 : PI
    }
    cyl(g, 0x563838, 0, 21, 0, 1.8, 2, 1.5, 8)
    ball(g, glow, 0, 22.7, 0, 1.55, 1.8, 1.55)
    cyl(g, 0x563838, 0, 24.4, 0, 0.2, 2, 1.55, 8)
    for (let i = 0; i < 11; i++)
      ball(g, pick(greens(z)), rand() * 11 - 5, 1.1, rand() * 4 - 2, 2, 1 + rand() * 3, 2, 7)
  }
}

export function trail(scene, landscape) {
  const p = group(scene, 0, 0, 0, 0, 1, '青青草原 · 村外小路')
  road(p, landscape)
  meadow(p, landscape)
  signs(p, landscape)
  batch(p)
  const end = group(scene, 0, 0, castleZ, PI, castleScale, '狼堡林地')
  const model = castle(end)
  // Point-light attenuation is measured in world units.
  const halos = []
  model.traverse((o) => {
    if (o.isSprite) {
      o.material = o.material.clone()
      halos.push(o)
    }
    if (o.isPointLight) {
      o.intensity *= castleScale ** 2
      o.distance *= castleScale
    }
  })
  const moon = ball(end, new T.MeshBasicMaterial({ color: 0xfff2c7 }), -142, 543, -595, 220, 220, 42, 56)
  moon.castShadow = false
  const vergePlants = group(p)
  margins(vergePlants)
  batch(vergePlants)
  return { end, moon, halos }
}
