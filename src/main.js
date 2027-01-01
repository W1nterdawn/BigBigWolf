import * as T from 'three'
import { world, compose, portraits } from './world.js'
const $ = (id) => document.getElementById(id)
const canvas = $('stage'),
  renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false
const village = world(false)
const views = { village }
let view = village,
  mode = 'village',
  frame = 0
const clamp = T.MathUtils.clamp
function draw() {
  frame = 0
  compose(view, innerWidth / innerHeight)
  renderer.shadowMap.needsUpdate = !view.ready
  renderer.render(view.scene, view.camera)
  view.ready = true
}
function update() {
  if (!frame) frame = requestAnimationFrame(draw)
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight)
  update()
}
const locations = $('locations')
function menu(open) {
  locations.hidden = !open
  $('jump').setAttribute('aria-expanded', String(open))
}
function focus(place) {
  const indoor = place?.root === village.lab
  if (village.lab.visible !== indoor) {
    village.lab.visible = indoor
    for (const child of village.model.children) if (child !== village.lab) child.visible = !indoor
    village.ready = false
  }
  Object.assign(village, { place, yaw: place?.angle ?? -0.09, pitch: place?.pitch ?? 0.51, zoom: 1 })
  $('jump').querySelector('span').textContent = place?.name ?? '羊村全景'
  for (const b of locations.children)
    b.setAttribute('aria-pressed', String(b.textContent === $('jump').querySelector('span').textContent))
  menu(false)
  update()
}
for (const place of [null, ...village.places]) {
  const b = document.createElement('button')
  b.textContent = place?.name ?? '羊村全景'
  b.onclick = () => {
    focus(place)
    $('jump').focus()
  }
  locations.append(b)
}
$('jump').onclick = () => menu(locations.hidden)
document.addEventListener('pointerdown', (e) => {
  if (!$('places').contains(e.target)) menu(false)
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !locations.hidden) {
    menu(false)
    $('jump').focus()
  }
})
function switchTo(name) {
  if (!views[name]) views[name] = name === 'castle' ? world(true) : portraits()
  mode = name
  view = views[name]
  for (const b of document.querySelectorAll('[data-view]'))
    b.setAttribute('aria-pressed', String(b.dataset.view === mode))
  $('places').hidden = view !== village
  document.body.classList.toggle('night', mode === 'castle')
  if (view === village) focus(null)
  menu(false)
  update()
}
const pointers = new Map()
let distance, start
function zoom(f) {
  view.zoom = clamp(view.zoom * f, 0.82, 5)
  update()
}
function pinch() {
  const [a, b] = pointers.values()
  return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  pointers.set(e.pointerId, e)
  start = pointers.size === 1 ? e : null
  if (pointers.size === 2) distance = pinch()
}
canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
canvas.onpointermove = (e) => {
  const last = pointers.get(e.pointerId)
  if (!last) return
  pointers.set(e.pointerId, e)
  if (pointers.size > 1) {
    const d = pinch()
    zoom(d / distance)
    distance = d
    return
  }
  if (start && Math.hypot(start.clientX - e.clientX, start.clientY - e.clientY) > 5) start = null
  view.yaw -= (e.clientX - last.clientX) * 0.004
  const outdoor = view === village && !view.lab.visible
  if (!outdoor) view.yaw = clamp(view.yaw, -0.59, 0.59)
  view.pitch = clamp(
    view.pitch + (e.clientY - last.clientY) * 0.004,
    outdoor ? 0.08 : -0.055,
    outdoor ? 1.46 : 0.46,
  )
  update()
}
canvas.onpointerup = (e) => {
  if (!start || view !== village || view.place) return
  compose(view, innerWidth / innerHeight)
  view.camera.updateMatrixWorld()
  const ray = new T.Raycaster()
  ray.setFromCamera(
    new T.Vector2((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2),
    view.camera,
  )
  let nearest = Infinity,
    target
  for (const place of village.places) {
    if (place.area || !place.root.visible) continue
    const hit = ray.intersectObject(place.root).find((h) => !h.object.material.transparent)
    if (hit && hit.distance < nearest) {
      nearest = hit.distance
      target = place
    }
  }
  if (target) focus(target)
}
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom(Math.exp(-e.deltaY * 0.001))
}
$('reset').onclick = () => {
  if (view === village) focus(null)
  else Object.assign(view, { yaw: view.night ? 0.19 : 0, pitch: view.night ? 0.045 : 0.065, zoom: 1 })
  update()
}
$('full').hidden = !document.fullscreenEnabled
$('full').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
$('capture').onclick = () => {
  draw()
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = (view.place?.name ?? mode) + '.png'
  link.click()
}
$('download').onclick = async () => {
  const button = $('download')
  button.disabled = true
  try {
    const { saveModel } = await import('./export.js')
    await saveModel(view.lab?.visible ? view.lab : view.model, view.lab?.visible ? 'laboratory' : mode)
  } catch (error) {
    console.error(error)
    alert('下载失败，请重试')
  } finally {
    button.disabled = false
  }
}
document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => switchTo(b.dataset.view)))
window.addEventListener('resize', resize)
resize()
switchTo('village')
