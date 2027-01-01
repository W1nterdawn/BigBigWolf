import { castleRooms, stairs, hallHeight, passages } from './castle-plan.js'
import {
  castleZ,
  castleScale,
  gateZ,
  doorZ,
  overlookZ,
  verge,
  bridges,
  riverAt,
  deckHeight,
} from './route.js'
// Widths, depths and doorway points are in each building's local coordinates.
export const entrances = {
  大肥羊学校: ['school', 0, 88, 18],
  喜羊羊家: ['happy', 0, 62, -18],
  美羊羊家: ['beauty', -9, 38, -17],
  懒羊羊家: ['lazy', -34, 31, 16],
  狼堡: ['hall', 0, 54, 42],
}
const footprints = {
  大肥羊学校: [
    [0, 0, 142, 44],
    [0, 25, 38, 13],
    [-92, 28, 40, 69],
    [92, 28, 40, 69],
  ],
  喜羊羊家: [
    [0, 0, 64, 84],
    [0, 51, 36, 21],
  ],
  美羊羊家: [
    [-17, 0, 62, 65],
    [30, 3, 48, 74],
  ],
  懒羊羊家: [
    [-17, 0, 61, 59],
    [31, -3, 40, 50],
  ],
  沸羊羊家: [
    [-18, 0, 63, 58],
    [32, -3, 39, 51],
  ],
  慢羊羊家: [[6, 0, 109, 64]],
}
const furniture = {
  school: [
    [-54, -67, 36, 22],
    [76, 135, 52, 35],
    [-76, 141, 30, 24],
  ],
  happy: [
    [-74, -17, 79, 98],
    [-21, 74, 40, 40],
    [-64, 42, 58, 33],
    [63, -20, 73, 41, -0.24],
  ],
  beauty: [
    [-69, -72, 76, 36],
    [52, 10, 86, 114],
    [96, -69, 27, 27],
  ],
  lazy: [
    [5, -28, 166, 83],
    [41, 45, 24, 16],
  ],
  lab: [
    [0, 25, 140, 37],
    [-58, -66, 72, 36],
    [37, -66, 100, 38],
  ],
  hall: [
    [0, -199, 86, 46],
    [-49, -181, 11, 11],
    [49, -181, 11, 11],
  ],
  bedroom: [
    [-48, -59, 139, 105],
    [109, -121, 63, 36],
  ],
  kitchen: [
    [81, -16, 34, 34],
    [-83, -68, 43, 19],
  ],
  wolfLab: [
    [27, 9, 156, 52],
    [-44, -134, 138, 32],
  ],
}
const { sin, cos, hypot } = Math
const clamp = (x, a, b) => Math.max(a, Math.min(x, b))
function rect(x, z, w, d, yaw = 0) {
  return { x, z, w: w / 2, d: d / 2, c: cos(yaw), s: sin(yaw), reach: hypot(w, d) / 2 }
}
function worldPoint(root, x, z) {
  const a = root.rotation.y,
    k = root.scale.x
  return {
    x: root.position.x + k * (x * cos(a) + z * sin(a)),
    z: root.position.z + k * (z * cos(a) - x * sin(a)),
  }
}
function spawn(x, z, heading = 0, pitch = 0) {
  return { x, z, heading, pitch }
}
export function layout(view) {
  const { id, places } = view
  const boxes = [],
    circles = [],
    doors = [],
    starts = {}
  if (id) {
    for (const args of furniture[id]) boxes.push(rect(...args))
    if (id === 'school')
      for (const x of [-64, 0, 64]) for (const z of [-30, 22, 74]) boxes.push(rect(x, z + 6, 41, 39))
    if (id === 'kitchen') circles.push([0, -24, 59])
    const shell = castleRooms[id]
    if (id === 'hall') {
      const { center, width, top, foot } = stairs
      // Solid balustrades: the only route onto the gallery is up either flight.
      for (const d of [-1, 1]) {
        for (const x of [center - width / 2, center + width / 2])
          boxes.push(rect(d * x, (top + foot) / 2, 4, foot - top))
        const outer = center + width / 2
        boxes.push(rect((d * (outer + shell.half)) / 2, top, shell.half - outer, 5))
      }
      boxes.push(rect(0, top, 2 * center - width, 5))
      for (const door of passages) {
        doors.push({ ...door, range: door.y ? 77 : 53 })
        starts[door.room] = spawn(
          door.x + 44 * sin(door.yaw),
          door.z + (door.y ? 72 : 44) * cos(door.yaw),
          Math.PI - door.yaw,
          -0.08,
        )
      }
    }
    const toHall = shell && id !== 'hall'
    doors.push({
      ...(id === 'school'
        ? { x: -118, z: 113, yaw: Math.PI / 2 }
        : id === 'happy'
          ? { x: 14, z: -98, yaw: 0 }
          : { x: 0, z: shell?.front ?? 154, yaw: Math.PI }),
      room: toHall ? 'hall' : 'exit',
      label: id === 'bedroom' ? '返回二层' : toHall ? '返回大厅' : '返回室外',
      range: 49,
      back: true,
    })
    if (shell)
      return {
        boxes,
        circles,
        doors,
        starts,
        shell,
        heightAt: id === 'hall' ? hallHeight : undefined,
        rearLimit: shell.front - 10,
        bounds: [-shell.half + 24, shell.half - 24, shell.back + 24, shell.front - 15],
        radius: 5,
        eye: 27,
        speed: 78,
        start: spawn(0, shell.front - 86, 0, id === 'hall' ? 0.2 : 0.015),
      }
    return {
      boxes,
      circles,
      doors,
      starts,
      rearLimit: id === 'school' ? 200 : 144,
      bounds: [-109, 109, -87, 139],
      radius: 5,
      eye: 54,
      speed: 68,
      start: spawn(id === 'school' ? 32 : id === 'happy' ? 12 : 0, id === 'school' ? 111 : 72, 0, -0.09),
    }
  }
  if (!places) {
    doors.push({ x: 0, z: 54, room: 'hall', label: '狼堡', range: 107 })
    return {
      boxes,
      circles,
      doors,
      starts,
      castle: true,
      bounds: [-103, 103, 68, 660],
      radius: 9,
      eye: 40,
      speed: 114,
      start: spawn(0, 483, 0, 0.32),
    }
  }
  const { trunks, fences } = view.landscape
  for (const [x, z, r] of trunks) circles.push([x, z, r])
  for (const [x, z, len, a] of fences)
    boxes.push(rect(x + (cos(a) * len) / 2, z - (sin(a) * len) / 2, len + 3, 3, a))
  for (const { name, root } of places) {
    const a = root.rotation.y
    for (const [x, z, w, d] of footprints[name] ?? []) {
      const at = worldPoint(root, x, z)
      boxes.push(rect(at.x, at.z, w * root.scale.x, d * root.scale.x, a))
    }
    const door = entrances[name]
    if (door) {
      const [room, x, z] = door
      doors.push({ ...worldPoint(root, x, z), room, label: name, range: room === 'school' ? 60 : 41 })
      const at = worldPoint(root, x, z + (room === 'school' ? 56 : 37))
      starts[name] = spawn(at.x, at.z, -a, room === 'school' ? 0.32 : 0.18)
    } else if (footprints[name]) {
      const at = worldPoint(root, 0, 74)
      starts[name] = spawn(at.x, at.z, -a, 0.17)
    }
  }
  for (const s of [-1, 1]) {
    boxes.push(rect(s * 192, 235, 356, 11))
    boxes.push(rect(0, 8 + s * 81.5, 33, 10))
    boxes.push(rect(74 + s * 31.4, -93, 29, 3, -s * 0.99))
    for (const k of [-1, 1]) boxes.push(rect(-275 + 20 * s, -253 + 20 * k, 8, 8))
  }
  boxes.push(rect(-39, 192, 24, 25), rect(51, 189, 19, 20), rect(0, castleZ, 146, 44))
  circles.push(
    [74, -133, 12],
    [-99, 168, 6],
    [-68, 141, 5],
    [78, 174, 5],
    [108, 216, 4],
    [-143, 191, 4],
    [139, 150, 4],
    [-104, 261, 8],
  )
  doors.push({ x: 0, z: doorZ, room: 'hall', label: '狼堡', range: 107 * castleScale })
  starts.狼堡 = spawn(0, overlookZ, Math.PI, 0.27)
  starts.狼堡出口 = spawn(0, castleZ - 69, 0, 0.08)
  starts.通往狼堡 = spawn(0, gateZ - 63, Math.PI, 0.08)
  starts.河谷吊桥 = spawn(0, 490, Math.PI, -0.12)
  starts.林间瀑布 = spawn(-475, 666, -0.26, -0.045)
  starts.东岸河湾 = spawn(489, 500, 2.67, -0.18)
  starts.森林空地 = spawn(-261, 811, 1.94, 0.065)
  starts.羊村大门 = spawn(0, 302, 0, 0.14)
  starts.足球场 = spawn(30, 69, -0.32, 0)
  starts.水塔 = spawn(-269, -192, -0.1, 0.57)
  return {
    boxes,
    circles,
    doors,
    starts,
    verge,
    heightAt: deckHeight,
    bounds: [-656, 656, -277, castleZ - 68 * castleScale],
    radius: 3.2,
    eye: 16,
    speed: 49,
    start: spawn(29, 151, 0.13, 0.075),
  }
}

