import * as T from 'three'
import {
  PI,
  tau,
  V,
  sin,
  cos,
  group,
  ball,
  cyl,
  box,
  rod,
  ring,
  mesh,
  rand,
  pick,
  shade,
  batch,
  paint,
} from './kit.js'
import { village, gateLeaves } from './village.js'
import { dusk, riverAt, bankStep } from './route.js'
import { happy, beauty, lazy, strong, elder, school } from './buildings.js'

// The panorama establishes the school, water tower and field. Individual
// exterior stills have no common scale. These are presentation coordinates.
const buildings = [
  ['大肥羊学校', school, 74, -193, 0, 1, 217, 32, -0.025],
  ['喜羊羊家', happy, -170, -15, 0.53, 1, 182, 34, -0.66],
  ['美羊羊家', beauty, 177, 15, -0.24, 1, 178, 31, -0.27],
  ['懒羊羊家', lazy, -122, -192, 0.22, 1, 170, 31, 0.04],
  ['沸羊羊家', strong, 281, -142, -0.38, 1, 173, 32, 0.02],
  ['慢羊羊家', elder, -298, -125, 0.34, 0.98, 165, 31, -0.12],
]
const sides = [-1, 1]
const white = 0xfffbea,
  bark = 0x805333
export function road(p, w, coords, color = 0xfbd183, y = 0.12) {
  const path = new T.CatmullRomCurve3(coords.map(([x, z]) => new V(x, 0, z)))
  p.userData.paths.push({ width: w, points: path.getPoints(64) })
  const pts = [],
    indices = []
  for (let i = 0; i <= 64; i++) {
    const pos = path.getPoint(i / 64),
      v = path.getTangent(i / 64)
    for (const d of [-1, 1]) pts.push(pos.x + (d * v.z * w) / 2, 0, pos.z - (d * v.x * w) / 2)
    const k = i * 2
    if (i) indices.push(k - 2, k, k + 1, k - 2, k + 1, k - 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(p, geo, color, 0, y, 0).castShadow = false
}
function tree(p, x, z, h, pine) {
  p.userData.trunks.push([x, z, ((pine ? 13 : 4) * h) / 50])
  const g = group(p, x, 0, z, rand() * PI, h / 50)
  cyl(g, bark, 0, 11, 0, 2, 3, 22, 7)
  if (pine) {
    for (let j = 0; j < 3; j++)
      cyl(g, [0x216c4e, 0x308b55, 0x46a95b][j], 0, 20 + j * 11, 0, 0.15, 15 - j * 2, 27, 9)
  } else {
    const c = pick([0x51af42, 0x70b937, 0x309e59, 0x89c436])
    ball(g, c, 0, 35, 0, 16, 21, 16)
    for (let i = 0; i < 4; i++) ball(g, c, 11 * sin((i * PI) / 2), 24 + i, 11 * cos((i * PI) / 2), 11, 13, 11)
  }
}
function fence(p, x, z, count, angle = 0) {
  p.userData.fences.push([x, z, (count - 1) * 8, angle])
  const g = group(p, x, 0, z, angle)
  for (let i = 0; i < count; i++) {
    box(g, white, i * 8, 5, 0, 3, 10, 2)
    cyl(g, white, i * 8, 11, 0, 0.05, 2.1, 2, 4)
  }
  for (const y of [3, 7]) box(g, white, (count - 1) * 4, y, -1, (count - 1) * 8, 1.5, 1)
}
function field(p) {
  const g = group(p, 0, 0, 8, 0, 1, '足球场')
  for (let j = 0; j < 8; j++) box(g, j % 2 ? 0x78b83c : 0x81bf43, 0, 0.12, -70 + j * 20, 104, 0.16, 20)
  for (const d of [-1, 1]) {
    box(g, white, 50 * d, 0.26, 0, 1, 0.13, 156)
    box(g, white, 0, 0.26, 77 * d, 100, 0.13, 1)
    box(g, white, 0, 0.26, 54 * d, 60, 0.13, 1)
    for (const s of [-1, 1]) {
      box(g, white, 30 * s, 0.26, 65 * d, 1, 0.13, 23)
      rod(g, white, [16 * s, 0, 77 * d], [16 * s, 15, 77 * d], 0.86)
      rod(g, white, [16 * s, 0, 86 * d], [16 * s, 15, 77 * d], 0.64)
    }
    rod(g, white, [-16, 15, 77 * d], [16, 15, 77 * d], 0.86)
    for (let i = -7; i <= 7; i++) rod(g, white, [2 * i, 0, 86 * d], [2 * i, 15, 77 * d], 0.16)
    for (let i = 0; i < 7; i++)
      rod(g, white, [-16, i * 2, (86 - i * 1.2) * d], [16, i * 2, (86 - i * 1.2) * d], 0.16)
  }
  ring(g, white, 0, 0.26, 0, 14, 0.56)
  box(g, white, 0, 0.26, 0, 100, 0.13, 1)
}
function tower(g) {
  for (const d of [-1, 1]) for (const s of [-1, 1]) box(g, 0xb2aba4, 20 * d, 30, 20 * s, 7, 60, 7)
  cyl(g, 0xbaafa0, 0, 77, 0, 40, 36, 44)
  cyl(g, 0x7b90ab, 0, 101, 0, 42, 43, 4)
  ball(g, 0x9dacc4, 0, 101, 0, 42, 17, 42, 32)
}
function terrain(p) {
  const texture = paint(
    (ctx, w, h) => {
      ctx.fillStyle = '#94cf4b'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 3800; i++) {
        ctx.fillStyle = pick(['#b2e35477', '#92c43f60', '#74bc4055'])
        ctx.beginPath()
        ctx.ellipse(rand() * w, rand() * h, rand() * 23, rand() * 9, 0, 0, tau)
        ctx.fill()
      }
    },
    1024,
    1024,
  )
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.repeat.set(8, 8)
  // Terminate each grass sheet at the same sampled lip as the cliff mesh.
  const surface = new T.MeshStandardMaterial({ map: texture, vertexColors: true })
  for (const north of [true, false]) {
    const ground = new T.PlaneGeometry(4000, 1, 4000 / bankStep, north ? 12 : 32)
    const { position, uv } = ground.attributes
    const colors = [],
      night = new T.Color(0x655583)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i),
        { near, far } = riverAt(x)
      const z = T.MathUtils.lerp(north ? -2000 : far, north ? near : 2000, 1 - uv.getY(i))
      position.setY(i, -z)
      uv.setY(i, 0.5 - z / 4000)
      colors.push(...new T.Color(0xffffff).lerp(night, dusk(z)).toArray())
    }
    ground.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const base = mesh(p, ground, surface, 0, 0, 0)
    base.rotation.x = -PI / 2
    base.castShadow = false
  }
  for (let i = 0; i < 38; i++) {
    const a = (tau * i) / 38,
      r = 720 + rand() * 300
    ball(
      p,
      pick([0x7ebd38, 0x8fc449, 0x6fb83d]),
      sin(a) > 0 ? Math.sign(cos(a)) * Math.max(1240, Math.abs(r * cos(a))) : r * cos(a),
      -42,
      r * sin(a),
      300,
      110 + rand() * 190,
      254,
      32,
    ).castShadow = false
  }
  for (let i = 0; i < 180; i++) {
    const a = (tau * i) / 180,
      r = 420 + rand() * 164
    if (sin(a) > 0 && (Math.abs(r * cos(a)) < 180 || r * sin(a) * 0.86 > 274)) continue
    tree(p, r * cos(a), r * sin(a) * 0.86, 42 + rand() * 52, i % 3 === 1)
  }
  for (let i = 0; i < 360; i++) {
    const x = rand() * 840 - 420,
      z = rand() * 730 - 340
    if (Math.abs(x) < 87 && z < 290) continue
    const shift = Math.abs(x) < 38 ? 55 : 0
    const c = pick([white, 0xffe886, 0xff967d])
    for (let j = 0; j < 5; j++) {
      const xx = x + shift + rand() * 11,
        zz = z + rand() * 7
      ball(p, 0x70ac32, xx, 0.45, zz, 1.65, 1.4, 1.65, 6)
      if (j < 3) ball(p, c, xx, 2, zz, 0.92, 0.78, 0.92, 6)
    }
  }
}
function streets(p) {
  road(p, 32, [
    [0, 240],
    [0, 212],
    [21, 139],
    [74, 80],
    [73, -113],
  ])
  road(p, 23, [
    [13, 147],
    [-64, 102],
    [-81, 41],
    [-79, -66],
    [-42, -102],
    [72, -72],
    [211, -69],
    [371, -21],
  ])
  road(p, 21, [
    [-79, 51],
    [-191, 80],
    [-260, 55],
    [-312, -3],
    [-399, -14],
  ])
  road(p, 21, [
    [47, 111],
    [183, 97],
    [256, 63],
    [342, 67],
    [440, 129],
  ])
  road(p, 15, [
    [-259, -89],
    [-243, -38],
    [-281, 39],
  ])
  road(p, 15, [
    [-153, -164],
    [-139, -115],
    [-73, -82],
  ])
  road(p, 15, [
    [245, -118],
    [225, -81],
    [208, -67],
  ])
  road(p, 14, [
    [161, 38],
    [157, 69],
    [158, 103],
  ])
  road(p, 15, [
    [-147, 31],
    [-135, 57],
    [-155, 76],
  ])
  for (const [x, z, n, a] of [
    [-210, 52, 6, 0],
    [-219, 44, 12, 1.08],
    [106, 68, 5, 0],
    [180, 70, 9, 0.15],
    [246, 60, 10, 1.2],
    [-164, -128, 4, 0],
    [113, -102, 7, 0],
    [-16, -102, 7, 0],
    [-341, -61, 9, 0],
    [204, -95, 5, 0],
    [-82, 120, 7, -0.45],
    [-61, -54, 15, -1.57],
  ])
    fence(p, x, z, n, a)
  for (const [x, z, h] of [
    [-211, -70, 34],
    [-230, 34, 48],
    [-315, 10, 46],
    [-310, 51, 66],
    [-97, -23, 41],
    [-106, 33, 36],
    [97, 34, 26],
    [242, 40, 31],
    [299, 17, 58],
    [124, -46, 27],
    [202, -158, 64],
    [193, -108, 40],
    [-44, -180, 34],
    [-42, -145, 22],
    [-202, -185, 57],
    [-362, -89, 76],
    [280, 97, 55],
    [-264, 102, 48],
    [-312, 141, 77],
    [357, -92, 64],
    [344, -65, 45],
  ])
    tree(p, x, z, h, false)
  for (let i = 0; i < 36; i++) tree(p, rand() * 710 - 355, -277 - rand() * 80, 65 + rand() * 53, i % 2)
  for (const d of sides)
    for (let i = 0; i < 18; i++)
      tree(p, d * (335 + rand() * 65), -230 + rand() * 490, 40 + rand() * 58, i % 3 === 1)
  for (const [x, z] of [
    [-205, 41],
    [-106, 12],
    [117, 55],
    [239, 45],
    [-216, -110],
    [-185, -148],
    [-287, -70],
    [-329, -64],
    [12, -121],
    [131, -122],
    [320, -97],
    [203, -112],
    [-82, 126],
    [95, 120],
  ]) {
    for (let i = 0; i < 14; i++)
      ball(
        p,
        pick([0x499c3a, 0x78b72c, 0x89bf30]),
        x + rand() * 31 - 15,
        3,
        z + rand() * 12,
        6,
        5 + rand() * 5,
        6,
      )
    for (let i = 0; i < 18; i++)
      ball(p, pick([white, 0xff739a, 0xffcf35]), x + rand() * 34 - 17, 8, z + 9 + rand() * 5, 1.45)
  }
}

