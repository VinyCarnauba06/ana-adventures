// src/scenes/brasilia.js — Capítulo 3: Brasília 3D (Saindo do CMB 01 da Turma → Monumentos → Palco de Medicina)

Scenes.register('brasilia', (() => {
  let scene, camera, harry, particles, motes, medicineStage
  let symbols = [], npcs = [], colliders = []
  let time = 0
  let introOpen = true
  let dialog = null // { name, line }
  let promptText = ''
  let px = 0, pz = -16.5, pRot = 0 // começa saindo do portão do CMB (norte), indo em direção à cidade (+Z)
  let sunL = null

  const MOVE_SPEED = 6.6
  const gestures = ['Pular', 'Girar', 'Latir']
  const viewButton = { x: 1080, y: 272, w: 164, h: 44, label: 'Visão alta' }
  let stamina = 1, tired = false, closeView = true, people, cameraZoom = 0
  function nearbySymbol() {
    return symbols.find(s => !Store.data.brasilia.symbols[s.idx] && Math.hypot(px-s.x, pz-s.z) < 2.15)
  }
  const BOUNDS = 24.5

  const TOUCH = [
    { x: 96,   y: 520, w: 72, h: 72, act: 'up',     label: '▲' },
    { x: 96,   y: 604, w: 72, h: 72, act: 'down',   label: '▼' },
    { x: 18,   y: 562, w: 72, h: 72, act: 'left',   label: '◀' },
    { x: 174,  y: 562, w: 72, h: 72, act: 'right',  label: '▶' },
    { x: 999, y: 586, w: 116, h: 98, act: 'sprint', label: 'Correr' },
    { x: 1138, y: 572, w: 114, h: 114, act: 'action', label: 'Falar' }
  ]

  const BTN_INTRO = { x: 500, y: 458, w: 280, h: 54, label: Copy.brasilia.introButton }
  const BTN_MENU  = { x: 1188, y: 16, w: 74, h: 46, label: 'Menu' }

  const STAGE = { x: 0, z: 2.0 }
  let flagsAnim = [], balloonSets = []

  function buildWorld() {
    flagsAnim = []; balloonSets = []
    scene = new THREE.Scene()
    scene.background = Tex.sky([
      [0, '#2a63b0'],
      [0.4, '#6fb0dc'],
      [0.74, '#f6c27e'],
      [1, '#ffe7b0']
    ])
    scene.fog = new THREE.Fog('#f0d5a6', 42, 105)

    camera = new THREE.PerspectiveCamera(42, CFG.W / CFG.H, 0.2, 180)
    camera.position.set(px, 9.2, pz + 11.5)
    camera.lookAt(px, 0.7, pz - 1.2)

    scene.add(new THREE.HemisphereLight(0xfff3da, 0x6a9a5c, 1.05))
    sunL = new THREE.DirectionalLight(0xffe3b0, 1.5)
    sunL.castShadow = true
    sunL.shadow.mapSize.set(1536, 1536)
    sunL.shadow.camera.left = -36; sunL.shadow.camera.right = 36
    sunL.shadow.camera.top = 36; sunL.shadow.camera.bottom = -36
    sunL.shadow.camera.far = 120
    sunL.shadow.bias = -0.0005
    sunL.position.set(26, 38, 20)
    scene.add(sunL, sunL.target)

    // Sol grande no horizonte
    const sunSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: Tex.glow('#fff0b8'), transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }))
    sunSpr.scale.set(46, 46, 1); sunSpr.position.set(30, 22, -100)
    scene.add(sunSpr)

    // Gramado + lago ao fundo
    const gTex = Tex.grass()
    gTex.repeat.set(14, 14)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(130, 130),
      new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.95, color: 0xd6f0c8 })
    )
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.add(ground)

    // Eixo Monumental: pistas de mármore + espelho d'água
    const mPath = new THREE.MeshStandardMaterial({ color: 0xf0ead9, roughness: 0.75 })
    const pathNS = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 56), mPath)
    pathNS.position.set(0, 0.04, -1)
    pathNS.receiveShadow = true
    const pathEW = new THREE.Mesh(new THREE.BoxGeometry(46, 0.08, 4.6), mPath)
    pathEW.position.set(0, 0.04, STAGE.z)
    pathEW.receiveShadow = true
    scene.add(pathNS, pathEW)
    const mBord = new THREE.MeshStandardMaterial({ color: 0xcdbf9f, roughness: 0.8 })
    for (const sx of [-2.4, 2.4]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 56), mBord)
      b.position.set(sx, 0.07, -1)
      scene.add(b)
    }

    colliders = []

    // 1) Norte (Z=-24): Colégio Militar de Brasília, de frente para a cidade
    const cmb = Models.cmbGate()
    cmb.position.set(0, 0, -24.5)
    scene.add(cmb)
    colliders.push({ x: 0, z: -24, r: 4.4 })
    colliders.push({ x: -3.6, z: -23.5, r: 0.9 })
    colliders.push({ x: 3.6, z: -23.5, r: 0.9 })

    // Faixa de parabéns da turma e balões na saída do colégio
    const faixa = Models.faixaTurma()
    faixa.position.set(0, 0, -19.5)
    scene.add(faixa)
    for (const [bx, bz] of [[-5.6, -19.8], [5.6, -19.8], [-8.2, -16.5], [8.2, -16.5]]) {
      const bl = Models.baloes()
      bl.position.set(bx, 0, bz)
      scene.add(bl)
      balloonSets.push(bl)
    }

    // 2) Centro: Palco de Medicina (objetivo final!)
    medicineStage = Models.medicineStage()
    medicineStage.position.set(STAGE.x, 0, STAGE.z)
    scene.add(medicineStage)
    colliders.push({ x: STAGE.x, z: STAGE.z, r: 3.4 })

    // 3) Oeste: Catedral de Brasília
    const cat = Models.catedralBrasilia()
    cat.position.set(-17.5, 0, STAGE.z)
    scene.add(cat)
    colliders.push({ x: -17.5, z: STAGE.z, r: 4.6 })

    // 4) Sul: Congresso Nacional
    const cong = Models.congressoNacional()
    cong.position.set(0, 0, 20.5)
    scene.add(cong)
    colliders.push({ x: 0, z: 20.5, r: 4.8 })

    // 5) Leste: Ponte JK sobre o Lago Paranoá
    const lake = new THREE.Mesh(
      new THREE.PlaneGeometry(40, 130),
      new THREE.MeshStandardMaterial({ color: 0x2aa6cb, roughness: 0.2, metalness: 0.25, emissive: 0x0b4a63, emissiveIntensity: 0.45 })
    )
    lake.rotation.x = -Math.PI / 2
    lake.position.set(46, 0.02, 0)
    scene.add(lake)
    const jk = Models.ponteJK()
    jk.position.set(26, 0, STAGE.z)
    jk.rotation.y = Math.PI / 2
    jk.scale.setScalar(1.15)
    scene.add(jk)
    colliders.push({ x: 25, z: STAGE.z, r: 3.6 })

    // Ministérios enfileirados ao fundo (Esplanada)
    for (let i = 0; i < 4; i++) {
      for (const sx of [-1, 1]) {
        const m = Models.ministerio(7)
        m.position.set(sx * 16.5, 0, 11 + i * 9)
        m.rotation.y = Math.PI / 2
        scene.add(m)
        for (const oz of [-2.4, 0, 2.4]) colliders.push({ x: sx * 16.5, z: 11 + i * 9 + oz, r: 2.0 })
      }
    }

    // Ipês amarelos e rosas (símbolo de Brasília!) + postes e bancos
    const treeCoords = [[-11, -13], [11, -13], [-12, 14], [12, 14], [-9, -5], [9, -5], [-19, -12], [19, -12], [-7, 9], [7, 9], [-23, 6], [-23, -8]]
    treeCoords.forEach(([tx, tz], i) => {
      const tr = Models.ipe(i % 2 ? 0xf08fb8 : 0xf7c948, i % 2 ? 0x6b1e3d : 0x6b4d08, i + 2)
      tr.position.set(tx, 0, tz)
      scene.add(tr)
      colliders.push({ x: tx, z: tz, r: 1.1 })
    })
    people = City.crowd(scene, 18, (rig,i,t) => {
      const sign = i%2 ? -1 : 1
      const z = (i*7 + t*1.35) % 32 - 16
      rig.position.set(sign*(4.6 + i%3*.59), 0, z*sign)
      rig.rotation.y = sign > 0 ? 0 : Math.PI
    })
    const petalGeo = new THREE.PlaneGeometry(.115, .07)
    const rnd = Util.rng(112)
    for (const parity of [0,1]) {
      const flowers = new THREE.InstancedMesh(petalGeo, new THREE.MeshBasicMaterial({color: parity ? 0xff97bb : 0xffd54c, side:THREE.DoubleSide}), 420)
      const pose = new THREE.Object3D()
      flowers.frustumCulled = false
      for (let i=0; i<420; i++) {
        const [x,z] = treeCoords[2*(i%6)+parity]
        const angle = rnd()*Math.PI*2, radius = .6 + rnd()*3.2
        pose.position.set(x+Math.cos(angle)*radius, .035, z+Math.sin(angle)*radius)
        pose.rotation.set(-Math.PI/2,0,angle)
        pose.updateMatrix()
        flowers.setMatrixAt(i,pose.matrix)
      }
      scene.add(flowers)
    }
    for (const lz of [-14, -8, 8, 14]) {
      for (const lx of [-3.2, 3.2]) {
        const lp = Models.lamppost()
        lp.scale.setScalar(0.9)
        lp.position.set(lx, 0, lz)
        scene.add(lp)
        colliders.push({ x: lx, z: lz, r: 0.35 })
      }
    }
    // Bandeiras do Brasil/DF ao longo do Eixo
    for (const fz of [-12, 10]) {
      for (const fx of [-4.4, 4.4]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.2, 6), new THREE.MeshStandardMaterial({ color: 0xdfe3e8, metalness: 0.6, roughness: 0.3 }))
        pole.position.set(fx, 2.1, fz)
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.0), new THREE.MeshBasicMaterial({ map: Tex.sign('', '', { bg: fx < 0 ? '#1f9c4f' : '#f2c14e', border: fx < 0 ? '#f2c14e' : '#1f4fa8' }), side: THREE.DoubleSide }))
        flag.position.set(fx + 0.8, 3.7, fz)
        scene.add(pole, flag)
        flagsAnim.push(flag)
      }
    }

    // 3 Símbolos da Nova Fase
    const symCoords = [
      [6.5, -13.0],  // Medalha 01 do CMB (perto do colégio)
      [-9.5, 4.5],   // Varinha da Grifinória (perto da Catedral)
      [9.5, 6.0]    // Estetoscópio Dourado (perto do Congresso)
    ]
    symbols = symCoords.map(([sx, sz], i) => {
      const mesh = Models.brasiliaSymbol(i)
      mesh.scale.setScalar(1.25)
      mesh.position.set(sx, 1.25, sz)
      mesh.visible = !Store.data.brasilia.symbols[i]
      scene.add(mesh)
      return { x: sx, z: sz, idx: i, mesh }
    })

    // 4 NPCs
    const npcCoords = [
      { x: -6.5, z: -15.5, rot: 0.6 },  // Hermione, na saída do CMB
      { x: -12.5, z: -2.5, rot: 1.2 },  // Dumbledore, perto da Catedral
      { x: 14.5, z: -1.0, rot: -1.1 },  // Eleven, perto do lago
      { x: 6.8, z: 14.5, rot: -2.4 }    // Dustin, perto do Congresso
    ]
    npcs = Copy.brasilia.npcs.map((info, i) => {
      const sp = npcCoords[i]
      const mesh = NPCs.create(info.id)
      mesh.scale.setScalar(1.15)
      mesh.position.set(sp.x, 0, sp.z)
      mesh.rotation.y = sp.rot
      mesh.userData.marker.visible = !Store.data.brasilia.npcs[i]
      scene.add(mesh)
      return { ...info, idx: i, x: sp.x, z: sp.z, mesh }
    })

    // Harry com capelo de formatura + estetoscópio
    harry = HarryModel.create('brasilia')
    harry.root.scale.setScalar(1.3)
    scene.add(harry.root)

    particles = new ParticleSystem(scene, 800)
    motes = new AmbientMotes(scene, { count: 90, box: [42, 12, 42], size: 0.05, color: '#fff0b0', opacity: 0.55, drift: 0.35 })
  }

  function enter(params = {}) {
    time = 0
    dialog = null
    promptText = ''
    px = 0
    pz = -16.5
    pRot = 0
    stamina = 1
    tired = false
    cameraZoom = 0
    closeView = true
    Store.data.brasilia.started = true
    Store.save()
    introOpen = !params.skipIntro && !Store.data.brasilia.finished
    buildWorld()
    Input.setTouchLayout(introOpen ? null : TOUCH)
    Sound.music('brasilia')
    UI.clearToasts()
  }

  function exit() {
    Input.setTouchLayout(null)
  }

  function symCount() { return Store.data.brasilia.symbols.filter(Boolean).length }
  function npcCount() { return Store.data.brasilia.npcs.filter(Boolean).length }
  function allReady() { return symCount() === 3 && npcCount() === 4 }

  function triggerInteraction() {
    if (dialog) {
      dialog = null
      Sound.sfx('click')
      return
    }
    // Verifica NPC próximo
    for (const n of npcs) {
      if (Math.hypot(px - n.x, pz - n.z) < 2.9) {
        dialog = { name: n.name, line: n.line, index: n.idx }
        Sound.sfx('talk')
        if (!Store.data.brasilia.npcs[n.idx]) {
          Store.data.brasilia.npcs[n.idx] = true
          Store.save()
          n.mesh.userData.marker.visible = false
          particles.burst({ x: n.x, y: 1.8, z: n.z, count: 22, type: 'star', colors: ['#f2c14e', '#a61c2b', '#ffffff'] })
          if (npcCount() === 4) UI.toast(Copy.brasilia.alliesDone, CFG.C.emerald, 2.8)
          if (allReady()) UI.toast(Copy.brasilia.stageReady, CFG.C.goldDeep, 4.0)
        }
        return
      }
    }
    // Verifica Palco de Medicina
    if (Math.hypot(px - STAGE.x, pz - STAGE.z) < 5.6) {
      if (allReady() || QS.get('fast') === '1') {
        Store.data.brasilia.finished = true
        Store.save()
        Sound.sfx('win')
        particles.burst({ x: 0, y: 2.5, z: -2.5, count: 60, type: 'confetti', colors: ['#f2c14e', '#005da8', '#008a4e', '#a61c2b', '#ffffff'] })
        Scenes.go('interlude', { key: 'toFinale' })
      } else {
        const miss = (symCount() < 3 ? 1 : 0) + (npcCount() < 4 ? 1 : 0)
        UI.toast(Copy.brasilia.stageLocked(miss), CFG.C.crimsonDeep, 2.6)
      }
    }
  }

  function update(dt) {
    time += dt
    if (Input.hit('mute')) Sound.toggleMute()

    if (introOpen) {
      if (Input.hit('action')) {
        introOpen = false
        Sound.sfx('click')
        Input.setTouchLayout(TOUCH)
      }
      updateCameraAndVisuals(dt, 0)
      return
    }

    if (Input.rawHit('KeyC') && !dialog) closeView = !closeView
    const near = nearbySymbol()
    const interact = Input.hit('action')
    const wasTalking = !!dialog
    if (interact && (dialog || !near)) triggerInteraction()
    let gesture = -1
    if (!dialog && !wasTalking) {
      gesture = near && interact ? near.idx : ['e1','e2','e3'].findIndex(key => Input.hit(key))
      if (gesture === 0) harry.triggerEmote('hop')
      if (gesture === 1) harry.triggerEmote('spin')
      if (gesture === 2) {
        Sound.sfx('bark')
        harry.celebrate()
        particles.burst({ x: px, y: 1.2, z: pz, count: 22, type: 'star', colors: ['#f2c14e', '#ffe28a'] })
      }
    }
    const run = Input.held('sprint') && !tired && !dialog && (Input.axisX() || Input.axisY())
    stamina = Util.clamp(stamina + dt * (run ? -.28 : .22), 0, 1)
    if (!stamina) tired = true
    if (stamina > .35) tired = false
    const travel = MOVE_SPEED * (run ? 1.72 : 1)

    // Movimento em 3D (X/Z)
    let speed = 0
    if (!dialog) {
      let ix = Input.axisX()
      let iz = Input.axisY()
      const len = Math.hypot(ix, iz)
      if (len > 0.01) {
        ix /= len; iz /= len
        const nx = Util.clamp(px + ix * travel * dt, -BOUNDS, 19.5)
        const nz = Util.clamp(pz + iz * travel * dt, -BOUNDS, BOUNDS)
        const canWalk = (x,z) => colliders.every(c => Math.hypot(x-c.x,z-c.z) >= c.r)
        const oldX = px, oldZ = pz
        if (canWalk(nx,pz)) px = nx
        if (canWalk(px,nz)) pz = nz
        speed = Math.hypot(px-oldX,pz-oldZ) / Math.max(.001,dt)
        const targetRot = Math.atan2(ix, iz)
        let diff = targetRot - pRot
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        pRot += diff * Math.min(1, dt * 12)
      }
    }

    for (const s of symbols) {
      if (Store.data.brasilia.symbols[s.idx]) continue
      s.mesh.rotation.y += dt * 2.2
      s.mesh.position.y = 1.2 + Math.sin(time * 3 + s.idx) * 0.2
      if (near === s && gesture === s.idx) {
        Store.data.brasilia.symbols[s.idx] = true
        Store.save()
        s.mesh.visible = false
        Sound.sfx('collect')
        harry.celebrate()
        const info = Copy.brasilia.symbols[s.idx]
        UI.toast(`★ ${info.name}: ${info.desc}`, CFG.C.crimson, 3.4)
        particles.burst({ x: s.x, y: 1.3, z: s.z, count: 30, type: 'star', colors: ['#f2c14e', '#008a4e', '#ffffff'] })
        if (symCount() === 3) UI.toast(Copy.brasilia.symbolsDone, CFG.C.emerald, 3.0)
        if (allReady()) UI.toast(Copy.brasilia.stageReady, CFG.C.goldDeep, 4.0)
      }
    }

    // Prompt contextual de interação
    const task = nearbySymbol()
    TOUCH[TOUCH.length-1].label = dialog ? 'OK' : task ? gestures[task.idx] : 'Ação'
    promptText = ''
    if (task && !dialog) {
      promptText = gestures[task.idx] + ' para pegar ' + Copy.brasilia.symbols[task.idx].name + (Input.touchMode ? '' : ' · ' + (task.idx + 1))
    } else if (!dialog) {
      for (const n of npcs) {
        if (Math.hypot(px - n.x, pz - n.z) < 2.9) {
          promptText = `Espaço · Falar com ${n.name}`
          break
        }
      }
      if (!promptText && Math.hypot(px - STAGE.x, pz - STAGE.z) < 5.6) {
        promptText = allReady() ? 'Espaço · Iluminar Palco de Medicina!' : 'Palco de Medicina · Complete as missões primeiro'
      }
    }

    updateCameraAndVisuals(dt, speed)
  }

  function updateCameraAndVisuals(dt, speed) {
    people(time)
    // Anima NPCs
    for (const n of npcs) {
      n.mesh.userData.marker.rotation.y += dt * 2.6
      n.mesh.userData.marker.position.y = 2.35 + Math.sin(time * 3.5 + n.idx) * 0.14
      n.mesh.userData.head.rotation.x = dialog?.index === n.idx ? .12 * Math.sin(time * 6) : 0
      n.mesh.userData.head.rotation.y = Math.sin(time * 1.4 + n.idx) * 0.18
    }

    // Anima Palco de Medicina
    const ready = allReady()
    const ud = medicineStage.userData
    ud.emblem.rotation.y += dt * (ready ? 2.4 : 0.6)
    ud.light.intensity = Util.damp(ud.light.intensity, ready ? 2.8 + Math.sin(time * 4) * 0.6 : 0.2, 4, dt)
    ud.mEmblem.color.setHex(ready ? 0xffe28a : 0x768599)
    ud.mEmblem.emissive.setHex(ready ? 0xd4961a : 0x000000)
    ud.mEmblem.emissiveIntensity = ready ? 0.85 : 0

    // Harry
    harry.root.position.set(px, 0, pz)
    harry.root.rotation.y = pRot
    harry.update(dt, { speed, grounded: true })

    const obstruction = pz < -15 || colliders.some(c => c.z > pz && c.z < pz + 8 && Math.abs(c.x-px) < c.r + .6)
    cameraZoom = Util.damp(cameraZoom, closeView && !obstruction ? 1 : 0, 5, dt)
    const camX = Util.damp(camera.position.x, px, 9, dt)
    const camZ = Util.damp(camera.position.z, pz + 11.5 - cameraZoom*4, 9, dt)
    camera.position.set(camX, 9.2-cameraZoom*5.15, camZ)
    camera.lookAt(px, .7 + cameraZoom*.34, pz - 1.2)
    sunL.position.set(px + 26, 38, pz + 20)
    sunL.target.position.set(px, 0, pz)

    particles.setScale(Gfx.pxPerUnit(camera))
    particles.update(dt)
    motes.update(dt, new THREE.Vector3(px, 4, pz), Gfx.pxPerUnit(camera))
  }

  function render() {
    Gfx.render(scene, camera, {
      bloom: { strength: allReady() ? 0.3 : 0.16, radius: 0.42, threshold: 0.88 },
      grade: { vignette: 0.38, sat: 1.07, exposure: 1.02 }
    })
  }

  function drawMap(ctx, progress, target) {
    ctx.save()
    ctx.translate(1162, 172)
    UI.pill(ctx, -88, -88, 176, 176, { r: 24, bg: 'rgba(19,32,51,.87)', border: CFG.C.gold })
    ctx.fillStyle = '#ffffff22'
    ctx.fillRect(-7, -77, 14, 154)
    ctx.fillRect(-77, -1, 154, 14)
    function mark(obj, color, radius, sides) {
      ctx.save()
      ctx.translate(obj.x * 3, obj.z * 3)
      if (obj === target) {
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc(0, 0, 10 + Math.sin(time * 4), 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.fillStyle = color
      ctx.beginPath()
      for (let i = 0; i < sides; i++) {
        const angle = i * Math.PI * 2 / sides
        ctx.lineTo(radius * Math.sin(angle), -radius * Math.cos(angle))
      }
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    mark(STAGE, allReady() ? '#a8ffcf' : '#a29ba5', 7, 6)
    for (const s of symbols) if (!progress.symbols[s.idx]) mark(s, CFG.C.gold, 6, 4)
    for (const n of npcs) if (!progress.npcs[n.idx]) mark(n, '#63e5ff', 4.5, 16)
    ctx.translate(px * 3, pz * 3)
    ctx.rotate(-pRot)
    ctx.fillStyle = '#fff'
    ctx.strokeStyle = '#321a2a'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(0, 9)
    ctx.lineTo(-6, -6)
    ctx.lineTo(0, -3)
    ctx.lineTo(6, -6)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  function ui(ctx) {
    // HUD superior esquerdo: missões
    UI.pill(ctx, 20, 16, 400, 52, { r: 26 })
    ctx.font = `700 16px ${CFG.FONT_DISPLAY}`
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = symCount() === 3 ? CFG.C.emerald : CFG.C.crimsonDeep
    ctx.fillText(`★ ${Copy.brasilia.missions.symbols}: ${symCount()}/3`, 44, 42)
    ctx.fillStyle = npcCount() === 4 ? CFG.C.emerald : CFG.C.crimsonDeep
    ctx.fillText(`💬 ${Copy.brasilia.missions.allies}: ${npcCount()}/4`, 225, 42)

    // Badge Brasília + botão Menu
    UI.pill(ctx, 908, 16, 268, 48, { r: 24, bg: 'rgba(0, 93, 168, 0.9)', border: CFG.C.gold })
    ctx.font = `700 15px ${CFG.FONT_DISPLAY}`
    ctx.fillStyle = CFG.C.goldBright
    ctx.textAlign = 'center'
    ctx.fillText(Copy.brasilia.city, 1042, 41)
    if (!introOpen && !dialog) {
      const progress = Store.data.brasilia
      const remaining = symbols.filter(s => !progress.symbols[s.idx]).concat(npcs.filter(n => !progress.npcs[n.idx]))
      const distance = obj => Math.hypot(obj.x - px, obj.z - pz)
      const target = remaining.sort((a, b) => distance(a) - distance(b))[0] || STAGE
      drawMap(ctx, progress, target)
      viewButton.label = closeView ? 'Visão alta' : 'Visão próxima'
      UI.button(ctx, viewButton, {primary:false,size:16})
      if (stamina < 1) {
        UI.pill(ctx, 536, 564, 208, 20, { r:10, bg:'#231624' })
        ctx.fillStyle = tired ? '#ff897a' : '#83eec6'
        UI.rrect(ctx, 540, 568, Math.max(4, 200*stamina), 12, 6)
        ctx.fill()
      }
      const angle = Math.atan2(target.z - pz, target.x - px)
      const arrow = '→↘↓↙←↖↑↗'[(Math.round(angle * 4 / Math.PI) + 8) % 8]
      UI.pill(ctx, 465, 16, 310, 50, { r: 25 })
      ctx.fillStyle = CFG.C.crimsonDeep
      ctx.textAlign = 'center'
      ctx.font = `700 19px ${CFG.FONT_DISPLAY}`
      ctx.fillText(arrow + '  ' + (target === STAGE ? 'Palco' : target.name || 'Símbolo'), 620, 42)
    }
    UI.button(ctx, BTN_MENU, { primary: false, size: 15 })

    // Prompt de interação flutuante
    if (promptText && !introOpen && !dialog) {
      UI.pill(ctx, 390, 618, 500, 44, { r: 22, bg: 'rgba(35, 12, 19, 0.88)', border: CFG.C.gold })
      ctx.font = `700 16px ${CFG.FONT_DISPLAY}`
      ctx.fillStyle = CFG.C.goldBright
      ctx.textAlign = 'center'
      ctx.fillText(promptText, 640, 641, 470)
    } else if (!Input.touchMode && !introOpen && !dialog) {
      ctx.save()
      ctx.font = `600 14px ${CFG.FONT_TEXT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = 'rgba(18, 6, 10, 0.85)'
      ctx.shadowBlur = 6
      ctx.fillStyle = '#fff7ea'
      ctx.fillText(Copy.brasilia.help, CFG.W / 2, 694)
      ctx.restore()
    }

    // Caixa de diálogo com NPC
    if (dialog) {
      UI.pill(ctx, 210, 520, 860, 168, { r: 24, bg: 'rgba(255, 249, 240, 0.96)', border: CFG.C.gold })
      ctx.textAlign = 'left'
      ctx.font = `700 22px ${CFG.FONT_DISPLAY}`
      ctx.fillStyle = CFG.C.crimson
      ctx.fillText(dialog.name, 248, 558)
      ctx.font = `600 18px ${CFG.FONT_TEXT}`
      ctx.fillStyle = CFG.C.ink
      ctx.textAlign = 'center'
      UI.drawWrapped(ctx, dialog.line, 640, 600, 780, 26)
      ctx.font = `700 13px ${CFG.FONT_TEXT}`
      ctx.fillStyle = 'rgba(107, 15, 26, 0.7)'
      ctx.fillText('Clique ou aperte Espaço para continuar', 640, 668)
    }

    // Modal de introdução ao chegar em Brasília
    if (introOpen) {
      ctx.fillStyle = 'rgba(18, 6, 12, 0.62)'
      ctx.fillRect(0, 0, CFG.W, CFG.H)
      UI.pill(ctx, 300, 200, 680, 330, { r: 28 })
      ctx.textAlign = 'center'
      ctx.font = `700 16px ${CFG.FONT_TEXT}`
      ctx.fillStyle = CFG.C.stageBlue
      ctx.fillText('COLÉGIO MILITAR DE BRASÍLIA · 01 DA TURMA', 640, 248)
      ctx.font = `700 32px ${CFG.FONT_DISPLAY}`
      ctx.fillStyle = CFG.C.crimson
      ctx.fillText(`${Copy.brasilia.introName} chegou em Brasília!`, 640, 294)
      ctx.font = `600 19px ${CFG.FONT_TEXT}`
      ctx.fillStyle = CFG.C.ink
      UI.drawWrapped(ctx, Copy.brasilia.intro, 640, 348, 600, 28)
      UI.button(ctx, BTN_INTRO)
    }
  }

  function click(x, y) {
    const pt = { x, y }
    if (introOpen) {
      if (UI.inBox(pt, BTN_INTRO)) {
        introOpen = false
        Sound.sfx('click')
        Input.setTouchLayout(TOUCH)
      }
      return
    }
    if (dialog) {
      dialog = null
      Sound.sfx('click')
      return
    }
    if (UI.inBox(pt, viewButton)) {
      closeView = !closeView
      return
    }
    if (UI.inBox(pt, BTN_MENU)) {
      Sound.sfx('click')
      Scenes.go('title')
      return
    }
  }

  return { enter, exit, update, render, ui, click, canPause: () => !introOpen }
})())
