import { castleZ, gateZ, pathAt, bridges, riverAt, bankStep, falls } from './route.js'
// North-up map uses the actual path samples and building transforms.
export function plan(village) {
  const paper = document.createElement('canvas')
  paper.width = 960
  paper.height = 900
  const ctx = paper.getContext('2d')
  ctx.translate(paper.width / 2, 180)
  ctx.scale(0.42, 0.42)
  const forest = ctx.createLinearGradient(0, 580, 0, 1190)
  forest.addColorStop(0, '#9ccc60')
  forest.addColorStop(0.5, '#57906a')
  forest.addColorStop(1, '#45436b')
  ctx.fillStyle = forest
  ctx.fillRect(-1200, -440, 2400, 2160)
  // Layered contour bands flank the same road that the player walks on.
  for (const d of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = 490 + i * 110
      const { x } = pathAt(z)
      const center = x + d * (290 + 70 * Math.cos(i * 1.3 + d))
      for (let r = 0; r < 3; r++) {
        ctx.fillStyle = r === 0 ? '#19564625' : '#d0f6ab18'
        ctx.beginPath()
        ctx.ellipse(center, z, 124 - r * 20, 116 - r * 20, d * 0.65, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }
  ctx.strokeStyle = '#f5f3c8'
  ctx.lineWidth = 5
  for (const [x, z, len, angle] of village.landscape.fences) {
    ctx.beginPath()
    ctx.moveTo(x, z)
    ctx.lineTo(x + Math.cos(angle) * len, z - Math.sin(angle) * len)
    ctx.stroke()
  }
  for (const [x, z, r] of village.landscape.trunks) {
    ctx.fillStyle = z < 680 ? '#63a347' : z < 990 ? '#306253' : '#33375b'
    ctx.beginPath()
    ctx.arc(x, z, r + 11, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#ffe0a0'
  for (const { width, points } of village.landscape.paths) {
    ctx.lineWidth = width
    ctx.beginPath()
    for (const p of points) ctx.lineTo(p.x, p.z)
    ctx.stroke()
  }
  ctx.beginPath()
  for (let x = -1200; x <= 1200; x += bankStep) ctx.lineTo(x, riverAt(x).near)
  for (let x = 1200; x >= -1200; x -= bankStep) ctx.lineTo(x, riverAt(x).far)
  ctx.closePath()
  ctx.lineWidth = 14
  ctx.strokeStyle = '#f5d298'
  ctx.stroke()
  ctx.fillStyle = '#36acd7'
  ctx.fill()
  ctx.lineWidth = 5
  ctx.strokeStyle = '#92e7ed'
  ctx.stroke()
  for (const { x, near, far, half } of bridges) {
    const w = half + 3
    ctx.fillStyle = '#fcd58e'
    ctx.fillRect(x - w, near - 5, 2 * w, far - near + 10)
    ctx.strokeStyle = '#855437'
    ctx.strokeRect(x - w, near - 5, 2 * w, far - near + 10)
    for (let z = near + 11; z < far; z += 16) {
      ctx.fillStyle = '#b27a46'
      ctx.fillRect(x - w, z, 2 * w, 3)
    }
  }
  ctx.fillStyle = '#4a7473'
  ctx.beginPath()
  ctx.arc(falls.x, falls.z - 11, 44, 0, 2 * Math.PI)
  ctx.fill()
  ctx.strokeStyle = '#e6fffe'
  ctx.lineWidth = 9
  for (const d of [-1, 0, 1]) {
    ctx.beginPath()
    ctx.moveTo(falls.x + 16 * d, falls.z - 22)
    ctx.lineTo(falls.x + 18 * d, falls.z + 22)
    ctx.stroke()
  }
  ctx.fillStyle = '#6aa745'
  ctx.fillRect(-48, -70, 96, 155)
  ctx.lineWidth = 4
  ctx.strokeStyle = '#f7fbd0'
  ctx.strokeRect(-48, -70, 96, 155)
  ctx.beginPath()
  ctx.arc(0, 8, 16, 0, Math.PI * 2)
  ctx.stroke()
  ctx.strokeStyle = '#446b52'
  ctx.beginPath()
  ctx.moveTo(-300, 235)
  ctx.lineTo(-21, 235)
  ctx.moveTo(21, 235)
  ctx.lineTo(300, 235)
  ctx.stroke()
  ctx.save()
  ctx.translate(0, castleZ)
  ctx.fillStyle = '#8668a9'
  ctx.strokeStyle = '#fff5da'
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.moveTo(-64, 34)
  for (const [x, z] of [
    [-64, -18],
    [-44, -49],
    [-24, -18],
    [-24, 0],
    [24, 0],
    [24, -18],
    [44, -49],
    [64, -18],
    [64, 34],
  ])
    ctx.lineTo(x, z)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = '#ffdc73'
  ctx.fillRect(-9, 12, 18, 20)
  ctx.restore()
  for (const { root, name, area } of village.places) {
    if (area) continue
    if (name === '羊村大门') {
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#fff3c4'
        ctx.fillRect(side * 31 - 14, gateZ - 21, 28, 42)
        ctx.fillStyle = '#aa5935'
        ctx.fillRect(side * 31 - 9, gateZ - 17, 18, 34)
      }
      continue
    }
    ctx.save()
    ctx.translate(root.position.x, root.position.z)
    ctx.rotate(-root.rotation.y)
    const w = name === '大肥羊学校' ? 150 : 73
    const h = 58
    ctx.fillStyle =
      {
        喜羊羊家: '#ffc43a',
        美羊羊家: '#ff8da4',
        懒羊羊家: '#b57143',
        沸羊羊家: '#507bb0',
        慢羊羊家: '#7c9ebb',
        水塔: '#8997a9',
      }[name] ?? '#ec8152'
    ctx.strokeStyle = '#fff5da'
    ctx.lineWidth = 7
    ctx.lineJoin = 'round'
    ctx.strokeRect(-w / 2, -h / 2, w, h)
    ctx.fillRect(-w / 2, -h / 2, w, h)
    ctx.restore()
  }
  return paper
}

// A taller cut of the minimap shows the whole walk in the location picker.
export function overview(canvas, paper, pos) {
  const ctx = canvas.getContext('2d')
  const cx = canvas.width / 2
  ctx.drawImage(paper, cx - paper.width / 2, 0)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = 'bold 36px sans-serif'
  for (const [text, x, y, color] of [
    ['羊村', cx, 46, '#15533d'],
    ['瀑布', cx - 230, 335, '#216877'],
    ['河湾', cx + 226, 335, '#216877'],
    ['森林', cx - 150, 559, '#1c553e'],
    ['狼堡', cx, 802, '#332a55'],
  ]) {
    ctx.strokeStyle = color
    ctx.lineWidth = 60
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(x - 39, y)
    ctx.lineTo(x + 39, y)
    ctx.stroke()
    ctx.fillStyle = 'white'
    ctx.fillText(text, x, y)
  }
  if (!pos) return
  ctx.save()
  ctx.translate(cx + pos.x * 0.42, 180 + pos.z * 0.42)
  ctx.rotate(pos.heading)
  ctx.fillStyle = '#18436940'
  ctx.beginPath()
  ctx.arc(0, 0, 46, 0, 2 * Math.PI)
  ctx.fill()
  ctx.fillStyle = '#0b516a'
  ctx.strokeStyle = 'white'
  ctx.lineWidth = 8
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(0, -32)
  ctx.lineTo(23, 22)
  ctx.lineTo(0, 13)
  ctx.lineTo(-23, 22)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}
