import { figures } from './figures.js'
import * as T from 'three'
import { paint, ball, group, batch, rand, mesh } from './kit.js'
import { village } from './village.js'
import { castle } from './castle.js'

function sky(night) {
  const texture = paint(
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      const palette = night
        ? ['#091435', '#28366a', '#7977a9', '#cfb2ce']
        : ['#62beef', '#a3dfff', '#e1f9fc', '#fff9df']
      palette.forEach((c, i) => g.addColorStop(i * 0.25, c))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
      if (night) {
        for (let i = 0; i < 330; i++) {
          ctx.fillStyle = 'rgba(215,234,255,' + (0.25 + rand() * 0.7) + ')'
          ctx.beginPath()
          ctx.arc(rand() * w, rand() * h * 0.68, rand() * 2.6, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    },
    1536,
    1536,
  )
  return texture
}
function ground(p, night) {
  const c = night ? 0x554764 : 0x80bf46
  const floor = mesh(p, new T.PlaneGeometry(5800, 3800, 50, 40), c, 0, -0.6, 740)
  floor.rotation.x = -Math.PI / 2
  floor.castShadow = false
  const verts = [],
    indices = [],
    n = 84
  for (let j = 0; j <= n; j++) {
    const z = j * 30 - 940
    const x = night ? Math.sin(z / 93) * Math.min(35, Math.abs(z) / 5) : Math.sin(z / 200) * 23
    const w = night ? 40 + Math.abs(z) * 0.19 : 66 + Math.max(z, 0) * 0.19
    for (const d of [-1, 1]) verts.push(x + d * (w + rand() * 9), 0, z)
    const i = 2 * j
    if (j) indices.push(i - 2, i, i + 1, i - 2, i + 1, i - 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(p, geo, night ? 0x9e8093 : 0xfac377, 0, 0, 0).castShadow = false
}
export function world(night) {
  const scene = new T.Scene()
  scene.background = sky(night)
  scene.fog = new T.Fog(night ? 0x8b80b3 : 0xc3edff, 1700, night ? 2900 : 2530)
  const p = group(scene, 0, 0, 0, 0, 1, '环境')
  ground(p, night)
  if (night) {
    const moon = new T.MeshBasicMaterial({ color: 0xfff5ce, fog: false })
    ball(p, moon, -76, 558, -595, 245, 245, 50, 80).castShadow = false
  }
  for (const [x, y, z, w] of night
    ? [
        [-490, 548, -715, 147],
        [460, 410, -741, 174],
        [-285, 305, -622, 148],
      ]
    : [
        [-306, 393, -565, 116],
        [190, 337, -561, 106],
        [534, 450, -664, 94],
        [-779, 460, -640, 135],
      ]) {
    for (let i = -2; i <= 2; i++) {
      const r = w * [0.17, 0.32, 0.43, 0.26, 0.13][i + 2]
      ball(
        p,
        night ? 0x737097 : 0xfffef8,
        x + i * w * 0.375,
        y + r * 0.62,
        z,
        w * 0.38,
        r,
        55,
        24,
      ).castShadow = false
    }
  }
  if (!night) {
    // Low clusters model the two grass verges visible in the gate still.
    for (let i = 0; i < 300; i++) {
      const z = rand() * 645 + 10,
        x = (i % 2 ? 1 : -1) * (112 + rand() * 550 + z * 0.22)
      for (const dx of [-1, 0, 1]) {
        const blade = ball(
          p,
          i % 3 === 0 ? 0xa0cb44 : 0x649c32,
          x + dx * 3,
          1,
          z,
          1.9,
          4 + rand() * 6,
          2.1,
          6,
        )
        blade.rotation.z = -dx * 0.6
      }
    }
  }
  const hemi = new T.HemisphereLight(
    night ? 0xdde3ff : 0xfffafa,
    night ? 0x957cb0 : 0xffecd1,
    night ? 1.28 : 1.42,
  )
  scene.add(hemi)
  const light = new T.DirectionalLight(night ? 0xcecbff : 0xffefcf, night ? 1.65 : 2.16)
  light.position.set(-525, 910, 500)
  light.target.position.set(0, 190, 0)
  scene.add(light, light.target)
  light.castShadow = true
  Object.assign(light.shadow.camera, { left: -775, right: 775, top: 650, bottom: -650, near: 25, far: 2320 })
  light.shadow.mapSize.set(2048, 2048)
  light.shadow.bias = -0.00016
  light.shadow.normalBias = 0.85
  const rim = new T.DirectionalLight(night ? 0xffcab3 : 0xffffff, night ? 2.15 : 1.25)
  rim.position.set(320, 400, -600)
  scene.add(rim)
  batch(p)
  const model = night ? castle(scene) : village(scene)
  return {
    scene,
    model,
    night,
    camera: new T.PerspectiveCamera(35, 1, 5, 5600),
    yaw: night ? 0.19 : -0.15,
    pitch: night ? 0.045 : 0.095,
    zoom: 1,
  }
}
export function compose(w, aspect) {
  const { night, camera, yaw, pitch, zoom } = w
  const height = w.portrait
    ? Math.max(228, 273 / aspect)
    : night
      ? Math.max(874, 387 / aspect)
      : Math.max(615, Math.min(1010, 728 / aspect))
  const target = w.portrait ? new T.Vector3(0, 66, 0) : new T.Vector3(night ? 0 : -22, night ? 272 : 170, 0)
  const r = w.portrait ? 422 : night ? 1410 : 1240
  camera.aspect = aspect
  camera.fov = (2 * Math.atan(height / 2 / r / zoom) * 180) / Math.PI
  camera.position.setFromSphericalCoords(r, Math.PI / 2 - pitch, yaw).add(target)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
}

export function portraits() {
  const scene = new T.Scene()
  scene.background = new T.Color(0xbade86)
  scene.fog = new T.Fog(0xbade86, 465, 780)
  const floor = mesh(scene, new T.PlaneGeometry(2500, 2200, 24, 24), 0x94c951, 0, -0.5, 0)
  floor.rotation.x = -Math.PI / 2
  floor.castShadow = false
  const key = new T.DirectionalLight(0xffefe1, 1.95)
  key.position.set(-180, 250, 220)
  key.castShadow = true
  Object.assign(key.shadow.camera, { left: -170, right: 170, bottom: -175, top: 175, far: 720 })
  key.shadow.bias = -0.00012
  key.shadow.normalBias = 0.22
  key.shadow.mapSize.set(2048, 2048)
  const back = new T.DirectionalLight(0xfff4d6, 1.9)
  back.position.set(70, 150, -190)
  scene.add(key, back, new T.HemisphereLight(0xf6faff, 0xffeddf, 1.65))
  return {
    scene,
    model: figures(scene),
    night: false,
    portrait: true,
    camera: new T.PerspectiveCamera(35, 1, 1, 1600),
    yaw: 0,
    pitch: 0.065,
    zoom: 1,
  }
}
