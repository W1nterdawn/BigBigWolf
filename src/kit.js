import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export const PI = Math.PI,
  tau = 2 * PI,
  V = T.Vector3,
  sin = Math.sin,
  cos = Math.cos
let seed = 20050803
export const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
export function pick(list) {
  return list[Math.floor(rand() * list.length)]
}
export function group(parent, x = 0, y = 0, z = 0, angle = 0, scale = 1, name = '') {
  const o = new T.Group()
  o.position.set(x, y, z)
  o.rotation.y = angle
  o.scale.setScalar(scale)
  o.name = name
  parent.add(o)
  return o
}
const materials = new Map(),
  shapes = new Map()
export function mat(color) {
  if (color.isMaterial) return color
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.84 }))
  return materials.get(color)
}
function cached(key, create) {
  if (!shapes.has(key)) shapes.set(key, create())
  return shapes.get(key)
}
export function mesh(p, geo, c, x, y, z) {
  const m = new T.Mesh(geo, mat(c))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  p.add(m)
  return m
}
export function ball(p, c, x, y, z, w, h = w, d = w, n = 12) {
  const m = mesh(
    p,
    cached('s' + n, () => new T.SphereGeometry(1, n, Math.ceil(n * 0.69))),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
export function box(p, c, x, y, z, w, h, d, r = 0) {
  const geo = r
    ? cached([w, h, d, r].join(','), () => new RoundedBoxGeometry(w, h, d, 2, r))
    : cached('b', () => new T.BoxGeometry())
  const m = mesh(p, geo, c, x, y, z)
  if (!r) m.scale.set(w, h, d)
  return m
}
export function cyl(p, c, x, y, z, rt, rb, h, n = 24) {
  const m = mesh(
    p,
    cached('c' + [rt / rb, n], () => new T.CylinderGeometry(rt / rb, 1, 1, n)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(rb, h, rb)
  return m
}
export function ring(p, c, x, y, z, r, t, flat = true, n = 32) {
  const m = mesh(
    p,
    cached('r' + [r, t, n], () => new T.TorusGeometry(r, t, 8, n)),
    c,
    x,
    y,
    z,
  )
  if (flat) m.rotation.x = PI / 2
  return m
}
export function rod(p, c, a, b, r, rt = r, n = 8) {
  const v = new V(...b).sub(new V(...a)),
    center = new V(...a).addScaledVector(v, 0.5)
  const m = cyl(p, c, ...center.toArray(), rt, r, v.length(), n)
  m.quaternion.setFromUnitVectors(new V(0, 1, 0), v.normalize())
  return m
}
export function curve(p, c, pts, r, n = 16) {
  return mesh(
    p,
    new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((v) => new V(...v))), n, r, 7, false),
    c,
    0,
    0,
    0,
  )
}
export function face(p, c, x, y, z, points, depth = 0.05, bevel = 0.02) {
  const shape = new T.Shape(points.map((v) => new T.Vector2(...v)))
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  })
  return mesh(p, geo, c, x, y, z)
}
export function arch(p, c, x, y, z, w, h, d) {
  const pts = [
    [-w / 2, 0],
    [w / 2, 0],
  ]
  for (let i = 0; i <= 16; i++)
    pts.push([(w / 2) * cos((i * PI) / 16), h - w / 2 + (w / 2) * sin((i * PI) / 16)])
  return face(p, c, x, y, z, pts, d, 0.018)
}
export function paint(draw, w = 512, h = 256) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
const fade = paint(
  (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.55, '#ffffff85')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, h)
  },
  128,
  128,
)
const shadeMat = new T.MeshBasicMaterial({
  map: fade,
  color: 0x312238,
  transparent: true,
  opacity: 0.32,
  depthWrite: false,
})
export function shade(p, x, y, z, w, d = w) {
  const m = mesh(
    p,
    cached('plane', () => new T.PlaneGeometry(2, 2)),
    shadeMat,
    x,
    y + 0.012,
    z,
  )
  m.rotation.x = -PI / 2
  m.scale.set(w, d, 1)
  m.castShadow = m.receiveShadow = false
  return m
}
// Keep named landmarks separate while batching repeated details for the GPU.
export function batch(root) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map()
  root.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh || m.material.transparent) return
    const key = [m.geometry.uuid, m.material.uuid, m.castShadow, m.receiveShadow].join()
    if (!sets.has(key)) sets.set(key, [])
    sets.get(key).push(m)
  })
  for (const list of sets.values()) {
    if (list.length < 3) continue
    const first = list[0],
      m = new T.InstancedMesh(first.geometry, first.material, list.length)
    m.castShadow = first.castShadow
    m.receiveShadow = first.receiveShadow
    list.forEach((o, i) => {
      m.setMatrixAt(i, new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
      o.removeFromParent()
    })
    root.add(m)
  }
}
