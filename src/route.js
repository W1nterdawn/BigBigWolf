// Gameplay coordinates. The two reference views have no common measurement.
// +Z leads out through the village gate towards the front of the castle.
export const gateZ = 238
export const castleZ = 1270
export const castleScale = 15 / 39
export const doorZ = castleZ - 54 * castleScale
export const overlookZ = castleZ - 356
export const smooth = (a, b, z) => {
  const t = Math.max(0, Math.min(1, (z - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const dusk = (z) => smooth(610, 1100, z)
export const opening = (x, z) => 1 - smooth(23, 56, Math.hypot(x, z - gateZ))

const bends = [
  [gateZ, 0, 14],
  [322, -9, 17],
  [435, 2, 18],
  [504, 0, 16],
  [670, 0, 16],
  [705, 1, 18],
  [845, -17, 20],
  [1000, 4, 20],
  [1100, 0, 22],
  [castleZ, 0, 30],
]
export function pathAt(z) {
  for (let i = 1; i < bends.length; i++) {
    const [next, x, w] = bends[i]
    if (z <= next) {
      const [prev, a, b] = bends[i - 1]
      const t = smooth(prev, next, z)
      return { x: a + (x - a) * t, half: b + (w - b) * t }
    }
  }
  return { x: 0, half: 30 }
}
// A shared bank profile for the terrain mesh, map, landings and collision checks.
// The three level stretches leave room for the end posts on either side.
const profile = [
  [-840, 526, 630],
  [-640, 556, 662],
  [-520, 502, 660],
  [-420, 556, 630],
  [-340, 556, 630],
  [-220, 500, 598],
  [-120, 520, 634],
  [-40, 528, 660],
  [40, 528, 660],
  [160, 566, 676],
  [260, 520, 636],
  [340, 542, 616],
  [420, 542, 616],
  [540, 490, 674],
  [680, 548, 632],
  [840, 508, 602],
]
export const bankStep = 20
function sample(x, side) {
  for (let i = 1; i < profile.length; i++) {
    const a = profile[i - 1],
      b = profile[i]
    if (x <= b[0]) return a[side] + (b[side] - a[side]) * smooth(a[0], b[0], x)
  }
  return profile.at(-1)[side]
}
export function riverAt(x) {
  const a = Math.floor(x / bankStep) * bankStep
  const t = (x - a) / bankStep
  const at = (side) => sample(a, side) * (1 - t) + sample(a + bankStep, side) * t
  return { near: at(1), far: at(2) }
}
export const bridges = [-380, 0, 380].map((x) => ({ x, half: x === 0 ? 16 : 11, ...riverAt(x) }))
export const falls = { x: -520, z: riverAt(-520).near }
export function deckHeight(x, z) {
  if (z < 528 || z > 660) return 0
  for (const b of bridges) {
    if (Math.abs(x - b.x) > b.half || z < b.near || z > b.far) continue
    const t = (z - b.near) / (b.far - b.near)
    return -4 * t * (1 - t) * (b.x === 0 ? 3 : 1.5)
  }
  return 0
}
export function verge(z) {
  return 363 + 293 * smooth(255, 405, z) - 618 * smooth(860, 1110, z)
}
// Choose the nearest landing on the current bank, then aim along the deck
// until the player has cleared its far end.
export function bearing(p, returning) {
  const end = returning ? gateZ : doorZ
  const { near, far } = riverAt(p.x)
  const d = returning ? -1 : 1
  const points = []
  if (!returning && p.z < gateZ - 12) points.push([0, gateZ])
  if (returning ? p.z > near - 5 : p.z < far + 5) {
    const bridge = bridges.reduce((a, b) => (Math.abs(p.x - a.x) < Math.abs(p.x - b.x) ? a : b))
    const entry = returning ? bridge.far : bridge.near
    const exit = returning ? bridge.near : bridge.far
    if ((entry - p.z) * d > 15 || Math.abs(p.x - bridge.x) > bridge.half - 4)
      points.push([bridge.x, entry - d * 14])
    points.push([bridge.x, exit + d * 14])
  }
  points.push([0, end])
  let distance = 0,
    x = p.x,
    z = p.z
  for (const [tx, tz] of points) {
    distance += Math.hypot(tx - x, tz - z)
    x = tx
    z = tz
  }
  const [tx, tz] = points[0]
  const heading = Math.atan2(tx - p.x, p.z - (returning && p.z <= gateZ + 10 ? gateZ - 40 : tz))
  return { heading, meters: Math.round(distance / 10) }
}
