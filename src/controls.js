const clamp = (n, min, max) => Math.min(max, Math.max(min, n))

// Preserve direction on diagonals. The first 11% absorbs resting thumb noise,
// then a fine walking range blends continuously into a run at the rim.
export function stickResponse(dx, dy, radius) {
  const length = Math.hypot(dx, dy)
  const reach = Math.min(1, length / radius)
  const walk = clamp((reach - 0.11) / 0.61, 0, 1)
  const boost = clamp((reach - 0.72) / 0.28, 0, 1)
  const scale = (walk * (0.55 + 0.45 * walk)) / (length || 1)
  return { right: dx * scale, forward: -dy * scale, boost: boost * boost * (3 - 2 * boost), reach }
}

export function touchDelta(dx, dy, width, height, first) {
  const length = Math.hypot(dx, dy)
  // Subtract the tap allowance once instead of suddenly applying it on a swipe.
  const gain = clamp(2.25 / Math.min(width, height), 0.0036, 0.0068)
  const rate = gain * (first ? Math.max(0, 1 - 4 / (length || 1)) : 1)
  return { yaw: dx * rate, pitch: dy * rate * 0.62 }
}

// Accumulate all relative input between frames. Ease over a few milliseconds,
// conserving angular displacement even when the render rate drops.
export function createAim() {
  let yaw = 0,
    pitch = 0
  return {
    add(x, y) {
      yaw += x
      pitch += y
    },
    clear() {
      yaw = pitch = 0
    },
    apply(pos, dt, following, instant = false) {
      if (!yaw && !pitch) return false
      const rate = instant || Math.abs(yaw) + Math.abs(pitch) < 0.0003 ? 1 : 1 - Math.exp(-dt / 0.011)
      pos.heading += yaw * rate
      const target = pos.pitch - pitch * rate
      pos.pitch = clamp(target, following ? -1.07 : -1.12, following ? 0.56 : 1.23)
      yaw *= 1 - rate
      pitch = target === pos.pitch ? pitch * (1 - rate) : 0
      return !!(yaw || pitch)
    },
  }
}

export function cameraSettings(touch, mouse, pause) {
  const $ = (id) => document.getElementById(id)
  const panel = $('cameraPanel')
  const speed = $('lookSpeed')
  const key = touch ? 'grassland.touchSpeed' : 'grassland.mouseSpeed'
  let fixed = false
  try {
    const value = localStorage.getItem(key)
    if (value) speed.value = value
    fixed = !touch && localStorage.getItem('grassland.mode') === 'fixed'
  } catch {
    /* Private browsing may restrict storage. */
  }
  function save(name, value) {
    try {
      localStorage.setItem(name, value)
    } catch {
      /* Session-only preferences still work. */
    }
  }
  function displaySpeed() {
    $('sensitivity').querySelector('output').value = speed.value + '%'
  }
  displaySpeed()
  speed.oninput = displaySpeed
  speed.onchange = () => save(key, speed.value)
  function setMode(next) {
    fixed = next
    mouse.setFixed(fixed)
    $('cameraMode').querySelector('span').textContent = fixed ? '固定视角' : '自由视角'
    $('modeHelp').textContent = fixed
      ? '镜头跟随位置，方向保持不变。用 ← → 转向，鼠标可直接操作菜单。'
      : '移动鼠标环视，WASD 按镜头方向移动。按住 Alt 操作菜单，Esc 释放鼠标。'
    for (const button of $('modes').children)
      button.setAttribute('aria-pressed', String((button.dataset.mode === 'fixed') === fixed))
  }
  setMode(fixed)
  function select(value) {
    setMode(value)
    save('grassland.mode', fixed ? 'fixed' : 'free')
  }
  for (const button of $('modes').children) button.onclick = () => select(button.dataset.mode === 'fixed')
  $('cameraMode').onclick = () => {
    pause()
    mouse.setMenu(true)
    panel.showModal()
  }
  function close(resume) {
    panel.close()
    mouse.setMenu(false)
    if (resume) mouse.start(true)
  }
  $('resume').onclick = () => close(true)
  panel.querySelector('.panelHead button').onclick = () => close(false)
  panel.oncancel = () => mouse.setMenu(false)
  panel.onclick = (e) => {
    if (e.target !== panel) return
    const rect = panel.getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
      close(false)
  }
  return {
    get speed() {
      return Number(speed.value) / 100
    },
    toggle() {
      if (touch) return
      select(!fixed)
      mouse.start(true)
    },
  }
}
