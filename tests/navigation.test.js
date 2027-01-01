import { gateZ, doorZ, overlookZ, opening, pathAt, bearing, dusk, bridges, riverAt } from '../src/route.js'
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
test('the same outdoor map permits a round trip from inside the gate to the castle door', () => {
  const p = { ...village.starts.通往狼堡 }
  const original = p.z
  assert.ok(original < gateZ)
  assert.equal(opening(p.x, p.z), 0)
  move(village, p, 0, 1, (gateZ - original) / village.speed)
  assert.equal(opening(p.x, p.z), 1)
  assert.equal(nearby(village, p), undefined)
  move(village, p, 0, 1, 14, true)
  assert.ok(p.z < doorZ && p.z > doorZ - 8)
  assert.equal(nearby(village, p)?.room, 'hall')
  assert.equal(opening(p.x, p.z), 0)
  const back = { ...village.starts.狼堡出口 }
  assert.ok(back.heading === 0 && !nearby(village, back))
  move(village, back, 0, 1, (back.z - original) / village.speed)
  assert.ok(Math.abs(back.z - original) < 1e-6)
})

test('the gate opens from both sides, but sprinting through the fence is blocked', () => {
  for (const d of [-1, 1]) {
    const p = { x: d * 26, z: gateZ + 55, heading: 0 }
    move(village, p, 0, 1, 1, true)
    assert.ok(p.z > gateZ)
    assert.equal(opening(0, gateZ + d * 34), opening(0, gateZ - d * 34))
    assert.ok(boomLimit(village, { x: p.x, z: gateZ + 30, heading: Math.PI }, 45, false) < 30)
  }
  assert.equal(boomLimit(village, { x: 0, z: gateZ + 10, heading: Math.PI }, 45, false), 45)
})

test('the route fits both straight walking and its curved centerline and stays inside the terrain', () => {
  for (let z = gateZ; z < doorZ; z += 2) {
    const { x, half } = pathAt(z)
    assert.ok(Math.abs(x) <= half && Math.abs(x) + half <= village.verge(z))
    assert.ok(dusk(z) >= 0 && dusk(z) <= 1)
  }
  assert.ok(Math.abs(village.starts.狼堡.z - overlookZ) < 1e-6)
  assert.equal(dusk(doorZ), 1)
  assert.equal(dusk(gateZ), 0)
})

test('outdoor guidance aims through the gate, and looks back from the castle', () => {
  const p = { ...village.start }
  const guide = bearing(p, false)
  p.heading = guide.heading
  move(village, p, 0, 1, Math.hypot(p.x, p.z - gateZ) / village.speed)
  assert.ok(Math.abs(p.x) < 1e-6 && Math.abs(p.z - gateZ) < 1e-6)
  assert.ok(Math.abs(bearing(village.starts.狼堡出口, true).heading) < 1e-6)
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

test('all three crossings carry a sprint in both directions and the rail blocks strafing', () => {
  assert.equal(bridges.length, 3)
  for (const { x, near, far, half } of bridges) {
    const p = { x, z: near - 17, heading: Math.PI }
    const center = (near + far) / 2
    const run = (distance) => move(village, p, 0, 1, distance / (village.speed * 1.85), true)
    run(center - p.z)
    assert.ok(Math.abs(p.z - center) < 1e-6)
    assert.ok(village.heightAt(x, p.z) < -1)
    for (const d of [-1, 1]) {
      move(village, p, d, 0, 1, true)
      assert.ok(Math.abs(p.x - x) + village.radius < half)
      assert.ok(Math.abs(p.z - center) < 1e-6)
    }
    run(far - center + 25)
    assert.ok(p.z > far + 20)
    assert.equal(village.heightAt(p.x, p.z), 0)
    p.heading = 0
    run(far - near + 50)
    assert.ok(p.z < near - 20)
  }
})
test('open banks stay walkable away from the road while cliffs block the water', () => {
  for (let x = -640; x <= 640; x += 8) {
    if (bridges.some((b) => Math.abs(x - b.x) <= b.half)) continue
    const { near, far } = riverAt(x)
    for (const north of [true, false]) {
      const p = { x, z: north ? 430 : 760, heading: north ? Math.PI : 0 }
      move(village, p, 0, 1, 4, true)
      assert.ok(Math.abs(p.x - x) < 1e-5)
      assert.ok(Math.abs(p.z - (north ? near - village.radius : far + village.radius)) < 1e-5)
    }
  }
  for (const x of [-620, 620]) {
    const p = { x, z: 750, heading: Math.PI }
    move(village, p, 0, 1, 1, true)
    assert.ok(p.z > 840 && Math.abs(p.x - x) < 0.001)
  }
})
test('guidance aims at the nearby landing and along the bridge before pointing to the destination', () => {
  for (const { x, near, far } of bridges) {
    for (const back of [true, false]) {
      const d = back ? -1 : 1
      const p = { x: x + 65, z: back ? far + 79 : near - 79 }
      const { heading, meters } = bearing(p, back)
      assert.ok(meters > 0)
      assert.ok(Math.abs(heading - Math.atan2(-65, -d * 65)) < 1e-6)
      p.x = x
      p.z = (near + far) / 2
      assert.ok(Math.abs(Math.cos(bearing(p, back).heading) + d) < 1e-6)
    }
  }
})
test('outdoor landmarks are on dry ground and the forest edge never accelerates the player', () => {
  for (const label of ['河谷吊桥', '林间瀑布', '东岸河湾', '森林空地']) {
    const p = { ...village.starts[label] }
    move(village, p, 0, 0, 0)
    assert.deepEqual(p, village.starts[label])
  }
  const p = { x: 605, z: 905, heading: Math.PI }
  for (let i = 0; i < 180; i++) {
    const { x, z } = p
    move(village, p, 0, 1, 1 / 30)
    assert.ok(Math.hypot(p.x - x, p.z - z) < village.speed / 30 + 0.04)
  }
})
