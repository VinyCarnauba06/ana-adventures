// src/scenes/recife.js — Capítulo 1: Recife Antigo (Plataforma 2.5D com Harry + Grifinória)

Scenes.register('recife', (() => {
  let scene, camera, harry, particles, motes
  let platforms = [], relics = [], enemies = [], checkpoints = [], portal = null
  let paused = false, gameOver = false, done = false
  let time = 0, shake = 0
  let portalHint = false
  let boss, dusk, skyDay, skyNight, skyPaint, lastShade
  let relicBanner = null // { name, quote, t }

  // Estado físico do Harry (em unidades 3D: X para direita, Y para cima)
  let p = {}
  const GRAV = -26
  const MOVE_SPEED = 7.4
  const JUMP_VEL = 12.2
  const DJUMP_VEL = 10.8
  const END_X = 96

  const TOUCH = [
    { x: 26,  y: 590, w: 96, h: 96, act: 'left',  label: '◀' },
    { x: 138, y: 590, w: 96, h: 96, act: 'right', label: '▶' },
    { x: 1140, y: 576, w: 112, h: 112, act: 'jump', label: 'Pular' }
  ]

  const PAUSE_BTNS = {
    resume: { x: 500, y: 310, w: 280, h: 52, label: Copy.recife.pause.resume },
    sound:  { x: 500, y: 378, w: 280, h: 52, label: '' },
    menu:   { x: 500, y: 446, w: 280, h: 52, label: Copy.recife.pause.menu }
  }
  const OVER_BTN = { x: 490, y: 410, w: 300, h: 56, label: Copy.recife.gameOver.button }
  const HUD_PAUSE = { x: 1212, y: 18, w: 50, h: 46, label: '❚❚' }

  let sun = null, skyGroup = null, candles = [], camBase = { x: 4, y: 4.6 }

  function buildWorld() {
    candles = []
    scene = new THREE.Scene()
    scene.background = Tex.sky([
      [0, '#2a1442'],
      [0.35, '#7a2a55'],
      [0.62, '#e0634f'],
      [0.82, '#ffa45c'],
      [1, '#ffd98a']
    ])
    skyDay = scene.background.image
    skyNight = Tex.sky([[0,'#080e37'],[.52,'#262053'],[.8,'#783966'],[1,'#ff885d']]).image
    const canvas = document.createElement('canvas')
    canvas.width = 4
    canvas.height = 512
    skyPaint = canvas.getContext('2d')
    skyPaint.drawImage(skyDay, 0, 0)
    scene.background = new THREE.CanvasTexture(canvas)
    scene.background.encoding = THREE.sRGBEncoding
    lastShade = -1
    dusk = 0
    boss = City.crab(scene)
    boss.root.visible = false
    scene.fog = new THREE.Fog('#e2815e', 20, 82)

    camera = new THREE.PerspectiveCamera(40, CFG.W / CFG.H, 0.2, 180)
    camBase = { x: 5.5, y: 4.3 }
    camera.position.set(camBase.x, camBase.y, 13.2)
    camera.lookAt(camBase.x, camBase.y - 0.6, 0)

    // Luz quente de fim de tarde (a luz segue o Harry, assim as sombras nunca somem)
    scene.add(new THREE.HemisphereLight(0xffe1b5, 0x6a3348, 0.9))
    sun = new THREE.DirectionalLight(0xffd89a, 1.5)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.left = -24; sun.shadow.camera.right = 24
    sun.shadow.camera.top = 16; sun.shadow.camera.bottom = -10
    sun.shadow.camera.far = 90
    sun.shadow.bias = -0.0006
    scene.add(sun, sun.target)

    // ── Céu: sol grande, estrelas e brilho (acompanha a câmera) ───────────────
    skyGroup = new THREE.Group()
    const sunCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow('#fff1b8'), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))
    sunCore.scale.set(30, 30, 1); sunCore.position.set(14, 7, -80)
    const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow('#ff9a4a'), transparent: true, opacity: 0.38, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))
    sunHalo.scale.set(80, 52, 1); sunHalo.position.set(14, 8, -85)
    skyGroup.add(sunHalo, sunCore)
    const starPos = []
    const sr = Util.rng(5)
    for (let i = 0; i < 160; i++) starPos.push((sr() - 0.5) * 150, 18 + sr() * 38, -90 + sr() * 20)
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3))
    skyGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfff1d0, size: 1.3, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 })))
    scene.add(skyGroup)

    // ── Rio / mar com reflexo do pôr do sol ───────────────────────────────────
    const water = new THREE.Mesh(
      new THREE.PlaneGeometry(260, 120),
      new THREE.MeshStandardMaterial({ color: 0x1a7f9a, roughness: 0.18, metalness: 0.35, emissive: 0x0a3c52, emissiveIntensity: 0.55 })
    )
    water.rotation.x = -Math.PI / 2
    water.position.set(50, -3.2, -30)
    scene.add(water)
    const reflect = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 120),
      new THREE.MeshBasicMaterial({ map: Tex.glow('#ffb35c'), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
    )
    reflect.rotation.x = -Math.PI / 2
    reflect.position.set(14, -3.15, -45)
    reflect.userData.follow = true
    scene.add(reflect)
    skyGroup.userData.reflect = reflect

    // ── Skyline em camadas: igrejinha, casarios coloridos e prédios ao longe ────
    const houseColors = [0xe8704f, 0xf2b94b, 0x4ea5b4, 0xd8536a, 0x67b87d, 0x8e6ec8, 0xf08fa0, 0x5b8bd6]
    const rnd = Util.rng(77)
    for (let x = -8; x <= 110; x += 5.2) {
      const far = Models.recifeHouse(houseColors[Math.floor(rnd() * houseColors.length)], 3.6 + rnd() * 1.2, 4 + rnd() * 4, Math.floor(rnd() * 6))
      far.position.set(x + rnd() * 1.5, -3.0, -22 - rnd() * 6)
      far.scale.setScalar(1.3)
      scene.add(far)
    }
    const igreja = Models.igreja()
    igreja.position.set(30, -3.0, -11)
    scene.add(igreja)
    const igreja2 = Models.igreja()
    igreja2.position.set(84, -3.0, -12)
    igreja2.rotation.y = 0.12
    scene.add(igreja2)

    for (let x = -6; x <= 108; x += 4.7) {
      if (Math.abs(x - 30) < 3.2 || Math.abs(x - 84) < 3.2) continue
      const h = Models.recifeHouse(houseColors[Math.floor(rnd() * houseColors.length)], 3.2 + rnd() * 1.2, 4.2 + rnd() * 2.4, Math.floor(rnd() * 6))
      h.position.set(x, -3.0, -6.2 - rnd() * 1.6)
      scene.add(h)
      if (rnd() > 0.5) {
        const palm = Models.palmTree(4.6 + rnd() * 2.0)
        palm.position.set(x + 2.4, -2.9, -3.4 - rnd())
        scene.add(palm)
      }
    }

    // Barcos e jangadas no rio
    for (const [bx, bz, sc] of [[8, -4.6, 1], [34, -9, 1.2], [58, -4.8, 1], [76, -9, 1.3], [100, -4.6, 1]]) {
      const b = Models.barco(Util.pick([0xfff3dc, 0xf2c14e, 0xe86d4f]))
      b.position.set(bx, -3.2, bz)
      b.rotation.y = 0.3 + rnd() * 0.6
      b.scale.setScalar(sc)
      b.userData.bob = rnd() * 6
      scene.add(b)
      candles.push({ mesh: b, base: -3.2, boat: true, off: b.userData.bob })
    }

    // ── Velas flutuantes de Hogwarts no céu ───────────────────────────────────
    for (let i = 0; i < 46; i++) {
      const v = Models.vela()
      const vx = -4 + rnd() * 112, vy = 6.4 + rnd() * 5.2
      v.position.set(vx, vy, -2.2 - rnd() * 1.6)
      scene.add(v)
      candles.push({ mesh: v, base: vy, off: rnd() * 6 })
    }

    // ── Chão: cais de pedra do Recife Antigo ──────────────────────────────────
    const cobTex = Tex.cobble()
    cobTex.repeat.set(3, 1)
    const wallTex = Tex.cobble().clone()
    wallTex.needsUpdate = true
    wallTex.repeat.set(4, 1)
    const mTop = new THREE.MeshStandardMaterial({ map: cobTex, roughness: 0.88 })
    const mWall = new THREE.MeshStandardMaterial({ color: 0x8a7a6e, roughness: 0.95 })
    const mCurb = new THREE.MeshStandardMaterial({ color: 0xe3d3b8, roughness: 0.8 })
    const mMoss = new THREE.MeshStandardMaterial({ color: 0x3f6b4a, roughness: 1 })
    const mMagic = new THREE.MeshStandardMaterial({ color: 0xa61c2b, roughness: 0.5, metalness: 0.2, emissive: 0x5a0a14, emissiveIntensity: 0.45 })
    const mStone = new THREE.MeshStandardMaterial({ color: 0x6f6a78, roughness: 0.85 })
    const mTrim = new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.3, metalness: 0.6, emissive: 0x7a5410, emissiveIntensity: 0.4 })

    const rawPlats = [
      { x: -3, y: 0, w: 16, h: 3 },
      { x: 15, y: 1.5, w: 4.5, h: 0.6, magic: true },
      { x: 21, y: 0, w: 14, h: 3 },
      { x: 26, y: 2.6, w: 4.2, h: 0.6, magic: true },
      { x: 37, y: 1.7, w: 4.8, h: 0.6, magic: true },
      { x: 43.5, y: 0, w: 15, h: 3 },
      { x: 48.5, y: 2.7, w: 4.5, h: 0.6, magic: true },
      { x: 60.5, y: 1.4, w: 4.5, h: 0.6, magic: true },
      { x: 66.5, y: 2.6, w: 4.5, h: 0.6, magic: true },
      { x: 72.5, y: 0, w: 13, h: 3 },
      { x: 77, y: 2.7, w: 4.4, h: 0.6, magic: true },
      { x: 87.5, y: 0, w: 13, h: 3 }
    ]

    platforms = rawPlats.map(pl => {
      if (pl.magic) {
        // Tapete mágico flutuante: pedra + faixa carmesim + borda dourada + brilho por baixo
        const g = new THREE.Group()
        g.position.set(pl.x + pl.w / 2, pl.y, 0)
        const stone = new THREE.Mesh(new THREE.BoxGeometry(pl.w, 0.4, 2.3), mStone)
        stone.position.y = -0.28; stone.castShadow = true; stone.receiveShadow = true
        const carpet = new THREE.Mesh(new THREE.BoxGeometry(pl.w - 0.3, 0.14, 2.0), mMagic)
        carpet.position.y = -0.04; carpet.receiveShadow = true
        const edge1 = new THREE.Mesh(new THREE.BoxGeometry(pl.w + 0.1, 0.1, 0.12), mTrim)
        edge1.position.set(0, -0.02, 1.12)
        const edge2 = edge1.clone(); edge2.position.z = -1.12
        const under = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow('#ffb347'), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }))
        under.scale.set(pl.w * 1.1, 1.6, 1); under.position.y = -0.75
        pl.mesh = g
        pl.home = pl.x
        pl.travel = pl.x === 37 || pl.x === 60.5 ? .94 : 0
        g.add(stone, carpet, edge1, edge2, under)
        scene.add(g)
      } else {
        const g = new THREE.Group()
        g.position.set(pl.x + pl.w / 2, pl.y - pl.h / 2, 0)
        const body = new THREE.Mesh(new THREE.BoxGeometry(pl.w, pl.h, 3.4), [mWall, mWall, mTop, mWall, mWall, mWall])
        body.receiveShadow = true; body.castShadow = true
        const curb = new THREE.Mesh(new THREE.BoxGeometry(pl.w + 0.12, 0.2, 0.3), mCurb)
        curb.position.set(0, pl.h / 2 - 0.08, 1.75)
        curb.receiveShadow = true
        const moss = new THREE.Mesh(new THREE.BoxGeometry(pl.w + 0.04, 0.5, 3.45), mMoss)
        moss.position.y = -pl.h / 2 + 0.25
        g.add(body, curb, moss)
        scene.add(g)
      }
      return pl
    })

    // Postes, cabeços e bandeirolas nas áreas de chão
    const poles = []
    for (const pl of rawPlats) {
      if (pl.magic) continue
      const n = Math.max(2, Math.floor(pl.w / 7))
      for (let i = 0; i <= n; i++) {
        const lx = pl.x + 1.4 + (pl.w - 2.8) * (i / n)
        const lp = Models.lamppost()
        lp.position.set(lx, pl.y, -1.35)
        scene.add(lp)
        poles.push({ x: lx, y: pl.y + 3.35 })
        if (i < n) {
          const bt = Models.bunting((pl.w - 2.8) / n, 0.55)
          bt.position.set(lx + (pl.w - 2.8) / n / 2, pl.y + 3.25, -1.35)
          scene.add(bt)
        }
      }
      for (let i = 0; i < Math.floor(pl.w / 5); i++) {
        const bo = Models.bollard()
        bo.position.set(pl.x + 2.5 + i * 5, pl.y, 1.55)
        scene.add(bo)
      }
    }

    // 5 Relíquias da Grifinória
    const relicCoords = [[17.2, 2.6], [28.2, 3.7], [50.7, 3.8], [68.7, 3.7], [79.2, 3.8]]
    relics = relicCoords.map(([rx, ry], i) => {
      const mesh = Models.magicRelic(i)
      mesh.scale.setScalar(1.25)
      mesh.position.set(rx, ry, 0)
      scene.add(mesh)
      return { x: rx, y: ry, mesh, taken: false, idx: i }
    })

    // Demodogs patrulhando
    const enemySpecs = [
      { x: 9.5,  y: 0, min: 5.5,  max: 11.8 },
      { x: 25.0, y: 0, min: 22.0, max: 33.5 },
      { x: 31.5, y: 0, min: 22.5, max: 34.0 },
      { x: 48.0, y: 0, min: 44.5, max: 57.2 },
      { x: 55.0, y: 0, min: 45.0, max: 57.5 },
      { x: 78.0, y: 0, min: 73.5, max: 84.2 }
    ]
    enemies = enemySpecs.map(sp => {
      const mesh = Models.demodog()
      mesh.position.set(sp.x, sp.y, 0)
      scene.add(mesh)
      return { x: sp.x, y: sp.y, min: sp.min, max: sp.max, dir: 1, speed: 2.3, alive: true, mesh, t: Math.random() * 6 }
    })

    // Checkpoints: estandartes da Grifinória
    const cpCoords = [[22.5, 0], [45.0, 0], [74.0, 0]]
    checkpoints = cpCoords.map(([cx, cy]) => {
      const g = new THREE.Group()
      g.position.set(cx, cy, -0.7)
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 8), mTrim)
      pole.position.y = 1.4
      const flag = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.75, 0.08),
        new THREE.MeshStandardMaterial({ color: 0x5a3a40, roughness: 0.6 })
      )
      flag.position.set(0.5, 2.3, 0)
      const lion = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), mTrim)
      lion.position.set(0.5, 2.3, 0.07)
      g.add(pole, flag, lion)
      scene.add(g)
      return { x: cx, y: cy, active: false, flag }
    })

    // Portal dourado no fim da fase
    portal = Models.portalArch(0xf2c14e, 0xffe28a)
    portal.position.set(END_X, 0, 0)
    portal.rotation.y = Math.PI / 2
    portal.scale.setScalar(1.25)
    scene.add(portal)

    // Harry com cachecol da Grifinória (maior para ficar bem visível)
    harry = HarryModel.create('recife')
    harry.root.scale.setScalar(1.3)
    scene.add(harry.root)

    particles = new ParticleSystem(scene, 700)
    motes = new AmbientMotes(scene, { count: 70, box: [34, 12, 10], size: 0.05, color: '#ffd9a0', opacity: 0.6, drift: 0.3 })
  }
  function resetPlayer(toCheckpoint = false) {
    p = {
      x: toCheckpoint ? p.cpX : 1.5,
      y: toCheckpoint ? p.cpY + 0.5 : 0.5,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: false,
      jumpsLeft: 2,
      jumpBuffer: 0,
      lives: toCheckpoint ? p.lives : 3,
      invuln: toCheckpoint ? 1.5 : 0,
      cpX: toCheckpoint ? p.cpX : 1.5,
      cpY: toCheckpoint ? p.cpY : 0.2
    }
  }

  function enter() {
    paused = false
    gameOver = false
    done = false
    time = 0
    shake = 0
    relicBanner = null
    buildWorld()
    portalHint = false
    resetPlayer(false)
    Input.setTouchLayout(TOUCH)
    Sound.music('recife')
    UI.clearToasts()
    UI.toast(Copy.recife.intro, CFG.C.crimson, 4.2)
  }

  function exit() {
    Input.setTouchLayout(null)
  }

  function countRelics() { return relics.filter(r => r.taken).length }
  function countAliveEnemies() { return enemies.filter(e => e.alive).length }

  function checkObjectivesReady() {
    return countRelics() === relics.length && countAliveEnemies() === 0
  }

  function hurtPlayer(fell = false) {
    if (p.invuln > 0 && !fell) return
    Sound.sfx('hurt')
    shake = 0.28
    p.lives--
    particles.burst({ x: p.x, y: p.y + 0.6, z: 0, count: 18, type: 'spark', colors: ['#ff6f59', '#ffe28a'] })
    if (p.lives <= 0) {
      gameOver = true
      Input.setTouchLayout(null)
      return
    }
    if (fell) {
      UI.toast(Copy.recife.fell, CFG.C.crimsonDeep, 2.2)
      resetPlayer(true)
    } else {
      p.invuln = 1.6
      p.vy = 7.2
      p.vx = -p.facing * 4.5
    }
  }

  function update(dt) {
    if (Input.hit('mute')) Sound.toggleMute()
    if (Input.hit('pause') && !gameOver && !done) {
      paused = !paused
      Sound.sfx('click')
      Input.setTouchLayout(paused ? null : TOUCH)
    }
    if (paused || gameOver || done) {
      particles.update(dt)
      return
    }

    time += dt
    for (const pl of platforms) {
      if (!pl.travel) continue
      const next = pl.home + Math.sin(time * 1.55 + pl.home) * pl.travel
      if (p.grounded && p.y === pl.y && p.x > pl.x - .35 && p.x < pl.x + pl.w + .35) p.x += next - pl.x
      pl.x = next
      pl.mesh.position.x = next + pl.w / 2
    }
    if (relicBanner) {
      relicBanner.t -= dt
      if (relicBanner.t <= 0) relicBanner = null
    }
    if (p.invuln > 0) p.invuln -= dt
    if (shake > 0) shake = Math.max(0, shake - dt * 1.4)

    // Movimento horizontal
    const ax = Input.axisX()
    const targetVx = ax * MOVE_SPEED
    p.vx = Util.damp(p.vx, targetVx, p.grounded ? 16 : 9, dt)
    if (Math.abs(ax) > 0.1) p.facing = ax > 0 ? 1 : -1

    // Pulo e pulo duplo mágico
    p.jumpBuffer = Input.hit('jump') ? 0.13 : Math.max(0, p.jumpBuffer - dt)
    if (p.jumpBuffer > 0 && p.jumpsLeft > 0) {
      p.jumpBuffer = 0
      const isDouble = !p.grounded && p.jumpsLeft === 1
      p.vy = isDouble ? DJUMP_VEL : JUMP_VEL
      p.grounded = false
      p.jumpsLeft--
      Sound.sfx(isDouble ? 'doubleJump' : 'jump')
      particles.burst({
        x: p.x, y: p.y + 0.1, z: 0, count: isDouble ? 14 : 7,
        type: isDouble ? 'star' : 'dot',
        colors: isDouble ? ['#f2c14e', '#a61c2b', '#ffffff'] : ['#ffe8c2'],
        speed: [1.0, 3.2], up: 0.6, gravity: -3
      })
    }

    // Física e colisão vertical com plataformas (one-way para cima, sólido por cima)
    const prevY = p.y
    p.vy += GRAV * dt
    p.x = Util.clamp(p.x + p.vx * dt, -1.5, END_X + 3)
    p.y += p.vy * dt

    p.grounded = false
    for (const pl of platforms) {
      if (p.x + 0.35 > pl.x && p.x - 0.35 < pl.x + pl.w) {
        if (p.vy <= 0 && prevY >= pl.y - 0.18 && p.y <= pl.y) {
          p.y = pl.y
          p.vy = 0
          p.grounded = true
          p.jumpsLeft = 2
        }
      }
    }

    // Queda na água
    if (p.y < -3.6) hurtPlayer(true)

    // Checkpoints
    for (const cp of checkpoints) {
      if (!cp.active && Math.abs(p.x - cp.x) < 1.1 && Math.abs(p.y - cp.y) < 1.6) {
        cp.active = true
        p.cpX = cp.x; p.cpY = cp.y
        cp.flag.material.color.setHex(0xa61c2b)
        cp.flag.material.emissive = new THREE.Color(0x6b0f1a)
        cp.flag.material.emissiveIntensity = 0.5
        Sound.sfx('checkpoint')
        UI.toast(Copy.recife.checkpoint, CFG.C.goldDeep, 2.2)
        particles.burst({ x: cp.x, y: cp.y + 1.8, z: -0.5, count: 20, type: 'star', colors: ['#f2c14e', '#a61c2b'] })
      }
    }

    // Relíquias
    for (const r of relics) {
      if (r.taken) continue
      r.mesh.rotation.y += dt * 2.1
      r.mesh.position.y = r.y + Math.sin(time * 3 + r.idx) * 0.2
      if (Math.hypot(p.x - r.x, (p.y + 0.6) - r.y) < 1.05) {
        r.taken = true
        r.mesh.visible = false
        Sound.sfx('collect')
        harry.celebrate()
        const info = Copy.recife.relics[r.idx]
        relicBanner = { name: info.name, quote: info.quote, t: 3.6 }
        particles.burst({ x: r.x, y: r.y, z: 0, count: 26, type: 'star', colors: ['#f2c14e', '#ffe28a', '#a61c2b'] })
        if (checkObjectivesReady()) UI.toast(Copy.recife.portalReady, CFG.C.emerald, 3.6)
        else if (countRelics() === relics.length) UI.toast(Copy.recife.onlyEnemies(countAliveEnemies()), CFG.C.crimson, 3.0)
      }
    }

    // Demodogs
    for (const e of enemies) {
      if (!e.alive) continue
      e.t += dt * 7
      const chase = p.x > e.min && p.x < e.max && Math.abs(p.x-e.x) < 4 && p.y < e.y + .85 && p.invuln <= 0
      if (chase && Math.abs(p.x-e.x) > .12) e.dir = Math.sign(p.x-e.x)
      e.x += e.dir * e.speed * (chase ? 1.46 : 1) * dt
      if (e.x >= e.max) { e.x = e.max; e.dir = -1 }
      if (e.x <= e.min) { e.x = e.min; e.dir = 1 }
      e.mesh.position.set(e.x, e.y, 0)
      e.mesh.rotation.y = e.dir * 1.32
      e.mesh.userData.animate(e.t, e.dir)

      const dx = Math.abs(p.x - e.x)
      const dy = p.y - e.y
      if (dx < 0.82 && dy > -0.4 && dy < 1.1) {
        if (p.vy < -0.5 && prevY >= e.y + 0.35) {
          // Pisou no Demodog!
          e.alive = false
          e.mesh.visible = false
          p.vy = 9.2
          p.jumpsLeft = 2
          Sound.sfx('stomp')
          UI.toast(Util.pick(Copy.recife.stomp), CFG.C.crimson, 1.4)
          particles.burst({ x: e.x, y: e.y + 0.5, z: 0, count: 22, type: 'spark', colors: ['#e6293d', '#ffe28a', '#ffffff'] })
          if (checkObjectivesReady()) UI.toast(Copy.recife.portalReady, CFG.C.emerald, 3.6)
          else if (countAliveEnemies() === 0) UI.toast(Copy.recife.onlyRelics(relics.length - countRelics()), CFG.C.crimson, 3.0)
        } else {
          hurtPlayer(false)
        }
      }
    }

    // Portal de saída
    const complete = checkObjectivesReady()
    if (complete && boss.hp && p.x > 86 && !boss.active) {
      boss.active = true
      boss.root.visible = true
      UI.toast('Rei da Maré! Pule sobre a coroa três vezes.', CFG.C.crimsonDeep, 3.4)
    }
    if (boss.active && boss.hp) {
      boss.phase += dt
      boss.cooldown = Math.max(0, boss.cooldown - dt)
      const wave = boss.phase * (1.05 + (3-boss.hp)*.18)
      const bx = 92.5 + Math.sin(wave) * 2.95
      boss.root.position.set(bx, .04 * Math.abs(Math.sin(wave*5)), 0)
      boss.root.rotation.z = .045 * Math.cos(wave*4)
      boss.claws.forEach((claw,i) => { claw.rotation.z = (i ? 1 : -1) * Math.sin(wave*4) * .31 })
      boss.root.scale.y = 1 - .38 * Math.sin(Math.PI * boss.cooldown / .8)
      if (boss.cooldown <= 0 && Math.abs(p.x-bx) < 1.22 && p.y < 1.53 && p.y > -.3) {
        if (p.vy < 0 && prevY > 1.12) {
          boss.hp--
          boss.cooldown = .8
          p.vy = 10.8
          p.jumpsLeft = 1
          harry.celebrate()
          particles.burst({x:bx,y:1.6,z:0,count:32,type:'star',colors:['#fff5ba','#ffae34']})
          if (!boss.hp) {
            boss.root.visible = false
            UI.toast('Portal aberto! Atravesse o arco dourado.', CFG.C.emerald, 3)
          }
        } else hurtPlayer()
      }
    }
    const ready = complete && !boss.hp
    if (portal.userData.veil) {
      portal.userData.veil.material.opacity = ready ? 0.45 + Math.sin(time * 5) * 0.15 : 0.12
    }
    if (Math.abs(p.x - END_X) < 1.3 && Math.abs(p.y) < 2.2) {
      if (ready || QS.get('fast') === '1') {
        done = true
        Store.data.recifeDone = true
        Store.save()
        Sound.sfx('win')
        particles.burst({ x: END_X, y: 1.5, z: 0, count: 45, type: 'confetti', colors: ['#f2c14e', '#a61c2b', '#17b8c9', '#ffffff'] })
        setTimeout(() => Scenes.go('interlude', { key: 'toMaceio' }), 750)
      } else if (!complete && !portalHint) {
        portalHint = true
        const missing = [...relics.filter(r => !r.taken), ...enemies.filter(e => e.alive)]
        const nearest = missing.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0]
        const goal = relics.includes(nearest) ? 'uma relíquia' : 'um Demodog'
        UI.toast('← Volte ' + Math.round(p.x - nearest.x) + ' m para encontrar ' + goal + '.', CFG.C.crimsonDeep, 3)
      }
    } else portalHint = false

    // Atualiza Harry 3D
    harry.root.position.set(p.x, p.y, 0)
    harry.root.rotation.y = Util.damp(harry.root.rotation.y, p.facing > 0 ? Math.PI / 2 : -Math.PI / 2, 14, dt)
    harry.root.visible = !(p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0)
    harry.update(dt, { speed: Math.abs(p.vx), grounded: p.grounded, vy: p.vy })

    // Câmera suave acompanhando o Harry (base separada do tremor, sem acumular)
    const targetCamX = Util.clamp(p.x + p.facing * 2.4, 5.5, END_X - 5)
    const targetCamY = Util.clamp(p.y + 2.9, 3.9, 6.4)
    camBase.x = Util.damp(camBase.x, targetCamX, 5.5, dt)
    camBase.y = Util.damp(camBase.y, targetCamY, 4.0, dt)
    const sx = shake > 0 ? (Math.random() - 0.5) * shake : 0
    const sy = shake > 0 ? (Math.random() - 0.5) * shake : 0
    camera.position.set(camBase.x + sx, camBase.y + sy, 13.2)
    camera.lookAt(camBase.x, camBase.y - 0.7, 0)

    // Luz, céu, velas e barcos acompanham/animam
    dusk = Math.max(dusk, Util.smoothstep(20, 90, p.x))
    if (Math.round(dusk*60) !== lastShade) {
      lastShade = Math.round(dusk*60)
      skyPaint.globalAlpha = 1
      skyPaint.drawImage(skyDay, 0, 0)
      skyPaint.globalAlpha = dusk
      skyPaint.drawImage(skyNight, 0, 0)
      scene.background.needsUpdate = true
      scene.fog.color.setHex(0xe2815e).lerp(new THREE.Color(0x554078), dusk)
      sun.intensity = 1.5 - dusk * .68
      sun.color.setHex(0xffd89a).lerp(new THREE.Color(0xbecaff), dusk)
      skyGroup.children[0].material.opacity = .38*(1-dusk)
      skyGroup.children[1].position.y = 8 - dusk*23
    }
    sun.position.set(camBase.x + 14, 26, 18)
    sun.target.position.set(camBase.x, 0, 0)
    skyGroup.position.x = camBase.x * 0.9
    skyGroup.userData.reflect.position.x = camBase.x * 0.9 + 14
    for (const c of candles) {
      if (c.boat) {
        c.mesh.position.y = c.base + Math.sin(time * 1.3 + c.off) * 0.08
        c.mesh.rotation.z = Math.sin(time * 1.1 + c.off) * 0.04
      } else {
        c.mesh.position.y = c.base + Math.sin(time * 1.2 + c.off) * 0.28
        const h = c.mesh.userData.halo
        if (h) h.material.opacity = 0.75 + Math.sin(time * 9 + c.off * 3) * 0.18
      }
    }

    particles.setScale(Gfx.pxPerUnit(camera))
    particles.update(dt)
    motes.update(dt, new THREE.Vector3(camBase.x, 4, 0), Gfx.pxPerUnit(camera))
  }

  function render() {
    Gfx.render(scene, camera, {
      bloom: { strength: 0.22, radius: 0.4, threshold: 0.88 },
      grade: { vignette: 0.42, sat: 1.08, exposure: 1.02 }
    })
  }

  function ui(ctx) {
    // HUD superior esquerdo: vidas + progresso
    UI.pill(ctx, 20, 16, 465, 50, { r: 25 })
    for (let i = 0; i < 3; i++) UI.heart(ctx, 48 + i * 32, 26, 20, i < p.lives)
    ctx.font = `700 16px ${CFG.FONT_DISPLAY}`
    ctx.fillStyle = CFG.C.crimsonDeep
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(`★ ${countRelics()}/${relics.length} Relíquias`, 155, 42)
    ctx.fillText(`Demodogs: ${enemies.length - countAliveEnemies()}/${enemies.length}`, 308, 42)

    // Badge da cidade no topo direito
    UI.pill(ctx, 975, 16, 225, 48, { r: 24, bg: 'rgba(107, 15, 26, 0.88)', border: CFG.C.gold })
    ctx.font = `700 16px ${CFG.FONT_DISPLAY}`
    ctx.fillStyle = CFG.C.goldBright
    ctx.textAlign = 'center'
    ctx.fillText(Copy.recife.city, 1087, 41)

    // Botão de pausa
    UI.button(ctx, HUD_PAUSE, { primary: false, size: 16 })

    if (boss.active && boss.hp && p.x > 84) {
      UI.pill(ctx, 494, 16, 300, 50, {r:25, bg:'#40162e', border:CFG.C.gold})
      ctx.fillStyle = CFG.C.goldBright
      ctx.font = `700 19px ${CFG.FONT_DISPLAY}`
      ctx.fillText('Rei da Maré   ' + '◆ '.repeat(boss.hp) + '◇ '.repeat(3-boss.hp), 644, 42)
    }

    // Banner de citação ao coletar Relíquia
    if (relicBanner) {
      const a = Math.min(1, relicBanner.t / 0.4)
      ctx.save()
      ctx.globalAlpha = a
      UI.pill(ctx, 320, 588, 640, 104, { r: 22, bg: 'rgba(35, 12, 19, 0.92)', border: CFG.C.gold })
      ctx.textAlign = 'center'
      ctx.font = `700 20px ${CFG.FONT_DISPLAY}`
      ctx.fillStyle = CFG.C.gold
      ctx.fillText(`★ ${relicBanner.name}`, 640, 620)
      ctx.font = `italic 600 16px ${CFG.FONT_TEXT}`
      ctx.fillStyle = '#fff5e4'
      UI.drawWrapped(ctx, relicBanner.quote, 640, 654, 580, 22)
      ctx.restore()
    }

    // Menu de pausa
    if (paused) {
      ctx.fillStyle = 'rgba(18, 6, 10, 0.65)'
      ctx.fillRect(0, 0, CFG.W, CFG.H)
      UI.pill(ctx, 430, 220, 420, 315, { r: 28 })
      ctx.font = `700 32px ${CFG.FONT_DISPLAY}`
      ctx.fillStyle = CFG.C.crimsonDeep
      ctx.textAlign = 'center'
      ctx.fillText(Copy.recife.pause.title, 640, 272)
      PAUSE_BTNS.sound.label = Copy.recife.pause.sound(!Sound.muted)
      UI.button(ctx, PAUSE_BTNS.resume)
      UI.button(ctx, PAUSE_BTNS.sound, { primary: false })
      UI.button(ctx, PAUSE_BTNS.menu, { primary: false })
    }

    // Tela de Game Over acolhedora
    if (gameOver) {
      ctx.fillStyle = 'rgba(18, 6, 10, 0.72)'
      ctx.fillRect(0, 0, CFG.W, CFG.H)
      UI.pill(ctx, 360, 225, 560, 285, { r: 28 })
      ctx.textAlign = 'center'
      ctx.font = `700 32px ${CFG.FONT_DISPLAY}`
      ctx.fillStyle = CFG.C.crimson
      ctx.fillText(Copy.recife.gameOver.title, 640, 290)
      ctx.font = `600 18px ${CFG.FONT_TEXT}`
      ctx.fillStyle = CFG.C.ink
      UI.drawWrapped(ctx, Copy.recife.gameOver.sub, 640, 342, 480, 26)
      UI.button(ctx, OVER_BTN)
    }
  }

  function click(x, y) {
    const pt = { x, y }
    if (gameOver) {
      if (UI.inBox(pt, OVER_BTN)) {
        Sound.sfx('click')
        gameOver = false
        p.lives = 3
        resetPlayer(true)
        Input.setTouchLayout(TOUCH)
      }
      return
    }
    if (paused) {
      if (UI.inBox(pt, PAUSE_BTNS.resume)) { Sound.sfx('click'); paused = false; Input.setTouchLayout(TOUCH) }
      else if (UI.inBox(pt, PAUSE_BTNS.sound)) { Sound.toggleMute(); Sound.sfx('click') }
      else if (UI.inBox(pt, PAUSE_BTNS.menu)) { Sound.sfx('click'); Scenes.go('title') }
      return
    }
    if (UI.inBox(pt, HUD_PAUSE)) {
      Sound.sfx('click')
      paused = true
      Input.setTouchLayout(null)
    }
  }

  return { enter, exit, update, render, ui, click }
})())
