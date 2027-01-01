import { castleRooms, stairs } from './castle-plan.js'
import * as T from 'three'
import { createMouseLook } from './mouse-look.js'
import { cameraSettings, createAim, stickResponse, touchDelta } from './controls.js'
import { viewport } from './viewport.js'
import { shade } from './kit.js'
import { passage } from './portals.js'
import { layout, move, nearby } from './navigation.js'
import { createPlayer, createFollowCamera } from './follow.js'

const $ = (id) => document.getElementById(id)
const clamp = T.MathUtils.clamp
const controls = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ShiftLeft',
  'ShiftRight',
])

// North-up map uses the actual path samples and building transforms.
function plan(village) {
  const paper = document.createElement('canvas')
  paper.width = paper.height = 360
  const ctx = paper.getContext('2d')
  ctx.translate(180, 180)
  ctx.scale(0.42, 0.42)
  ctx.fillStyle = '#9ccc60'
  ctx.fillRect(-440, -440, 880, 880)
  ctx.fillStyle = '#63a347'
  for (const [x, z, r] of village.landscape.trunks) {
    ctx.beginPath()
    ctx.arc(x, z, r + 11, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.lineCap = 'round'
  ctx.strokeStyle = '#ffe0a0'
  for (const { width, points } of village.landscape.paths) {
    ctx.lineWidth = width
    ctx.beginPath()
    for (const p of points) ctx.lineTo(p.x, p.z)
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
  ctx.lineTo(300, 235)
  ctx.stroke()
  for (const { root, name, area } of village.places) {
    if (area) continue
    ctx.save()
    ctx.translate(root.position.x, root.position.z)
    ctx.rotate(-root.rotation.y)
    const w = name === '大肥羊学校' ? 150 : name === '羊村大门' ? 45 : 73
    const h = name === '羊村大门' ? 22 : 58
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

function enclosure(view) {
  // Neutral surfaces close the open model for 360° viewing only.
  const g = new T.Group()
  const material = new T.MeshBasicMaterial({ color: view.dark ? 0x292039 : 0xe2c8ac })
  const {
    half,
    back: end,
    front,
    ceiling: height,
  } = castleRooms[view.id] ?? { half: 120, back: -101, front: 155, ceiling: 139 }
  const back = new T.Mesh(new T.PlaneGeometry(2 * half + 2, height + 4), material)
  back.position.set(0, height / 2, front)
  back.rotation.y = Math.PI
  const ceiling = new T.Mesh(
    new T.PlaneGeometry(2 * half + 2, front - end + 2),
    new T.MeshBasicMaterial({ color: view.dark ? 0x1d172c : 0xffecd1 }),
  )
  ceiling.position.set(0, height, (front + end) / 2)
  ceiling.rotation.x = Math.PI / 2
  g.add(back, ceiling)
  view.scene.add(g)
  return g
}

export function createWalk(village, update, travel) {
  let active = false,
    current,
    route,
    pos,
    action,
    lastTime = 0
  const player = createPlayer()
  const contact = shade(player.root, 0, 0, 0, 0.4, 0.26)
  contact.visible = false
  const follow = createFollowCamera()
  let following = true,
    resetArm = true,
    opening = null,
    portal
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const aim = createAim()
  function perspective() {
    aim.clear()
    document.body.classList.toggle('following', active && following)
    $('perspective').hidden = !active
    $('perspective').setAttribute('aria-pressed', String(following))
    $('perspective').title = (following ? '切到第一人称 (V)' : '切到第三人称跟随 (V)') + ' · P 载入本地模型'
    $('perspective').setAttribute('aria-label', $('perspective').title)
    player.root.visible = active && following
    resetArm = true
    update()
  }
  $('perspective').onclick = () => {
    following = !following
    perspective()
  }
  function findExit() {
    if (!current.id || opening) return
    aim.clear()
    let { door } = portal
    if (route.heightAt && pos.z < stairs.foot) {
      const side = pos.x < 0 ? -1 : 1
      if (pos.z <= stairs.top) {
        const x = side * stairs.center
        door = Math.abs(pos.x - x) > stairs.width / 2 - 10 ? { x, z: stairs.top - 36 } : { x, z: stairs.foot }
      } else door = { x: pos.x, z: stairs.foot + 10 }
    }
    pos.heading = Math.atan2(door.x - pos.x, pos.z - door.z)
    pos.pitch = 0
    resetArm = true
    update()
  }
  $('findExit').onclick = findExit
  const records = new WeakMap(),
    keys = new Set()
  const paper = plan(village),
    ctx = $('map').getContext('2d')
  const stick = $('stick'),
    thumb = stick.firstElementChild
  let stickId = null,
    origin,
    radius,
    boost = 0,
    sprinting = false,
    stride = 0,
    strafe = 0,
    drag = null
  const touch =
    matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches)
  document.body.classList.toggle('touch', touch)
  const hints = {
    ready: '点击或 WASD 环视　C 切换模式',
    fixed: 'WASD 移动　← → 转向　C 自由视角',
    paused: '点击画面或按 WASD 继续',
    menu: '鼠标操作菜单　·　视角已暂停',
    locked: 'WASD 移动　Shift 跑　C 固定视角　V 人称　R 回正　E 互动　按住 Alt 操作菜单',
    edge: '鼠标移至左右边缘持续转向　Alt 菜单',
  }
  const mouse = createMouseLook($('stage'), turn, halt, (state) => {
    document.body.classList.toggle('mouse-locked', state === 'locked')
    $('walkHelp').textContent = touch && state !== 'locked' ? '左侧摇杆移动 · 滑动环视' : hints[state]
  })
  const settings = cameraSettings(touch, mouse, halt)
  function turn(yaw, pitch) {
    if (opening) return
    aim.add(yaw * settings.speed, pitch * settings.speed)
    update()
  }
  function halt() {
    keys.clear()
    aim.clear()
    resetStick()
    drag = null
    mouse.leave()
    lastTime = 0
  }
  function show(view, reset = false, place) {
    halt()
    opening = null
    current = view
    view.scene.add(player.root)
    perspective()
    $('findExit').hidden = !active || !view.id
    $('findExit').querySelector('span').textContent = '看向门'
    if (!records.has(view)) {
      const route = layout(view)
      const shell = view.id ? enclosure(view) : null
      records.set(view, {
        route,
        pos: { ...route.start },
        shell,
        portal: view.id
          ? passage(
              view,
              route.doors.find((door) => door.back),
            )
          : null,
      })
    }
    const record = records.get(view)
    portal = record.portal
    if (portal) {
      portal.root.visible = active
      portal.open(0)
    }
    route = record.route
    $('floor').hidden = !active || !route.shell
    pos = record.pos
    if (record.shell) record.shell.visible = active
    if (reset) {
      follow.resetZoom()
      Object.assign(pos, route.starts[place] ?? route.start)
      move(route, pos, 0, 0, 0)
    }
    $('radar').hidden = !active || view !== village
    $('stick').hidden = !active || !touch
    $('walkHelp').hidden = !active
    if (view.rear) view.rear.visible = true
    $('action').hidden = true
    action = null
    update()
  }
  function drawMap() {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    // Pan the map near its rim so the direction arrow stays fully in view.
    const x = pos.x * 0.42,
      z = pos.z * 0.42
    const scale = Math.max(1, Math.hypot(x, z) / 149)
    ctx.fillStyle = '#9ccc60'
    ctx.fillRect(0, 0, 360, 360)
    ctx.drawImage(paper, x / scale - x, z / scale - z)
    ctx.translate(180 + x / scale, 180 + z / scale)
    ctx.rotate(pos.heading)
    ctx.fillStyle = '#123c5344'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, 72, -2.14, -1)
    ctx.closePath()
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(0, -24)
    ctx.lineTo(-15, 17)
    ctx.lineTo(0, 10)
    ctx.lineTo(15, 17)
    ctx.closePath()
    ctx.strokeStyle = 'white'
    ctx.lineWidth = 8
    ctx.lineJoin = 'round'
    ctx.stroke()
    ctx.fillStyle = '#144869'
    ctx.fill()
  }
  function camera(aspect) {
    const now = performance.now()
    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.16) : 1 / 60
    const held = (...codes) => Number(codes.some((k) => keys.has(k)))
    const right = strafe + held('KeyD') - held('KeyA')
    const forward = stride + held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown')
    const turning = held('ArrowRight') - held('ArrowLeft')
    const shift = held('ShiftLeft', 'ShiftRight')
    const aiming = aim.apply(pos, dt, following, reduced.matches)
    const x = pos.x,
      z = pos.z
    if (opening) {
      const t = clamp((now - opening.start) / 420, 0, 1)
      opening.open(t * t * (3 - 2 * t))
      if (t >= 1) {
        const destination = opening.door.room
        opening = null
        travel(destination)
        return camera(aspect)
      }
      update()
    } else if (right || forward || turning || mouse.edge || aiming) {
      pos.heading += (turning * 1.95 + mouse.edge) * settings.speed * dt
      move(route, pos, right, forward, dt, shift || boost)
      lastTime = now
      update()
    } else lastTime = 0
    const cam = current.camera
    cam.aspect = aspect
    const step = route.heightAt?.(pos.x, pos.z) ?? (current.id === 'school' && pos.z < -62 ? 11 : 0)
    if (route.shell) {
      const title =
        route.heightAt && step > 0 ? (step === stairs.rise ? '二层 · 回廊' : '楼梯') : route.shell.title
      const sign = $('floor')
      if (sign.textContent !== title) sign.textContent = title
      const label = step > 0 ? '看向楼梯' : '看向门'
      const prompt = $('findExit').querySelector('span')
      if (prompt.textContent !== label) prompt.textContent = label
    }
    if (following) {
      const height = current.id ? 33 : current === village ? 15 : 39
      // The smooth slope follows the mean tread height; lift the feet clear
      // of the next stair edge without bobbing the camera at every riser.
      const lift = route.heightAt ? Math.min(step, stairs.rise - step, (0.8 * stairs.rise) / stairs.steps) : 0
      const ground = step + lift + (current.id ? 0.55 : 0.34)
      const animating = player.animate(
        pos,
        pos.x - x,
        pos.z - z,
        height,
        ground,
        dt,
        shift || sprinting,
        resetArm,
        reduced.matches,
        route.speed,
      )
      const adjusting = follow.place(cam, route, pos, height, ground, dt, resetArm, reduced.matches)
      resetArm = false
      if (animating || adjusting) {
        lastTime = now
        update()
      }
    } else {
      cam.position.set(pos.x, route.eye + step, pos.z)
      cam.rotation.set(pos.pitch, -pos.heading, 0, 'YXZ')
      cam.fov = clamp(70 / Math.min(1, Math.sqrt(aspect)), 66, 93)
    }
    if (current.rear) current.rear.visible = !following || cam.position.z < 138
    cam.updateProjectionMatrix()
    if (current === village) drawMap()
    const next = opening ? null : nearby(route, pos)
    if (action !== next) {
      action = next
      $('action').hidden = !action
      if (action) {
        $('action').querySelector('span').textContent =
          action.room === 'gate'
            ? pos.z > 236
              ? '走进羊村'
              : '走出村门'
            : action.back
              ? action.label
              : '进入' + action.label
      }
    }
  }
  function interact() {
    if (!active || !action || !$('locations').hidden) return
    const { room } = action
    halt()
    if (room === 'gate') {
      const inside = pos.z > 236
      resetArm = true
      Object.assign(pos, { x: 0, z: inside ? 204 : 270, heading: inside ? 0 : Math.PI, pitch: 0 })
      update()
    } else if (action.back && !reduced.matches) {
      opening = { ...portal, start: performance.now() }
      action = null
      $('action').hidden = true
      update()
    } else travel(room)
  }
  $('action').onclick = interact
  $('centerView').onclick = () => {
    aim.clear()
    if (following) pos.heading = Math.PI - player.root.rotation.y
    pos.pitch = 0.06
    follow.resetZoom()
    resetArm = true
    update()
  }
  function resetStick() {
    stickId = null
    sprinting = false
    stride = strafe = boost = 0
    thumb.style.transform = ''
    stick.classList.remove('floating', 'sprint')
    stick.style.left = stick.style.top = ''
  }
  function placeStick(x, y) {
    origin = { x, y }
    const half = stick.offsetWidth / 2
    stick.classList.add('floating')
    stick.style.left = x - half + 'px'
    stick.style.top = y - half + 'px'
  }
  function joystick(e) {
    const { x, y } = viewport.point(e)
    const dx = x - origin.x,
      dy = y - origin.y
    const length = Math.hypot(dx, dy)
    // Follow an overshooting thumb so it can quickly reverse direction.
    if (length > 1.25 * radius) {
      const excess = 1 - (1.25 * radius) / length
      placeStick(
        clamp(origin.x + dx * excess, radius, viewport.width * 0.44),
        clamp(origin.y + dy * excess, viewport.height * 0.45, viewport.height - radius),
      )
    }
    const input = stickResponse(dx, dy, radius)
    strafe = input.right
    stride = input.forward
    boost = input.boost
    // Hysteresis keeps the gait from flipping repeatedly at the run boundary.
    sprinting = boost >= (sprinting ? 0.32 : 0.54)
    stick.classList.toggle('sprint', sprinting)
    const scale = (radius * 0.84 * input.reach) / (length || 1)
    thumb.style.transform = 'translate(' + dx * scale + 'px,' + dy * scale + 'px)'
    update()
  }
  function beginStick(e, floating = false) {
    if (stickId !== null) return
    const bounds = stick.getBoundingClientRect()
    const { x, y } = viewport.point(e)
    origin = viewport.point({
      clientX: bounds.left + bounds.width / 2,
      clientY: bounds.top + bounds.height / 2,
    })
    radius = bounds.width * 0.4
    if (floating || Math.hypot(x - origin.x, y - origin.y) < radius * 0.55) placeStick(x, y)
    stickId = e.pointerId
    stick.setPointerCapture(stickId)
    joystick(e)
  }
  stick.onpointerdown = (e) => beginStick(e)
  stick.onpointermove = (e) => {
    if (stickId === e.pointerId) joystick(e)
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stick.addEventListener(type, (e) => {
      if (e.pointerId === stickId) resetStick()
    })
  }
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code)
    mouse.setAlt(e, false)
  })
  window.addEventListener('keydown', (e) => {
    mouse.setAlt(e, true)
    if (
      !active ||
      $('touchPanel').open ||
      $('cameraPanel').open ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      !$('locations').hidden
    )
      return
    if (e.code === 'KeyC' && !e.repeat) {
      aim.clear()
      settings.toggle()
    }
    if (e.code === 'KeyR' && !e.repeat) $('centerView').click()
    if (e.code === 'KeyV' && !e.repeat) $('perspective').click()
    if (e.code === 'KeyF' && !e.repeat) findExit()
    if (e.code === 'KeyE' && !e.repeat) interact()
    if (!controls.has(e.code)) return
    e.preventDefault()
    if (!e.repeat && /^Key[WASD]$/.test(e.code) && (!touch || matchMedia('(any-pointer: fine)').matches))
      mouse.start()
    keys.add(e.code)
    update()
  })
  return {
    mouse,
    touch,
    get active() {
      return active
    },
    set active(value) {
      active = value
      mouse.setActive(value)
      document.body.classList.toggle('walking', value)
      $('cameraMode').hidden = !value || touch
      $('roam').setAttribute('aria-pressed', String(value))
      $('roam').querySelector('span').textContent = value ? '全景浏览' : '步行漫游'
    },
    setModel(scene, clips) {
      player.setModel(scene, clips)
      contact.visible = true
      following = true
      perspective()
    },
    zoom(delta) {
      if (!following) return
      follow.zoom(delta)
      update()
    },
    show,
    halt,
    camera,
    interact,
    down(e) {
      if (e.button !== 0 || mouse.locked || !$('locations').hidden) return
      const { x, y } = viewport.point(e)
      if (touch && e.pointerType === 'touch' && x < viewport.width * 0.44 && y > viewport.height * 0.48)
        return beginStick(e, true)
      if (drag) return
      e.target.setPointerCapture(e.pointerId)
      drag = { id: e.pointerId, x, y, moved: false }
    },

    look(e) {
      const { x, y } = viewport.point(e)
      if (e.pointerType === 'mouse') {
        if (drag?.id === e.pointerId && Math.hypot(x - drag.x, y - drag.y) >= 6) drag.moved = true
        return mouse.hover(e)
      }
      if (e.pointerId !== drag?.id) return
      const dx = x - drag.x,
        dy = y - drag.y
      if (!drag.moved && Math.hypot(dx, dy) <= 4) return
      const { yaw, pitch } = touchDelta(dx, dy, viewport.width, viewport.height, !drag.moved)
      drag.x = x
      drag.y = y
      drag.moved = true
      turn(yaw, pitch)
    },
    up(e) {
      if (e.pointerId !== drag?.id) return
      const tap = !drag.moved && e.type === 'pointerup'
      if (drag.moved && e.pointerType !== 'mouse') {
        aim.apply(pos, 0, following, true)
        update()
      }
      drag = null
      if (!tap) return
      if (action?.back) {
        const { x, y } = viewport.point(e)
        const ray = new T.Raycaster()
        ray.setFromCamera(
          new T.Vector2((x / viewport.width) * 2 - 1, 1 - (y / viewport.height) * 2),
          current.camera,
        )
        if (ray.intersectObject(current.hinge ?? portal.root).length) return interact()
      }
      if (e.pointerType === 'mouse' && !e.altKey) mouse.start(true)
    },
  }
}
