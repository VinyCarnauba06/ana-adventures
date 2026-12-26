(() => {
  const cache = new Map()

  function cached(key, make) {
    if (!cache.has(key)) cache.set(key, make())
    return cache.get(key)
  }

  function mat(color, rough = 0.8, metal = 0.04, extra = {}) {
    return cached(`m|${color}|${rough}|${metal}|${JSON.stringify(extra)}`, () =>
      new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...(rough >= 0.85 && Tex.plaster ? { bumpMap: Tex.plaster(), bumpScale: 0.025 } : {}), ...extra }))
  }

  function add(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = true) {
    const m = new THREE.Mesh(geo, material)
    m.position.set(x, y, z)
    m.rotation.set(rx, ry, rz)
    m.castShadow = shadow
    m.receiveShadow = true
    parent.add(m)
    return m
  }

  function box(parent, w, h, d, material, x, y, z, shadow = true) {
    const geo = cached(`box|${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d))
    return add(parent, geo, material, x, y, z, 0, 0, 0, shadow)
  }

  function canvasTexture(key, w, h, draw) {
    return cached('t|' + key, () => {
      const c = document.createElement('canvas')
      c.width = w; c.height = h
      draw(c.getContext('2d'), w, h)
      const t = new THREE.CanvasTexture(c)
      t.encoding = THREE.sRGBEncoding
      t.anisotropy = 4
      t.wrapS = t.wrapT = THREE.RepeatWrapping
      return t
    })
  }

  function merged(group) {
    group.updateMatrixWorld(true)
    const buckets = new Map()
    group.traverse(o => {
      if (!o.isMesh || Array.isArray(o.material)) return
      const names = Object.keys(o.geometry.attributes).sort().join()
      const key = `${o.material.uuid}|${names}|${o.castShadow}`
      if (!buckets.has(key)) buckets.set(key, { material: o.material, cast: o.castShadow, meshes: [] })
      buckets.get(key).meshes.push(o)
    })
    const out = new THREE.Group()
    for (const { material, cast, meshes } of buckets.values()) {
      const data = {}
      for (const m of meshes) {
        const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
        geo.applyMatrix4(m.matrixWorld)
        for (const name in geo.attributes) {
          const list = data[name] || (data[name] = { size: geo.attributes[name].itemSize, values: [] })
          for (const v of geo.attributes[name].array) list.values.push(v)
        }
        geo.dispose()
      }
      const g = new THREE.BufferGeometry()
      for (const name in data) g.setAttribute(name, new THREE.Float32BufferAttribute(data[name].values, data[name].size))
      add(out, g, material).castShadow = cast
    }
    return out
  }

  function frondGeometry() {
    return cached('frond', () => {
      const positions = []
      const colors = []
      const dark = new THREE.Color(0x1f7a3d)
      const light = new THREE.Color(0x58b84a)
      const spine = t => new THREE.Vector3(0, Math.sin(t * Math.PI * 0.75) * 0.55 - t * t * 0.75, t * 2.3)
      const push = (p, c) => { positions.push(p.x, p.y, p.z); colors.push(c.r, c.g, c.b) }
      const steps = 15
      for (let i = 0; i < steps; i++) {
        const t = i / steps
        const a = spine(t)
        const b = spine(t + 1 / steps)
        const width = 0.62 * Math.sin(Math.PI * (0.12 + t * 0.85))
        for (const sx of [-1, 1]) {
          const tip = spine(Math.min(1, t + 0.17)).add(new THREE.Vector3(sx * width, -width * 0.42, 0))
          push(a, dark); push(b, dark); push(tip, light)
        }
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
      g.computeVertexNormals()
      return g
    })
  }

  Models.palmTree = function (h = 4.6) {
    const g = new THREE.Group()
    const lean = 0.55
    const at = t => new THREE.Vector3(lean * t * t, h * t, 0)
    const bark = mat(0x9a7049, 0.95)
    const ring = mat(0x6f4d31, 0.95)
    const segs = 9
    for (let i = 0; i < segs; i++) {
      const a = at(i / segs)
      const b = at((i + 1) / segs)
      const dir = b.clone().sub(a)
      const len = dir.length()
      const r = 0.2 - i * 0.012
      const geo = cached(`trunk|${i}|${len.toFixed(2)}`, () => new THREE.CylinderGeometry(r * 0.86, r * 1.08, len * 1.04, 9))
      const m = add(g, geo, i % 2 ? bark : ring)
      m.position.copy(a).addScaledVector(dir, 0.5)
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
    }
    const crown = new THREE.Group()
    crown.position.copy(at(1))
    const leaf = cached('leafMat', () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide }))
    for (let i = 0; i < 10; i++) {
      const f = add(crown, frondGeometry(), leaf)
      f.rotation.order = 'YXZ'
      f.rotation.y = (i / 10) * Math.PI * 2 + (i % 2) * 0.2
      f.rotation.x = i % 2 ? -0.32 : 0.05
      f.scale.setScalar(i % 2 ? 0.85 : 1)
    }
    const coco = mat(0x6b4a24, 0.7)
    const nut = cached('nut', () => new THREE.SphereGeometry(0.15, 12, 10))
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4
      add(crown, nut, coco, Math.cos(a) * 0.19, -0.16, Math.sin(a) * 0.19)
    }
    g.add(crown)
    return merged(g)
  }

  function tileTexture() {
    return canvasTexture('tiles', 128, 128, (c, w, h) => {
      c.fillStyle = '#b84f32'
      c.fillRect(0, 0, w, h)
      const tones = ['#cc5f3c', '#c45535', '#d56d45', '#b94a2f']
      const rnd = Util.rng(12)
      for (let x = 0; x < 8; x++) {
        for (let y = 0; y < 6; y++) {
          c.fillStyle = tones[Math.floor(rnd() * tones.length)]
          c.beginPath()
          c.roundRect(x * 16 + 1, y * 22, 14, 21, [0, 0, 7, 7])
          c.fill()
        }
      }
    })
  }

  function hipRoof(w, d, h) {
    return cached(`roof|${w.toFixed(2)}|${d}|${h}`, () => {
      const hw = w / 2, hd = d / 2, rw = Math.max(0.1, hw - hd * 0.8)
      const A = [-hw, 0, hd], B = [hw, 0, hd], C = [hw, 0, -hd], D = [-hw, 0, -hd]
      const E = [-rw, h, 0], F = [rw, h, 0]
      const tris = [[A, B, F], [A, F, E], [C, D, E], [C, E, F], [B, C, F], [D, A, E]]
      const positions = []
      const uvs = []
      tris.forEach((tri, i) => {
        for (const p of tri) {
          positions.push(...p)
          uvs.push((i < 4 ? p[0] : p[2]) * 0.55, (p[1] / h) * 1.6)
        }
      })
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
      g.computeVertexNormals()
      return g
    })
  }

  function archShape(w, h) {
    return cached(`arch|${w}|${h}`, () => {
      const s = new THREE.Shape()
      s.moveTo(-w / 2, -h / 2)
      s.lineTo(w / 2, -h / 2)
      s.lineTo(w / 2, h / 2 - w / 2)
      s.absarc(0, h / 2 - w / 2, w / 2, 0, Math.PI, false)
      s.lineTo(-w / 2, -h / 2)
      return new THREE.ShapeGeometry(s, 10)
    })
  }

  Models.recifeHouse = function (colorHex, w = 3.3, h = 5.6, variant = 0) {
    const g = new THREE.Group()
    const shade = k => new THREE.Color(colorHex).multiplyScalar(k).getHex()
    const wall = mat(colorHex, 0.9)
    const base = mat(shade(0.6), 0.95)
    const shutter = mat(shade(0.45), 0.8)
    const trim = mat(0xfff3dc, 0.7)
    const glass = mat(0xffd57a, 0.35, 0.05, { emissive: 0xffa93d, emissiveIntensity: 0.6 })
    const frame = mat(0x6b3f27, 0.8)
    const iron = mat(0x2a2630, 0.5, 0.6)
    const D = 2.6
    const front = D / 2

    box(g, w, h, D, wall, 0, h / 2, 0)
    box(g, w + 0.08, 0.6, D + 0.08, base, 0, 0.3, 0)
    for (const sx of [-1, 1]) box(g, 0.16, h, 0.08, trim, sx * (w / 2 - 0.08), h / 2, front + 0.03)
    box(g, w + 0.14, 0.12, D + 0.14, trim, 0, h - 0.16, 0)
    box(g, w + 0.34, 0.16, D + 0.34, trim, 0, h, 0)

    const style = variant % 3
    if (style === 0) {
      box(g, w, 0.5, D * 0.3, wall, 0, h + 0.33, D * 0.35)
      box(g, w + 0.12, 0.1, D * 0.34, trim, 0, h + 0.62, D * 0.35)
      const rim = cached(`ped|${w.toFixed(2)}`, () => new THREE.CircleGeometry(w * 0.19, 20, 0, Math.PI))
      const fill = cached(`pedIn|${w.toFixed(2)}`, () => new THREE.CircleGeometry(w * 0.19 - 0.09, 20, 0, Math.PI))
      add(g, rim, trim, 0, h + 0.66, front - 0.03)
      add(g, fill, wall, 0, h + 0.67, front - 0.02)
      add(g, cached('oculus', () => new THREE.CircleGeometry(0.11, 16)), glass, 0, h + 0.8, front - 0.01)
    } else {
      const tiles = cached('tileMat', () => new THREE.MeshStandardMaterial({ map: tileTexture(), roughness: 0.85, side: THREE.DoubleSide }))
      add(g, hipRoof(w + 0.5, D + 0.6, style === 1 ? 1.25 : 0.95), tiles, 0, h + 0.08, 0)
    }

    const floors = Math.max(2, Math.floor((h - 0.8) / 1.9))
    const cols = w > 3.6 ? 3 : 2
    for (let f = 0; f < floors; f++) {
      const wy = 1.85 + f * 1.9
      if (wy > h - 0.75) break
      for (let c = 0; c < cols; c++) {
        const wx = ((c + 0.5) / cols - 0.5) * (w - 0.5)
        if (f === 0 && c === (cols === 3 ? 1 : 0)) continue
        add(g, archShape(0.64, 1.08), trim, wx, wy, front + 0.02)
        add(g, archShape(0.46, 0.9), glass, wx, wy, front + 0.035)
        box(g, 0.035, 0.86, 0.02, frame, wx, wy, front + 0.05, false)
        box(g, 0.46, 0.035, 0.02, frame, wx, wy + 0.05, front + 0.05, false)
        for (const sx of [-1, 1]) box(g, 0.17, 0.82, 0.06, shutter, wx + sx * 0.41, wy - 0.09, front + 0.04, false)
        box(g, 0.76, 0.08, 0.22, trim, wx, wy - 0.58, front + 0.1)
        if (f === 1 && variant % 2 === 0) {
          box(g, 0.84, 0.05, 0.05, iron, wx, wy - 0.2, front + 0.3, false)
          for (let i = 0; i < 6; i++) box(g, 0.025, 0.36, 0.025, iron, wx - 0.4 + i * 0.16, wy - 0.38, front + 0.3, false)
        }
      }
    }

    const doorX = cols === 3 ? 0 : -(w - 0.5) / 4
    add(g, archShape(0.94, 1.72), trim, doorX, 0.88, front + 0.05)
    add(g, archShape(0.74, 1.56), frame, doorX, 0.8, front + 0.065)
    box(g, 0.03, 1.2, 0.02, iron, doorX, 0.65, front + 0.08, false)
    return merged(g)
  }

  Models.predio = function (colorCss = '#f4d9c4', h = 14, w = 5, seed = 1) {
    const g = new THREE.Group()
    const floors = Math.max(4, Math.round(h / 1.35))
    const tex = canvasTexture(`tower|${colorCss}|${seed}`, 256, 64, (c, cw, ch) => {
      const rnd = Util.rng(seed)
      c.fillStyle = colorCss
      c.fillRect(0, 0, cw, ch)
      for (let i = 0; i < 4; i++) {
        const x = 8 + i * 64
        const sky = c.createLinearGradient(0, 10, 0, 56)
        sky.addColorStop(0, rnd() < 0.2 ? '#ffe9a6' : '#9fd8ee')
        sky.addColorStop(1, '#4f93b8')
        c.fillStyle = sky
        c.fillRect(x, 10, 48, 46)
        c.fillStyle = '#ffffff'
        c.fillRect(x + 23, 10, 3, 46)
      }
    }).clone()
    tex.repeat.set(1, floors)
    tex.needsUpdate = true
    const d = w * 0.9
    const side = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.08 })
    const top = mat(0xf4efe6, 0.8)
    add(g, new THREE.BoxGeometry(w, h, d), [side, side, top, top, side, side], 0, h / 2, 0)
    for (let f = 1; f <= floors; f++) {
      const y = (h / floors) * f
      box(g, w + 0.36, 0.1, d + 0.36, top, 0, y - 0.05, 0, false)
    }
    box(g, w * 0.4, 0.9, d * 0.4, top, w * 0.12, h + 0.45, 0)
    box(g, w * 0.18, 0.5, d * 0.18, mat(0xb9c3cb, 0.5, 0.3), -w * 0.25, h + 0.25, d * 0.15)
    return g
  }

  function strawCone(radius, height) {
    return cached(`straw|${radius}`, () => {
      const geo = new THREE.ConeGeometry(radius, height, 40, 4, true)
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) {
        if (p.getY(i) < -height / 2 + 0.01) p.setY(i, p.getY(i) - (i % 2) * 0.16)
      }
      geo.computeVertexNormals()
      return geo
    })
  }

  Models.quiosque = function () {
    const g = new THREE.Group()
    const wood = mat(0x9a6a40, 0.85)
    const counter = mat(0xc58a55, 0.8)
    const post = cached('post', () => new THREE.CylinderGeometry(0.08, 0.1, 2.0, 10))
    for (const [x, z] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) add(g, post, wood, x, 1.0, z)
    box(g, 2.3, 0.85, 0.45, wood, 0, 0.43, -1.0)
    box(g, 2.5, 0.1, 0.65, counter, 0, 0.9, -1.0)
    for (let i = -5; i <= 5; i++) box(g, 0.03, 0.8, 0.02, counter, i * 0.2, 0.43, -0.76, false)
    const coco = cached('cocoCup', () => new THREE.SphereGeometry(0.14, 12, 10))
    for (const x of [-0.6, -0.2, 0.55]) add(g, coco, mat(0x5fa84a, 0.6), x, 1.08, -1.0)
    const thatch = mat(0xd9a752, 0.98, 0, { side: THREE.DoubleSide })
    add(g, strawCone(2.15, 0.85), thatch, 0, 2.35, 0)
    add(g, strawCone(1.35, 0.75), mat(0xe6b862, 0.98, 0, { side: THREE.DoubleSide }), 0, 2.85, 0)
    add(g, cached('knob', () => new THREE.SphereGeometry(0.14, 10, 8)), wood, 0, 3.25, 0)
    const flag = Models.bunting(2.4, 0.2)
    flag.position.set(0, 1.9, 1.15)
    g.add(flag)
    return g
  }

  Models.umbrella = function (colorHex = 0xff6f59) {
    const g = new THREE.Group()
    add(g, cached('pole', () => new THREE.CylinderGeometry(0.045, 0.045, 1.55, 10)), mat(0xf4efe6, 0.5, 0.2), 0, 0.77, 0)
    const slices = 8
    for (let i = 0; i < slices; i++) {
      const geo = cached(`canopy|${i}`, () => new THREE.SphereGeometry(0.95, 6, 8, (i / slices) * Math.PI * 2, Math.PI * 2 / slices, 0, Math.PI * 0.36))
      const m = add(g, geo, mat(i % 2 ? 0xfff3dc : colorHex, 0.7, 0, { side: THREE.DoubleSide }), 0, 0.84, 0)
      m.scale.y = 0.85
    }
    add(g, cached('finial', () => new THREE.SphereGeometry(0.075, 10, 8)), mat(colorHex, 0.5), 0, 1.66, 0)
    return g
  }

  Models.catedralBrasilia = function () {
    const g = new THREE.Group()
    const white = mat(0xf7f5f0, 0.5)
    const glass = mat(0x57b6dc, 0.12, 0.35, { emissive: 0x145c82, emissiveIntensity: 0.3, side: THREE.DoubleSide, transparent: true, opacity: 0.88 })
    add(g, new THREE.CylinderGeometry(4.6, 4.8, 0.2, 48), mat(0x2ea8c8, 0.12, 0.35), 0, 0.1, 0)
    const profile = [[3.0, 0.2], [2.25, 1.4], [1.45, 2.8], [1.12, 3.8], [1.3, 4.6], [1.55, 5.0]]
    add(g, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 48), glass)
    const curve = new THREE.CatmullRomCurve3([[3.5, 0.15], [2.55, 1.4], [1.62, 2.8], [1.22, 3.9], [1.55, 4.9], [2.15, 5.7]].map(([r, y]) => new THREE.Vector3(r, y, 0)))
    const rib = new THREE.TubeGeometry(curve, 28, 0.13, 8, false)
    for (let i = 0; i < 16; i++) add(g, rib, white, 0, 0, 0, 0, (i / 16) * Math.PI * 2, 0)
    add(g, new THREE.TorusGeometry(1.22, 0.09, 10, 48), white, 0, 3.85, 0, Math.PI / 2)
    add(g, new THREE.CylinderGeometry(0.03, 0.03, 1.0, 8), white, 0, 5.4, 0)
    box(g, 0.45, 0.06, 0.06, white, 0, 5.65, 0)
    return merged(g)
  }

  function tubeGeo(points, radius, segments = 24, sides = 8) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)))
    return new THREE.TubeGeometry(curve, segments, radius, sides, false)
  }

  function cyl(parent, top, bottom, h, material, x, y, z, sides = 24) {
    const geo = cached(`cyl|${top}|${bottom}|${h}|${sides}`, () => new THREE.CylinderGeometry(top, bottom, h, sides))
    return add(parent, geo, material, x, y, z)
  }

  function sphere(parent, r, material, x, y, z) {
    return add(parent, cached(`sph|${r}`, () => new THREE.SphereGeometry(r, 18, 14)), material, x, y, z)
  }

  function extrude(shape, depth, bevel = 0.04) {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 16 })
    g.translate(0, 0, -depth / 2)
    return g
  }

  function starShape(outer, inner) {
    const s = new THREE.Shape()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? inner : outer
      const a = Math.PI / 2 + (i / 10) * Math.PI * 2
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
    }
    s.closePath()
    return s
  }

  function glassMat() {
    return mat(0xffd57a, 0.3, 0.1, { emissive: 0xffa93d, emissiveIntensity: 0.45 })
  }

  function archWindow(parent, x, y, z, trim, glass, scale = 1) {
    const a = add(parent, archShape(0.64, 1.08), trim, x, y, z)
    const b = add(parent, archShape(0.46, 0.9), glass, x, y, z + 0.015)
    a.scale.setScalar(scale)
    b.scale.setScalar(scale)
  }

  function column(parent, x, z, h, material, capital) {
    cyl(parent, 0.46, 0.5, 0.25, capital, x, 0.12, z)
    cyl(parent, 0.3, 0.36, h, material, x, h / 2 + 0.2, z, 14)
    cyl(parent, 0.46, 0.32, 0.22, capital, x, h + 0.3, z)
    box(parent, 0.98, 0.16, 0.98, capital, x, h + 0.48, z)
  }

  Models.cmbGate = function () {
    const g = new THREE.Group()
    const cream = mat(0xf3ece0, 0.85)
    const navy = mat(0x1f3557, 0.65)
    const gold = mat(0xf2c14e, 0.35, 0.45)
    const stone = mat(0xd8cfbd, 0.9)
    const glass = mat(0x7fb4d6, 0.2, 0.4)
    box(g, 11.5, 3.6, 2.4, cream, 0, 1.8, -2.2)
    box(g, 11.7, 0.5, 2.6, stone, 0, 0.25, -2.2)
    box(g, 11.9, 0.22, 2.8, stone, 0, 3.68, -2.2)
    const roof = mat(0x2b4a73, 0.75, 0.1, { side: THREE.DoubleSide })
    add(g, hipRoof(12, 3.0, 1.1), roof, 0, 3.78, -2.2)
    for (const x of [-4.9, -3.9, -2.4, -1.4, 1.4, 2.4, 3.9, 4.9]) archWindow(g, x, 2.0, -0.98, navy, glass, 1.15)
    add(g, archShape(1.9, 2.7), navy, 0, 1.45, -0.97)
    add(g, archShape(1.55, 2.45), mat(0x5a3623, 0.8), 0, 1.33, -0.95)
    box(g, 0.05, 2.1, 0.04, gold, 0, 1.15, -0.93)
    for (const px of [-3.6, 3.6]) column(g, px, 0.6, 3.3, cream, gold)

    for (const y of [3.82, 5.42]) add(g, cached('rail', () => new THREE.CylinderGeometry(0.07, 0.07, 8.1, 12)), gold, 0, y, 0.6, 0, 0, Math.PI / 2)
    add(g, extrude(starShape(0.55, 0.23), 0.14), mat(0xf2c14e, 0.25, 0.5, { emissive: 0xd4961a, emissiveIntensity: 0.5 }), 0, 6.1, 0.6)
    const out = merged(g)
    const face = new THREE.MeshBasicMaterial({ map: Tex.sign('COLÉGIO MILITAR DE BRASÍLIA', 'ANA · 01 DA TURMA ★', { bg: '#1b3152', border: '#f2c14e' }) })
    add(out, new THREE.BoxGeometry(7.8, 1.55, 0.28), [navy, navy, navy, navy, face, navy], 0, 4.62, 0.6)
    return out
  }

  Models.congressoNacional = function () {
    const g = new THREE.Group()
    const white = mat(0xf3f1ec, 0.6, 0.04, { side: THREE.DoubleSide })
    const glass = mat(0x3a5f7d, 0.2, 0.55)
    box(g, 10.5, 0.3, 3.4, white, 0, 1.15, 0)
    box(g, 9.8, 1.0, 2.9, glass, 0, 0.5, 0)
    for (let i = 0; i <= 20; i++) box(g, 0.09, 1.0, 0.09, white, -4.9 + i * 0.49, 0.5, 1.47, false)
    for (const x of [-0.9, 0.9]) {
      box(g, 1.1, 6.2, 1.5, white, x, 4.4, -0.4)
      for (let f = 0; f < 17; f++) box(g, 1.12, 0.13, 1.52, glass, x, 1.65 + f * 0.34, -0.4, false)
      box(g, 0.14, 6.25, 1.56, white, x + Math.sign(x) * 0.5, 4.4, -0.4)
    }
    box(g, 0.8, 0.5, 0.55, white, 0, 4.6, -0.4)
    add(g, new THREE.SphereGeometry(1.45, 40, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), white, -3.1, 1.3, 0.35).scale.y = 0.75
    add(g, new THREE.SphereGeometry(1.75, 40, 16, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.44), white, 3.2, 3.05, 0.35)
    add(g, new THREE.TorusGeometry(1.72, 0.05, 8, 48), white, 3.2, 2.73, 0.35, Math.PI / 2)
    const ramp = add(g, new THREE.BoxGeometry(1.8, 0.12, 2.6), white, 0, 0.62, 2.7)
    ramp.rotation.x = 0.46
    return merged(g)
  }

  Models.ponteJK = function () {
    const g = new THREE.Group()
    const white = mat(0xf6f4ef, 0.45, 0.1)
    const road = mat(0x525763, 0.85)
    box(g, 12, 0.12, 4.4, mat(0x2ca8cc, 0.15, 0.35), 0, 0.06, 0)
    box(g, 12, 0.22, 1.6, road, 0, 0.6, 0)
    for (const z of [-0.84, 0.84]) {
      box(g, 12, 0.1, 0.1, white, 0, 0.74, z)
      box(g, 12, 0.04, 0.04, white, 0, 1.0, z)
      for (let i = 0; i <= 24; i++) box(g, 0.035, 0.3, 0.035, white, -6 + i * 0.5, 0.85, z, false)
    }
    for (let i = 0; i < 25; i += 2) box(g, 0.45, 0.02, 0.06, white, -6 + i * 0.5, 0.72, 0, false)
    for (let i = 0; i < 3; i++) {
      const x0 = -5.7 + i * 3.8
      const s = i % 2 ? -1 : 1
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, 0.1, -1.7 * s), new THREE.Vector3(x0 + 1.9, 5.6, 0), new THREE.Vector3(x0 + 3.8, 0.1, 1.7 * s))
      add(g, new THREE.TubeGeometry(curve, 36, 0.13, 10, false), white)
      for (let k = 1; k < 9; k++) {
        const p = curve.getPoint(k / 9)
        const end = new THREE.Vector3(x0 + (k / 9) * 3.8, 0.7, 0)
        const dir = p.clone().sub(end)
        const cable = add(g, new THREE.CylinderGeometry(0.012, 0.012, dir.length(), 4), white, 0, 0, 0, 0, 0, 0, false)
        cable.position.copy(end).addScaledVector(dir, 0.5)
        cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize())
      }
    }
    return merged(g)
  }

  Models.medicineStage = function () {
    const g = new THREE.Group()
    const marble = mat(0xf6f4ee, 0.5)
    const blue = mat(0x005da8, 0.45, 0.15)
    const green = mat(0x008a4e, 0.45, 0.2)
    const gold = mat(0xf2c14e, 0.3, 0.55)
    cyl(g, 4.2, 4.5, 0.35, marble, 0, 0.175, 0, 64)
    cyl(g, 3.4, 3.6, 0.35, blue, 0, 0.5, 0, 64)
    add(g, new THREE.TorusGeometry(3.4, 0.05, 8, 72), gold, 0, 0.68, 0, Math.PI / 2)
    add(g, new THREE.TorusGeometry(4.2, 0.05, 8, 72), gold, 0, 0.36, 0, Math.PI / 2)
    for (const px of [-2.5, 2.5]) {
      cyl(g, 0.36, 0.4, 0.2, gold, px, 0.77, -1.2)
      cyl(g, 0.22, 0.27, 3.0, marble, px, 2.3, -1.2, 12)
      cyl(g, 0.36, 0.24, 0.22, gold, px, 3.9, -1.2)
      sphere(g, 0.2, gold, px, 4.95, -1.2)
    }
    const face = new THREE.MeshBasicMaterial({ map: Tex.sign('MEDICINA', 'FUTURA DRA. ANA ♥', { bg: '#005da8', border: '#f2c14e', subFg: '#a8ffcf' }) })
    add(g, new THREE.BoxGeometry(5.6, 1.4, 0.26), [blue, blue, blue, blue, face, face], 0, 4.1, -1.2)

    const emblem = new THREE.Group()
    emblem.position.set(0, 2.05, 0.2)
    const mEmblem = new THREE.MeshStandardMaterial({ color: 0x768599, roughness: 0.35, metalness: 0.4 })
    const a = 0.22, b = 0.72
    const cross = new THREE.Shape()
    const pts = [[-a, b], [a, b], [a, a], [b, a], [b, -a], [a, -a], [a, -b], [-a, -b], [-a, -a], [-b, -a], [-b, a], [-a, a]]
    pts.forEach(([x, y], i) => cross[i ? 'lineTo' : 'moveTo'](x, y))
    cross.closePath()
    add(emblem, extrude(cross, 0.18, 0.05), mEmblem)
    const ring = add(emblem, new THREE.TorusGeometry(1.05, 0.07, 12, 56), green)
    for (let i = 0; i < 24; i++) {
      const t = (i / 24) * Math.PI * 2
      const leaf = sphere(emblem, 0.12, green, Math.cos(t) * 1.14, Math.sin(t) * 1.14, 0)
      leaf.scale.set(0.55, 1.35, 0.3)
      leaf.rotation.z = t + 0.5
    }
    g.add(emblem)

    const light = new THREE.PointLight(0xffe28a, 0, 18)
    light.position.set(0, 3.2, 0.8)
    g.add(light)
    g.userData = { emblem, mEmblem, light, ring }
    return g
  }

  Models.ipe = function (color, glow, seed = 1) {
    const g = new THREE.Group()
    const bark = mat(0x6b4b34, 0.95)
    add(g, tubeGeo([[0, 0, 0], [0.08, 0.9, 0], [-0.05, 1.8, 0], [0.05, 2.7, 0]], 0.17, 16), bark)
    for (const [x, y, z] of [[-0.9, 3.3, 0.2], [0.9, 3.5, -0.2], [0.1, 3.8, 0.6], [-0.2, 3.6, -0.7]]) {
      add(g, tubeGeo([[0, 1.9, 0], [x * 0.45, 2.7, z * 0.45], [x, y, z]], 0.07, 10, 6), bark)
    }
    const bloom = mat(color, 0.75, 0, { emissive: glow, emissiveIntensity: 0.2, flatShading: true })
    const puff = cached('puff', () => new THREE.IcosahedronGeometry(0.34, 1))
    const rnd = Util.rng(seed)
    for (let i = 0; i < 90; i++) {
      const y = rnd() * 2 - 1
      const t = rnd() * Math.PI * 2
      const r = Math.sqrt(1 - y * y) * (0.55 + rnd() * 0.45)
      const m = add(g, puff, bloom, Math.cos(t) * r * 1.8, 3.55 + y * 1.05, Math.sin(t) * r * 1.8)
      m.scale.setScalar(0.65 + rnd() * 0.6)
      m.rotation.set(rnd() * 3, rnd() * 3, 0)
    }
    for (let i = 0; i < 14; i++) {
      const petal = add(g, puff, bloom, (rnd() - 0.5) * 3, 0.04, (rnd() - 0.5) * 3, 0, 0, 0, false)
      petal.scale.set(0.3, 0.06, 0.3)
    }
    return merged(g)
  }

  Models.lamppost = function () {
    const g = new THREE.Group()
    const iron = mat(0x2a2630, 0.45, 0.65)
    cyl(g, 0.14, 0.2, 0.25, iron, 0, 0.12, 0, 12)
    cyl(g, 0.055, 0.09, 3.1, iron, 0, 1.75, 0, 12)
    for (const y of [0.55, 2.95]) add(g, cached('collar', () => new THREE.TorusGeometry(0.1, 0.035, 8, 16)), iron, 0, y, 0, Math.PI / 2)
    cyl(g, 0.2, 0.1, 0.1, iron, 0, 3.32, 0, 6)
    cyl(g, 0.23, 0.16, 0.34, mat(0xffe1a0, 0.3, 0.1, { emissive: 0xffc34d, emissiveIntensity: 1.1 }), 0, 3.54, 0, 6)
    cyl(g, 0.05, 0.34, 0.2, iron, 0, 3.81, 0, 6)
    sphere(g, 0.06, iron, 0, 3.95, 0)
    const out = merged(g)
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow('#ffd27a'), transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }))
    halo.scale.set(1.5, 1.5, 1)
    halo.position.y = 3.54
    out.add(halo)
    return out
  }

  function hullGeometry(length, width, height) {
    const s = new THREE.Shape()
    const l = length / 2, w = width / 2
    s.moveTo(0, l)
    s.quadraticCurveTo(w * 1.3, l * 0.35, w, -l * 0.55)
    s.quadraticCurveTo(w * 0.7, -l, 0, -l)
    s.quadraticCurveTo(-w * 0.7, -l, -w, -l * 0.55)
    s.quadraticCurveTo(-w * 1.3, l * 0.35, 0, l)
    const g = new THREE.ExtrudeGeometry(s, { depth: height, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 3, curveSegments: 16 })
    g.rotateX(Math.PI / 2)
    g.translate(0, height, 0)
    return g
  }

  function sailGeometry(height, width, belly) {
    const g = new THREE.PlaneGeometry(1, 1, 10, 10)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5
      const v = p.getY(i) + 0.5
      p.setXYZ(i, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * belly, v * height, -u * width * (1 - v * 0.96))
    }
    g.computeVertexNormals()
    return g
  }

  Models.barco = function (sailColor = 0xfff3dc) {
    const g = new THREE.Group()
    add(g, hullGeometry(3.6, 1.2, 0.45), mat(0x7a3f26, 0.8))
    add(g, hullGeometry(3.3, 0.95, 0.04), mat(0xc58a55, 0.85), 0, 0.49, 0)
    add(g, hullGeometry(3.7, 1.3, 0.04), mat(0xfff3dc, 0.7), 0, 0.3, 0)
    cyl(g, 0.035, 0.055, 3.2, mat(0x4a2a18), 0, 2.0, 0.1, 10)
    const sail = mat(sailColor, 0.85, 0, { side: THREE.DoubleSide })
    add(g, sailGeometry(2.6, 1.5, 0.35), sail, 0, 0.9, 0.04)
    add(g, sailGeometry(2.1, -0.9, 0.2), sail, 0, 0.9, 0.18)
    return merged(g)
  }

  Models.jangada = function () {
    const g = new THREE.Group()
    const log = cached('log', () => new THREE.CylinderGeometry(0.11, 0.11, 2.4, 10))
    for (let i = 0; i < 6; i++) add(g, log, mat(i % 2 ? 0xb58654 : 0xa0713f, 0.9), -0.55 + i * 0.22, 0.11, 0, Math.PI / 2)
    for (const z of [-0.8, 0.8]) box(g, 1.4, 0.08, 0.14, mat(0x7c5734, 0.85), 0, 0.25, z)
    cyl(g, 0.035, 0.055, 2.8, mat(0x7c5734, 0.85), 0, 1.6, 0.35, 10)
    add(g, sailGeometry(2.4, 1.5, 0.4), mat(0xfff7ea, 0.85, 0, { side: THREE.DoubleSide }), 0, 0.55, 0.3)
    return merged(g)
  }

  Models.salvaVidas = function () {
    const g = new THREE.Group()
    const wood = mat(0xfff3dc, 0.85)
    const red = mat(0xe63946, 0.7, 0.04, { side: THREE.DoubleSide })
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, tubeGeo([[x * 0.75, 0, z * 0.75], [x * 0.55, 1.65, z * 0.55]], 0.06, 2), wood)
    box(g, 1.7, 0.1, 1.7, wood, 0, 1.65, 0)
    box(g, 1.25, 0.9, 1.0, wood, 0, 2.15, -0.15)
    box(g, 0.9, 0.42, 0.04, mat(0x17b8c9, 0.3, 0.3), 0, 2.25, 0.37)
    add(g, hipRoof(1.8, 1.6, 0.6), red, 0, 2.62, -0.1)
    for (const x of [-0.8, -0.4, 0, 0.4, 0.8]) box(g, 0.05, 0.42, 0.05, red, x, 1.9, 0.8)
    box(g, 1.7, 0.06, 0.06, red, 0, 2.12, 0.8)
    for (let i = 0; i < 5; i++) box(g, 0.5, 0.05, 0.1, wood, 0, 0.3 + i * 0.3, 1.25 - i * 0.1)
    for (const x of [-0.27, 0.27]) add(g, tubeGeo([[x, 0, 1.35], [x, 1.65, 0.8]], 0.035, 2), wood)
    add(g, new THREE.TorusGeometry(0.22, 0.07, 10, 28), red, 0.68, 2.15, 0.38)
    return merged(g)
  }

  Models.portalArch = function (colorHex = 0xf2c14e, innerHex = 0xffe28a) {
    const g = new THREE.Group()
    const frame = mat(colorHex, 0.35, 0.4, { emissive: colorHex, emissiveIntensity: 0.4 })
    const stone = mat(new THREE.Color(colorHex).multiplyScalar(0.55).getHex(), 0.85, 0.1, { flatShading: true })
    const block = cached('voussoir', () => new THREE.DodecahedronGeometry(0.3, 0))
    for (let i = 0; i <= 14; i++) {
      const a = (i / 14) * Math.PI
      add(g, block, stone, Math.cos(a) * 2.25, 1.4 + Math.sin(a) * 2.25, 0, 0, 0, a)
    }
    for (const x of [-2.25, 2.25]) {
      for (let i = 0; i < 3; i++) add(g, block, stone, x, 0.25 + i * 0.42, 0, 0, i, 0)
      cyl(g, 0.36, 0.44, 0.18, frame, x, 0.09, 0, 12)
    }
    add(g, new THREE.TorusGeometry(2.05, 0.08, 10, 56, Math.PI), frame, 0, 1.4, 0.05)
    add(g, new THREE.TorusGeometry(2.45, 0.05, 8, 56, Math.PI), frame, 0, 1.4, 0)
    for (const x of [-2.05, 2.05]) cyl(g, 0.08, 0.08, 1.4, frame, x, 0.7, 0.05, 10)
    add(g, extrude(starShape(0.32, 0.14), 0.12), frame, 0, 3.95, 0.05)
    const out = merged(g)
    const veil = new THREE.Mesh(new THREE.CircleGeometry(2.02, 48), new THREE.MeshBasicMaterial({ color: innerHex, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }))
    veil.position.y = 1.45
    out.add(veil)
    out.userData.veil = veil
    return out
  }

  Models.igreja = function () {
    const g = new THREE.Group()
    const wall = mat(0xf6ecd6, 0.85)
    const trim = mat(0xc2573b, 0.8)
    const gold = mat(0xf2c14e, 0.3, 0.6)
    const wood = mat(0x5a3623, 0.8)
    const glass = glassMat()
    box(g, 4.2, 6.0, 3.2, wall, 0, 3.0, 0)
    for (const x of [-1.95, 1.95]) box(g, 0.34, 6.0, 0.14, trim, x, 3.0, 1.62)
    for (const y of [0.2, 3.5, 6.0]) box(g, 4.5, 0.22, 3.45, trim, 0, y, 0)
    const gable = new THREE.Shape()
    gable.moveTo(-2.1, 0)
    gable.quadraticCurveTo(-1.0, 0.1, -0.9, 0.9)
    gable.absarc(0, 0.9, 0.9, Math.PI, 0, true)
    gable.quadraticCurveTo(1.0, 0.1, 2.1, 0)
    gable.closePath()
    add(g, extrude(gable, 0.3), wall, 0, 6.1, 1.4)
    add(g, new THREE.TorusGeometry(0.95, 0.08, 8, 32, Math.PI), trim, 0, 7.0, 1.6)
    box(g, 0.09, 0.8, 0.09, gold, 0, 8.25, 1.45)
    box(g, 0.45, 0.09, 0.09, gold, 0, 8.4, 1.45)
    for (const x of [-1.2, 0, 1.2]) archWindow(g, x, 4.6, 1.62, trim, glass, 1.1)
    add(g, archShape(1.5, 2.6), trim, 0, 1.4, 1.63)
    add(g, archShape(1.2, 2.35), wood, 0, 1.28, 1.645)
    for (const x of [-1.35, 1.35]) archWindow(g, x, 1.9, 1.62, trim, glass)
    for (const x of [-2.6, 2.6]) {
      box(g, 1.3, 8.0, 1.5, wall, x, 4.0, 0)
      for (const y of [3.5, 6.0, 8.0]) box(g, 1.5, 0.2, 1.7, trim, x, y, 0)
      archWindow(g, x, 7.0, 0.77, trim, wood, 1.2)
      add(g, new THREE.SphereGeometry(0.75, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), trim, x, 8.1, 0).scale.y = 1.3
      sphere(g, 0.12, gold, x, 9.15, 0)
      box(g, 0.05, 0.45, 0.05, gold, x, 9.4, 0)
    }
    return merged(g)
  }
})()
