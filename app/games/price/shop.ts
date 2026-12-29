import * as T from 'three'
import { plaqueLines } from './caption.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Parent = T.Object3D
type Tint = string | T.Material
const cyan = '#00c8db',
  navy = '#153055',
  pearl = '#fffcf6',
  amber = '#ffac17',
  oak = '#eab07b'
const pi = Math.PI

// Unit = one metre of set. The shot covers 6.8 units vertically at the centre.
export function shop() {
  const scene = new T.Scene()
  scene.background = new T.Color('#f6f7fa')
  scene.fog = new T.Fog('#fff9f1', 11.6, 22)
  const materials = new Map<string, T.Material>()
  const geometries = new Map<string, T.BufferGeometry>()
  const textures = new Set<T.Texture>()
  const cube = new T.CubeTexture(
    Array.from({ length: 6 }, (_, i) => {
      const c = document.createElement('canvas')
      c.width = c.height = 128
      const ctx = c.getContext('2d')!
      const g = ctx.createLinearGradient(0, 0, 0, 128)
      ;['#bde7ff', '#ffffff', '#9baac0', '#434761', '#cde5fc', '#fffceb'].forEach((col, k) =>
        g.addColorStop(k / 5, col),
      )
      ctx.fillStyle = i === 2 ? '#ffffff' : i === 3 ? '#98afbf' : g
      ctx.fillRect(0, 0, 128, 128)
      ctx.fillStyle = '#ffffffb0'
      ctx.fillRect(6, 10, 20, 80)
      ctx.fillRect(42, 0, 5, 92)
      return c
    }),
  )
  cube.colorSpace = T.SRGBColorSpace
  cube.needsUpdate = true
  textures.add(cube)
  function paint(c: string, r = 0.055) {
    const key = c + r
    if (!materials.has(key))
      materials.set(
        key,
        new T.MeshPhongMaterial({
          color: c,
          specular: '#777b81',
          shininess: 62,
          envMap: cube,
          combine: T.MixOperation,
          reflectivity: r,
        }),
      )
    return materials.get(key)!
  }
  function lit(color: string) {
    if (!materials.has(color)) materials.set(color, new T.MeshBasicMaterial({ color }))
    return materials.get(color)!
  }
  const metal = paint('#849da9', 0.64),
    satin = paint('#98acb9', 0.18),
    glass = paint('#051126', 0.014),
    aqua = paint(cyan, 0.085)
  const add = <O extends T.Object3D>(p: Parent, m: O, x = 0, y = 0, z = 0) => {
    p.add(m)
    m.position.set(x, y, z)
    return m
  }
  const group = (p: Parent, x = 0, y = 0, z = 0) => add(p, new T.Group(), x, y, z)
  function mesh(p: Parent, g: T.BufferGeometry, c: Tint, x: number, y: number, z: number) {
    return add(p, new T.Mesh(g, typeof c === 'string' ? paint(c) : c), x, y, z)
  }
  function geom(key: string, make: () => T.BufferGeometry) {
    if (!geometries.has(key)) geometries.set(key, make())
    return geometries.get(key)!
  }
  function box(
    p: Parent,
    c: Tint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.06,
  ) {
    const geo = geom('b' + [w, h, d, r], () =>
      r ? new RoundedBoxGeometry(w, h, d, 3, r) : new T.BoxGeometry(w, h, d),
    )
    return mesh(p, geo, c, x, y, z)
  }
  // Extruded rounded profile allows a wide corner even on a very thin bezel.
  function slab(
    p: Parent,
    c: Tint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r: number,
    b = 0.04,
  ) {
    const geo = geom('s' + [w, h, d, r, b], () => {
      const s = new T.Shape(),
        l = -w / 2 + b,
        t = h / 2 - b
      s.moveTo(l + r, -t)
      s.lineTo(-l - r, -t)
      s.quadraticCurveTo(-l, -t, -l, -t + r)
      s.lineTo(-l, t - r)
      s.quadraticCurveTo(-l, t, -l - r, t)
      s.lineTo(l + r, t)
      s.quadraticCurveTo(l, t, l, t - r)
      s.lineTo(l, -t + r)
      s.quadraticCurveTo(l, -t, l + r, -t)
      return new T.ExtrudeGeometry(s, {
        depth: d,
        bevelSize: b,
        bevelThickness: b,
        bevelSegments: 5,
        curveSegments: 9,
      }).center()
    })
    return mesh(p, geo, c, x, y, z)
  }
  function ball(p: Parent, c: Tint, x: number, y: number, z: number, w: number, h = w, d = w) {
    const o = mesh(
      p,
      geom('sphere', () => new T.SphereGeometry(1, 26, 18)),
      c,
      x,
      y,
      z,
    )
    o.scale.set(w, h, d)
    return o
  }
  function drum(p: Parent, c: Tint, x: number, y: number, z: number, r: number, h: number, bottom = r) {
    return mesh(
      p,
      geom('c' + [r, h, bottom], () => new T.CylinderGeometry(r, bottom, h, 56)),
      c,
      x,
      y,
      z,
    )
  }
  function rod(p: Parent, c: Tint, r: number, ...pts: number[][]) {
    const curve = new T.CatmullRomCurve3(pts.map((v) => new T.Vector3(...v)))
    return mesh(p, new T.TubeGeometry(curve, 24, r, 10, false), c, 0, 0, 0)
  }
  const fade = document.createElement('canvas')
  fade.width = fade.height = 128
  const ctx = fade.getContext('2d')!,
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, '#ffffff')
  gradient.addColorStop(0.48, '#ffffff80')
  gradient.addColorStop(1, '#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  const shadeMap = new T.CanvasTexture(fade)
  textures.add(shadeMap)
  function shade(p: Parent, x: number, y: number, z: number, w: number, d: number, alpha = 0.36) {
    const c = new T.MeshBasicMaterial({
      color: '#272947',
      map: shadeMap,
      transparent: true,
      opacity: alpha,
      depthWrite: false,
    })
    const m = mesh(
      p,
      geom('plane', () => new T.PlaneGeometry()),
      c,
      x,
      y + 0.007,
      z,
    )
    m.rotation.x = -pi / 2
    m.scale.set(w, d, 1)
    return m
  }
  // Static ornaments are batched by finish, keeping the mobile clients free of Three.
  function batch(g: T.Group) {
    g.updateWorldMatrix(true, true)
    const inv = g.matrixWorld.clone().invert(),
      buckets = new Map<T.Material, T.BufferGeometry[]>()
    g.traverse((o) => {
      if (!(o instanceof T.Mesh) || o.material.transparent) return
      const a = buckets.get(o.material) ?? []
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
      a.push(geo.applyMatrix4(inv.clone().multiply(o.matrixWorld)))
      buckets.set(o.material, a)
    })
    const remove: T.Mesh[] = []
    g.traverse((o) => {
      if (o instanceof T.Mesh && !o.material.transparent) remove.push(o)
    })
    for (const o of remove) o.removeFromParent()
    for (const [m, arr] of buckets) {
      g.add(new T.Mesh(mergeGeometries(arr), m))
      arr.forEach((a) => a.dispose())
    }
  }

  scene.add(new T.HemisphereLight('#fffaff', '#c8d6ed', 1.72))
  const key = add(scene, new T.DirectionalLight('#fff2d6', 1.95), -5, 9, 5)
  key.target.position.y = 0
  add(scene, new T.DirectionalLight('#c2faff', 1.18), 4, 5, -4)
  add(scene, new T.DirectionalLight('#e2f5ff', 0.55), 6, 1, 7)
  const shop = group(scene)
  box(shop, '#c9dae6', 0, -0.14, 0, 40, 0.28, 32, 0)
  for (let i = -6; i <= 6; i++) {
    box(shop, '#abbfd3', i * 2.35, 0.001, 0, 0.014, 0.002, 26, 0)
    box(shop, '#abbfd3', 0, 0.001, i * 2.35, 32, 0.002, 0.014, 0)
  }
  box(shop, '#e1eef8', 0, 4, -7, 31, 9, 0.4)
  slab(shop, pearl, 0, 2.4, -5.78, 10.8, 9.1, 0.52, 1.9, 0.13)
  slab(shop, lit('#fff9e0'), 0, 2.4, -5.4, 10.32, 8.74, 0.22, 1.65)
  slab(shop, '#33c7d7', 0, 2.4, -5.2, 10.1, 8.5, 0.13, 1.6)
  slab(shop, '#9de9ed', 0, 2.3, -5, 9.62, 8.15, 0.1, 1.45)
  for (let j = 0; j < 4; j++) box(shop, lit('#dcffff'), 0, 1.1 + j * 0.116, -4.88, 9.2, 0.045, 0.02, 0)
  const accents = ['#01a6b8', '#ff9464', '#2962a0', '#f4bd38']
  function plant(p: Parent, x: number, y: number, z: number) {
    drum(p, pearl, x, y + 0.23, z, 0.32, 0.46, 0.24)
    drum(p, '#996242', x, y + 0.465, z, 0.268, 0.02)
    for (let i = 0; i < 11; i++) {
      const branch = group(p, x, y + 0.43, z)
      branch.rotation.y = i * 2.4
      const a = 0.26 + (i % 5) * 0.24
      const leaf = ball(
        branch,
        ['#80bb38', '#509944', '#3b9a67'][i % 3]!,
        Math.sin(a) * 0.33,
        Math.cos(a) * 0.33,
        0,
        0.145,
        0.45,
        0.074,
      )
      leaf.rotation.z = -a
    }
  }
  function lamp(p: Parent, x: number, y: number, z: number, c: Tint) {
    drum(p, c, x, y + 0.05, z, 0.275, 0.1, 0.325)
    drum(p, c, x, y + 0.38, z, 0.087, 0.64, 0.19)
    ball(p, lit('#fffce0'), x, y + 0.63, z, 0.47, 0.12, 0.47)
    mesh(
      p,
      geom('cap', () => new T.SphereGeometry(0.55, 32, 14, 0, pi * 2, 0, pi / 2)),
      c,
      x,
      y + 0.65,
      z,
    )
  }
  function vase(p: Parent, x: number, y: number, z: number, c: Tint) {
    ball(p, c, x, y + 0.4, z, 0.39, 0.45, 0.39)
    drum(p, c, x, y + 0.8, z, 0.155, 0.39, 0.19)
    drum(p, c, x, y + 0.985, z, 0.2, 0.08)
    drum(p, '#347287', x, y + 1.027, z, 0.142, 0.008)
    for (const h of [0.32, 0.413]) drum(p, pearl, x, y + h, z, 0.391, 0.046)
  }
  function books(p: Parent, x: number, y: number, z: number) {
    for (let i = 0; i < 4; i++) {
      const h = [0.76, 0.91, 0.7, 0.84][i]!,
        xx = x + (i - 1.5) * 0.21
      box(p, accents[i]!, xx, y + h / 2, z, 0.2, h, 0.44, 0.02)
      box(p, pearl, xx, y + h - 0.14, z + 0.22, 0.15, 0.058, 0.02, 0)
    }
  }
  const ao = document.createElement('canvas')
  ao.width = ao.height = 256
  const brush = ao.getContext('2d')!
  const strip = brush.createLinearGradient(0, 0, 0, 256)
  for (const [t, h] of [
    [0, '#c38d63'],
    [0.07, '#ffe9c2'],
    [0.2, '#fff5ee'],
    [0.78, '#eef4fc'],
    [1, '#a8978d'],
  ] as const)
    strip.addColorStop(t, h)
  brush.fillStyle = strip
  brush.fillRect(0, 0, 256, 256)
  for (const x of [36, 96, 159, 221]) {
    const patch = brush.createRadialGradient(x, 191, 0, x, 191, 58)
    patch.addColorStop(0, '#5a3f295c')
    patch.addColorStop(1, '#85644000')
    brush.fillStyle = patch
    brush.fillRect(0, 0, 256, 256)
  }
  const aoMap = new T.CanvasTexture(ao)
  aoMap.colorSpace = T.SRGBColorSpace
  textures.add(aoMap)
  const shelfBack = new T.MeshBasicMaterial({ map: aoMap })
  for (const sign of [-1, 1]) {
    const wall = group(shop, sign * 6.86, 0, -3.3)
    wall.rotation.y = -sign * 0.51
    box(wall, '#d7c6ba', 0, 2.48, -0.4, 6.1, 5.05, 0.42, 0.13)
    box(wall, '#f1bc8b', 0, 0.68, 0.06, 6, 1.19, 1.48, 0.08)
    box(wall, metal, 0, 0.07, 0, 6, 0.14, 1.35)
    for (let i = -15; i <= 15; i++) box(wall, '#dea173', i * 0.187, 0.7, 0.815, 0.027, 1, 0.02, 0)
    for (const x of [-2.9, 2.9]) box(wall, pearl, x, 3, 0.14, 0.23, 4, 1.45, 0.09)
    for (const y of [2.18, 3.9]) mesh(wall, new T.PlaneGeometry(5.85, 1.72), shelfBack, 0, y, -0.178)
    for (const h of [1.32, 3.04, 4.76]) {
      box(wall, pearl, 0, h, 0.14, 6.2, 0.18, 1.56, 0.078)
      box(wall, lit('#fff3cb'), 0, h - 0.107, 0.74, 5.88, 0.05, 0.09, 0.019)
    }
    const decor =
      sign === 1
        ? [books, vase, lamp, plant, plant, lamp, books, vase]
        : [books, lamp, vase, books, lamp, books, vase, plant]
    for (let i = 0; i < 8; i++) {
      const x = -2.1 + (i % 4) * 1.4,
        y = i >= 4 ? 3.13 : 1.41
      shade(wall, x, y, 0.3, 1.25, 1.05)
      decor[i]!(wall, x, y, 0.33, i === 1 || i === 5 ? '#00adbc' : i === 2 ? pearl : '#3275a3')
    }
    for (let i = 0; i < 14; i++) {
      const n = (i * 17) % 13
      ball(
        wall,
        lit(i % 2 ? '#b8e4a6' : '#b0d8a1'),
        -2.7 + i * 0.42,
        4.85 + 0.053 * n,
        -0.08,
        0.41,
        0.42,
        0.045,
      )
    }
    box(wall, lit('#cbf3ff'), 0, 6.6, -0.21, 6, 3.3, 0.16)
    for (let i = -3; i <= 3; i++) box(wall, pearl, i, 6.7, 0, 0.085, 3.5, 0.24, 0.02)
    box(wall, pearl, 0, 6.42, 0, 6, 0.105, 0.17)
    for (let j = 0; j < 2; j++) add(wall, new T.PointLight('#ffda9d', 0.87, 2.4), j * 2.7 - 1.35, 4.22, 0.72)
  }
  batch(shop)

  const stand = group(scene)
  shade(stand, 0.18, 0, 0.1, 8.35, 5.6, 0.59)
  shade(stand, 0, 0.005, 0, 7.3, 4.35, 0.67)
  for (const [y, h, r, c] of [
    [0.28, 0.53, 3.06, satin],
    [0.385, 0.102, 3.07, '#0084af'],
    [0.405, 0.062, 3.083, lit('#60ffff')],
    [0.55, 0.09, 3.053, pearl],
    [0.604, 0.026, 2.994, '#e7ebfa'],
  ] as const) {
    drum(stand, c, 0, y, 0, r, h).scale.z = 0.435
  }
  shade(stand, 0, 0.622, 0, 6.32, 2.13, 0.72)
  // A tilted enamel nameplate, bolted to the front of the plinth.
  const plate = group(stand, 0, 0.615, 1.37)
  plate.rotation.x = -0.16
  slab(plate, satin, 0, 0, -0.055, 4.65, 0.606, 0.134, 0.097, 0.035)
  slab(plate, metal, 0, 0, 0.033, 4.6, 0.573, 0.042, 0.083, 0.019)
  slab(plate, '#43738b', 0, 0, 0.073, 4.537, 0.514, 0.01, 0.068, 0.009)
  slab(plate, lit('#f7fcff'), 0, 0, 0.089, 4.501, 0.48, 0.012, 0.057, 0.008)
  for (const sign of [-1, 1]) {
    box(plate, satin, sign * 2.118, -0.07, -0.272, 0.12, 0.21, 0.41, 0.022)
    ball(plate, metal, sign * 2.118, 0, 0.109, 0.05, 0.05, 0.025)
    box(plate, '#516572', sign * 2.118, 0, 0.135, 0.061, 0.011, 0.006, 0).rotation.z = 0.4
  }
  const enamel = document.createElement('canvas')
  enamel.width = 2048
  enamel.height = 232
  const ink = enamel.getContext('2d')!
  const lettering = new T.CanvasTexture(enamel)
  lettering.colorSpace = T.SRGBColorSpace
  lettering.minFilter = T.LinearMipmapNearestFilter
  textures.add(lettering)
  mesh(
    plate,
    new T.PlaneGeometry(4, 0.453125),
    new T.MeshBasicMaterial({ map: lettering, fog: false, transparent: true, depthWrite: false }),
    0,
    0,
    0.108,
  )
  function inscribe(title: string) {
    ink.clearRect(0, 0, enamel.width, enamel.height)
    ink.textAlign = 'center'
    ink.textBaseline = 'alphabetic'
    ink.fillStyle = '#123a63'
    ink.shadowColor = 'rgba(255, 255, 255, 0.88)'
    ink.shadowBlur = 0
    ink.shadowOffsetX = 0
    ink.shadowOffsetY = 4
    const family = 'Fredoka, Nunito, "Segoe UI Rounded", sans-serif'
    ink.font = `600 132px ${family}`
    const lines = plaqueLines(title, (s) => ink.measureText(s).width, 1980)
    if (lines.length > 1) ink.font = `600 98px ${family}`
    const sample = ink.measureText('Hg')
    const y = 116 + (sample.actualBoundingBoxAscent - sample.actualBoundingBoxDescent) / 2
    lines.forEach((s, i) => ink.fillText(s, 1024, y + (i - (lines.length - 1) / 2) * 108, 1980))
    lettering.needsUpdate = true
  }
  const feet = group(stand)
  for (const sign of [-1, 1]) shade(feet, sign * 1.12, 0.624, 0.09, 1.3, 1.18, 0.43)
  for (const sign of [-1, 1]) box(feet, pearl, sign * 1.12, 0.777, 0.07, 0.63, 0.32, 0.82, 0.1)
  const bezel = group(stand, 0, 2.85, 0)
  slab(bezel, metal, 0, 0, -0.18, 5.56, 3.9, 0.44, 0.37, 0.09)
  slab(bezel, pearl, 0, 0, 0.045, 5.64, 3.99, 0.23, 0.36, 0.069)
  slab(bezel, aqua, 0, 0, 0.181, 5.45, 3.79, 0.084, 0.29, 0.035)
  slab(bezel, '#06455b', 0, 0, 0.25, 5.33, 3.67, 0.04, 0.235, 0.022)
  slab(bezel, '#e8f4fa', 0, 0, 0.285, 5.26, 3.58, 0.01, 0.19, 0.01)
  const photoMaterial = new T.MeshBasicMaterial({ color: 'white', toneMapped: false })
  const photo = mesh(bezel, new T.PlaneGeometry(1, 1), photoMaterial, 0, 0, 0.312)
  photo.visible = false
  const screenSize = new T.Vector2(1, 1)
  photoMaterial.onBeforeCompile = (shader) => {
    shader.uniforms.panelSize = { value: screenSize }
    shader.fragmentShader =
      'uniform vec2 panelSize;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec2 edge = abs(vMapUv-0.5)*panelSize - (panelSize*0.5-vec2(0.135));
      if(length(max(edge,0.0))>0.135)discard;
    `,
      )
  }
  function fit(tex: T.Texture) {
    const ratio = tex.image.width / tex.image.height
    const h = Math.min(3.556, 5.22 / ratio)
    const w = h * ratio
    screenSize.set(w, h)
    photo.scale.set(w, h, 1)
    bezel.children.forEach((o) => {
      if (o !== photo) o.scale.set((w + 0.43) / 5.64, (h + 0.43) / 3.99, 1)
    })
    bezel.position.y = (h + 0.43) / 2 + 0.875
    for (const o of feet.children) o.position.x = Math.sign(o.position.x) * Math.min(1.12, w * 0.36)
    photoMaterial.map = tex
    photoMaterial.needsUpdate = true
    photo.visible = true
  }

  // Small retro TV on its own feet, face in local coordinates.
  const hero = group(scene, -4.14, 0.015, 0.05)
  shade(hero, 0, 0, 0, 2.76, 1.37, 0.53)
  for (const sign of [-1, 1]) {
    const x = sign * 0.47
    shade(hero, x, 0.01, 0.09, 0.92, 0.79, 0.64)
    ball(hero, aqua, x, 0.169, 0.054, 0.255, 0.185, 0.325)
    drum(hero, navy, x, 0.327, 0, 0.124, 0.28)
  }
  const body = group(hero, 0, 1.19, 0)
  slab(body, '#007897', 0, 0, -0.086, 1.8, 1.63, 0.69, 0.28, 0.105)
  slab(body, aqua, 0, 0, 0.06, 1.86, 1.68, 0.64, 0.285, 0.119)
  slab(body, lit('#74ffff'), 0, 0.127, 0.495, 1.657, 1.265, 0.01, 0.244, 0.015)
  slab(body, '#086180', 0, 0.136, 0.515, 1.64, 1.242, 0.01, 0.237, 0.019)
  slab(body, glass, 0, 0.134, 0.549, 1.54, 1.142, 0.02, 0.218, 0.026)
  ball(body, metal, 0, 0.819, 0, 0.183, 0.092, 0.183)
  for (const sign of [-1, 1]) {
    rod(body, metal, 0.027, [0, 0.82, 0], [0.46 * sign, 1.4, 0])
    ball(body, metal, sign * 0.46, 1.4, 0, 0.105)
    ball(body, metal, 0.335 + sign * 0.133, -0.603, 0.513, 0.097, 0.097, 0.07)
  }
  for (const y of [-0.547, -0.65]) slab(body, navy, -0.445, y, 0.511, 0.354, 0.053, 0.01, 0.02, 0.005)
  const eyeWhite = lit('#e6ffff')
  const eyes = group(body, 0, 0.213, 0.594)
  for (const sign of [-1, 1]) {
    const x = sign * 0.316
    for (let i = -1; i <= 1; i++)
      box(eyes, eyeWhite, x + 0.051 * i, 0, 0, 0.053, i === 0 ? 0.266 : 0.194, 0.01, 0)
    ball(body, '#ff8368', sign * 0.51, 0.045, 0.597, 0.094, 0.035, 0.01)
  }
  const smile = group(body, 0, 0.211, 0.598)
  for (const sign of [-1, 1])
    for (let i = -2; i <= 2; i++)
      box(smile, eyeWhite, sign * 0.314 + i * 0.049, 0.055 - 0.024 * i * i, 0, 0.051, 0.056, 0.012, 0)
  for (let i = -4; i <= 4; i++)
    box(body, eyeWhite, i * 0.048, -0.118 + 0.0065 * i * i, 0.598, 0.049, 0.048, 0.01, 0)
  // Softbox glint in the corner of the screen.
  const sheen = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.125 })
  ball(body, sheen, -0.412, 0.558, 0.59, 0.18, 0.018, 0.005).rotation.z = 0.085
  ball(body, sheen, -0.105, 0.594, 0.59, 0.065, 0.017, 0.005).rotation.z = 0.085
  const point = group(body, 0.87, -0.25, 0.04)
  rod(point, navy, 0.073, [0, 0, 0], [0.22, -0.03, 0.095], [0.41, 0.135, 0.16])
  ball(point, pearl, 0.4, 0.138, 0.16, 0.098, 0.143, 0.14).rotation.z = 0.77
  ball(point, pearl, 0.58, 0.253, 0.18, 0.203, 0.151, 0.126)
  ball(point, pearl, 0.527, 0.374, 0.196, 0.075, 0.138, 0.082).rotation.z = 0.45
  for (let i = 0; i < 3; i++)
    ball(point, pearl, 0.75 - i * 0.02, 0.27 + i * 0.049, 0.242 - i * 0.074, 0.165, 0.062, 0.053).rotation.z =
      0.32
  rod(body, navy, 0.078, [-0.84, -0.237, 0], [-1.126, -0.382, 0.078], [-0.96, -0.552, 0.236])
  ball(body, pearl, -0.954, -0.561, 0.252, 0.148, 0.11, 0.143)
  ball(body, pearl, -0.918, -0.587, 0.323, 0.146, 0.149, 0.106)
  ball(body, pearl, -0.86, -0.51, 0.382, 0.078, 0.099, 0.071)
  // Keep the host's glass dark in the light mist of the far wall.
  if (glass instanceof T.MeshPhongMaterial) glass.fog = false
  const tag = group(scene)
  const profile = new T.Shape()
  profile.moveTo(-0.89, -0.77)
  profile.quadraticCurveTo(-0.89, -1.09, -0.57, -1.09)
  profile.lineTo(0.57, -1.09)
  profile.quadraticCurveTo(0.89, -1.09, 0.89, -0.77)
  profile.lineTo(0.89, 0.38)
  profile.quadraticCurveTo(0.89, 0.51, 0.73, 0.64)
  profile.lineTo(0.2, 1.085)
  profile.quadraticCurveTo(0, 1.25, -0.2, 1.085)
  profile.lineTo(-0.73, 0.64)
  profile.quadraticCurveTo(-0.89, 0.51, -0.89, 0.38)
  profile.closePath()
  const hole = new T.Path()
  hole.absarc(0, 0.762, 0.113, 0, 2 * pi, true)
  profile.holes.push(hole)
  mesh(
    tag,
    new T.ExtrudeGeometry(profile, {
      depth: 0.168,
      bevelSegments: 6,
      bevelThickness: 0.062,
      bevelSize: 0.06,
    }),
    amber,
    0,
    0,
    -0.084,
  )
  mesh(tag, new T.TorusGeometry(0.144, 0.029, 12, 44), metal, 0, 0.762, 0.151)
  const arc = Array.from({ length: 25 }, (_, i) => {
    const a = 1.055 + (i * (2 * pi - 2.11)) / 24
    return [0.12 + 0.466 * Math.cos(a), -0.258 + 0.524 * Math.sin(a), 0.18]
  })
  rod(tag, pearl, 0.08, ...arc)
  for (const y of [-0.155, -0.362]) {
    rod(tag, pearl, 0.069, [-0.493, y, 0.183], [0.1, y, 0.183])
    for (const x of [-0.493, 0.1]) ball(tag, pearl, x, y, 0.183, 0.069)
  }
  for (const end of [arc[0]!, arc[24]!]) ball(tag, pearl, end[0]!, end[1]!, 0.18, 0.08)
  return {
    scene,
    stand,
    plate,
    inscribe,
    feet,
    bezel,
    hero,
    body,
    point,
    eyes,
    smile,
    tag,
    photo,
    fit,
    dispose() {
      const toFree = new Set<T.BufferGeometry | T.Material | T.Texture>([
        ...materials.values(),
        ...geometries.values(),
        ...textures,
      ])
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          toFree.add(o.geometry)
          toFree.add(o.material)
        }
      })
      toFree.forEach((item) => item.dispose())
    },
  }
}
