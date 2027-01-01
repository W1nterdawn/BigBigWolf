// Navigation layout for the game. Coordinates are shared by the meshes, doors,
// collisions, camera and floor display, in the local space of each room.
export const castleRooms = {
  hall: { half: 220, back: -348, front: 154, ceiling: 290, title: '一层 · 大厅' },
  kitchen: { half: 178, back: -162, front: 211, ceiling: 170, title: '一层 · 厨房' },
  wolfLab: { half: 178, back: -162, front: 211, ceiling: 170, title: '一层 · 实验室' },
  bedroom: { half: 160, back: -146, front: 194, ceiling: 155, title: '二层 · 卧室' },
}
export const stairs = { center: 138, width: 74, foot: -22, top: -222, rise: 136, steps: 32 }
export const passages = [
  { x: -216, z: 0, yaw: Math.PI / 2, room: 'kitchen', label: '厨房' },
  { x: 216, z: 0, yaw: -Math.PI / 2, room: 'wolfLab', label: '实验室' },
  { x: 0, z: castleRooms.hall.back + 3, y: stairs.rise, yaw: 0, room: 'bedroom', label: '卧室' },
]

export function hallHeight(x, z) {
  const { top, foot, center, width, rise } = stairs
  if (z <= top) return rise
  if (z >= foot || Math.abs(Math.abs(x) - center) > width / 2) return 0
  return (rise * (foot - z)) / (foot - top)
}
