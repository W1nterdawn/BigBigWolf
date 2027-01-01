import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { Matrix4, Mesh, Group } from 'three'

// Expand GPU instances into linked meshes for importers without EXT_mesh_gpu_instancing.
export async function saveModel(root, fileName) {
  const model = new Group()
  model.name = root.name
  root.updateWorldMatrix(true, true)
  const matrix = new Matrix4()
  root.traverseVisible((obj) => {
    if (!obj.isMesh || obj.material.transparent) return
    const count = obj.isInstancedMesh ? obj.count : 1
    for (let i = 0; i < count; i++) {
      const item = new Mesh(obj.geometry, obj.material)
      let node = obj
      while (node && !node.name) node = node.parent
      item.name = node?.name || root.name
      matrix.identity()
      if (obj.isInstancedMesh) obj.getMatrixAt(i, matrix)
      matrix.premultiply(obj.matrixWorld).decompose(item.position, item.quaternion, item.scale)
      model.add(item)
    }
  })
  model.scale.setScalar(0.01)
  const data = await new GLTFExporter().parseAsync(model, { binary: true })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }))
  link.download = fileName + '.glb'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
