import { stairs, hallHeight } from '../src/castle-plan.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { layout, move, nearby, boomLimit } from '../src/navigation.js'

const village = layout({
  places: [
    { name: '大肥羊学校', root: { position: { x: 74, z: -193 }, scale: { x: 1 }, rotation: { y: 0 } } },
    { name: '喜羊羊家', root: { position: { x: -170, z: -15 }, scale: { x: 1 }, rotation: { y: 0.53 } } },
  ],
  landscape: { trunks: [], fences: [] },
})

test('walking forward from the village reaches the school prompt', () => {
  const p = { ...village.start }
  for (let i = 0; i < 45; i++) move(village, p, 0, 1, 0.1)
  assert.equal(nearby(village, p)?.room, 'school')
})
test('rotated house blocks sprinting perpendicular to the front wall', () => {
  const p = { ...village.starts.喜羊羊家 }
  assert.equal(nearby(village, p)?.room, 'happy')
  move(village, p, 0, 1, 2, true)
  const localZ = (p.x + 170) * Math.sin(0.53) + (p.z + 15) * Math.cos(0.53)
  assert.ok(localZ >= 64 && localZ < 66)
})
test('walking diagonally has the same speed as walking straight', () => {
  const p = { ...village.start }
  move(village, p, 1, 1, 0.12)
  assert.ok(Math.abs(Math.hypot(p.x - village.start.x, p.z - village.start.z) - village.speed * 0.12) < 1e-6)
})
test('gate and castle entrances block movement until interaction', () => {
  const p = { ...village.starts.羊村大门 }
  move(village, p, 0, 1, 2, true)
  assert.ok(p.z > 241)
  assert.equal(nearby(village, p)?.room, 'gate')
  p.heading = Math.PI
  assert.equal(nearby(village, p), undefined)
  const castle = layout({}),
    c = { ...castle.start }
  move(castle, c, 0, 1, 6, true)
  assert.equal(c.z, 68)
  assert.equal(nearby(castle, c)?.room, 'hall')
})
test('hall passages lead to the kitchen and lab', () => {
  const map = layout({ id: 'hall' })
  for (const sign of [-1, 1]) {
    const p = { ...map.start }
    move(map, p, 0, 1, p.z / map.speed)
    move(map, p, sign, 0, map.shell.half / map.speed)
    assert.equal(nearby(map, p)?.room, sign < 0 ? 'kitchen' : 'wolfLab')
  }
})
test('all indoor spawns have a clear route to their modeled return door', () => {
  for (const id of ['school', 'happy', 'beauty', 'lazy', 'lab', 'hall', 'kitchen', 'wolfLab', 'bedroom']) {
    const map = layout({ id }),
      p = { ...map.start }
    move(map, p, 0, 0, 0)
    assert.deepEqual(p, map.start)
    assert.equal(nearby(map, p), undefined)
    const door = map.doors.find((d) => d.back)
    p.heading = Math.atan2(door.x - p.x, p.z - door.z)
    const distance = Math.hypot(p.x - door.x, p.z - door.z)
    move(map, p, 0, 1, (distance - 26) / map.speed)
    assert.equal(nearby(map, p)?.room, ['kitchen', 'wolfLab', 'bedroom'].includes(id) ? 'hall' : 'exit', id)
    p.heading += Math.PI
    assert.equal(nearby(map, p), undefined, id)
  }
})
test('tables, desks and curved obstacles stop large movement steps', () => {
  for (const [id, offset, minZ] of [
    ['lab', 0, 48],
    ['school', -32, 98],
    ['kitchen', 0, 39],
    ['wolfLab', 0, 39],
  ]) {
    const map = layout({ id }),
      p = { ...map.start }
    p.x += offset
    move(map, p, 0, 1, 3, true)
    assert.ok(p.z >= minZ, id)
  }
})

test('returning from a side room places the visitor facing into the hall', () => {
  const map = layout({ id: 'hall' })
  for (const id of ['kitchen', 'wolfLab', 'bedroom']) {
    const p = { ...map.starts[id] }
    assert.equal(nearby(map, p), undefined)
    p.heading += Math.PI
    assert.equal(nearby(map, p)?.room, id)
  }
})

test('camera retracts before walls, the kitchen pot and rotated buildings', () => {
  const map = layout({ id: 'kitchen' })
  assert.ok(boomLimit(map, { x: 0, z: map.rearLimit - 14, heading: 0 }, 88, true) <= 15)
  assert.ok(boomLimit(map, { x: 0, z: 75, heading: Math.PI }, 88, true) < 42)
  const p = { ...village.starts.喜羊羊家 }
  assert.equal(boomLimit(village, p, 60, false), 60)
  p.heading += Math.PI
  assert.ok(Math.abs(boomLimit(village, p, 60, false) - 35.5) < 0.01)
})

test('both staircases climb continuously, cross the gallery and descend back to the lobby', () => {
  const map = layout({ id: 'hall' })
  const { center, top, foot, rise } = stairs
  for (const sign of [-1, 1]) {
    const p = { ...map.start }
    const walk = (x, z) => move(map, p, x, -z, Math.hypot(x, z) / map.speed)
    walk(sign * center, 0)
    walk(0, foot - p.z)
    for (let i = 1; i <= 80; i++) {
      walk(0, (top - foot) / 80)
      assert.ok(Math.abs(hallHeight(p.x, p.z) - (rise * i) / 80) < 0.01)
    }
    walk(0, -79)
    walk(-sign * center, 0)
    assert.equal(nearby(map, p)?.room, 'bedroom')
    assert.equal(hallHeight(p.x, p.z), rise)
    walk(-sign * center, 0)
    walk(0, map.start.z - p.z)
    assert.equal(hallHeight(p.x, p.z), 0)
    walk(sign * center, 0)
    assert.ok(Math.hypot(p.x, p.z - map.start.z) < 1e-5)
  }
})
test('gallery ledge and stair railings stop sprinting, with a safe bedroom return spawn', () => {
  const map = layout({ id: 'hall' })
  const p = { ...map.starts.bedroom }
  move(map, p, 0, 1, 3, true)
  assert.ok(p.z < stairs.top)
  assert.equal(hallHeight(p.x, p.z), stairs.rise)
  const q = { x: stairs.center, z: -122, heading: 0 }
  move(map, q, -1, 0, 2, true)
  assert.ok(q.x > stairs.center - stairs.width / 2)
  assert.ok(Math.abs(hallHeight(q.x, q.z) - stairs.rise / 2) < 0.1)
  assert.ok(boomLimit(map, map.starts.bedroom, 100, true) < 60)
})
