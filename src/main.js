import { createCameraGesture } from './gestures.js'
import { enableTouch } from './touch.js'
import { enableFullscreen, measure, viewport } from './viewport.js'
import { castleRooms, passages as hallDoors } from './castle-plan.js'
import * as T from 'three'
import { world, compose } from './world.js'
import { rooms, inside, composeRoom } from './interiors.js'
import { enableLocalModels } from './local-model.js'
import { createWalk } from './walk.js'
import { entrances } from './navigation.js'
import { shade } from './kit.js'
import { wolf } from './wolf.js'

const $ = (id) => document.getElementById(id)
const canvas = $('stage'),
  renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false
const village = world(false)
const hero = wolf()
const guide = hero.clone()
shade(guide, 0, 0, 0, 49, 23)
const interiors = new Map()
let castle,
  exterior = village,
  view = village,
  frame = 0
const clamp = T.MathUtils.clamp
const outside = () => view === exterior
const entry = () => entrances[exterior === village ? village.place?.name : '狼堡']
const panorama = createCameraGesture()
const restoreZoom = $('restoreZoom')
const locations = $('locations')
const help = document.querySelector('.help')
const walk = createWalk(village, update, (id) => (id === 'exit' ? showExterior() : enter(id)), region)
function region(atCastle) {
  document.body.classList.toggle('night', atCastle)
  for (const b of document.querySelectorAll('[data-view]'))
    b.setAttribute('aria-pressed', String((b.dataset.view === 'castle') === atCastle))
}
function mode(active) {
  const outdoors = outside()
  if (!active && (outdoors ? walk.atCastle : castleRooms[view.id])) exterior = castle ??= world(true)
  walk.active = active
  if (outdoors) showExterior(true)
  else enter(view.id)
  resize()
}
$('roam').onclick = () => mode(!walk.active)
$('radar').onclick = () => menu(locations.hidden)
function camera() {
  const aspect = viewport.width / viewport.height
  if (walk.active) walk.camera(aspect)
  else if (outside()) compose(view, aspect)
  else composeRoom(view, aspect)
  const factor = walk.active ? walk.magnification() : view.zoom
  const hideZoom = !walk.touch || Math.abs(factor - 1) < 0.01 || !locations.hidden
  if (restoreZoom.hidden !== hideZoom) restoreZoom.hidden = hideZoom
}
const passages = hallDoors.map(({ room: id, x, y = 0, z, label }) => {
  const link = button($('viewer'), label + ' ↗', () => enter(id))
  link.className = 'passage'
  link.hidden = true
  return { id, link, center: new T.Vector3(x, y + 39, z) }
})
function positionPassages() {
  for (const { link, center } of passages) {
    link.hidden = true
    if (walk.active || view.id !== 'hall' || view.shot !== 0) continue
    const projected = center.clone().project(view.camera)
    const x = ((projected.x + 1) * viewport.width) / 2,
      y = ((1 - projected.y) * viewport.height) / 2
    if (
      projected.z > 1 ||
      projected.z < 0 ||
      x < 42 ||
      x > viewport.width - 42 ||
      y < 94 ||
      y > viewport.height - 106
    )
      continue
    link.style.left = x + 'px'
    link.style.top = y + 'px'
    link.hidden = false
  }
}
function draw() {
  frame = 0
  camera()
  renderer.shadowMap.needsUpdate = !view.ready
  renderer.render(view.scene, view.camera)
  positionPassages()
  view.ready = true
}
function update() {
  if (!frame) frame = requestAnimationFrame(draw)
}
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, walk.active ? 1.25 : 2))
  renderer.setSize(viewport.width, viewport.height)
  update()
}
function menu(open) {
  panorama.clear()
  update()
  if (open) {
    walk.halt()
    walk.overview()
  }
  locations.hidden = !open
  walk.mouse.setMenu(open)
  $('jump').setAttribute('aria-expanded', String(open))
  $('enter').hidden = walk.active || open || !outside() || !entry()
}
function placeGuide() {
  const door = entry()
  guide.visible = !walk.active && (!!door || !village.place)
  exterior.ready = false
  if (!guide.visible) return
  exterior.scene.add(guide)
  const tower = exterior === castle
  const anchor = tower ? castle.model : village.place?.root
  if (door) {
    const [, x, z, dx] = door
    guide.position.copy(anchor.localToWorld(new T.Vector3(x + dx, 0.45, z + (tower ? 14 : 8))))
  } else guide.position.set(-17, 0.5, 246)
  guide.rotation.y = exterior.yaw
  guide.scale.setScalar(tower ? 0.49 : door ? 0.14 : 0.22)
}
function showExterior(reset = false, destination = village.place?.name) {
  const leavingFort = walk.active && !!castleRooms[view.id] && !reset
  if (walk.active && exterior === castle) {
    exterior = village
    destination = leavingFort ? '狼堡出口' : '狼堡'
    reset = true
  } else if (leavingFort) {
    destination = '狼堡出口'
    reset = true
  }
  view = exterior
  $('scenes').hidden = false
  $('places').hidden = view !== village
  for (const id of ['shots', 'exit', 'roomTitle']) $(id).hidden = true
  region(view === castle)
  const title = village.place?.name ?? '羊村全景'
  $('jump').querySelector('span').textContent = walk.active ? '地点' : title
  for (const b of locations.querySelectorAll('button'))
    b.setAttribute('aria-pressed', String(!walk.active && b.dataset.name === title))
  if (entry()) $('enter').querySelector('span').textContent = '进入' + (view === castle ? '狼堡' : title)
  help.textContent = entry()
    ? '点门或灰太狼进入'
    : !village.place
      ? '点击建筑查看近景'
      : '拖动旋转 · 滚轮缩放'
  menu(false)
  placeGuide()
  walk.show(view, reset, destination)
}
function focus(place) {
  Object.assign(village, { place, yaw: place?.angle ?? -0.09, pitch: place?.pitch ?? 0.51, zoom: 1 })
  showExterior(true)
}
function shot(index) {
  panorama.clear()
  Object.assign(view, { shot: index, yaw: 0, pitch: 0, zoom: 1 })
  Array.from($('shots').children).forEach((button, i) =>
    button.setAttribute('aria-pressed', String(i === index)),
  )
  update()
}
function button(parent, label, action) {
  const b = document.createElement('button')
  b.textContent = label
  b.onclick = action
  parent.append(b)
  return b
}
function enter(id) {
  const from = view.id
  if (!interiors.has(id)) interiors.set(id, inside(id))
  view = interiors.get(id)
  menu(false)
  $('scenes').hidden = $('places').hidden = true
  $('roomTitle').hidden = $('exit').hidden = $('shots').hidden = false
  document.body.classList.toggle('night', view.dark)
  $('roomTitle').replaceChildren()
  if (castleRooms[id]) {
    for (const next of Object.keys(castleRooms)) {
      const b = button($('roomTitle'), castleRooms[next].title.split(' · ')[1], () => enter(next))
      b.setAttribute('aria-pressed', String(next === id))
    }
  } else {
    const label = document.createElement('span')
    label.textContent = rooms[id].title
    $('roomTitle').append(label)
  }
  $('shots').replaceChildren()
  Object.keys(rooms[id].shots).forEach((label, i) => button($('shots'), label, () => shot(i)))
  help.textContent = '拖动环视 · 滚轮缩放'
  $('shots').hidden = walk.active
  walk.show(view, true, from)
  shot(0)
}
$('exit').onclick = () => showExterior()
$('enter').onclick = () => enter(entry()[0])
for (const place of [null, ...village.places, { name: rooms.lab.title, room: 'lab' }]) {
  const name = place?.name ?? '羊村全景'
  const b = button(locations, name, () => {
    if (!place && walk.active) {
      exterior = village
      walk.active = false
      focus(null)
      resize()
    } else if (place?.room) enter(place.room)
    else {
      focus(place)
      $('jump').focus()
    }
  })
  b.dataset.name = name
  if (entrances[name] || place?.room) {
    const mark = document.createElement('span')
    mark.className = 'door'
    mark.textContent = '↗'
    mark.setAttribute('aria-hidden', 'true')
    b.append(mark)
    b.title = place?.room ? '进入实验室' : '可进入室内'
  }
}
$('jump').onclick = () => menu(locations.hidden)
for (const name of ['通往狼堡', '河谷吊桥', '林间瀑布', '东岸河湾', '森林空地']) {
  const routeStart = button(locations, name, () => {
    exterior = village
    village.place = null
    if (!walk.active) walk.active = true
    showExterior(true, name)
    resize()
  })
  routeStart.dataset.name = name
}
document.addEventListener('pointerdown', (e) => {
  if (!locations.hidden && !$('places').contains(e.target) && !$('radar').contains(e.target)) menu(false)
})
document.addEventListener('keydown', (e) => {
  if ($('touchPanel').open || $('cameraPanel').open) return
  if (e.key === 'Escape') {
    if (walk.mouse.locked) return walk.mouse.pause()
    if (!locations.hidden) {
      menu(false)
      $('jump').focus()
    } else if (!outside()) showExterior()
    else if (walk.active) mode(false)
    else if (view === village && village.place) focus(null)
  } else if (!walk.active && !outside() && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    const count = $('shots').children.length
    shot((view.shot + (e.key === 'ArrowRight' ? 1 : -1) + count) % count)
  }
})
for (const b of document.querySelectorAll('[data-view]'))
  b.onclick = () => {
    if (b.dataset.view === 'village') {
      exterior = village
      focus(null)
    } else if (walk.active) {
      village.place = null
      exterior = village
      showExterior(true, '狼堡')
    } else {
      exterior = castle ??= world(true)
      showExterior(true)
    }
  }

