import * as T from 'three'
import { paint, ball, group, batch, rand, mesh } from './kit.js'
import { town } from './town.js'
import { castle } from './castle.js'
import { trail } from './trail.js'
import { dusk, opening, smooth } from './route.js'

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
function ground(p) {
  const c = 0x554764
  const floor = mesh(p, new T.PlaneGeometry(5800, 3800, 50, 40), c, 0, -0.6, 740)
  floor.rotation.x = -Math.PI / 2
  floor.castShadow = false
  const verts = [],
    indices = [],
    n = 84
  for (let j = 0; j <= n; j++) {
    const z = j * 30 - 940
    const x = Math.sin(z / 93) * Math.min(35, Math.abs(z) / 5)
    const w = 40 + Math.abs(z) * 0.19
    for (const d of [-1, 1]) verts.push(x + d * (w + rand() * 9), 0, z)
    const i = 2 * j
    if (j) indices.push(i - 2, i, i + 1, i - 2, i + 1, i - 1)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  mesh(p, geo, 0x9e8093, 0, 0, 0).castShadow = false
}
function connect(view, hemi, sun, rim) {
  const { scene, landscape, openGate } = view
  const { end, moon, halos, flow } = trail(scene, landscape)
  const day = scene.background
  const night = sky(true)
  const blend = paint(() => {}, 768, 768)
  blend.generateMipmaps = false
  blend.minFilter = T.LinearFilter
  const ctx = blend.image.getContext('2d')
  const light = [hemi, sun, rim, scene.fog].map((object, i) => ({
    object,
    from: i === 3 ? new T.Color(0x9fdaff) : object.color.clone(),
    to: new T.Color([0xdde3ff, 0xcecbff, 0xb9b4fd, 0x8076ad][i]),
  }))
  const ground = hemi.groundColor.clone(),
    violet = new T.Color(0x957cb0)
  moon.material.transparent = true
  moon.material.fog = false
  view.flow = flow
  let last = -1
  view.outdoors = (pos) => {
    const z = pos?.z ?? 0
    openGate(pos ? opening(pos.x, z) : 0)
    const mix = dusk(z)
    const phase = Math.round(90 * mix)
    if (phase !== last) {
      last = phase
      if (phase === 0 || phase === 90) scene.background = phase ? night : day
      else {
        ctx.globalAlpha = 1
        ctx.drawImage(day.image, 0, 0, 768, 768)
        ctx.globalAlpha = mix
        ctx.drawImage(night.image, 0, 0, 768, 768)
        blend.needsUpdate = true
        scene.background = blend
      }
      for (const { object, from, to } of light) object.color.lerpColors(from, to, mix)
      hemi.groundColor.lerpColors(ground, violet, mix)
      hemi.intensity = 1.42 - 0.14 * mix
      sun.intensity = 2.16 - 0.51 * mix
      rim.intensity = 1.25 + 0.9 * mix
      for (const halo of halos) halo.material.opacity = mix
    }
    moon.material.opacity = smooth(685, 1040, z)
    moon.visible = moon.material.opacity > 0
    // The distant end of the trail stays beyond the fog until it comes into view.
    const haze = smooth(100, 410, z)
    scene.fog.near = 935 - haze * 685
    scene.fog.far = 1740 - haze * 980
    end.visible = z > 365
    // Bake each of the two shadow areas only when entering it.
    const offset = z > 620 ? 940 : 0
    if (sun.target.position.z !== offset) {
      sun.position.z = 500 + offset
      sun.target.position.z = offset
      view.ready = false
    }
  }
  view.outdoors(null)
}
export function world(night) {
  const scene = new T.Scene()
  scene.background = sky(night)
  scene.fog = new T.Fog(night ? 0x8b80b3 : 0xc3edff, night ? 1700 : 935, night ? 2900 : 1740)
  const p = group(scene, 0, 0, 0, 0, 1, '环境')
  if (night) {
    ground(p)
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
  const content = night ? { model: castle(scene) } : town(scene)
  const view = {
    scene,
    ...content,
    camera: new T.PerspectiveCamera(35, 1, 1, 5600),
    yaw: night ? 0.19 : -0.09,
    pitch: night ? 0.045 : 0.51,
    zoom: 1,
  }
  if (!night) connect(view, hemi, light, rim)
  return view
}
export function compose(w, aspect) {
  const { camera, yaw, pitch, zoom } = w
  if (w.places) {
    const place = w.place
    const { x, z } = place?.root.position ?? { x: 0, z: 22 }
    const target = new T.Vector3(x, place?.height ?? 29, z + (place?.z ?? 0))
    const width = place?.width ?? (aspect < 0.85 ? 705 : 840)
    const height = Math.max(place ? width * 0.98 : 545, width / aspect)
    const r = place ? width * 1.12 : 930
    camera.aspect = aspect
    camera.fov = (2 * Math.atan(height / (2 * r * zoom)) * 180) / Math.PI
    camera.position.setFromSphericalCoords(r, Math.PI / 2 - pitch, yaw).add(target)
    camera.lookAt(target)
    camera.updateProjectionMatrix()
    return
  }
  const height = Math.max(874, 387 / aspect)
  const target = new T.Vector3(0, 272, 0)
  const r = 1410
  camera.aspect = aspect
  camera.fov = (2 * Math.atan(height / 2 / r / zoom) * 180) / Math.PI
  camera.position.setFromSphericalCoords(r, Math.PI / 2 - pitch, yaw).add(target)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
}