// Resolve the shortest penetration vector, leaving the tangential motion intact.
function resolve(map, p) {
  const [left, right, back, front] = map.bounds
  const r = map.radius
  p.z = clamp(p.z, back, front)
  const edge = map.verge?.(p.z)
  p.x = clamp(p.x, edge ? -edge : left, edge ?? right)
  for (const box of map.boxes) {
    const dx = p.x - box.x,
      dz = p.z - box.z
    if (Math.abs(dx) > box.reach + r || Math.abs(dz) > box.reach + r) continue
    const x = dx * box.c - dz * box.s,
      z = dx * box.s + dz * box.c
    let u = x - clamp(x, -box.w, box.w),
      v = z - clamp(z, -box.d, box.d)
    const depth = hypot(u, v)
    if (depth >= r) continue
    if (depth > 0) {
      u *= r / depth - 1
      v *= r / depth - 1
    } else if (box.w - Math.abs(x) < box.d - Math.abs(z)) u = (x < 0 ? -1 : 1) * (box.w + r) - x
    else v = (z < 0 ? -1 : 1) * (box.d + r) - z
    p.x += box.c * u + box.s * v
    p.z += box.c * v - box.s * u
  }
  for (const [x, z, size] of map.circles) {
    const dx = p.x - x,
      dz = p.z - z,
      limit = r + size
    if (Math.abs(dx) >= limit || Math.abs(dz) >= limit) continue
    const distance = hypot(dx, dz)
    if (distance >= limit) continue
    if (!distance) {
      p.x += limit
      continue
    }
    p.x += dx * (limit / distance - 1)
    p.z += dz * (limit / distance - 1)
  }
}
// Keep side-stepping on a bridge separate from approaching a cliff. Even at
// sprint speed a substep is shorter than the clearance around either end.
function riverLimit(p, oldX, oldZ, r) {
  if (p.z < 480 || p.z > 690) return
  for (const b of bridges) {
    const clearance = b.half - r - 0.8
    if (oldZ > b.near - r && oldZ < b.far + r && Math.abs(oldX - b.x) <= clearance + 1e-6) {
      p.x = clamp(p.x, b.x - clearance, b.x + clearance)
      return
    }
    if (Math.abs(p.x - b.x) <= clearance) return
  }
  const { near, far } = riverAt(p.x)
  if (p.z > near - r && p.z < far + r) p.z = oldZ < (near + far) / 2 ? near - r : far + r
}
export function move(map, p, right, forward, dt, fast = false) {
  const speed = (map.speed * (1 + 0.85 * Number(fast)) * dt) / Math.max(1, hypot(right, forward))
  const dx = (right * cos(p.heading) + forward * sin(p.heading)) * speed
  const dz = (right * sin(p.heading) - forward * cos(p.heading)) * speed
  // A long frame must never skip through a narrow rail or desk.
  const n = Math.max(1, Math.ceil(hypot(dx, dz) / (map.radius * 0.7)))
  for (let j = 0; j < n; j++) {
    const oldX = p.x,
      oldZ = p.z
    p.x += dx / n
    p.z += dz / n
    // Project onto the tangent of a curved map edge. Clamping x alone would
    // pull the player several times faster than walking speed around a bend.
    if (map.verge && Math.abs(p.x) > map.verge(p.z)) {
      const slope = (map.verge(p.z + 1) - map.verge(p.z - 1)) / 2
      p.z += (slope * (Math.abs(p.x) - map.verge(p.z))) / (1 + slope * slope)
    }
    resolve(map, p)
    resolve(map, p)
    if (map.verge) riverLimit(p, oldX, oldZ, map.radius)
  }
}
export function nearby(map, p) {
  return map.doors.find((d) => {
    const dx = d.x - p.x,
      dz = d.z - p.z
    if (hypot(dx, dz) > d.range) return false
    if (d.yaw !== undefined && !d.back && dx * sin(p.heading) - dz * cos(p.heading) < -0.01) return false
    if (d.back) return dx * sin(p.heading) - dz * cos(p.heading) > 0.2 * hypot(dx, dz)
    return true
  })
}

