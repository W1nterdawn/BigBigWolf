// Keep the familiar scene buttons and their handlers. Move them into the pause
// sheet only while it's open so they don't compete with either thumb.
export function enableTouch(walk, menu) {
  const $ = (id) => document.getElementById(id)
  const dialog = $('touchPanel')
  const slots = []
  function restore() {
    for (const [anchor, button] of slots) anchor.replaceWith(button)
    slots.length = 0
  }
  $('touchMenu').onclick = () => {
    menu(false)
    walk.halt()
    $('rotateHint').hidden = true
    $('touchPlaces').hidden = $('places').hidden
    for (const name of ['scenes', 'roomTitle', 'roam', 'exit', 'tools']) {
      const button = $(name)
      if (button.hidden) continue
      const anchor = document.createComment(name)
      slots.push([anchor, button])
      button.before(anchor)
      dialog.append(button)
    }
    dialog.showModal()
  }
  dialog.oncancel = restore
  dialog.onclick = (e) => {
    if (!e.target.closest('button') && e.target !== dialog) return
    const places = e.target.closest('#touchPlaces')
    restore()
    dialog.close()
    if (places) menu(true)
  }
  const hint = $('rotateHint')
  const hide = () => {
    hint.hidden = true
  }
  hint.onclick = hide
  if (innerHeight > innerWidth) {
    hint.hidden = false
    setTimeout(hide, 7500)
  }
  screen.orientation?.addEventListener('change', () => {
    hide()
    walk.halt()
  })
}
