// A gesture belongs to the camera only. The movement stick owns its own pointer.
// Always measure a pinch from its initial span, even when the camera hits a limit.
export function createCameraGesture() {
  const points = new Map()
  let base, span, dragging, canTap
  function separation() {
    const [a, b] = points.values()
    return Math.max(16, Math.hypot(a.x - b.x, a.y - b.y))
  }
  return {
    get size() {
      return points.size
    },
    begin(id, point, zoom) {
      if (points.size === 2 || points.has(id)) return false
      points.set(id, point)
      dragging = false
      canTap = points.size === 1
      if (!canTap) {
        span = separation()
        base = zoom
      }
      return true
    },
    move(id, point) {
      const prev = points.get(id)
      if (!prev) return
      if (points.size === 2) {
        points.set(id, point)
        return { zoom: (base * separation()) / span }
      }
      const dx = point.x - prev.x,
        dy = point.y - prev.y
      if (!dragging && Math.hypot(dx, dy) <= 4) return
      points.set(id, point)
      const first = !dragging
      dragging = true
      canTap = false
      return { dx, dy, first }
    },
    end(id) {
      if (!points.delete(id)) return
      // A remaining finger starts a fresh pan from its current coordinates.
      // Neither finger of a pinch may activate a door or building on release.
      dragging = false
      return canTap ? 'tap' : 'drag'
    },
    clear() {
      points.clear()
    },
  }
}
