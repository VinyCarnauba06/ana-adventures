const HARRY_LOOK = {
  white:   0xfffaf2,
  cream:   0xf4e6d0,
  beige:   0xe8d3b9,
  tan:     0xb68b69,
  earTip:  0x564c4c,
  shade:   0x795e51,
  nose:    0x120d0f,
  eye:     0x1c100c,
  tongue:  0xed8c9f,
  collar:  0xa61c2b
}

const HarryModel = (() => {
  const UP = new THREE.Vector3(0, 1, 0)
  const DENSITY = window.matchMedia('(pointer: coarse)').matches ? 1.8 : 3.4
  const geoCache = new Map()
  const L = {}
  for (const k in HARRY_LOOK) L[k] = new THREE.Color(HARRY_LOOK[k])

  function mat(color, rough = 0.7, metal = 0.05, extra = {}) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra })
  }

  function addMesh(parent, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, material)
    m.position.set(x, y, z)
    m.rotation.set(rx, ry, rz)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }

  function ball(parent, rx, ry, rz, material, x = 0, y = 0, z = 0) {
    const m = addMesh(parent, new THREE.SphereGeometry(1, 20, 16), material, x, y, z)
    m.scale.set(rx, ry, rz)
    return m
  }

  function mix(a, b, t) {
    return a.clone().lerp(b, Util.clamp(t, 0, 1))
  }

  function furGeometry(o) {
    const [rx, ry, rz] = o.radii
    const rnd = Util.rng(o.seed || 7)
    const colorAt = o.color || (() => L.cream)
    const flow = new THREE.Vector3(...(o.flow || [0, -0.6, -0.4]))
    const bump = o.bump ?? 0.035
    const positions = []
    const normals = []
    const colors = []

    function surface(dir) {
      const wobble = Math.sin(dir.x * 11 + dir.y * 7) * Math.sin(dir.z * 9 - dir.y * 5) * Math.sin(dir.x * 5 + dir.z * 13)
      const s = 1 + wobble * bump * 2
      return new THREE.Vector3(dir.x * rx * s, dir.y * ry * s, dir.z * rz * s)
    }

    function normalAt(p) {
      return new THREE.Vector3(p.x / (rx * rx), p.y / (ry * ry), p.z / (rz * rz)).normalize()
    }

    function push(p, n, c) {
      positions.push(p.x, p.y, p.z)
      normals.push(n.x, n.y, n.z)
      colors.push(c.r, c.g, c.b)
    }

    const base = new THREE.IcosahedronGeometry(1, 4)
    const bp = base.attributes.position
    const dir = new THREE.Vector3()
    for (let i = 0; i < bp.count; i++) {
      dir.fromBufferAttribute(bp, i).normalize()
      const p = surface(dir)
      push(p, normalAt(p), colorAt(p))
    }
    base.dispose()

    const count = Math.round((o.tufts ?? 260) * DENSITY)
    const len = (o.length ?? 0.08) * 0.72
    const width = (o.width ?? 0.028) * 1.28 / DENSITY
    for (let i = 0; i < count; i++) {
      const y = 1 - 2 * ((i + 0.5) / count)
      const r = Math.sqrt(1 - y * y)
      const a = i * 2.39996 + rnd() * 0.5
      dir.set(Math.cos(a) * r, y, Math.sin(a) * r)
      const root = surface(dir).multiplyScalar(0.96)
      const n = normalAt(root)
      const grow = n.clone().multiplyScalar(0.45).add(flow).normalize()
      if (grow.dot(n) < 0.12) grow.addScaledVector(n, 0.12 - grow.dot(n)).normalize()
      const side = new THREE.Vector3().crossVectors(grow, n)
      if (side.lengthSq() < 1e-6) side.crossVectors(grow, UP)
      side.normalize()
      const other = new THREE.Vector3().crossVectors(side, grow).normalize()
      const l = len * (0.7 + rnd() * 0.7)
      const tip = root.clone().addScaledVector(grow, l)
      const corners = [
        root.clone().addScaledVector(side, width),
        root.clone().addScaledVector(other, width * 0.7),
        root.clone().addScaledVector(side, -width)
      ]
      const c = colorAt(root).clone().multiplyScalar(0.92 + rnd() * 0.15)
      const tipColor = mix(c, L.white, 0.08)
      for (let k = 0; k < 3; k++) {
        const p0 = corners[k]
        const p1 = corners[(k + 1) % 3]
        push(p0, n, c)
        push(p1, n, c)
        push(tip, n, tipColor)
      }
    }

    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    g.computeBoundingSphere()
    return g
  }

  function fur(parent, material, key, options, x = 0, y = 0, z = 0) {
    if (!geoCache.has(key)) geoCache.set(key, furGeometry(options))
    return addMesh(parent, geoCache.get(key), material, x, y, z)
  }

  function tube(parent, points, radius, material, segments = 24) {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)))
    return addMesh(parent, new THREE.TubeGeometry(curve, segments, radius, 8, false), material)
  }

  function buildBody(rig, mFur) {
    const bodyColor = p => {
      const back = Util.clamp((p.y + 0.08) * 5, 0, 1)
      const patch = Util.clamp(0.64 + Math.sin(p.x * 9) * Math.sin(p.z * 7) * 0.4, 0, 1)
      return mix(L.cream, L.beige, back * patch)
    }
    fur(rig, mFur, 'body', { radii: [0.305, 0.285, 0.515], color: bodyColor, tufts: 520, length: 0.075, seed: 3 }, 0, 0.53, -0.1)
    fur(rig, mFur, 'chest', { radii: [0.29, 0.31, 0.25], color: () => L.white, tufts: 340, length: 0.095, flow: [0, -0.9, 0.05], seed: 5 }, 0, 0.55, 0.23)
    for (const sx of [-1, 1]) {
      fur(rig, mFur, 'haunch', { radii: [0.15, 0.21, 0.22], color: p => mix(L.cream, L.beige, p.y * 4), tufts: 170, length: 0.07, seed: 9 }, sx * 0.18, 0.46, -0.34)
      fur(rig, mFur, 'shoulder', { radii: [0.13, 0.18, 0.15], color: () => L.white, tufts: 110, length: 0.07, seed: 11 }, sx * 0.17, 0.46, 0.25)
    }
  }

  function buildLegs(rig, mFur) {
    const spots = [[-0.19, 0.3], [0.19, 0.3], [-0.2, -0.36], [0.2, -0.36]]
    const mPad = mat(0xc9939a, 0.8)
    return spots.map(([x, z], i) => {
      const pivot = new THREE.Group()
      pivot.position.set(x, 0.42, z)
      const front = i < 2
      fur(pivot, mFur, front ? 'legF' : 'legB', { radii: [0.1, 0.19, 0.11], color: () => (front ? L.white : L.cream), tufts: 110, length: 0.055, flow: [0, -1, 0.05], seed: 13 }, 0, -0.16, 0)
      fur(pivot, mFur, 'paw', { radii: [0.125, 0.085, 0.15], color: () => L.white, tufts: 140, length: 0.05, width: 0.024, flow: [0, -0.5, 0.6], seed: 17 }, 0, -0.33, 0.04)
      ball(pivot, 0.055, 0.02, 0.06, mPad, 0, -0.4, 0.05)
      rig.add(pivot)
      return pivot
    })
  }

  function buildTail(rig, mFur) {
    const tail = new THREE.Group()
    tail.position.set(0, 0.68, -0.52)
    const parts = [
      { r: [0.09, 0.13, 0.09], p: [0, 0.06, -0.03], n: 90, len: 0.11, flow: [0, 0.7, -0.6] },
      { r: [0.12, 0.14, 0.13], p: [0, 0.22, -0.08], n: 200, len: 0.16, flow: [0, 0.6, -0.7] },
      { r: [0.15, 0.13, 0.16], p: [0, 0.37, -0.02], n: 260, len: 0.2, flow: [0, 0.35, 0.7] },
      { r: [0.12, 0.1, 0.14], p: [0, 0.4, 0.14], n: 200, len: 0.2, flow: [0, -0.3, 0.9] }
    ]
    parts.forEach((q, i) => {
      fur(tail, mFur, 'tail' + i, { radii: q.r, color: p => mix(L.cream, L.white, 0.4 + p.y * 4), tufts: q.n, length: q.len, width: 0.026, flow: q.flow, seed: 21 + i }, ...q.p)
    })
    rig.add(tail)
    return tail
  }

  function buildHead(rig, mFur) {
    const head = new THREE.Group()
    head.position.set(0, 0.99, 0.4)
    rig.add(head)

    const eyeAt = [new THREE.Vector3(-0.15, 0.02, 0.27), new THREE.Vector3(0.15, 0.02, 0.27)]
    const skullColor = p => {
      let c = mix(L.white, L.cream, -p.y * 4)
      c = mix(c, L.tan, (Math.abs(p.x) - 0.16) * 6 - p.y * 1.3)
      const near = Math.min(p.distanceTo(eyeAt[0]), p.distanceTo(eyeAt[1]))
      c = mix(c, L.shade, (0.158 - near) * 10)
      if (Math.abs(p.x) < 0.06 - p.y * 0.05 && p.z > 0.15) c = L.white
      return c
    }
    fur(head, mFur, 'skull', { radii: [0.34, 0.31, 0.29], color: skullColor, tufts: 620, length: 0.055, width: 0.022, flow: [0, -0.25, -0.75], bump: 0.02, seed: 31 })
    for (const sx of [-1, 1]) {
      const fringe = fur(head, mFur, 'fringe' + sx, {
        radii: [.165, .082, .142], color: p => mix(L.white, L.cream, sx * p.x * 5),
        tufts: 185, length: .094, width: .014, flow: [sx * .93, -.49, .32], seed: 33 + sx
      }, sx * .108, .191, .151)
      fringe.rotation.z = -sx * .44
    }

    const muzzleColor = p => mix(L.white, L.beige, 0.55 - Math.abs(p.x) * 3 - p.y * 5)
    for (const sx of [-1, 1]) {
      fur(head, mFur, 'muzzle' + sx, { radii: [0.132, 0.092, 0.078], color: muzzleColor, tufts: 210, length: 0.085, width: 0.019, flow: [sx * 0.8, -0.65, 0.05], seed: 35 }, sx * 0.093, -0.098, 0.268)
    }
    fur(head, mFur, 'chin', { radii: [0.11, 0.07, 0.085], color: () => L.white, tufts: 130, length: 0.08, width: 0.019, flow: [0, -1, 0.1], seed: 37 }, 0, -0.235, 0.21)

    const mNose = mat(HARRY_LOOK.nose, 0.28, 0.1)
    ball(head, 0.075, 0.052, 0.043, mNose, 0, -0.035, 0.351)
    ball(head, 0.018, 0.008, 0.005, mat(0x706a6b, 0.2), -0.012, -0.009, 0.388)
    const nostril = mat(0x050305, .9)
    for (const sx of [-1, 1]) ball(head, .015, .011, .009, nostril, sx * .034, -.039, .389)
    ball(head, 0.092, 0.037, 0.04, mat(0x3a1a1e, 0.8), 0, -0.165, 0.305)

    const mEye = mat(0x140e10, .32, 0)
    const mRim = mat(0x392624, .78)
    const mShine = new THREE.MeshBasicMaterial({ color: 0xfff5e8 })
    const eyes = [-1, 1].map(sx => {
      const eye = new THREE.Group()
      eye.position.set(sx * .142, .027, .259)
      eye.rotation.y = sx * .39
      eye.rotation.x = -.08
      eye.rotation.z = -sx * .085
      ball(eye, .055, .041, .016, mRim, 0, .002, .003)
      ball(eye, .049, .036, .019, mEye, 0, 0, .006)
      ball(eye, .006, .005, .002, mShine, -.012, .011, .024)
      head.add(eye)
      return eye
    })

    const tongue = new THREE.Group()
    tongue.position.set(0, -0.151, 0.34)
    tongue.rotation.x = -0.2
    const mTongue = mat(HARRY_LOOK.tongue, 0.42)
    ball(tongue, 0.073, 0.086, 0.022, mTongue, 0, -0.07, 0.012)
    ball(tongue, 0.005, 0.065, 0.006, mat(0xb8546c, 0.5), 0, -0.065, 0.033)
    head.add(tongue)

    const earColor = p => mix(mix(L.tan, L.cream, p.z * 1.55 + .09), L.earTip, .54 - p.y * 3.8 + .09 * Math.sin(p.x * 94))
    const ears = [-1, 1].map(sx => {
      const ear = new THREE.Group()
      ear.position.set(sx * 0.27, 0.15, -0.02)
      const inner = new THREE.Group()
      inner.rotation.z = sx * 0.105
      fur(inner, mFur, 'ear', { radii: [0.102, 0.238, 0.157], color: earColor, tufts: 330, length: 0.13, width: 0.019, flow: [0, -1, 0], bump: 0.025, seed: 41 }, sx * 0.058, -0.216, 0.073)
      ear.add(inner)
      head.add(ear)
      return ear
    })

    return { head, eyes, ears, tongue }
  }

  function buildScarf(rig) {
    const scarf = new THREE.Group()
    const mCrim = mat(HARRY_LOOK.collar, 0.85)
    const mGold = mat(0xf2c14e, 0.7, 0.1)
    const wrap = new THREE.Group()
    wrap.position.set(0, 0.73, 0.3)
    wrap.rotation.x = Math.PI / 2 + 0.28
    const slices = 14
    for (let i = 0; i < slices; i++) {
      const arc = new THREE.TorusGeometry(0.26, 0.065, 10, 6, Math.PI * 2 / slices)
      addMesh(wrap, arc, i % 2 ? mGold : mCrim, 0, 0, 0, 0, 0, i * Math.PI * 2 / slices)
    }
    scarf.add(wrap)
    const tailPivot = new THREE.Group()
    tailPivot.position.set(0.25, 0.73, 0.24)
    for (let i = 0; i < 6; i++) {
      addMesh(tailPivot, new THREE.BoxGeometry(0.05, 0.13, 0.095), i % 2 ? mGold : mCrim, 0.03 + i * 0.008, -i * 0.018, -0.06 - i * 0.09, -0.2)
    }
    scarf.add(tailPivot)
    rig.add(scarf)
    return tailPivot
  }

  function buildCollar(rig) {
    const mCrim = mat(HARRY_LOOK.collar, 0.55)
    const mGold = mat(0xf2c14e, 0.3, 0.6)
    addMesh(rig, new THREE.TorusGeometry(0.255, 0.032, 10, 32), mCrim, 0, 0.73, 0.3, Math.PI / 2 + 0.28)
    addMesh(rig, new THREE.CylinderGeometry(0.055, 0.055, 0.022, 16), mGold, 0, 0.62, 0.565, Math.PI / 2 - 0.2)
  }

  function buildGlasses(head) {
    const mLens = mat(0x141c2c, 0.08, 0.7)
    const mFrame = mat(0xf2c14e, 0.28, 0.7)
    for (const sx of [-1, 1]) {
      const g = new THREE.Group()
      g.position.set(sx * 0.155, 0.04, 0.38)
      g.rotation.y = sx * 0.24
      ball(g, 0.1, 0.075, 0.016, mLens)
      const rim = addMesh(g, new THREE.TorusGeometry(0.1, 0.013, 8, 28), mFrame)
      rim.scale.y = 0.75
      head.add(g)
      tube(head, [[sx * 0.25, 0.06, 0.34], [sx * 0.34, 0.08, 0.18], [sx * 0.36, 0.07, 0]], 0.011, mFrame, 12)
    }
    tube(head, [[-0.065, 0.06, 0.39], [0, 0.09, 0.41], [0.065, 0.06, 0.39]], 0.012, mFrame, 8)
  }

  function buildGraduation(head, rig) {
    const mCap = mat(0x191d2c, 0.75)
    const mGold = mat(0xf2c14e, 0.35, 0.55)
    const cap = new THREE.Group()
    cap.position.set(0, 0.37, -0.04)
    cap.rotation.set(-0.12, 0, -0.1)
    addMesh(cap, new THREE.CylinderGeometry(0.17, 0.2, 0.13, 24), mCap)
    addMesh(cap, new THREE.BoxGeometry(0.47, 0.035, 0.47), mCap, 0, 0.08, 0, 0, Math.PI / 4)
    ball(cap, 0.035, 0.022, 0.035, mGold, 0, 0.11, 0)
    tube(cap, [[0, 0.11, 0], [0.19, 0.115, 0.09], [0.29, 0.07, 0.13], [0.31, -0.08, 0.14]], 0.01, mGold, 16)
    addMesh(cap, new THREE.ConeGeometry(0.035, 0.1, 10), mGold, 0.31, -0.12, 0.14)
    head.add(cap)

    const mTube = mat(0x1f7a8c, 0.4, 0.2)
    const mMetal = mat(0xe3e8ef, 0.2, 0.85)
    tube(rig, [[-0.22, 0.79, 0.34], [-0.19, 0.64, 0.52], [-0.07, 0.53, 0.57], [0.02, 0.46, 0.58]], 0.022, mTube)
    tube(rig, [[0.22, 0.79, 0.34], [0.19, 0.64, 0.52], [0.07, 0.53, 0.57], [0.02, 0.46, 0.58]], 0.022, mTube)
    addMesh(rig, new THREE.CylinderGeometry(0.07, 0.07, 0.035, 20), mMetal, 0.02, 0.42, 0.59, Math.PI / 2)
  }

  function buildBike(root) {
    const bike = new THREE.Group()
    const mBike = mat(0xd12836, 0.3, 0.45)
    const mTire = mat(0x202226, 0.85)
    const mChrome = mat(0xdde4ec, 0.2, 0.85)
    const mLeather = mat(0x6b4329, 0.7)
    const mBasket = mat(0xc79558, 0.9)

    const wheels = [0.76, -0.7].map(z => {
      const w = new THREE.Group()
      w.position.set(0, 0.32, z)
      addMesh(w, new THREE.TorusGeometry(0.29, 0.05, 12, 36), mTire, 0, 0, 0, 0, Math.PI / 2)
      addMesh(w, new THREE.TorusGeometry(0.245, 0.016, 8, 36), mChrome, 0, 0, 0, 0, Math.PI / 2)
      for (let i = 0; i < 6; i++) addMesh(w, new THREE.CylinderGeometry(0.007, 0.007, 0.49, 5), mChrome, 0, 0, 0, i * Math.PI / 6)
      addMesh(w, new THREE.CylinderGeometry(0.045, 0.045, 0.13, 12), mChrome, 0, 0, 0, 0, 0, Math.PI / 2)
      bike.add(w)
      const fender = addMesh(bike, new THREE.TorusGeometry(0.37, 0.025, 8, 24, Math.PI * 0.75), mBike, 0, 0.32, z, 0, Math.PI / 2, 0)
      fender.rotation.set(0, Math.PI / 2, Math.PI * 0.125)
      return w
    })

    tube(bike, [[0, 0.32, -0.7], [0, 0.66, -0.34]], 0.035, mBike, 4)
    tube(bike, [[0, 0.32, -0.7], [0, 0.32, -0.08]], 0.03, mBike, 4)
    tube(bike, [[0, 0.32, -0.08], [0, 0.68, -0.34]], 0.04, mBike, 4)
    tube(bike, [[0, 0.32, -0.08], [0, 0.72, 0.56]], 0.04, mBike, 4)
    tube(bike, [[0, 0.64, -0.32], [0, 0.56, 0.1], [0, 0.72, 0.56]], 0.033, mBike, 16)
    for (const sx of [-1, 1]) tube(bike, [[sx * 0.07, 0.32, 0.76], [sx * 0.05, 0.66, 0.62], [0, 0.76, 0.58]], 0.022, mChrome, 12)
    tube(bike, [[0, 0.72, 0.57], [0, 0.86, 0.55]], 0.025, mChrome, 4)
    tube(bike, [[-0.34, 0.8, 0.5], [-0.22, 0.86, 0.58], [0, 0.86, 0.56], [0.22, 0.86, 0.58], [0.34, 0.8, 0.5]], 0.022, mChrome)
    for (const sx of [-1, 1]) ball(bike, 0.035, 0.035, 0.07, mLeather, sx * 0.34, 0.79, 0.48)
    ball(bike, 0.13, 0.045, 0.2, mLeather, 0, 0.69, -0.34)

    const basket = new THREE.Group()
    basket.position.set(0, 0.73, 0.86)
    addMesh(basket, new THREE.CylinderGeometry(0.19, 0.14, 0.2, 20, 1, true), mat(0xc79558, 0.9, 0, { side: THREE.DoubleSide }))
    for (const y of [-0.04, 0.1]) addMesh(basket, new THREE.TorusGeometry(y > 0 ? 0.19 : 0.165, 0.016, 8, 24), mBasket, 0, y, 0, Math.PI / 2)
    addMesh(basket, new THREE.CylinderGeometry(0.14, 0.14, 0.02, 20), mBasket, 0, -0.1, 0)
    bike.add(basket)

    addMesh(bike, new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16), mChrome, 0, 0.32, -0.08, 0, 0, Math.PI / 2)
    root.add(bike)
    return wheels
  }

  function create(mode = 'recife') {
    const root = new THREE.Group()
    const bodyRig = new THREE.Group()
    root.add(bodyRig)

    const mFur = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, side: THREE.DoubleSide, emissive: 0x17100b })
    mFur.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>',
        THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
    }

    buildBody(bodyRig, mFur)
    const legs = buildLegs(bodyRig, mFur)
    const tail = buildTail(bodyRig, mFur)
    const { head, eyes, ears, tongue } = buildHead(bodyRig, mFur)

    const scarfTail = mode === 'recife' || mode === 'finale' ? buildScarf(bodyRig) : null
    if (!scarfTail) buildCollar(bodyRig)
    if (mode === 'brasilia' || mode === 'finale') buildGraduation(head, bodyRig)

    let wheels = []
    if (mode === 'maceio') {
      buildGlasses(head)
      wheels = buildBike(root)
      bodyRig.position.y = 0.46
    }

    let animT = 0
    let life = 0
    let pantAmount = 0
    let happy = 0
    let wag = 0, idleTime = 0
    let emote = null

    function update(dt, state = {}) {
      const speed = state.speed || 0
      const grounded = state.grounded !== false
      const vy = state.vy || 0
      animT += dt * (2.5 + speed * 1.45)
      life += dt

      idleTime = grounded && speed < .15 && !emote && !happy && mode !== 'finale' ? (idleTime + dt) % 15 : 0
      const sit = Util.smoothstep(4, 4.7, idleTime) * (1 - Util.smoothstep(7, 7.7, idleTime))
      const sniff = Util.smoothstep(9, 9.6, idleTime) * (1 - Util.smoothstep(11.2, 11.7, idleTime))
      const stretch = Util.smoothstep(12,12.7,idleTime) * (1-Util.smoothstep(13.7,14.5,idleTime))
      happy = Math.max(0, happy - dt)
      const joy = Util.smoothstep(0, .42, happy)
      wag += dt * (5 + Math.min(4, speed) + joy * 7)
      tail.rotation.z = Math.sin(wag) * (emote ? .55 : .25 + joy * .37)
      tail.rotation.x = Math.sin(wag * .5) * .09

      const blink = .1 + .9 * Util.smoothstep(0, .095, Math.abs(life % 3.6 - 3.46))
      for (const e of eyes) e.scale.y = blink

      pantAmount = Util.damp(pantAmount, Math.min(1, speed / 5), 5, dt)
      const pant = Math.sin(life * 7)
      tongue.scale.y = .52 + pantAmount * .54 + pant * .048
      tongue.rotation.x = -0.2 - speed * 0.02 + pant * 0.04

      let headTilt = 0
      if (mode === 'maceio') {
        for (const w of wheels) w.rotation.x += dt * (8 + speed * 2)
        bodyRig.position.y = 0.46 + Math.abs(Math.sin(animT * 2)) * 0.025
        head.rotation.x = -0.04 + Math.sin(animT) * 0.04
        for (let i = 0; i < 2; i++) legs[i].rotation.x = -1.2
        legs[2].rotation.x = -0.55 + Math.sin(animT * 2) * 0.35
        legs[3].rotation.x = -0.55 - Math.sin(animT * 2) * 0.35
      } else if (!grounded) {
        legs[0].rotation.x = -0.7; legs[1].rotation.x = -0.7
        legs[2].rotation.x =  0.7; legs[3].rotation.x =  0.7
        bodyRig.rotation.x = Util.clamp(-vy * 0.025, -0.25, 0.25)
      } else if (speed > 0.15) {
        const s = Math.sin(animT * 2.2) * 0.6
        legs[0].rotation.x =  s
        legs[1].rotation.x = -s
        legs[2].rotation.x = -s
        legs[3].rotation.x =  s
        bodyRig.position.y = Math.abs(Math.sin(animT * 2.2)) * 0.07
        bodyRig.rotation.x = 0.04
        head.rotation.x = Math.sin(animT * 4.4) * 0.035
      } else {
        for (const l of legs) l.rotation.x = Util.damp(l.rotation.x, 0, 12, dt)
        bodyRig.position.y = Math.sin(life * 2.2) * 0.012
        bodyRig.rotation.x = Util.damp(bodyRig.rotation.x, 0, 10, dt)
        head.rotation.x = Util.damp(head.rotation.x, 0, 8, dt)
        headTilt = life % 7 > 4.5 ? .23 : -.055
      }
      head.rotation.z = Util.damp(head.rotation.z, headTilt + joy * .22, 9, dt)
      if (idleTime > 0) {
        bodyRig.rotation.x = -.36 * sit + .27 * stretch + .15 * sniff
        bodyRig.position.y -= .1 * sit + .105 * stretch + .045 * sniff
        legs[2].rotation.x = legs[3].rotation.x = -.78 * sit - .33 * stretch
        legs[0].rotation.x = legs[1].rotation.x = .32 * sit - 1.35 * stretch - .72 * sniff
        head.rotation.x = .31 * sit + (.56 + .083*Math.sin(life*13))*sniff - .24 * stretch
      }
      head.position.y = .99 + joy * .033 - .19*sniff - .11*stretch
      head.position.z = .4 + .14*sniff + .09*stretch
      head.rotation.y = .08 * Math.sin(life * 1.6) * (1 - pantAmount)

      const flop = Math.abs(Math.sin(animT * 2.2)) * Math.min(1, speed / 3)
      for (let i = 0; i < 2; i++) ears[i].rotation.z = (i === 0 ? -1 : 1) * (flop * 0.28 + (grounded ? 0 : 0.45))

      if (scarfTail) {
        scarfTail.rotation.y = Math.sin(animT * 2.5) * 0.18
        scarfTail.rotation.x = Math.min(0.4, speed * 0.07) + Math.sin(animT * 3.1) * 0.07
      }

      if (emote) {
        emote.t += dt
        if (emote.type === 'pet') {
          const lift = Math.sin(Math.min(1, emote.t / .6) * Math.PI)
          legs[0].rotation.x = -lift * 1.05
          head.rotation.x -= lift * dt * .8
          if (emote.t >= .6) emote = null
        } else if (emote.type === 'spin') {
          bodyRig.rotation.y = emote.t * Math.PI * 4
          if (emote.t >= 0.5) { bodyRig.rotation.y = 0; emote = null }
        } else if (emote.type === 'hop') {
          const p = emote.t / 0.45
          bodyRig.position.y = Math.sin(Math.min(1, p) * Math.PI) * 0.75
          if (emote.t >= 0.45) { bodyRig.position.y = 0; emote = null }
        }
      }
    }

    function triggerEmote(type) { bodyRig.rotation.y = 0; emote = { type, t: 0 } }

    update(0, { speed: 0 })

    return { root, bodyRig, head, tongue, update, triggerEmote, celebrate() { happy = .78 } }
  }

  return { create }
})()
