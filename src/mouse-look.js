// Browser pointer lock is asynchronous. Keep the player's intent separate from
// the lock itself so a quick Alt press or a late grant cannot trap the cursor.
export function createMouseLook(stage, turn, halt, status) {
  const doc = stage.ownerDocument
  let active = false,
    fixed = false,
    wanted = false,
    pending = false,
    releasing = false
  let alt = false,
    menu = false,
    paused = false,
    fallback = false
  let last = null,
    edge = 0
  const locked = () => doc.pointerLockElement === stage
  const free = () => !active || fixed || alt || menu || paused
  function leave() {
    last = null
    edge = 0
  }
  function report() {
    status(
      alt || menu
        ? 'menu'
        : fixed
          ? 'fixed'
          : paused
            ? 'paused'
            : locked()
              ? 'locked'
              : fallback
                ? 'edge'
                : 'ready',
    )
  }
  function failed() {
    if (!pending || locked()) return
    pending = false
    fallback = true
    report()
  }
  function sync() {
    leave()
    const capture = wanted && !free()
    if (locked()) {
      if (!capture && !releasing) {
        releasing = true
        doc.exitPointerLock()
      }
    } else if (capture && !releasing && !pending && !fallback) {
      pending = true
      try {
        // Older implementations signal success/failure only via document events.
        stage.requestPointerLock()?.catch(failed)
      } catch {
        failed()
      }
    }
    report()
  }
  function pause() {
    wanted = alt = false
    paused = true
    halt()
    sync()
  }
  doc.addEventListener('pointerlockchange', () => {
    pending = false
    if (locked()) return sync()
    if (releasing) releasing = false
    else if (wanted) return pause() // Browser Escape or involuntary lock loss.
    sync()
  })
  doc.addEventListener('pointerlockerror', failed)
  doc.defaultView.addEventListener('blur', pause)
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) pause()
  })
  function move(dx, dy) {
    if (dx || dy) turn(dx * 0.00265, dy * 0.00185)
  }
  // Use mousemove for locked input, including browsers that don't emit pointermove
  // while locked. Do not also apply the absolute pointer coordinates.
  doc.addEventListener('mousemove', (e) => {
    if (locked() && !free() && !releasing && !e.altKey) move(e.movementX, e.movementY)
  })
  return {
    get locked() {
      return locked()
    },
    get edge() {
      return free() || locked() ? 0 : edge
    },
    setActive(value) {
      active = value
      if (!active) wanted = alt = paused = false
      sync()
    },
    setFixed(value) {
      fixed = value
      wanted = paused = fallback = false
      sync()
    },
    setMenu(value) {
      menu = value
      sync()
    },
    setAlt(e, value) {
      if (!active || e.key !== 'Alt' || (value && (e.ctrlKey || e.metaKey))) return
      e.preventDefault()
      if (alt === value) return
      alt = value
      if (alt) halt()
      sync()
    },
    start(retry = false) {
      if (!active || fixed || alt || menu || (locked() && !releasing)) return
      paused = false
      wanted = true
      if (retry) fallback = false
      sync()
    },
    pause,
    leave,
    hover(e) {
      // Only use absolute positions if a requested lock was denied. Travelling
      // across the game to reach a menu must not change the camera direction.
      if (!wanted || !fallback || free() || locked() || e.altKey) return leave()
      const { clientX: x, clientY: y } = e
      const previous = last
      last = { x, y }
      const width = doc.defaultView.innerWidth
      const margin = Math.min(30, width * 0.025)
      edge = 2.2 * Math.min(1, Math.max(0, 1 - Math.min(x, width - x) / margin)) * Math.sign(x - width / 2)
      if (previous) move(x - previous.x, y - previous.y)
      else if (edge) turn(0, 0)
    },
  }
}
