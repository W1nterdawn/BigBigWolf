import { plan, overview } from './atlas.js'
import { castleRooms, stairs } from './castle-plan.js'
import * as T from 'three'
import { createMouseLook } from './mouse-look.js'
import { cameraSettings, createAim, stickResponse, touchDelta } from './controls.js'
import { createCameraGesture } from './gestures.js'
import { viewport } from './viewport.js'
import { bearing, gateZ, doorZ, overlookZ, smooth } from './route.js'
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

export function createWalk(village, update, travel, region) {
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
  const gesture = createCameraGesture()
  let firstZoom = 1
  function magnification() {
    return following ? follow.magnification : firstZoom
  }
  function resetZoom() {
    gesture.clear()
    follow.resetZoom()
    firstZoom = 1
    resetArm = true
    update()
  }
  let following = true,
    resetArm = true,
    opening = null,
    portal
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const aim = createAim()
  let atCastle = false,
    returning = false
  const guide = $('findExit')
  const pointer = guide.querySelector('.compass')
  const label = guide.querySelector('span')
  function guideRoute(force = false) {
    const castle = pos.z >= overlookZ - 36
    if (force || castle !== atCastle) region(castle)
    atCastle = castle
    const direction = Math.cos(pos.heading)
    if (pos.z < gateZ - 12) returning = false
    else if (pos.z > doorZ - 43) returning = true
    else if (Math.abs(direction) > 0.18) returning = direction > 0
    const { heading, meters } = bearing(pos, returning)
    const text = (returning ? '羊村' : '狼堡') + ' · ' + meters + ' m'
    if (label.textContent !== text) label.textContent = text
    pointer.style.transform = 'rotate(' + (heading - pos.heading) + 'rad)'
  }
  function perspective() {
    aim.clear()
    resetZoom()
    document.body.classList.toggle('following', active && following)
    $('perspective').hidden = !active
    $('perspective').setAttribute('aria-pressed', String(following))
    $('perspective').title = (following ? '切到第一人称 (V)' : '切到第三人称跟随 (V)') + ' · P 载入本地模型'
    $('perspective').setAttribute('aria-label', $('perspective').title)
    player.root.visible = active && following
  }
  $('perspective').onclick = () => {
    following = !following
    perspective()
  }
  function findExit() {
    if (opening) return
    aim.clear()
    if (current === village) {
      pos.heading = bearing(pos, returning).heading
      pos.pitch = 0.08
      resetArm = true
      update()
      return
    }
    if (!current.id) return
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
    strafe = 0
  const touch =
    matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && !matchMedia('(pointer: fine)').matches)
  document.body.classList.toggle('touch', touch)
  const hints = {
    ready: '点击或 WASD 环视　C 切换模式',
    fixed: 'WASD 移动　← → 转向　C 自由视角',
    paused: '点击画面或按 WASD 继续',
    menu: '鼠标操作菜单　·　视角已暂停',
    locked: 'WASD 移动　Shift 跑　C 固定视角　V 人称　R 回正　F 指路　E 互动　按住 Alt 操作菜单',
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
    gesture.clear()
    mouse.leave()
    lastTime = 0
  }
  function show(view, reset = false, place) {
    halt()
    opening = null
    current = view
    view.scene.add(player.root)
    perspective()
    guide.hidden = !active
    guide.classList.toggle('route', view === village)
    guide.title = view === village ? '看向路线方向 (F)' : '转向出口 (F)'
    label.textContent = '看向门'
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
      Object.assign(pos, route.starts[place] ?? route.start)
      move(route, pos, 0, 0, 0)
    }
    $('radar').hidden = !active || view !== village
    if (view === village) {
      village.outdoors(active ? pos : null)
      if (active) guideRoute(true)
    }
    $('stick').hidden = !active || !touch
    $('walkHelp').hidden = !active
    if (view.rear) view.rear.visible = true
    $('action').hidden = true
    action = null
    update()
  }
  function drawMap() {
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    // Scroll the same north-up map all the way down to the castle.
    const x = pos.x * 0.42,
      z = pos.z * 0.42,
      offset = clamp(z - 74, 0, paper.height - 360)
    const scale = Math.max(1, Math.hypot(x, z - offset) / (139 - 87 * smooth(gateZ, 365, pos.z)))
    ctx.fillStyle = '#9ccc60'
    ctx.fillRect(0, 0, 360, 360)
    ctx.drawImage(paper, 180 - paper.width / 2 + x / scale - x, (z - offset) / scale - z)
    ctx.translate(180 + x / scale, 180 + (z - offset) / scale)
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
  let waterTimer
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
      const lift =
        route.shell && route.heightAt
          ? Math.min(step, stairs.rise - step, (0.8 * stairs.rise) / stairs.steps)
          : 0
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
      const baseFov = clamp(70 / Math.min(1, Math.sqrt(aspect)), 66, 93)
      cam.fov = (2 * Math.atan(Math.tan((baseFov * Math.PI) / 360) / firstZoom) * 180) / Math.PI
    }
    if (current.rear) current.rear.visible = !following || cam.position.z < 138
    cam.updateProjectionMatrix()
    if (current === village) {
      village.outdoors(pos)
      if (pos.z > 300 && pos.z < 890 && !reduced.matches) {
        village.flow(now)
        // Reuse movement frames, and limit idle water animation to 20 fps.
        if (!waterTimer)
          waterTimer = setTimeout(() => {
            waterTimer = null
            update()
          }, 50)
      }
      guideRoute()
      drawMap()
    }
    const next = opening ? null : nearby(route, pos)
    if (action !== next) {
      action = next
      $('action').hidden = !action
      if (action) {
        $('action').querySelector('span').textContent = action.back ? action.label : '进入' + action.label
      }
    }
  }
  function interact() {
    if (!active || !action || !$('locations').hidden) return
    const { room } = action
    halt()
    if (action.back && !reduced.matches) {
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
    resetZoom()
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
    overview() {
      overview($('atlas'), paper, active && current === village ? pos : null)
    },
    get atCastle() {
      return atCastle
    },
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
    magnification,
    resetZoom,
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
      // Leave the middle of the playfield free for a two-finger pinch.
      if (
        touch &&
        e.pointerType === 'touch' &&
        !gesture.size &&
        x < viewport.width * 0.4 &&
        y > viewport.height * 0.58
      )
        return beginStick(e, true)
      if (!gesture.begin(e.pointerId, { x, y }, magnification())) return
      if (gesture.size === 2) aim.clear()
      e.target.setPointerCapture(e.pointerId)
    },
    look(e) {
      const change = gesture.move(e.pointerId, viewport.point(e))
      if (e.pointerType === 'mouse') return mouse.hover(e)
      if (!change) return
      if (change.zoom !== undefined) {
        if (following) follow.magnification = change.zoom
        else firstZoom = clamp(change.zoom, 0.8, 2)
        update()
        return
      }
      const { yaw, pitch } = touchDelta(change.dx, change.dy, viewport.width, viewport.height, change.first)
      turn(yaw, pitch)
    },
    up(e) {
      const result = gesture.end(e.pointerId)
      if (!result) return
      if (e.type !== 'pointerup') {
        aim.clear()
        return
      }
      if (result !== 'tap') {
        if (e.pointerType !== 'mouse') {
          aim.apply(pos, 0, following, true)
          update()
        }
        return
      }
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
