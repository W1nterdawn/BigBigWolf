// A browser can allow fullscreen, orientation locking, both, or neither.
// In portrait, rotate the entire play surface and map input back into game space.
export function gameViewport(width, height, landscape) {
  const rotated = landscape && height > width
  return {
    rotated,
    width: rotated ? height : width,
    height: rotated ? width : height,
    point({ clientX: x, clientY: y }) {
      return rotated ? { x: y, y: width - x } : { x, y }
    },
  }
}

export let viewport
export function measure(landscape = false) {
  viewport = gameViewport(innerWidth, innerHeight, landscape)
  document.body.classList.toggle('rotated', viewport.rotated)
}

export function enableFullscreen(touch, resize) {
  const doc = document
  const root = doc.documentElement
  const full = doc.getElementById('full')
  const shortcut = doc.getElementById('landscape')
  const notice = doc.getElementById('notice')
  const current = () => doc.fullscreenElement || doc.webkitFullscreenElement
  const request = root.requestFullscreen ?? root.webkitRequestFullscreen
  const exit = doc.exitFullscreen ?? doc.webkitExitFullscreen
  const orientation = screen.orientation
  let immersive = false,
    native = false,
    pending = false,
    timer
  function notify(message) {
    clearTimeout(timer)
    notice.textContent = message
    notice.hidden = false
    timer = setTimeout(() => (notice.hidden = true), 2700)
  }
  function refresh() {
    const label = immersive || current() ? '退出全屏' : touch ? '横屏全屏' : '全屏'
    for (const button of [full, shortcut]) {
      button.title = label
      button.setAttribute('aria-label', label)
      button.classList.toggle('shrink', !!(immersive || current()))
    }
    shortcut.querySelector('span').textContent = label
    resize(immersive)
  }
  function restore() {
    if (immersive) {
      try {
        orientation?.unlock?.()
      } catch {
        /* Some embedded browsers expose a disabled orientation API. */
      }
    }
    immersive = native = false
    refresh()
  }
  function changed() {
    if (current()) native = true
    else if (native) return restore()
    refresh()
  }
  async function toggle() {
    if (pending) return
    if (immersive || current()) {
      if (!current()) return restore()
      try {
        await exit.call(doc)
      } catch {
        notify('请用浏览器的返回键退出全屏')
      }
      return
    }
    pending = true
    immersive = touch
    try {
      if (request) await request.call(root, { navigationUI: 'hide' })
    } catch {
      // A denied native request still permits an in-page landscape layout.
    } finally {
      pending = false
    }
    if (current()) native = true
    refresh()
    if (!current() && (immersive || !touch)) {
      notify(touch ? '已切换横屏，当前浏览器会保留工具栏' : '浏览器未允许全屏')
    }
    if (!immersive) return
    try {
      await orientation?.lock?.('landscape')
      if (!immersive) orientation?.unlock?.()
    } catch {
      // resize() keeps the canvas in landscape while the screen stays upright.
    }
  }
  full.hidden = !touch && (!request || doc.fullscreenEnabled === false)
  full.onclick = shortcut.onclick = toggle
  doc.addEventListener('fullscreenchange', changed)
  doc.addEventListener('webkitfullscreenchange', changed)
  window.addEventListener('resize', () => resize(immersive))
  refresh()
}
