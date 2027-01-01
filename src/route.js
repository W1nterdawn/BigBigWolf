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
  [562, 18, 21],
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
// Narrow gradually before the dense tree line and keep clear of the castle walls.
export function verge(z) {
  return 363 - 213 * smooth(344, 610, z) - 112 * smooth(870, 1160, z)
}
export function bearing(p, returning) {
  const end = returning ? gateZ : doorZ
  const z = returning && p.z <= gateZ + 10 ? gateZ - 40 : !returning && p.z < gateZ - 12 ? gateZ : end
  const heading = Math.atan2(-p.x, p.z - z)
  const distance = returning ? Math.hypot(p.x, p.z - end) : Math.hypot(p.x, p.z - z) + Math.abs(end - z)
  return { heading, meters: Math.round(distance / 10) }
}
