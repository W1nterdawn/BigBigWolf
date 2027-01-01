import { LoadingManager } from 'three'

// Only accept single-file binary glTF, keeping geometry and textures local.
export async function parseModel(buffer) {
  const header = new DataView(buffer)
  if (
    buffer.byteLength < 20 ||
    header.getUint32(0, true) !== 0x46546c67 ||
    header.getUint32(4, true) !== 2 ||
    header.getUint32(8, true) !== buffer.byteLength
  )
    throw new Error('请选择完整的 GLB 2.0 文件')
  const manager = new LoadingManager()
  manager.setURLModifier((url) => {
    if (!url.startsWith('blob:') && !url.startsWith('data:'))
      throw new Error('请选择已内嵌贴图和网格的 GLB 文件')
    return url
  })
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
  const { scene, animations } = await new GLTFLoader(manager).parseAsync(buffer, '')
  const lights = []
  scene.traverse((node) => {
    if (node.isLight) lights.push(node)
  })
  for (const light of lights) light.removeFromParent()
  return { scene, animations }
}

function release(scene) {
  const resources = new Set()
  scene.traverse((node) => {
    if (node.geometry) resources.add(node.geometry)
    if (node.skeleton) resources.add(node.skeleton)
    for (const material of [node.material].flat()) {
      if (!material) continue
      resources.add(material)
      for (const value of Object.values(material)) if (value?.isTexture) resources.add(value)
    }
  })
  for (const resource of resources) resource.dispose()
}

export function enableLocalModels(stage, walk) {
  const chooser = document.createElement('input')
  chooser.type = 'file'
  chooser.accept = '.glb'
  chooser.hidden = true
  document.body.append(chooser)
  let current,
    version = 0
  async function load(file) {
    if (!file || !walk.active) return
    const ticket = ++version
    let model
    try {
      if (file.size > 32 * 1024 * 1024) throw new Error('请选择 32 MB 以内的 GLB 文件')
      model = await parseModel(await file.arrayBuffer())
      if (ticket !== version || !walk.active) return release(model.scene)
      walk.setModel(model.scene, model.animations)
    } catch {
      if (model) release(model.scene)
      if (ticket === version) alert('无法载入角色，请选择带有网格和内嵌贴图的 GLB 2.0 文件（不超过 32 MB）。')
      return
    }
    if (current) release(current)
    current = model.scene
  }
  chooser.onchange = () => {
    load(chooser.files[0])
    chooser.value = ''
  }
  function choose() {
    walk.mouse.pause()
    chooser.click()
  }
  window.addEventListener('keydown', (e) => {
    if (e.code === 'KeyP' && !e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && walk.active) choose()
  })
  stage.addEventListener('dragover', (e) => e.preventDefault())
  stage.addEventListener('drop', (e) => {
    e.preventDefault()
    load(e.dataTransfer.files[0])
  })
  // Long-press the existing view control on touch screens. A tap still switches view.
  const button = document.getElementById('perspective')
  let pressedAt = 0
  button.addEventListener('pointerdown', (e) => {
    pressedAt = e.pointerType === 'touch' ? performance.now() : 0
  })
  button.addEventListener('contextmenu', (e) => e.preventDefault())
  button.addEventListener(
    'click',
    (e) => {
      if (pressedAt && e.detail && performance.now() - pressedAt >= 550) {
        e.stopImmediatePropagation()
        choose()
      }
      pressedAt = 0
    },
    true,
  )
}
