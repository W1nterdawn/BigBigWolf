import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createPlayer, createFollowCamera } from '../src/follow.js'
import { layout } from '../src/navigation.js'
import { parseModel } from '../src/local-model.js'

const village = layout({ places: [], landscape: { trunks: [], fences: [] } })
const pose = { x: 0, z: 150, pitch: 0, heading: 0 }
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-5, actual + ' != ' + expected)
const box = () => new T.Mesh(new T.BoxGeometry(1, 2, 1), new T.MeshBasicMaterial())

test('third-person camera sits behind the player and frames feet and head in landscape and portrait', () => {
  for (const aspect of [390 / 844, 1120 / 700]) {
    const cam = new T.PerspectiveCamera(60, aspect, 0.1, 4000)
    const rig = createFollowCamera()
    for (const heading of [0, Math.PI / 2, -0.9, Math.PI]) {
      rig.place(cam, village, { ...pose, heading }, 15, 0, 1 / 60, true, false)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      const feet = new T.Vector3(0, 0, pose.z).project(cam)
      const head = new T.Vector3(0, 15, pose.z).project(cam)
      near(feet.x, 0)
      assert.ok(feet.y > -0.89 && head.y < 0.3 && head.y - feet.y > 0.38)
      assert.ok(Math.cos(heading) * (cam.position.z - pose.z) - Math.sin(heading) * cam.position.x > 20)
    }
  }
})

test('zoom, indoor obstruction and respawn reframe without smoothing through a wall', () => {
  const cam = new T.PerspectiveCamera()
  const rig = createFollowCamera(),
    room = layout({ id: 'hall' })
  const place = (z, snap = false) => rig.place(cam, room, { ...pose, z }, 33, 0, 1 / 60, snap, false)
  place(20, true)
  const initial = cam.position.z
  rig.zoom(400)
  for (let i = 0; i < 70; i++) place(20)
  assert.ok(cam.position.z > initial + 15)
  place(136)
  assert.ok(cam.position.z <= 144)
  place(20)
  assert.ok(cam.position.z < initial)
  rig.resetZoom()
  place(20, true)
  near(cam.position.z, initial)
})

test('model feet sit at ground level at every scale and the same instance follows scene changes', () => {
  const actor = createPlayer()
  const model = box()
  model.position.set(12, 7, -3)
  actor.setModel(model)
  for (const [height, floor] of [
    [15, 0.34],
    [33, 11.55],
    [39, 0.34],
  ]) {
    const room = new T.Scene()
    room.add(actor.root)
    actor.animate(pose, 0, 0, height, floor, 0.016, false, true, false)
    const bounds = new T.Box3().setFromObject(actor.root)
    near(bounds.min.y, floor)
    near(bounds.max.y, floor + height)
    near(bounds.getCenter(new T.Vector3()).z, pose.z)
    assert.equal(room.getObjectById(model.id), model)
    near(actor.root.rotation.y, Math.PI)
  }
  assert.throws(() => actor.setModel(new T.Group()))
  assert.ok(actor.root.getObjectById(model.id))
})

test('turning follows travel, a stationary camera orbit leaves facing unchanged', () => {
  const actor = createPlayer()
  actor.setModel(box())
  actor.animate(pose, 0, 0, 15, 0, 0.016, false, true, false)
  for (let i = 0; i < 50; i++) actor.animate(pose, 1, 0, 15, 0, 0.016, false, false, false)
  near(actor.root.rotation.y, Math.PI / 2)
  actor.animate({ ...pose, heading: 2 }, 0, 0, 15, 0, 0.016, false, false, false)
  near(actor.root.rotation.y, Math.PI / 2)
})

test('idle, walking and running select model clips by actual motion', () => {
  const actor = createPlayer()
  const model = box()
  const clips = ['Idle', 'Walk', 'Run'].map(
    (name, index) =>
      new T.AnimationClip(name, 1, [new T.NumberKeyframeTrack('.position[y]', [0, 1], [index, index])]),
  )
  actor.setModel(model, clips)
  for (const [motion, sprint, value] of [
    [0, false, 0],
    [1, false, 1],
    [1, true, 2],
    [0, true, 0],
  ]) {
    for (let i = 0; i < 20; i++) actor.animate(pose, 0, motion, 15, 0, 0.016, sprint, false, false)
    near(model.position.y, value)
  }
})

test('corrupt GLB files are rejected before replacing the player', async () => {
  await assert.rejects(parseModel(new ArrayBuffer(12)))
  await assert.rejects(parseModel(new ArrayBuffer(20)))
})

test('the football goal shortens the boom instead of passing between the camera and the player', () => {
  const cam = new T.PerspectiveCamera()
  createFollowCamera().place(cam, village, { ...pose, z: 100, heading: Math.PI }, 15, 0, 1 / 60, true, false)
  assert.ok(cam.position.z > 94.5 && cam.position.z < 100)
  assert.ok(cam.position.y > 15)
})

function exampleGLB(external = false) {
  const vertices = new Float32Array([-1, 0, 0, 1, 0, 0, 0, 2, 0])
  const mesh = {
    asset: { version: '2.0' },
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: 'VEC3', min: [-1, 0, 0], max: [1, 2, 0] },
    ],
    bufferViews: [{ buffer: 0, byteLength: vertices.byteLength }],
    buffers: [
      { byteLength: vertices.byteLength, uri: external ? 'https://example.invalid/external.bin' : undefined },
    ],
  }
  const json = new TextEncoder().encode(JSON.stringify(mesh))
  const length = Math.ceil(json.length / 4) * 4
  const bytes = new ArrayBuffer(28 + length + vertices.byteLength)
  new Uint32Array(bytes, 0, 5).set([0x46546c67, 2, bytes.byteLength, length, 0x4e4f534a])
  const data = new Uint8Array(bytes, 20, length)
  data.fill(32)
  data.set(json)
  new Uint32Array(bytes, 20 + length, 2).set([vertices.byteLength, 0x004e4942])
  new Float32Array(bytes, 28 + length).set(vertices)
  return bytes
}

test('an embedded GLB can be loaded and fitted to player height', async () => {
  const player = createPlayer()
  const { scene, animations } = await parseModel(exampleGLB())
  player.setModel(scene, animations)
  player.animate(pose, 0, 0, 33, 0, 0.016, false, true, false)
  const bounds = new T.Box3().setFromObject(player.root)
  near(bounds.max.y, 33)
  near(bounds.min.y, 0)
})

test('external model dependencies are blocked', async () => {
  await assert.rejects(parseModel(exampleGLB(true)), /内嵌/)
})

test('analog movement scales the walk cycle by actual distance', () => {
  const actor = createPlayer()
  const body = box()
  const clip = new T.AnimationClip('Walk', 1, [new T.NumberKeyframeTrack('.position[y]', [0, 1], [0, 1])])
  actor.setModel(body, [clip])
  actor.animate(pose, 0, 0.25, 15, 0, 0.1, false, false, false, 10)
  near(body.position.y, 0.025)
  actor.animate(pose, 0, 1, 15, 0, 0.1, false, false, false, 10)
  near(body.position.y, 0.125)
})
