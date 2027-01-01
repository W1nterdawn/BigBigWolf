import test from 'node:test'
import assert from 'node:assert/strict'
import { createCameraGesture } from '../src/gestures.js'
import { createFollowCamera } from '../src/follow.js'
import { gameViewport } from '../src/viewport.js'

const point = (x, y = 10) => ({ x, y })
test('pinch returns to the starting scale after clamping, in both screen orientations', () => {
  for (const rotated of [false, true]) {
    const view = gameViewport(390, 844, rotated)
    const p = (x) => view.point({ clientX: x, clientY: 270 })
    const g = createCameraGesture(),
      camera = createFollowCamera()
    g.begin(1, p(85), camera.magnification)
    g.begin(2, p(185), camera.magnification)
    camera.magnification = g.move(2, p(385)).zoom
    assert.equal(camera.magnification, 1 / 0.82)
    camera.magnification = g.move(2, p(185)).zoom
    assert.equal(camera.magnification, 1)
    camera.magnification = g.move(2, p(99)).zoom
    assert.equal(camera.magnification, 1 / 1.6)
    camera.magnification = g.move(2, p(185)).zoom
    assert.equal(camera.magnification, 1)
  }
})
test('lifting either finger of a pinch never taps, jumps, or blocks the next pinch', () => {
  for (const first of [1, 2]) {
    const g = createCameraGesture()
    g.begin(1, point(50), 1)
    g.begin(2, point(150), 1)
    assert.equal(g.move(2, point(250)).zoom, 2)
    assert.equal(g.end(first), 'drag')
    assert.equal(g.end(first), undefined)
    assert.equal(g.move(3 - first, point(first === 1 ? 252 : 52)), undefined)
    assert.equal(g.end(3 - first), 'drag')
    assert.equal(g.size, 0)
    g.begin(3, point(0), 2)
    g.begin(4, point(200), 2)
    assert.equal(g.move(3, point(100)).zoom, 1)
  }
})
test('copy, menu and screen interruptions clear gesture state and ignore late events', () => {
  const g = createCameraGesture()
  g.begin(11, point(70), 1)
  g.begin(12, point(130), 1)
  assert.equal(g.begin(13, point(180), 1), false)
  g.clear()
  assert.equal(g.size, 0)
  assert.equal(g.move(11, point(90)), undefined)
  assert.equal(g.end(12), undefined)
  assert.equal(g.begin(11, point(90), 1), true)
  assert.equal(g.end(11), 'tap')
})
test('a pan can turn into a pinch then resume from the remaining finger', () => {
  const g = createCameraGesture()
  g.begin(2, point(90), 1)
  assert.deepEqual(g.move(2, point(96)), { dx: 6, dy: 0, first: true })
  g.begin(3, point(196), 1)
  assert.equal(g.move(2, point(46)).zoom, 1.5)
  g.end(3)
  assert.deepEqual(g.move(2, point(56)), { dx: 10, dy: 0, first: true })
  assert.deepEqual(g.move(2, point(60)), { dx: 4, dy: 0, first: false })
  assert.equal(g.end(2), 'drag')
})
test('coincident fingers produce a finite multiplier even when a third touch is ignored', () => {
  const g = createCameraGesture()
  g.begin(1, point(50), 2)
  g.begin(2, point(50), 2)
  assert.equal(g.begin(3, point(300), 1), false)
  assert.equal(g.move(3, point(60)), undefined)
  assert.equal(g.move(2, point(50)).zoom, 2)
  assert.ok(Number.isFinite(g.move(2, point(115)).zoom))
})
