import * as T from 'three'
import { group, box, ball, arch, face, ring, mesh, paint } from './kit.js'

// Match the pointed outline of the exterior, with separate hinges at the jambs.
function castleExit(root, door) {
  const frame = [
    [-37, 0],
    [-37, 83],
    [-22, 98],
    [0, 110],
    [22, 98],
    [37, 83],
    [37, 0],
  ]
  face(root, 0x343360, 0, 0, 0, frame, 2, 0.6)
  face(
    root,
    new T.MeshBasicMaterial({ color: 0x9cb8ff }),
    0,
    0,
    2.1,
    frame.map(([x, y]) => [x * 0.82, y * 0.92]),
    0.4,
  )
  const panels = []
  for (const side of [-1, 1]) {
    const hinge = group(root, side * 31, 0, 3)
    panels.push({ hinge, side })
    const panel = group(hinge, -side * 31)
    const half = [
      [0.18, 0],
      [31, 0],
      [31, 80],
      [19, 93],
      [0.18, 102],
    ]
    face(
      panel,
      0x543970,
      0,
      0,
      0,
      half.map(([x, y]) => [side * x, y]),
      1.8,
      0.12,
    )
    // Relief is split at the seam so both leaves open independently.
    const pad = [
      [0.24, 21],
      [7, 22],
      [13, 25],
      [15, 32],
      [13, 39],
      [8, 44],
      [0.24, 46],
    ]
    face(
      panel,
      0x20132e,
      0,
      0,
      1.9,
      pad.map(([x, y]) => [side * x, y]),
      0.55,
      0.13,
    )
    for (const [x, y, w, h, tilt] of [
      [10, 58, 8, 11, 0.25],
      [22, 40, 5.4, 8, 0.58],
    ]) {
      for (const [c, z, extra] of [
        [0x765489, 1.9, 0.6],
        [0x21102c, 2.2, 0],
      ]) {
        ball(panel, c, x * side, y, z, w + extra, h + extra, 0.5, 24).rotation.z = -side * tilt
      }
    }
    for (let y = 8; y <= 78; y += 17.5) ball(root, 0x8179bc, side * 34, y, 2.3, 1.36, 1.36, 0.75)
  }
  root.traverse((m) => {
    m.castShadow = false
  })
  return {
    root,
    door,
    open: (t) => {
      for (const { hinge, side } of panels) hinge.rotation.y = side * t * 1.35
    },
  }
}

// Gameplay doors share positions and destinations with the navigation triggers.
export function passage(view, door) {
  const { dark } = view
  const root = group(view.scene, door.x, 0, door.z, door.yaw)
  if (view.id === 'hall') return castleExit(root, door)
  if (view.hinge) {
    // The bedroom already has a modeled door, so add only the light behind it.
    box(root, new T.MeshBasicMaterial({ color: 0xfff3c7 }), 0, 40, -1, 59, 80, 0.4).castShadow = false
    return {
      door,
      root,
      open: (t) => {
        view.hinge.rotation.y = -1.45 * t
      },
    }
  }
  const trim = dark ? 0x514676 : 0x88472d
  const wood = dark ? 0x604479 : 0xd88441
  const metal = dark ? 0xafa1df : 0xffce75
  const brass = new T.MeshBasicMaterial({ color: 0xffd680 })
  const light = new T.MeshBasicMaterial({ color: dark ? 0xb9cdff : 0xfff9cc })
  arch(root, trim, 0, 0, 0, 51, 88, 2)
  arch(root, metal, 0, 0, 2, 45, 85, 0.7)
  arch(root, light, 0, 0, 2.8, 40, 82, 0.4)
  const hinge = group(root, -20, 0, 3.4)
  const leaf = group(hinge, 20)
  arch(leaf, wood, 0, 0, 0, 40, 82, 1.3)
  for (const x of [-12, -6, 0, 6, 12]) box(leaf, trim, x, 31, 1.32, 0.42, 61, 0.14)
  for (const y of [8, 47]) {
    box(leaf, trim, 0, y, 1.8, 39, 4, 1)
    for (const x of [-16, 16]) ball(leaf, metal, x, y, 2.3, 0.9)
  }
  ball(leaf, light, 0, 64, 1.6, 10, 10, 0.5, 24)
  ring(leaf, trim, 0, 64, 2, 10, 1.6, false)
  for (const a of [-1, 1]) box(leaf, trim, 0, 64, 2, 1.4, 20, 1).rotation.z = (a * Math.PI) / 4
  box(leaf, trim, 13, 31, 2, 6, 12, 1.7, 0.7)
  ball(leaf, brass, 13, 32, 4, 2.6)
  const map = paint(
    (c, w, h) => {
      c.fillStyle = dark ? '#292044' : '#155549'
      c.fillRect(0, 0, w, h)
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.font = 'bold 72px sans-serif'
      c.fillStyle = '#fff6cf'
      c.fillText(door.label, w / 2, h / 2, w - 42)
    },
    384,
    104,
  )
  box(root, metal, 0, 94, 2, 49, 15, 3, 1.5)
  mesh(root, new T.PlaneGeometry(46, 12.5), new T.MeshBasicMaterial({ map }), 0, 94, 3.6)
  box(root, trim, 0, 0.24, 10, 47, 0.45, 18)
  box(root, dark ? 0x8a5076 : 0x278779, 0, 0.5, 10, 44, 0.2, 15)
  for (const x of [-19, 19]) box(root, metal, x, 0.62, 10, 1, 0.16, 15)
  root.traverse((m) => {
    m.castShadow = false
  })
  return {
    door,
    root,
    open: (t) => {
      hinge.rotation.y = -1.45 * t
    },
  }
}
