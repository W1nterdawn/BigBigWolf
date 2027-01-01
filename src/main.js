import * as T from 'three'
import { world, compose, portraits } from './world.js'
import refs from './references.json'

const $ = (id) => document.getElementById(id)
const canvas = $('stage'),
  divider = $('split')
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false
renderer.setScissorTest(true)
const views = [world(false), world(true), portraits()]
const defaults = views.map(({ yaw, pitch, zoom }) => ({ yaw, pitch, zoom }))
const clamp = T.MathUtils.clamp
let mode = 'both',
  ratio = 0.57,
  vertical = false,
  frame = 0
const draw = () => {
  frame = 0
  const width = innerWidth,
    height = innerHeight
  const edge = Math.round(ratio * (vertical ? height : width))
  divider.style[vertical ? 'top' : 'left'] = edge + 'px'
  divider.setAttribute('aria-valuenow', Math.round(100 * ratio))
  for (const [i, view] of views.entries()) {
    if ((mode === 'figures') !== !!view.portrait) continue
    let x = 0,
      y = 0,
      w = width,
      h = height
    if (mode === 'both') {
      if (vertical) {
        h = i ? height - edge : edge
        y = i ? 0 : height - edge
      } else {
        w = i ? width - edge : edge
        x = i ? edge : 0
      }
    } else if ((mode === 'castle') !== view.night) continue
    compose(view, w / h)
    renderer.setViewport(x, y, w, h)
    renderer.setScissor(x, y, w, h)
    renderer.shadowMap.needsUpdate = !view.ready
    renderer.render(view.scene, view.camera)
    view.ready = true
  }
}
function update() {
  if (!frame) frame = requestAnimationFrame(draw)
}
function resize() {
  const portrait = innerWidth < innerHeight * 0.88
  if (portrait !== vertical) ratio = portrait ? 0.48 : 0.57
  vertical = portrait
  divider.removeAttribute('style')
  document.body.classList.toggle('portrait', vertical)
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight)
  update()
}
function switchTo(view) {
  mode = view
  document
    .querySelectorAll('[data-view]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === view)))
  divider.hidden = view !== 'both'
  document.body.classList.toggle('night', view === 'castle')
  update()
}
const pointers = new Map()
let active, distance
const pos = (e) => (vertical ? e.clientY / innerHeight : e.clientX / innerWidth)
const target = (e) =>
  mode === 'figures' ? views[2] : views[Number(mode === 'castle' || (mode === 'both' && pos(e) > ratio))]
function zoom(v, f) {
  v.zoom = clamp(v.zoom * f, 0.86, 3.25)
  update()
}
function pinch() {
  const [a, b] = pointers.values()
  return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
}
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  if (!pointers.size) active = target(e)
  pointers.set(e.pointerId, e)
  if (pointers.size === 2) distance = pinch()
}
canvas.onlostpointercapture = (e) => pointers.delete(e.pointerId)
canvas.onpointermove = (e) => {
  const last = pointers.get(e.pointerId)
  if (!last) return
  pointers.set(e.pointerId, e)
  if (pointers.size > 1) {
    const d = pinch()
    zoom(active, d / distance)
    distance = d
    return
  }
  active.yaw = clamp(active.yaw - (e.clientX - last.clientX) * 0.004, -0.59, 0.59)
  active.pitch = clamp(active.pitch + (e.clientY - last.clientY) * 0.004, -0.055, 0.46)
  update()
}
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom(target(e), Math.exp(-e.deltaY * 0.001))
}
divider.onpointerdown = (e) => divider.setPointerCapture(e.pointerId)
divider.onpointermove = (e) => {
  if (divider.hasPointerCapture(e.pointerId)) {
    ratio = clamp(pos(e), 0.3, 0.7)
    update()
  }
}
divider.onkeydown = (e) => {
  if (!e.key.startsWith('Arrow')) return
  ratio = clamp(ratio + (['ArrowLeft', 'ArrowUp'].includes(e.key) ? -0.05 : 0.05), 0.3, 0.7)
  update()
}
$('reset').onclick = () => {
  views.forEach((w, i) => Object.assign(w, defaults[i]))
  ratio = vertical ? 0.48 : 0.57
  update()
}
$('full').hidden = !document.fullscreenEnabled
$('full').onclick = () =>
  document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()
$('capture').onclick = () => {
  draw()
  const link = document.createElement('a')
  link.href = canvas.toDataURL('image/png')
  link.download = 'grassland-' + mode + '.png'
  link.click()
}
for (const [name, items] of Object.entries(refs)) {
  const row = document.createElement('div')
  row.textContent = name + '　'
  for (const [label, href] of Object.entries(items)) {
    const link = document.createElement('a')
    link.textContent = label
    link.href = href
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    row.append(link)
  }
  $('reference').querySelector('section').append(row)
}
$('info').onclick = () => $('reference').showModal()
$('close').onclick = () => $('reference').close()
document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => switchTo(b.dataset.view)))
window.addEventListener('resize', resize)
resize()
switchTo('both')

views.forEach(({ model }, i) => {
  const button = document.createElement('button')
  button.textContent = model.name + ' · GLB'
  button.onclick = async () => {
    button.disabled = true
    try {
      const { saveModel } = await import('./export.js')
      await saveModel(model, ['village', 'castle', 'figures'][i])
    } catch (error) {
      console.error(error)
      button.textContent = '下载失败，点击重试'
    } finally {
      button.disabled = false
    }
  }
  $('downloads').append(button)
})