function zoom(factor) {
  view.zoom = clamp(factor, 0.82, outside() ? 5 : 2.8)
  update()
}
restoreZoom.onclick = () => {
  panorama.clear()
  if (walk.active) walk.resetZoom()
  else zoom(1)
}
canvas.onpointerdown = (e) => {
  if (walk.active) return walk.down(e)
  if (e.button !== 0 || !panorama.begin(e.pointerId, viewport.point(e), view.zoom)) return
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointerleave = walk.mouse.leave
canvas.onpointermove = (e) => {
  if (walk.active) return walk.look(e)
  const change = panorama.move(e.pointerId, viewport.point(e))
  if (!change) return
  if (change.zoom !== undefined) return zoom(change.zoom)
  const dx = change.dx * 0.004,
    dy = change.dy * 0.004
  if (!outside()) {
    view.yaw = clamp(view.yaw + dx, -0.85, 0.85)
    view.pitch = clamp(view.pitch + dy, -0.56, 0.39)
  } else {
    view.yaw -= dx
    if (view === castle) view.yaw = clamp(view.yaw, -0.59, 0.59)
    view.pitch = clamp(view.pitch + dy, view === village ? 0.08 : -0.055, view === village ? 1.46 : 0.46)
  }
  update()
}
canvas.onpointercancel =
  canvas.onlostpointercapture =
  canvas.onpointerup =
    (e) => {
      if (walk.active) return walk.up(e)
      const result = panorama.end(e.pointerId)
      if (e.type !== 'pointerup' || result !== 'tap' || (!outside() && view.id !== 'hall')) return
      camera()
      view.camera.updateMatrixWorld()
      view.scene.updateMatrixWorld()
      const ray = new T.Raycaster()
      const point = viewport.point(e)
      ray.setFromCamera(
        new T.Vector2((point.x / viewport.width) * 2 - 1, 1 - (point.y / viewport.height) * 2),
        view.camera,
      )
      const hit = (root) => ray.intersectObject(root).find((h) => !h.object.material.transparent)
      if (view.id === 'hall') {
        const object = hit(view.model)?.object
        if (object?.userData.passage) enter(object.userData.passage)
        return
      }
      if (guide.visible && hit(guide)) {
        if (entry()) enter(entry()[0])
        else menu(true)
        return
      }
      if (entry() && hit(view === castle ? castle.model : village.place.root)) {
        enter(entry()[0])
        return
      }
      if (view !== village || village.place) return
      let nearest = Infinity,
        target
      for (const place of village.places) {
        if (place.area) continue
        const item = hit(place.root)
        if (item && item.distance < nearest) {
          nearest = item.distance
          target = place
        }
      }
      if (target) focus(target)
    }
canvas.onwheel = (e) => {
  e.preventDefault()
  if (walk.active) walk.zoom(e.deltaY)
  else zoom(view.zoom * Math.exp(-e.deltaY * 0.001))
}
$('reset').onclick = () => {
  panorama.clear()
  if (walk.active) return walk.show(view, true, outside() && walk.atCastle ? '狼堡' : undefined)
  if (!outside()) shot(0)
  else if (view === village) focus(null)
  else Object.assign(view, { yaw: 0.19, pitch: 0.045, zoom: 1 })
  update()
}
$('capture').onclick = () => {
  draw()
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = (view.place?.name ?? view.model.name) + '.png'
  link.click()
}
walk.active = true
walk.setModel(hero, hero.animations)
enableLocalModels(canvas, walk)
// OS menus and app switches may interrupt a gesture without a final pointerup.
function interrupt() {
  panorama.clear()
  walk.halt()
}
window.addEventListener('blur', panorama.clear)
window.addEventListener('pagehide', interrupt)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) panorama.clear()
})
document.addEventListener('copy', interrupt)
if (walk.touch) {
  enableTouch(walk, menu)
  const viewer = $('viewer')
  // Keep Safari's native callout and page magnification off the playing surface.
  for (const type of ['gesturestart', 'gesturechange', 'selectstart', 'dragstart']) {
    viewer.addEventListener(type, (e) => e.preventDefault(), { passive: false })
  }
  viewer.addEventListener('contextmenu', (e) => {
    if (e.pointerType === 'mouse') return
    e.preventDefault()
    interrupt()
  })
  viewer.addEventListener('touchcancel', interrupt)
}
enableFullscreen(walk.touch, (landscape) => {
  if (walk.touch) walk.halt()
  panorama.clear()
  measure(landscape)
  resize()
})
focus(null)