export function town(scene) {
  const model = group(scene, 0, 0, 0, 0, 1, '羊村')
  const park = group(model, 0, 0, 0, 0, 1, '青青草原')
  park.userData = { paths: [], trunks: [], fences: [] }
  terrain(park)
  streets(park)
  field(park)
  batch(park)
  const places = []
  function add(name, root, width, height, angle, pitch = 0.32, z = 0) {
    batch(root)
    places.push({ name, root, width, height, angle, pitch, z })
  }
  const entrance = village(model)
  entrance.scale.setScalar(0.23)
  entrance.position.z = 235
  add('羊村大门', entrance, 194, 36, -0.1, 0.14)
  const openGate = gateLeaves(entrance)
  for (const [name, build, x, z, yaw, scale, width, y, angle] of buildings) {
    const root = group(model, x, 0, z, yaw, scale, name)
    build(root)
    add(name, root, width, y, yaw + angle, build === school ? 0.145 : 0.26, build === school ? 56 : 0)
  }
  places.push({
    name: '足球场',
    root: park,
    width: 242,
    height: 0,
    angle: -0.16,
    pitch: 0.85,
    z: 18,
    area: true,
  })
  const water = group(model, -275, 0, -253, 0, 1, '水塔')
  tower(water)
  add(water.name, water, 188, 57, 0.08, 0.38)
  return { model, places, openGate, landscape: park.userData }
}
