import * as T from 'three'

// All repeating streetside detail goes through the same instance batches as the buildings.
export function furnish({
  box,
  beam,
  add,
  plane,
  pole,
  iron,
  stone,
  shadow,
  aureole,
  glow,
  wind,
  rand,
  picture,
  streetFurniture,
}) {
  const PI = Math.PI,
    ink = 0x21292b,
    bright = 0xd1ab69
  const ball = new T.IcosahedronGeometry(1, 1)
  const gradient = picture(256, 32, (c) => {
    for (let i = 0; i < 256; i++) {
      c.fillStyle = 'hsl(355 70% ' + (24 + Math.sin(i * 0.24) * 3) + '%)'
      c.fillRect(i, 0, 1, 32)
    }
    c.fillStyle = '#ffdc95'
    c.fillRect(0, 29, 256, 1)
    c.textAlign = 'center'
    c.font = 'bold 18px Georgia'
    c.fillText('C A F É   M A R A I S', 128, 22)
  })
  const stripe = new T.MeshBasicMaterial({ map: gradient })
  for (let j = 0; j < 3; j++)
    add(plane, stripe, -8.231, 3.082, 12 + j * 3.5, 3.5, 0.267, 1, 0xffffff, PI / 2)
  for (let j = 0; j < 17; j++) {
    const z = 10.55 + j * 0.618
    add(pole, glow, -8.325, 2.953, z, 0.031, 0.062, 0.031)
    add(plane, aureole, -8.293, 2.94, z, 0.53, 0.47, 1, 0xff9f62, PI / 2)
    if (j % 4 === 0) {
      beam(new T.Vector3(-9.92, 2.54, z), new T.Vector3(-8.37, 3.02, z), 0.026, bright)
    }
  }
  for (let z of [11.42, 19.62]) {
    streetFurniture.push({ x: -8.6, z })
    box(-8.6, 0.436, z, 0.66, 0.6, 0.62, 0x103732, iron)
    for (let y of [0.203, 0.67]) box(-8.6, y, z, 0.68, 0.044, 0.66, bright, iron)
    add(plane, shadow, -8.6, 0.142, z, 1.5, 1.5, 1, 0xffffff, 0, -PI / 2)
    for (let j = 0; j < 45; j++) {
      const a = rand() * PI * 2,
        r = rand() * 0.26
      add(
        ball,
        stone,
        -8.6 + Math.sin(a) * r,
        0.77 + rand() * 0.66,
        z + Math.cos(a) * r,
        0.101,
        0.16,
        0.124,
        [0x526234, 0x263d23, 0x364220][j % 3],
      )
    }
  }
  for (let z of [15.8, 18]) {
    add(pole, stone, -8.37, 1.082, z, 0.057, 0.161, 0.057, 0xbb9269)
    add(ball, stone, -8.37, 1.19, z, 0.086, 0.092, 0.08, 0x495629)
    for (let i = 0; i < 8; i++)
      add(
        ball,
        stone,
        -8.37 + rand() * 0.134 - 0.067,
        1.24 + rand() * 0.07,
        z + rand() * 0.091 - 0.04,
        0.031,
        0.03,
        0.03,
        i % 3 ? 0xb91918 : 0xe68364,
      )
    add(pole, stone, -8.1, 1.026, z, 0.105, 0.016, 0.105, 0xeaddc7)
    add(pole, stone, -8.1, 1.07, z, 0.064, 0.076, 0.064, 0xf4ebdf)
    add(pole, stone, -8.1, 1.109, z, 0.053, 0.002, 0.053, 0x361d12)
  }
  // Projecting shop signs are readable from down the avenue.
  const sign = picture(512, 512, (c) => {
    c.fillStyle = '#112a26'
    c.fillRect(0, 0, 512, 512)
    c.lineWidth = 7
    c.strokeStyle = c.fillStyle = '#e5c184'
    c.strokeRect(17, 17, 478, 478)
    c.lineWidth = 2
    c.strokeRect(30, 30, 452, 452)
    c.textAlign = 'center'
    c.font = 'bold 44px Georgia'
    c.fillText('D E P U I S   1 8 8 1', 256, 108)
    c.font = 'italic 220px Georgia'
    c.fillText('M', 240, 333)
    c.font = 'bold 61px Georgia'
    c.fillText('PARIS', 256, 434)
  })
  const enamel = new T.MeshStandardMaterial({
    map: sign,
    roughness: 0.38,
    emissiveMap: sign,
    emissive: 0xffcc8b,
    emissiveIntensity: 0.31,
  })
  const leafGeometry = new T.OctahedronGeometry(1)
  const flagGeometry = new T.PlaneGeometry(1, 1, 14, 6)
  const tricolor = picture(192, 128, (c) => {
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ['#1d3a68', '#fff8ed', '#b11c24'][i]
      c.fillRect(i * 64, 0, 64, 128)
    }
  })
  const flag = new T.MeshLambertMaterial({ map: tricolor, side: T.DoubleSide })
  flag.onBeforeCompile = (s) => {
    s.uniforms.elapsed = wind
    s.vertexShader =
      'uniform float elapsed;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      float wave=elapsed*2.6-uv.x*8.4+instanceMatrix[3].z;
      transformed.z+=uv.x*(.14*sin(wave)+.034*sin(wave*2.+uv.y*3.));
      transformed.y-=uv.x*(.17+.05*sin(wave+1.));
    `,
      )
  }
  const shades = [0xad7430, 0xb7813a, 0x9d6028, 0x76431c, 0xddad4b, 0x989742]
  const grate = picture(128, 128, (c) => {
    c.fillStyle = '#292927'
    c.fillRect(0, 0, 128, 128)
    for (let i = 8; i < 125; i += 11)
      for (let j = 9; j < 128; j += 39) {
        c.fillStyle = '#0a0c0e'
        c.fillRect(i, j, 6, 33)
        c.fillStyle = '#6d6864'
        c.fillRect(i + 6, j, 1, 33)
      }
  })
  const drain = new T.MeshStandardMaterial({ map: grate, metalness: 0.35, roughness: 0.45 })
  for (let side of [-1, 1]) {
    for (let z of [-49, -22, 21.5, 44]) {
      box(9.24 * side, 3.76, z, 1.53, 0.051, 0.055, ink, iron)
      for (let x of [8.56, 9.15]) box(side * x, 3.64, z, 0.034, 0.3, 0.031, bright, iron)
      box(8.865 * side, 3.04, z, 0.91, 0.91, 0.088, ink, iron)
      for (let f of [-1, 1])
        add(plane, enamel, 8.865 * side, 3.04, z + 0.046 * f, 0.9, 0.9, 1, 0xffffff, f === 1 ? 0 : PI)
    }
    for (let z of [-44, -13.5, 12, 34.8, 49]) {
      beam(new T.Vector3(side * 9.98, 5.16, z), new T.Vector3(side * 8.26, 6.48, z), 0.048, bright)
      add(
        flagGeometry,
        flag,
        8.33 * side,
        5.767,
        z + side * 0.825,
        1.82,
        1.24,
        1,
        0xffffff,
        (-side * PI) / 2,
      )
    }
    for (let z of [-50, -30, -13, 13, 30, 50]) {
      add(plane, drain, 5.69 * side, 0.016, z, 0.52, 0.79, 1, 0xffffff, 0, -PI / 2)
    }
    for (let z of [-32, 32]) {
      for (let j = -22; j < 22; j++) {
        const tint = rand() > 0.5 ? 0x989488 : 0xaca596
        box(side * 6.138, 0.068, z + j + 0.5, 0.277, 0.14, 0.991, tint)
      }
      box(side * 5.62, 0.003, z, 0.072, 0.006, 43, 0xc6b283)
      for (let j = 0; j < 492; j++) {
        let x = side * (5.96 + (rand() - 0.5) * (rand() > 0.85 ? 10 : 1.24))
        let size = 0.033 + rand() * 0.073
        add(
          leafGeometry,
          stone,
          x,
          Math.abs(x) > 6 ? 0.147 : 0.015,
          z + rand() * 43 - 21.5,
          size,
          0.009,
          size * 0.52,
          shades[j % 6],
          rand() * PI,
          0,
          rand() * 0.14,
        )
      }
    }
  }
}
