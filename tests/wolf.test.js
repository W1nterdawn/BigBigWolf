import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createPlayer } from '../src/follow.js'

// kit.js paints a contact shadow on import. The rig itself needs no WebGL context.
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      createRadialGradient: () => ({ addColorStop() {} }),
      fillRect() {},
    }),
  }),
}
const { wolf } = await import('../src/wolf.js')
delete globalThis.document

const start = { x: 29, z: 151, heading: 0.13 }
function spawn() {
  const hero = wolf()
  const guide = hero.clone()
  const player = createPlayer()
  player.setModel(hero, hero.animations)
  player.animate(start, 0, 0, 15, 0.34, 0, false, true, false)
  return { hero, guide, player }
}

test('built-in wolf is grounded and facing away on spawn without any external model', () => {
  const { hero, player } = spawn()
  assert.equal(player.root.getObjectByName('灰太狼'), hero)
  assert.ok(hero.getWorldDirection(new T.Vector3()).z < -0.98)
  const bounds = new T.Box3().setFromObject(player.root, true)
  assert.ok(Math.abs(bounds.min.y - 0.34) < 1e-5)
  assert.ok(Math.abs(bounds.max.y - 15.34) < 1e-5)
  hero.traverse((node) => {
    if (node.isMesh) assert.equal(node.castShadow, false)
  })
})

test('walk and run animate opposing limbs and the tail independently of the panorama guide', () => {
  const { hero, guide, player } = spawn()
  const joint = (name) => hero.getObjectByName(name)
  const [walk, run] = hero.animations
  assert.ok(run.duration < walk.duration)
  for (const clip of [walk, run]) {
    player.animate(start, 0, -1, 15, 0.34, clip.duration / 8, clip === run, false, false)
    assert.ok(joint('hipL').rotation.x * joint('hipR').rotation.x < 0)
    assert.ok(joint('hipL').rotation.x * joint('armL').rotation.x < 0)
    assert.ok(Math.abs(joint('tail').rotation.y) > 0.1)
    assert.equal(guide.getObjectByName('tail').rotation.y, 0)
    player.animate(start, 0, 0, 15, 0.34, 0.016, false, false, false)
    assert.equal(joint('hipL').rotation.x, 0)
    assert.equal(joint('tail').rotation.y, 0)
  }
})
