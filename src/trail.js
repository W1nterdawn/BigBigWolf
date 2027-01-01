import * as T from 'three'
import { ball, box, cyl, mesh, group, paint, batch, rand, pick, rod, PI } from './kit.js'
import { road as lane } from './town.js'
import { river } from './river.js'
import { castle } from './castle.js'
import { castleZ, castleScale, dusk, gateZ, pathAt, verge, bridges, riverAt } from './route.js'

const sides = [-1, 1]
const grass = [0x82be37, 0x6cb539, 0x5d9c37]
const leaves = [0x529e38, 0x619f32, 0x398849, 0x7bb934]
const pine = [0x226050, 0x287055, 0x3f815a, 0x1e4f4e]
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
  const center = bridges[1]
  const samples = []
  for (let z = gateZ; z <= castleZ; z += 4) {
    if (z < center.near || z > center.far) samples.push(z)
    else if (samples.at(-1) < center.near) samples.push(center.near, center.far)
  }
  for (const z of samples) {
    const { x, half } = pathAt(z)
    points.push({ x, z })
    const tint = day.clone().lerp(night, dusk(z))
    for (const side of sides) {
      const edge = x + side * (half + rand() * 1.5)
      verts.push(edge, 0.145, z)
      colors.push(...tint.toArray())
      const outside = edge + side * (3 + rand() * 3)
      if (z < 1020 && Math.abs(z - center.near) > 6 && Math.abs(z - center.far) > 6)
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
    if (i && points.at(-2).z >= z - 4) indices.push(i - 2, i, i + 1, i - 2, i + 1, i - 1)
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
  // Crooked boughs lift the canopy over the player in the riverside forest.
  if (z >= 640 && z < 948) {
    rod(g, 0x534238, [0, 16, 0], [2, 37, 0], 2.55, 1.5, 7)
    ball(g, c, 2, 45, 0, 17, 15, 18, 8)
    for (const d of sides) {
      const y = 19 + 3 * d
      rod(g, 0x534238, [0, y, 0], [d * 9, y + 5, 0], 1.6, 1, 6)
      rod(g, 0x534238, [d * 9, y + 5, 0], [d * 13, y + 14, 0], 1, 0.65, 6)
      rod(g, 0x534238, [d * 8, y + 5, 0], [d * 12, y + 11, 6], 0.95, 0.46, 6)
      ball(g, c, d * 13, y + 19, 0, 14, 10 + rand() * 4, 13, 8)
      ball(g, c, 0, 38, d * 12, 14, 11, 12, 8)
      rod(g, bark, [0, 4, 0], [d * 6, 0, 1], 2.65, 0.6, 6)
    }
    return
  }
  ball(g, c, 0, 38, 0, 18, 21, 18, 8)
  for (const side of sides) {
    rod(g, bark, [0, 12, 0], [side * 10, 24, 0], 1.8, 1)
    ball(g, c, side * 13, 28, 0, 12, 13 + rand() * 6, 13, 8)
    ball(g, c, 0, 28, side * 12, 15, 13, 12, 8)
  }
}

// Each side has a crossing and a loop back to the open meadow. Sampled
// centerlines double as exclusion zones when seeding the forest.
function branches(p, landscape) {
  p.userData.paths = landscape.paths
  for (const b of bridges) {
    if (!b.x) continue
    const d = Math.sign(b.x)
    const points = (arr) => arr.map(([x, z]) => [x * d, z])
    lane(
      p,
      20,
      points([
        [0, 342],
        [90, 389],
        [196, 383],
        [317, 421],
        [380, 477],
        [380, b.near],
      ]),
      0xf3ce86,
      0.105,
    )
    lane(
      p,
      20,
      points([
        [380, b.far],
        [380, 701],
        [260, 810],
        [142, 794],
        [0, 910],
      ]),
      0xdfb178,
      0.105,
    )
    lane(
      p,
      13,
      points([
        [375, 450],
        [489, 394],
        [589, 440],
        [605, 486],
      ]),
      0xdec679,
      0.072,
    )
    lane(
      p,
      13,
      points([
        [310, 766],
        [462, 810],
        [557, 754],
        [520, 696],
        [458, 681],
        [380, 700],
      ]),
      0xe7be83,
      0.072,
    )
  }
}
function meadow(p, landscape) {
  const paths = landscape.paths.filter((path) => path.points.some((v) => v.z > 300))
  const clear = (x, z, r) =>
    paths.every((path) =>
      path.points.every(
        (v) => Math.abs(v.z - z) > 35 || (v.x - x) ** 2 + (v.z - z) ** 2 > (path.width / 2 + r + 6) ** 2,
      ),
    )
  for (const d of sides) {
    for (let z = 360; z < 1450; z += 122) {
      const x =
        d * (verge(z) + 238 + rand() * 115 + (z > 875 && z < 1200 ? 230 : 0) + (z > 400 && z < 850 ? 280 : 0))
      ball(p, pick(z < 740 ? grass : greens(z)), x, -32, z, 175, 95 + rand() * 115, 177, 18).castShadow =
        false
    }
    for (let z = 340; z < 1180; z += 17) {
      const x = d * (verge(z) + rand() * 40 + 32)
      const { near, far } = riverAt(x)
      if (z < near - 12 || z > far + 12) tree(p, landscape, x, z, 63 + rand() * 66, rand() < 0.36)
    }
    for (let j = 0; j < 345; j++) {
      const z = 305 + rand() * 806,
        x = d * (32 + rand() * (verge(z) - 32))
      const { near, far } = riverAt(x)
      if (z > near - 17 && z < far + 17) continue
      const grove = z > far && z < 960
      if (!grove && rand() < 0.52) continue
      if (Math.abs(x) > 415 && Math.abs(x) < 590 && z > 468 && z < 716) continue
      if (!clear(x, z, 17) || landscape.trunks.some(([u, v]) => (u - x) ** 2 + (v - z) ** 2 < 32 ** 2))
        continue
      const h = (grove ? 66 : 44) + rand() * 42
      tree(p, landscape, x, z, h, !grove && rand() < 0.34)
      for (let k = 0; k < 5; k++) {
        const a = k * 2.4,
          r = 3 + rand() * (grove ? 5 : 8)
        ball(
          p,
          pick(grove ? [0x257149, 0x318740, 0x4c913d] : greens(z)),
          x + Math.cos(a) * 10,
          2,
          z + Math.sin(a) * 10,
          r,
          r * 0.78,
          r,
          7,
        )
      }
    }
    // Canopy frames the central crossing, with open space at both landings.
    for (const [u, z] of [
      [111, 476],
      [68, 417],
      [120, 708],
      [61, 752],
      [56, 865],
      [59, 944],
      [61, 1037],
      [63, 1105],
    ]) {
      if (clear(u * d, z, 11)) tree(p, landscape, u * d, z, 58 + rand() * 37, z > 900)
    }
    for (let j = 0; j < 116; j++) {
      const z = 321 + rand() * 443
      const { x, half } = pathAt(z)
      const xx = x + d * (half + 6 + rand() ** 2 * 461)
      const { near, far } = riverAt(xx)
      if ((z > near - 18 && z < far + 9) || !clear(xx, z, 4) || Math.abs(xx) > verge(z)) continue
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
      if (z > 512 && z < 674) continue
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
  // On leaving the village +X is to the left, with north at the top of the map.
  for (const d of sides) {
    const x = d * 42,
      z = 391
    const g = group(p, x, 0, z, PI - d * 0.23)
    landscape.trunks.push([x, z, 2.2])
    const map = paint(
      (ctx, w, h) => {
        ctx.fillStyle = '#126569'
        ctx.fillRect(0, 0, w, h)
        ctx.lineWidth = 7
        ctx.strokeStyle = '#fbdb87'
        ctx.strokeRect(9, 9, w - 18, h - 18)
        ctx.fillStyle = '#fffbe6'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = 'bold 123px sans-serif'
        ctx.fillText(d === 1 ? '河湾' : '瀑布', w / 2 + d * 74, h / 2)
        ctx.translate(w / 2 - d * 151, h / 2)
        ctx.scale(-d, 1)
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.lineWidth = 19
        ctx.beginPath()
        ctx.moveTo(-41, 0)
        ctx.lineTo(43, 0)
        ctx.moveTo(3, -41)
        ctx.lineTo(43, 0)
        ctx.lineTo(3, 41)
        ctx.stroke()
      },
      512,
      208,
    )
    cyl(g, 0x85522e, 0, 7, 0, 1.1, 1.5, 14, 8)
    box(g, 0x975632, 0, 15, 0, 22.7, 9.5, 1.8, 0.6)
    mesh(g, new T.PlaneGeometry(22, 8.94), new T.MeshBasicMaterial({ map }), 0, 15, 1)
  }
  const plate = new T.PlaneGeometry(20, 8.75)
  const glow = new T.MeshBasicMaterial({ color: 0xffdc79 })
  for (const [z, side] of [
    [315, 1],
    [466, -1],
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
  branches(p, landscape)
  const flow = river(scene, landscape)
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
  return { end, moon, halos, flow }
}
