import * as T from 'three'
import { boomLimit } from './navigation.js'

const { clamp, damp } = T.MathUtils

// The pivot is at the feet. The rendered body faces along its local +Z axis,
// independently of the orbit angle, and is scaled to the current scene.
export function createPlayer() {
  const root = new T.Group()
  const body = new T.Group()
  root.add(body)
  let mixer,
    actions,
    playing,
    phase = 0,
    targetYaw = 0

  function setModel(scene, clips = []) {
    const bounds = new T.Box3().setFromObject(scene, true)
    const height = bounds.max.y - bounds.min.y
    if (!(height > 0 && Number.isFinite(height))) throw new Error('模型没有可显示的高度')
    const anchor = bounds.getCenter(new T.Vector3())
    anchor.y = bounds.min.y
    const offset = new T.Group()
    offset.position.copy(anchor).negate()
    offset.add(scene)
    // A moving mesh must not leave a baked shadow in the static light map.
    scene.traverse((node) => {
      node.castShadow = false
    })
    mixer?.stopAllAction()
    body.clear()
    body.scale.setScalar(1 / height)
    body.add(offset)
    mixer = new T.AnimationMixer(scene)
    const find = (pattern) => {
      const clip = clips.find((c) => pattern.test(c.name) && c.duration > 0)
      return clip ? mixer.clipAction(clip) : null
    }
    const walk = find(/walk|行走|步行/i),
      run = find(/run|sprint|跑/i)
    actions = { idle: find(/idle|stand|待机|站立/i), walk: walk ?? run, run: run ?? walk }
    playing = null
  }

  function animate(pos, dx, dz, height, ground, dt, running, snap, reduced, walkSpeed) {
    root.position.set(pos.x, ground, pos.z)
    root.scale.setScalar(height)
    if (!mixer) return false
    const distance = snap ? 0 : Math.hypot(dx, dz)
    const moving = distance > 1e-5
    if (snap) {
      targetYaw = Math.PI - pos.heading
      root.rotation.y = targetYaw
      phase = 0
    }
    if (moving) targetYaw = Math.atan2(dx, dz)
    const delta = targetYaw - root.rotation.y
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta))
    root.rotation.y += turn * (reduced ? 1 : 1 - Math.exp(-20 * dt))

    const action = actions[moving ? (running ? 'run' : 'walk') : 'idle']
    if (playing !== action) {
      if (!action || !playing || reduced) mixer.stopAllAction()
      else playing.fadeOut(0.13)
      if (action) {
        action.reset().play()
        if (playing && !reduced) action.fadeIn(0.13)
      }
      playing = action
    }
    // Scale the gait by distance after collision resolution. A small thumb
    // movement or a glancing slide along a wall should not play full strides.
    if (playing) {
      const stride = walkSpeed * dt * (running ? 1.85 : 1)
      playing.timeScale = moving && stride > 0 ? clamp(distance / stride, 0.12, 1.4) : 1
    }
    mixer.update(dt)
    // For unrigged models a small weight shift follows actual distance travelled.
    const sway = moving && !reduced && !playing
    if (sway) phase += Math.min((distance / height) * 5, dt * (running ? 21 : 14))
    body.position.y = sway ? Math.abs(Math.sin(phase)) * height * 0.025 : 0
    body.rotation.z = sway ? Math.sin(phase) * 0.046 : 0
    body.rotation.x = sway ? (running ? 0.11 : 0.035) : 0
    return !!playing || Math.abs(turn) > 0.003
  }
  return { root, setModel, animate }
}

// Follow the same collision-resolved point used for navigation and door tests.
// Retract immediately at a wall, ease back out when the way is clear.
export function createFollowCamera() {
  let arm = 0,
    zoom = 1,
    distance = 1
  return {
    get magnification() {
      return 1 / zoom
    },
    set magnification(factor) {
      zoom = clamp(1 / factor, 0.82, 1.6)
    },
    zoom(delta) {
      zoom = clamp(zoom * Math.exp(delta * 0.001), 0.82, 1.6)
    },
    resetZoom() {
      zoom = 1
    },
    place(camera, route, pos, height, ground, dt, snap, reduced) {
      const indoors = route.rearLimit !== undefined
      const instant = snap || reduced
      distance = instant ? zoom : damp(distance, zoom, 14, dt)
      const angle = clamp(0.32 - pos.pitch * 0.78, -0.12, 1.16)
      const radius = height * (indoors ? 2.45 : 2.75) * distance
      const desired = radius * Math.cos(angle)
      const limit = boomLimit(route, pos, desired, indoors)
      arm = instant || arm > limit ? limit : damp(arm, limit, 12, dt)
      const target = ground + height * 0.6
      const rise = radius * Math.sin(angle) + (desired - arm) * 0.64
      const ceiling = indoors ? (route.shell?.ceiling ?? 139) - 8 : Infinity
      const x = pos.x - arm * Math.sin(pos.heading),
        z = pos.z + arm * Math.cos(pos.heading)
      const floor = route.heightAt?.(x, z) ?? 0
      const y = clamp(target + rise, ground + height * 0.24 + Math.max(0, floor - ground) * 1.45, ceiling)
      camera.position.set(x, y, z)
      const pitch = Math.atan2(target - y, arm)
      camera.rotation.set(pitch + 0.14, -pos.heading, 0, 'YXZ')
      camera.fov = clamp(61 / Math.sqrt(camera.aspect), 61, 78)
      return limit - arm > 0.01 || Math.abs(distance - zoom) > 0.001
    },
  }
}
