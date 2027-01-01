import assert from 'node:assert/strict'
import test from 'node:test'
import { stickResponse, createAim, touchDelta } from '../src/controls.js'
import { gameViewport } from '../src/viewport.js'

test('rotated viewport maps both thumbs and the center of the canvas back to landscape', () => {
  const view = gameViewport(390, 844, true)
  assert.deepEqual([view.width, view.height], [844, 390])
  for (const [x, y] of [
    [195, 422],
    [82, 98],
    [278, 650],
  ]) {
    assert.deepEqual(view.point({ clientX: x, clientY: y }), { x: y, y: 390 - x })
  }
  for (const v of [gameViewport(844, 390, true), gameViewport(390, 844, false)]) {
    assert.equal(v.rotated, false)
    assert.deepEqual(v.point({ clientX: 45, clientY: 200 }), { x: 45, y: 200 })
  }
})
test('stick is still at rest and transitions continuously through walk and sprint', () => {
  let previous = 0
  for (let r = 0; r <= 1200; r++) {
    const { right, forward, boost } = stickResponse(0, -r, 1000)
    const speed = Math.hypot(right, forward) * (1 + 0.85 * boost)
    if (r <= 110) assert.equal(speed, 0)
    if (r === 720) assert.equal(speed, 1)
    assert.ok(speed >= previous - 1e-10 && speed - previous < 0.005)
    previous = speed
  }
  assert.equal(previous, 1.85)
  const { right, forward, boost } = stickResponse(90, -120, 60)
  assert.ok(Math.abs(right - 0.6) < 1e-9 && Math.abs(forward - 0.8) < 1e-9)
  assert.equal(boost, 1)
})
test('touch response removes tap slop just once and is consistent across orientations', () => {
  const start = touchDelta(4, 0, 390, 844, true)
  assert.equal(start.yaw, 0)
  const a = touchDelta(104, 0, 390, 844, true)
  const b = touchDelta(100, 0, 844, 390, false)
  assert.ok(Math.abs(a.yaw - b.yaw) < 1e-10)
  assert.ok(touchDelta(0, 100, 844, 390, false).pitch < b.yaw)
})
test('camera smoothing preserves a full sweep at different frame rates, with no drift after release', () => {
  for (const fps of [20, 60, 144]) {
    const aim = createAim()
    const pos = { heading: 0, pitch: 0 }
    for (let i = 0; i < fps; i++) {
      aim.add((8 * Math.PI) / fps, 0.25 / fps)
      aim.apply(pos, 1 / fps, true)
    }
    aim.apply(pos, 0, true, true)
    assert.ok(Math.abs(pos.heading - 8 * Math.PI) < 1e-9)
    assert.ok(Math.abs(pos.pitch + 0.25) < 1e-9)
    assert.equal(aim.apply(pos, 1 / fps, true), false)
    aim.add(1, 2)
    aim.clear()
    assert.equal(aim.apply(pos, 1 / fps, true), false)
  }
})
test('at a pitch limit, opposite input acts immediately', () => {
  const aim = createAim()
  const pos = { heading: 0, pitch: 0 }
  aim.add(0, 30)
  aim.apply(pos, 1 / 60, true)
  assert.equal(pos.pitch, -1.07)
  aim.add(0, -0.1)
  aim.apply(pos, 1 / 60, true)
  assert.ok(pos.pitch > -1.07)
})
