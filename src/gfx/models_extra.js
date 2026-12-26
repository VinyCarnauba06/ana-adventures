// src/gfx/models_extra.js — cenário detalhado (substitui/complementa Models): casarios, igreja, postes, bandeirolas,
// barcos, velas flutuantes de Hogwarts, castelo, quiosques, prédios de Maceió, balões e faixas da formatura.

(() => {
  const matCache = new Map()
  function mat(color, rough = 0.75, metal = 0.05, em = 0x000000, emI = 0, extra = {}) {
    const key = [color, rough, metal, em, emI, JSON.stringify(extra)].join('|')
    if (!matCache.has(key)) {
      matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive: em, emissiveIntensity: emI, ...extra }))
    }
    return matCache.get(key)
  }

  function box(p, w, h, d, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, shadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
    mesh.position.set(x, y, z)
    mesh.rotation.set(rx, ry, rz)
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    p.add(mesh)
    return mesh
  }

  function glowSprite(color, scale, opacity = 0.8) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: Tex.glow(color), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending
    }))
    s.scale.set(scale, scale, 1)
    return s
  }

  // Textura de fachada com janelas (prédios de Maceió e ministérios de Brasília)
  const winTexCache = {}
  function facadeTexture(base, glass = '#9fd8ee', lit = 0.25, seed = 3) {
    const k = base + glass + seed
    if (winTexCache[k]) return winTexCache[k]
    const c = document.createElement('canvas')
    c.width = 128; c.height = 256
    const g = c.getContext('2d')
    g.fillStyle = base; g.fillRect(0, 0, 128, 256)
    const rnd = Util.rng(seed)
    for (let r = 0; r < 10; r++) {
      for (let col = 0; col < 4; col++) {
        g.fillStyle = rnd() < lit ? '#ffe9a6' : glass
        g.fillRect(10 + col * 29, 12 + r * 24, 18, 14)
        g.fillStyle = 'rgba(0,0,0,0.12)'
        g.fillRect(10 + col * 29, 12 + r * 24 + 11, 18, 3)
      }
    }
    const t = new THREE.CanvasTexture(c)
    t.encoding = THREE.sRGBEncoding
    t.anisotropy = 4
    winTexCache[k] = t
    return t
  }

  // ─── Casario colonial do Recife Antigo (detalhado) ────────────────────────
  Models.recifeHouse = function (colorHex, w = 3.3, h = 5.6, variant = 0) {
    const g = new THREE.Group()
    const mWall = mat(colorHex, 0.82)
    const mBase = mat(new THREE.Color(colorHex).multiplyScalar(0.72).getHex(), 0.9)
    const mTrim = mat(0xfff3dc, 0.7)
    const mGlass = mat(0xffd57a, 0.3, 0.1, 0xffb347, 0.7)
    const mShut = mat(new THREE.Color(colorHex).multiplyScalar(0.55).getHex(), 0.8)
    const mIron = mat(0x2a2630, 0.5, 0.6)
    const mDoor = mat(0x5a3623, 0.8)
    const D = 2.6

    box(g, w, h, D, mWall, 0, h / 2, 0)
    box(g, w + 0.06, 0.55, D + 0.06, mBase, 0, 0.275, 0)
    // faixas entre andares
    const floors = Math.max(2, Math.floor((h - 0.8) / 1.9))
    for (let f = 1; f < floors; f++) box(g, w + 0.1, 0.14, D + 0.1, mTrim, 0, 0.6 + f * 1.9 - 0.35, 0)
    // cornija
    box(g, w + 0.3, 0.22, D + 0.3, mTrim, 0, h, 0)

    if (variant % 3 === 0) {
      // platibanda com frontão central
      box(g, w, 0.55, D, mWall, 0, h + 0.38, 0)
      box(g, w * 0.38, 0.55, D - 0.2, mTrim, 0, h + 0.9, 0)
      const ped = new THREE.Mesh(new THREE.ConeGeometry(w * 0.3, 0.55, 4), mTrim)
      ped.position.set(0, h + 1.45, 0)
      ped.rotation.y = Math.PI / 4
      ped.scale.set(1, 1, 0.7)
      g.add(ped)
    } else {
      // telhado cerâmico com beiral
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.82, 1.5, 4), mat(0xc2573b, 0.8))
      roof.position.set(0, h + 0.85, 0)
      roof.rotation.y = Math.PI / 4
      roof.castShadow = true
      g.add(roof)
    }

    // janelas com moldura, vidro aceso e venezianas
    const cols = w > 3.6 ? 3 : 2
    for (let f = 0; f < floors; f++) {
      const wy = 1.85 + f * 1.9
      if (wy > h - 0.7) break
      for (let c = 0; c < cols; c++) {
        const wx = ((c + 0.5) / cols - 0.5) * (w - 0.5)
        if (f === 0 && c === Math.floor(cols / 2) && cols % 2 === 1) continue // porta ocupa o centro
        box(g, 0.62, 1.0, 0.1, mTrim, wx, wy, D / 2 + 0.02)
        box(g, 0.46, 0.84, 0.1, mGlass, wx, wy, D / 2 + 0.05)
        box(g, 0.2, 0.9, 0.06, mShut, wx - 0.4, wy, D / 2 + 0.04)
        box(g, 0.2, 0.9, 0.06, mShut, wx + 0.4, wy, D / 2 + 0.04)
        box(g, 0.7, 0.07, 0.2, mTrim, wx, wy - 0.55, D / 2 + 0.1)
      }
    }
    // porta + sacada de ferro
    const doorX = cols % 2 === 1 ? 0 : -(w - 0.5) / 4
    box(g, 0.9, 1.55, 0.1, mTrim, doorX, 1.32, D / 2 + 0.02)
    box(g, 0.72, 1.4, 0.1, mDoor, doorX, 1.3, D / 2 + 0.06)
    if (h > 5 && variant % 2 === 0) {
      box(g, w * 0.6, 0.08, 0.55, mTrim, 0, 3.15, D / 2 + 0.28)
      box(g, w * 0.6, 0.22, 0.04, mat(0x6b4a3a, 0.7), 0, 3.3, D / 2 + 0.52)
    }
    return g
  }

  // ─── Igrejinha colonial com torre (referência ao Recife Antigo) ───────────
  Models.igreja = function () {
    const g = new THREE.Group()
    const mWall = mat(0xf6ecd6, 0.8), mTrim = mat(0xc2573b, 0.8), mBell = mat(0x2a2630, 0.6)
    box(g, 4.2, 7.2, 3.2, mWall, 0, 3.6, 0)
    box(g, 4.4, 0.3, 3.4, mTrim, 0, 7.2, 0)
    box(g, 2.0, 3.0, 2.0, mWall, 0, 8.8, 0)
    for (const s of [-1, 1]) { box(g, 0.7, 1.4, 0.15, mBell, s * 0.0, 9.0, s * 1.02); box(g, 0.15, 1.4, 0.7, mBell, s * 1.02, 9.0, 0) }
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.8, 8), mTrim)
    spire.position.y = 11.7; spire.castShadow = true
    g.add(spire)
    box(g, 0.1, 0.9, 0.1, mat(0xf2c14e, 0.3, 0.6), 0, 13.5, 0)
    box(g, 0.5, 0.1, 0.1, mat(0xf2c14e, 0.3, 0.6), 0, 13.7, 0)
    box(g, 1.2, 2.2, 0.1, mat(0x5a3623, 0.8), 0, 1.1, 1.62)
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.1, 14), mat(0xffd57a, 0.3, 0.1, 0xffb347, 0.7))
    rose.rotation.x = Math.PI / 2; rose.position.set(0, 4.9, 1.62)
    g.add(rose)
    return g
  }

  Models.lamppost = function () {
    const g = new THREE.Group()
    const mIron = mat(0x2a2630, 0.5, 0.6)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.4, 8), mIron)
    pole.position.y = 1.7; pole.castShadow = true
    g.add(pole)
    box(g, 0.34, 0.36, 0.34, mat(0xffe1a0, 0.3, 0.1, 0xffc34d, 1.1), 0, 3.5, 0)
    box(g, 0.44, 0.08, 0.44, mIron, 0, 3.74, 0)
    const halo = glowSprite('#ffd27a', 1.7, 0.42)
    halo.position.y = 3.5
    g.add(halo)
    return g
  }

  Models.bollard = function () {
    const g = new THREE.Group()
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.55, 8), mat(0x2a2630, 0.5, 0.6))
    b.position.y = 0.28; b.castShadow = true
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), mat(0xf2c14e, 0.3, 0.6))
    top.position.y = 0.58
    g.add(b, top)
    return g
  }

  // Bandeirolas (festa junina / Carnaval de Recife) esticadas entre dois pontos
  Models.bunting = function (len = 8, sag = 0.5) {
    const g = new THREE.Group()
    const cols = [0xa61c2b, 0xf2c14e, 0x17b8c9, 0xfff3dc, 0xe86d4f]
    const n = Math.round(len / 0.55)
    const geo = new THREE.CircleGeometry(0.24, 3, -Math.PI / 2 - Math.PI / 3 * 0 , Math.PI * 2)
    geo.rotateZ(Math.PI / 6 * 0)
    for (let i = 0; i <= n; i++) {
      const t = i / n
      const x = -len / 2 + t * len
      const y = -Math.sin(t * Math.PI) * sag
      const f = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide }))
      f.position.set(x, y - 0.18, 0)
      f.rotation.z = (t - 0.5) * 0.25
      g.add(f)
    }
    const line = new THREE.Mesh(new THREE.BoxGeometry(len, 0.03, 0.03), mat(0x2a2630))
    line.position.y = 0.0
    g.add(line)
    return g
  }

  Models.barco = function (sailColor = 0xfff3dc) {
    const g = new THREE.Group()
    const hull = mat(0x7a3f26, 0.8)
    box(g, 1.1, 0.5, 3.0, hull, 0, 0.25, 0)
    box(g, 0.7, 0.4, 0.9, hull, 0, 0.3, 1.8, 0, 0, 0)
    box(g, 0.7, 0.4, 0.9, hull, 0, 0.3, -1.8, 0, 0, 0)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 6), mat(0x4a2a18))
    mast.position.set(0, 2.0, 0.1)
    const sail = new THREE.Mesh(new THREE.CircleGeometry(1.25, 3), new THREE.MeshLambertMaterial({ color: sailColor, side: THREE.DoubleSide }))
    sail.rotation.z = Math.PI / 2 + 0.1
    sail.position.set(0.02, 2.2, -0.55)
    sail.rotation.y = Math.PI / 2
    g.add(mast, sail)
    return g
  }

  // Vela flutuante de Hogwarts
  Models.vela = function () {
    const g = new THREE.Group()
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.42, 8), mat(0xfff3dc, 0.7, 0, 0xffe8b0, 0.25))
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), mat(0xffe28a, 0.3, 0, 0xffc34d, 1.4))
    flame.position.y = 0.3; flame.scale.y = 1.5
    const halo = glowSprite('#ffd27a', 1.5, 0.9)
    halo.position.y = 0.3
    g.add(c, flame, halo)
    g.userData.halo = halo
    return g
  }

  // Silhueta do castelo de Hogwarts para o fundo da tela inicial
  Models.castelo = function () {
    const g = new THREE.Group()
    const mDark = new THREE.MeshBasicMaterial({ color: 0x1b0a1a })
    const mDarkRoof = new THREE.MeshBasicMaterial({ color: 0x2a0f22 })
    const mLit = new THREE.MeshBasicMaterial({ color: 0xffd27a })
    const towers = [
      [-14, 11, 1.6], [-10.5, 15, 1.3], [-6.5, 9, 1.8], [-2.5, 17, 1.4], [1.5, 12, 2.0], [6, 19, 1.5],
      [10, 10, 1.7], [14, 14, 1.4], [18, 9, 1.6], [-18, 8, 1.5], [22, 12, 1.3]
    ]
    for (const [x, h, r] of towers) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.1, h, 8), mDark)
      t.position.set(x, h / 2 - 1, 0)
      const roof = new THREE.Mesh(new THREE.ConeGeometry(r * 1.35, h * 0.32, 8), mDarkRoof)
      roof.position.set(x, h - 1 + h * 0.16, 0)
      g.add(t, roof)
      const nW = Math.max(1, Math.floor(h / 5))
      for (let i = 0; i < nW; i++) {
        const win = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.6), mLit)
        win.position.set(x + (i % 2 ? 0.3 : -0.3), 2 + i * 3.4, r * 1.02)
        g.add(win)
      }
    }
    const hall = new THREE.Mesh(new THREE.BoxGeometry(34, 6, 2.5), mDark)
    hall.position.set(2, 2, -0.5)
    g.add(hall)
    return g
  }

  // ─── Demodog mais ameaçador (cabeça-flor brilhante, espinhos) ─────────────
  const dogRound = new THREE.SphereGeometry(1, 12, 8)
  const dogPoint = new THREE.ConeGeometry(1, 1, 7)
  Models.demodog = function () {
    const g = new THREE.Group()
    const mSkin = mat(0x443749, .62, .08)
    const mBelly = mat(0x895366, .68)
    const mMouth = mat(0xc32640, .46, .04, 0xaa071a, .55)
    const mTeeth = mat(0xffeed0, .45, 0, 0xffb783, .13)
    const dark = mat(0x1d1023, .68)
    const rim = mat(0xff604a, .5, .04, 0xff2512, .46)
    const body = new THREE.Group()
    body.scale.setScalar(1.3)
    g.add(body)
    function shape(parent, material, pos, size, tilt = 0, roll = 0, geometry = dogRound) {
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.set(...pos)
      mesh.scale.set(...size)
      mesh.rotation.set(tilt, 0, roll)
      mesh.castShadow = material === mSkin || material === dark
      parent.add(mesh)
      return mesh
    }
    shape(body, mSkin, [0,.44,-.04], [.255,.22,.54], -.14)
    shape(body, mBelly, [0,.37,.055], [.21,.18,.38])
    shape(body, mSkin, [0,.51,.22], [.285,.26,.275])
    for (let i = 0; i < 5; i++) {
      shape(body, dark, [0,.62+i*.035,-.36+i*.14], [.055,.17,.075], -.65, 0, dogPoint)
    }
    const legs = []
    for (const [lx, lz] of [[-.22,.27],[.22,.27],[-.22,-.32],[.22,-.32]]) {
      const leg = new THREE.Group()
      leg.position.set(lx,.42,lz)
      body.add(leg)
      const bend = Math.sign(lz)
      shape(leg, mSkin, [0,-.065,-.046*bend], [.107,.19,.127], bend*.38)
      shape(leg, dark, [0,-.267,-.046*bend], [.068,.157,.066], -bend*.44)
      shape(leg, mSkin, [0,-.36,.04], [.095,.065,.124])
      legs.push(leg)
    }
    const head = new THREE.Group()
    head.position.set(0,.555,.48)
    body.add(head)
    shape(head, dark, [0,0,-.075], [.225,.225,.135])
    shape(head, mMouth, [0,0,.05], [.179,.179,.038])
    shape(head, dark, [0,0,.084], [.145,.145,.012])
    const petals = []
    for (let i = 0; i < 5; i++) {
      const petal = new THREE.Group()
      petal.rotation.order = 'ZXY'
      petal.rotation.z = i * Math.PI * .4
      shape(petal, mSkin, [0,.265,-.038], [.178,.218,.082])
      shape(petal, rim, [0,.27,.003], [.15,.191,.065])
      shape(petal, mMouth, [0,.265,.032], [.129,.17,.061])
      for (const side of [-1,1]) {
        shape(petal, mTeeth, [side*.067,.265,.107], [.023,.098,.023], Math.PI-.34, -side*.4, dogPoint)
      }
      shape(petal, mTeeth, [0,.19,.15], [.029,.1,.029], Math.PI-.41, 0, dogPoint)
      head.add(petal)
      petals.push(petal)
    }
    const glow = glowSprite('#ff324a', 1.34, .26)
    glow.position.set(0,0,-.15)
    head.add(glow)
    function animate(t, direction = 0) {
      const swing = Math.sin(t)
      for (let i = 0; i < legs.length; i++) {
        const phase = i === 0 || i === 3 ? swing : -swing
        legs[i].rotation.x = phase * .49
        legs[i].position.y = .42 + Math.max(0, phase) * .035
      }
      body.position.y = -.045 * swing * swing
      head.rotation.y = -direction * .62 + .055 * swing
      head.rotation.x = -.17 + .07 * Math.sin(t * 2)
      for (const petal of petals) petal.rotation.x = .19 + .12 * Math.sin(t * .68)
    }
    g.userData = { legs, head, animate }
    return g
  }

  // ─── Maceió ───────────────────────────────────────────────────────────────
  Models.predio = function (colorCss = '#f4d9c4', h = 14, w = 5, seed = 1) {
    const g = new THREE.Group()
    const tex = facadeTexture(colorCss, '#8fcfe6', 0.2, seed)
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.9), m)
    b.position.y = h / 2; b.castShadow = true
    g.add(b)
    box(g, w + 0.2, 0.3, w * 0.9 + 0.2, mat(0xf4efe6, 0.7), 0, h + 0.15, 0)
    return g
  }

  Models.quiosque = function () {
    const g = new THREE.Group()
    const wood = mat(0xa9764a, 0.85), straw = mat(0xe3b15c, 0.95)
    for (const [x, z] of [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.0, 6), wood)
      p.position.set(x, 1.0, z); p.castShadow = true
      g.add(p)
    }
    box(g, 2.4, 0.9, 0.5, wood, 0, 0.45, -1.0)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.1, 6), straw)
    roof.position.y = 2.5; roof.castShadow = true
    g.add(roof)
    const flag = Models.bunting(2.4, 0.2)
    flag.position.set(0, 1.9, 1.15)
    g.add(flag)
    return g
  }

  Models.salvaVidas = function () {
    const g = new THREE.Group()
    const mWood = mat(0xfff3dc, 0.8), mRed = mat(0xe63946, 0.7)
    for (const [x, z] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) box(g, 0.1, 1.6, 0.1, mWood, x, 0.8, z)
    box(g, 1.5, 1.0, 1.5, mWood, 0, 2.1, 0)
    box(g, 1.7, 0.15, 1.7, mRed, 0, 2.7, 0)
    box(g, 1.0, 0.4, 0.05, mat(0x17b8c9, 0.5), 0, 2.2, 0.77)
    return g
  }

  // ─── Brasília / formatura ─────────────────────────────────────────────────
  Models.ministerio = function (len = 8) {
    const g = new THREE.Group()
    const tex = facadeTexture('#f2f0ea', '#4d86b3', 0.0, 9)
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping
    const t = tex.clone(); t.repeat.set(len / 4, 0.4); t.needsUpdate = true
    box(g, len, 3.4, 2.4, new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), 0, 1.7, 0)
    box(g, len + 0.3, 0.2, 2.7, mat(0xe9e6df, 0.7), 0, 3.5, 0)
    return g
  }

  Models.baloes = function () {
    const g = new THREE.Group()
    const cols = [0xa61c2b, 0xf2c14e, 0xa61c2b, 0xfff3dc, 0xf2c14e, 0xa61c2b]
    const balloons = []
    cols.forEach((c, i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), mat(c, 0.25, 0.1, c, 0.12))
      b.scale.y = 1.2
      const x = (i - 2.5) * 0.5, y = 2.6 + (i % 2) * 0.35
      b.position.set(x, y, 0)
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, y, 4), mat(0xfff3dc))
      s.position.set(x * 0.5, y / 2, 0)
      s.rotation.z = Math.atan2(x * 0.5, y) * -1
      g.add(b, s)
      balloons.push(b)
    })
    g.userData.balloons = balloons
    return g
  }

  Models.faixaTurma = function () {
    const g = new THREE.Group()
    const mPole = mat(0xf2c14e, 0.35, 0.5)
    for (const x of [-3.4, 3.4]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 4.4, 8), mPole)
      p.position.set(x, 2.2, 0); p.castShadow = true
      g.add(p)
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mPole)
      ball.position.set(x, 4.5, 0)
      g.add(ball)
    }
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(6.8, 1.45),
      new THREE.MeshBasicMaterial({ map: Tex.sign('PARABÉNS, ANA!', '01 DA TURMA · CMB', { bg: '#8c1522', border: '#f2c14e' }), side: THREE.DoubleSide })
    )
    banner.position.set(0, 3.85, 0)
    g.add(banner)
    return g
  }
})()
