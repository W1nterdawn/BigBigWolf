import assert from 'node:assert/strict'
import test from 'node:test'
import { createMouseLook } from '../src/mouse-look.js'

function setup() {
  const win = Object.assign(new EventTarget(), { innerWidth: 1200 })
  const doc = Object.assign(new EventTarget(), { defaultView: win })
  const held = { yaw: 0, pitch: 0, requests: 0, releases: 0 }
  const stage = {
    ownerDocument: doc,
    requestPointerLock() {
      held.requests++
    },
  }
  doc.exitPointerLock = () => held.releases++
  const look = createMouseLook(
    stage,
    (x, y) => {
      held.yaw += x
      held.pitch += y
    },
    () => {},
    (state) => (held.mode = state),
  )
  function change(value) {
    doc.pointerLockElement = value ? stage : null
    doc.dispatchEvent(new Event('pointerlockchange'))
  }
  const move = (dx, dy = 0) =>
    doc.dispatchEvent(Object.assign(new Event('mousemove'), { movementX: dx, movementY: dy }))
  const alt = (down) => look.setAlt({ key: 'Alt', preventDefault() {} }, down)
  look.setActive(true)
  return { win, doc, stage, look, held, change, move, alt }
}

test('relative input spins through multiple turns without absolute cursor movement or duplicate deltas', () => {
  const { look, held, change, move } = setup()
  look.start()
  change(true)
  for (let i = 0; i < 100; i++) {
    move(100, -2)
    look.hover({ clientX: i * 12, clientY: 0 })
  }
  assert.ok(Math.abs(held.yaw - 33) < 1e-9 && held.pitch < 0)
  assert.equal(look.edge, 0)
})
test('Alt yields the cursor until both the key and the open menu are released', () => {
  const { look, held, change, move, alt } = setup()
  look.start()
  change(true)
  alt(true)
  move(400)
  change(false)
  look.setMenu(true)
  alt(false)
  assert.equal(held.requests, 1)
  assert.equal(held.releases, 1)
  assert.equal(held.yaw, 0)
  look.setMenu(false)
  assert.equal(held.requests, 2)
  change(true)
  alt(true)
  alt(false)
  change(false)
  assert.equal(held.requests, 3)
})
test('late grants, window blur and browser Escape cannot trap the pointer', () => {
  const { win, look, held, change, alt } = setup()
  look.start()
  alt(true)
  change(true)
  assert.equal(held.releases, 1)
  change(false)
  alt(false)
  change(true)
  win.dispatchEvent(new Event('blur'))
  change(false)
  assert.equal(held.mode, 'paused')
  assert.equal(held.requests, 2)
  look.start()
  change(true)
  change(false)
  assert.equal(held.mode, 'paused')
  assert.equal(held.requests, 3)
  look.start(true)
  assert.equal(held.requests, 4)
})
test('edge turning survives denied lock and stops at menus and on pointer leave', async () => {
  const { stage, look, held, alt } = setup()
  stage.requestPointerLock = () => Promise.reject(new Error('denied'))
  look.start()
  await Promise.resolve()
  assert.equal(held.mode, 'edge')
  look.hover({ clientX: 1199, clientY: 100 })
  assert.ok(look.edge > 2)
  alt(true)
  assert.equal(look.edge, 0)
  alt(false)
  look.hover({ clientX: 1, clientY: 100 })
  assert.ok(look.edge < -2)
  look.leave()
  assert.equal(look.edge, 0)
})
