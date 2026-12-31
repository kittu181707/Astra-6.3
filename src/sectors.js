import * as T from 'three'

// Keep the shared draw call for each material. A coarse cell contains all
// matrices for a small patch of street. Only upload changes on cell crossings.
export function staticBatches(scene) {
  const collections = []
  const main = new T.Frustum(),
    reflection = new T.Frustum()
  const vp = new T.Matrix4()
  const color = new T.Color()
  const register = (geometry, material, instances, shadows) => {
    const mesh = new T.InstancedMesh(geometry, material, instances.length)
    mesh.castShadow = shadows
    mesh.receiveShadow = !material.isMeshBasicMaterial
    scene.add(mesh)
    const clusters = new Map()
    const centre = new T.Vector3()
    if (!geometry.boundingSphere) geometry.computeBoundingSphere()
    const bounds = new T.Sphere()
    const split = instances.length > 64
    for (const item of instances) {
      const [matrix] = item
      centre.setFromMatrixPosition(matrix)
      bounds.copy(geometry.boundingSphere).applyMatrix4(matrix)
      // Separate small fixtures from architecture in the same batch. One
      // large wall should not keep dozens of subpixel bolts alive behind it.
      const sizeBand = bounds.radius < 0.09 ? 0 : bounds.radius < 0.36 ? 1 : 2
      const key = split ? (Math.floor(centre.x / 14) * 4096 + Math.floor(centre.z / 14)) * 3 + sizeBand : 0
      if (!clusters.has(key))
        clusters.set(key, { items: [], bounds: new T.Sphere(), radius: 0, active: true, first: 0 })
      const cluster = clusters.get(key)
      cluster.items.push(item)
      cluster.bounds.union(bounds)
      cluster.radius = Math.max(cluster.radius, bounds.radius)
    }
    let index = 0
    for (const cell of clusters.values()) {
      cell.first = index
      for (const [matrix, paint] of cell.items) {
        mesh.setMatrixAt(index, matrix)
        mesh.setColorAt(index++, color.set(paint))
      }
      cell.size = cell.items.length
      delete cell.items
      cell.bounds.radius += 1.5
    }
    if (clusters.size < 2) return
    mesh.frustumCulled = false
    collections.push({
      mesh,
      cells: [...clusters.values()],
      transforms: mesh.instanceMatrix.array.slice(),
      colours: mesh.instanceColor.array.slice(),
    })
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  }
  function frame(camera, mirror, height = 0) {
    const prepare = (cam, f) => {
      cam.updateMatrixWorld()
      f.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    }
    prepare(camera, main)
    if (mirror) prepare(mirror, reflection)
    const projection = height * camera.projectionMatrix.elements[5]
    for (const { mesh, cells, transforms, colours } of collections) {
      let changed = false
      for (const cell of cells) {
        let active =
          main.intersectsSphere(cell.bounds) || !!(mirror && reflection.intersectsSphere(cell.bounds))
        if (active && height && cell.radius < 0.36) {
          // Use the nearest point of the cell and a conservative screen
          // diameter. Give disappearing cells a 20% hysteresis margin.
          const limit = cell.bounds.radius + (cell.radius * projection) / (cell.active ? 1.65 : 2)
          active = cell.bounds.center.distanceToSquared(camera.position) <= limit * limit
        }
        if (active !== cell.active) {
          changed = true
          cell.active = active
        }
      }
      if (!changed) continue
      let n = 0
      for (const { active, first, size } of cells)
        if (active) {
          mesh.instanceMatrix.array.set(transforms.subarray(first * 16, (first + size) * 16), n * 16)
          mesh.instanceColor.array.set(colours.subarray(first * 3, (first + size) * 3), n * 3)
          n += size
        }
      mesh.count = n
      if (n) {
        mesh.instanceMatrix.clearUpdateRanges()
        mesh.instanceColor.clearUpdateRanges()
        mesh.instanceMatrix.addUpdateRange(0, n * 16)
        mesh.instanceColor.addUpdateRange(0, n * 3)
        mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
      }
    }
  }
  return { register, frame }
}
