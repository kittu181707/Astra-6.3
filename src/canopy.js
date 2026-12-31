import * as T from 'three'

export function leafMaterial(maps, wind) {
  const foliage = new T.MeshLambertMaterial({
    map: maps['plane-tree'],
    alphaTest: 0.31,
    side: T.DoubleSide,
  })
  foliage.onBeforeCompile = (s) => {
    s.uniforms.seconds = wind
    s.vertexShader =
      'uniform float seconds;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      transformed.x+=.026*uv.y*sin(1.65*seconds+instanceMatrix[3].x+uv.y*2.);
      transformed.z+=.016*uv.y*cos(2.11*seconds+instanceMatrix[3].z+uv.x*3.);
    `,
      )
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 dl=normalize(mat3(viewMatrix)*vec3(-.163,.341,-1.));
      float scatter=pow(max(0.,dot(dl,-normalize(vViewPosition))),3.);
      float direct=clamp(dot(reflectedLight.directDiffuse,vec3(.33))*4.,0.,1.);
      outgoingLight+=diffuseColor.rgb*vec3(1.22,.86,.38)*(.14+scatter*(.58+direct*1.28));
      #include <opaque_fragment>`,
    )
  }
  return foliage
}

// Profiled, tapered trunks and forked limbs, shared across the boulevard.
export function makeTrees({ maps, wind, add, plane, shadow, rand, streetFurniture }) {
  const PI = Math.PI
  const wood = new T.MeshStandardMaterial({
    color: 0xfff3dc,
    map: maps.bark,
    normalMap: maps['bark-n'],
    roughness: 0.91,
    normalScale: new T.Vector2(0.79, 0.79),
  })
  const trunk = new T.CylinderGeometry(0.61, 1, 1, 15, 12)
  const p = trunk.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      t = y + 0.5,
      a = Math.atan2(z, x)
    const r =
      1 + 0.059 * Math.sin(7 * a + t * 6) + 0.073 * Math.cos(3 * a + t * 5) + 0.31 * Math.pow(1 - t, 11)
    p.setXYZ(i, x * r + 0.41 * Math.sin(t * Math.PI), y, z * r - 0.29 * Math.sin(t * 2 * Math.PI))
  }
  trunk.computeVertexNormals()
  const limb = new T.CylinderGeometry(0.34, 1, 1, 8, 3)
  const leaf = new T.PlaneGeometry(1, 1, 3, 3)
  const lp = leaf.attributes.position
  for (let i = 0; i < lp.count; i++) lp.setZ(i, 0.28 * lp.getX(i) ** 2 - 0.25 * lp.getY(i) ** 2)
  leaf.computeVertexNormals()
  const foliage = leafMaterial(maps, wind)
  const axis = new T.Vector3(0, 1, 0)
  const rotate = new T.Quaternion(),
    euler = new T.Euler(0, 0, 0, 'YXZ')
  function branch(a, b, size) {
    const d = b.clone().sub(a),
      mid = b.clone().lerp(a, 0.5)
    rotate.setFromUnitVectors(axis, d.clone().normalize())
    euler.setFromQuaternion(rotate)
    add(limb, wood, mid.x, mid.y, mid.z, size, d.length(), size, 0xd6cdc0, euler.y, euler.x, euler.z)
  }
  return function tree(x, z) {
    streetFurniture.push({ x, z })
    const h = 3.25 + rand() * 0.83,
      radius = 0.223 + rand() * 0.118
    const near = Math.max(Math.abs(x), Math.abs(z)) < 55
    add(trunk, wood, x, h * 0.5, z, radius, h, radius, 0xffffff, rand() * PI * 2)
    const centre = rand() * PI * 2
    for (let k = 0; k < (near ? 8 : 5); k++) {
      const a = centre + k * 2.4,
        width = 1.1 + rand() * 1.28,
        y = h + 1.4 + rand() * 1.55
      const end = new T.Vector3(x + Math.cos(a) * width, y, z + Math.sin(a) * width)
      const joint = new T.Vector3(x + 0.46 * Math.cos(a), h + 0.39 + rand() * 0.46, z + 0.46 * Math.sin(a))
      branch(new T.Vector3(x, h - 0.42 - rand() * 0.37, z), joint, 0.137)
      branch(joint, end, 0.088)
      for (let j = 0; j < (near ? 6 : 4); j++) {
        const b = a + j * 2.23
        const mid = end
          .clone()
          .add(new T.Vector3(Math.cos(b) * 0.77, rand() * 1.55 - 0.39, Math.sin(b) * 0.77))
        if (near && j % 2 === 0) branch(end, mid, 0.046)
        const span = 2.41 + rand() * 1.34
        add(
          leaf,
          foliage,
          mid.x,
          mid.y,
          mid.z,
          span,
          span * 1.03,
          1,
          [0xd4b570, 0xffdb93, 0xb4a769, 0xdfbc74][(j + k) % 4],
          b,
          rand() * 1.73 - 0.91,
          rand() * 2 - 1,
        )
      }
    }
    add(plane, shadow, x, 0.143, z, 3.8, 3.8, 1, 0xffffff, 0, -PI / 2)
  }
}