// Clip the horizontal camera arm to the room shell or outdoor collision volumes.
// The remaining distance is taken up vertically to keep the player in frame.
export function boomLimit(map, p, length, indoor) {
  const dx = -sin(p.heading),
    dz = cos(p.heading)
  const pad = map.shell ? 21 : indoor ? 6 : 2
  let limit = length
  if (indoor) {
    const side = (map.shell?.half ?? 119) - pad
    if (dx !== 0) limit = Math.min(limit, ((dx > 0 ? side : -side) - p.x) / dx)
    if (dz !== 0)
      limit = Math.min(limit, ((dz > 0 ? map.rearLimit : pad + (map.shell?.back ?? -100)) - p.z) / dz)
  } else {
    if (map.castle && dz < 0) limit = Math.min(limit, (60 - p.z) / dz)
    for (const box of map.boxes) {
      const x = p.x - box.x,
        z = p.z - box.z
      if (Math.abs(x) > box.reach + limit + pad || Math.abs(z) > box.reach + limit + pad) continue
      const u = x * box.c - z * box.s,
        v = x * box.s + z * box.c
      const du = dx * box.c - dz * box.s || 1e-9,
        dv = dx * box.s + dz * box.c || 1e-9
      const a = (-box.w - pad - u) / du,
        b = (box.w + pad - u) / du
      const c = (-box.d - pad - v) / dv,
        d = (box.d + pad - v) / dv
      const entry = Math.max(Math.min(a, b), Math.min(c, d))
      if (entry >= 0 && entry <= Math.min(Math.max(a, b), Math.max(c, d))) limit = Math.min(limit, entry)
    }
  }
  for (const [x, z, r] of map.circles) {
    const u = x - p.x,
      v = z - p.z,
      t = u * dx + v * dz
    if (t <= 0) continue
    const d = (r + (indoor ? 2 : pad)) ** 2 - (u * dz - v * dx) ** 2
    if (d >= 0) limit = Math.min(limit, t - Math.sqrt(d))
  }
  if (map.shell && map.heightAt) {
    // Shorten before the solid side of a flight or the gallery wall.
    const floor = map.heightAt(p.x, p.z)
    for (let d = 3; d <= limit; d += 3) {
      if (map.heightAt(p.x + d * dx, p.z + d * dz) > floor + 10 + 0.7 * d) return d - 3
    }
  }
  return Math.max(0, limit)
}
