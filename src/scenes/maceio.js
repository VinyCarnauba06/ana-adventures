// src/scenes/maceio.js — Capítulo 2: Orla de Maceió de Bike + Travessia pelo Mundo Invertido!

Scenes.register('maceio', (() => {
  let scene, camera, harry, particles, motes, coast
  let sunLight, hemiLight, walkers
  let props = [], items = [], obstacles = [], portals = []
  let state = 'play' // 'play' | 'win' | 'fail'
  let time = 0, dist = 0, score = 0, upsideBlend = 0, upsideAnnounced = false, sunBackAnnounced = false
  let ramps = [], pace = 10, playerX = 0, playerY = 0, playerVy = 0, invuln = 0, shake = 0

  const LANE_X = [-2.35, 0, 2.35]
  const GOAL = 15
  let lostPoint = false
  let lateral = 0, jumpBuffer = 0, cameraX = 0
  const SPEED = 15.5
  const RUN_DIST = 660
  const UPSIDE_START = 220
  const UPSIDE_END = 435

  const TOUCH = [
    { x: 26,   y: 586, w: 100, h: 100, act: 'left',  label: '◀' },
    { x: 142,  y: 586, w: 100, h: 100, act: 'right', label: '▶' },
    { x: 905, y: 590, w: 96, h: 96, act: 'brake', label: 'Frear' },
    { x: 1018, y: 590, w: 96, h: 96, act: 'pedal', label: 'Pedal' },
    { x: 1138, y: 576, w: 114, h: 114, act: 'jump',  label: 'Pular' }
  ]

  const BTN_AGAIN = { x: 380, y: 422, w: 240, h: 54, label: Copy.maceio.again }
  const BTN_NEXT  = { x: 660, y: 422, w: 250, h: 54, label: Copy.maceio.next }
  const BTN_RETRY = { x: 490, y: 422, w: 300, h: 54, label: Copy.maceio.again }

  function buildWorld() {
    scene = new THREE.Scene()
    coast = Coast.build(scene)
    walkers = City.crowd(scene, 22, (rig, i, t) => {
      const side = i % 2 ? 1 : -1
      const z = ((dist + i * 17 + t * side * 1.5 + 144) % 132) - 119
      rig.position.set(coast.offset(z) + (side > 0 ? 5.53 : -7.9 - i % 3), 0, z)
      rig.rotation.y = side > 0 ? 0 : Math.PI
    })
    scene.fog = new THREE.Fog('#9fe5f4', 28, 92)

    camera = new THREE.PerspectiveCamera(50, CFG.W / CFG.H, 0.2, 130)
    camera.position.set(0, 4.25, 7.7)
    camera.lookAt(0, 1.05, -9)

    hemiLight = new THREE.HemisphereLight(0xd9f6ff, 0xd9ab6e, 0.72)
    scene.add(hemiLight)
    sunLight = new THREE.DirectionalLight(0xfff4d4, 1.3)
    sunLight.position.set(14, 24, 10)
    sunLight.castShadow = true
    scene.add(sunLight)

    sunLight.shadow.camera.left = sunLight.shadow.camera.bottom = -28
    sunLight.shadow.camera.right = sunLight.shadow.camera.top = 28
    sunLight.shadow.camera.updateProjectionMatrix()
    ramps = [83, 173, 293, 383, 503, 593].map((at, i) => {
      const mesh = new THREE.Group()
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.35, .14, 3.6), new THREE.MeshStandardMaterial({color:0x007b88}))
      base.rotation.x = .18
      base.position.y = .27
      mesh.add(base)
      const gold = new THREE.MeshBasicMaterial({color:0xffdf73})
      for (const z of [-.9,0,.9]) for (const side of [-1,1]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(.89,.05,.14), gold)
        bar.position.set(side*.37,.365-z*.18,z)
        bar.rotation.order = 'XYZ'
        bar.rotation.x = .18
        bar.rotation.y = -side*.51
        mesh.add(bar)
      }
      scene.add(mesh)
      return { mesh, at, x: [0, -2, 2][i%3], used:false }
    })

    // Cenário lateral em loop: coqueiros, quiosques, prédios, guarda-sóis, torres e jangadas
    props = []
    const pr = Util.rng(404)
    const pastel = ['#f4d9c4', '#d8ecf2', '#fbe6a8', '#f1c7c7', '#d9efd2', '#e8dff5']
    for (let i = 0; i < 16; i++) {
      const z = -i * 9
      const pL = Models.palmTree(5.2 + pr() * 0.8)
      pL.position.set(-6.4, 0, z)
      scene.add(pL)
      props.push({ mesh: pL, z, palm: true })

      if (i % 2 === 0) {
        const pR = Models.palmTree(4.6)
        pR.position.set(7.2, 0, z - 4)
        scene.add(pR)
        props.push({ mesh: pR, z: z - 4, palm: true })
      }
      if (i % 2 === 1) {
        const b = Models.predio(pastel[i % pastel.length], 12 + pr() * 12, 5.5 + pr() * 2, i + 2)
        b.position.set(-16 - pr() * 4, 0, z)
        scene.add(b)
        props.push({ mesh: b, z })
      }
      if (i % 4 === 2) {
        const k = Models.quiosque()
        k.position.set(10.6, 0, z)
        k.rotation.y = -Math.PI / 2
        scene.add(k)
        props.push({ mesh: k, z })
      }
      if (i % 5 === 3) {
        const t = Models.salvaVidas()
        t.position.set(11.9, 0, z)
        scene.add(t)
        props.push({ mesh: t, z })
      }
      if (i % 3 === 0) {
        const u = Models.umbrella(Util.pick([0xff6f59, 0xf2c14e, 0x17b8c9, 0xa61c2b, 0xffffff]))
        u.scale.setScalar(1.5)
        u.position.set(8 + pr() * 4, 0, z - 3)
        scene.add(u)
        props.push({ mesh: u, z: z - 3 })
      }
      if (i % 4 === 1) {
        const j = Models.jangada()
        j.position.set(17 + (i % 3) * 4, 0, z)
        j.scale.setScalar(1.4)
        scene.add(j)
        props.push({ mesh: j, z, boat: true, phase: i * 1.7 })
      }
    }

    for (const prop of props) prop.x = prop.mesh.position.x

    // Portais do Mundo Invertido (entrada e saída)
    portals = [
      { distAt: UPSIDE_START, mesh: Models.portalArch(0xe6293d, 0xff4057) },
      { distAt: UPSIDE_END,   mesh: Models.portalArch(0x17b8c9, 0xffe28a) }
    ]
    for (const po of portals) {
      po.mesh.scale.set(2.1, 1.8, 1)
      po.mesh.position.set(0, 0, -200)
      scene.add(po.mesh)
    }

    // Gera pista determinística de itens (Pomos de Ouro + Eggos) e obstáculos
    const warningGeo = new THREE.RingGeometry(.76, .87, 24)
    const warningMat = new THREE.MeshBasicMaterial({ color: 0xffbd46 })
    const rnd = Util.rng(2026)
    items = []
    obstacles = []
    for (let d = 32; d < RUN_DIST - 25; d += 15) {
      const inUpside = d > UPSIDE_START + 10 && d < UPSIDE_END - 10
      const itemLane = Math.round(Math.sin(d * .047))
      const isEggo = inUpside || rnd() > 0.55
      const mesh = isEggo ? Models.eggo() : Models.snitch()
      mesh.position.set(LANE_X[itemLane + 1], 1.15, -200)
      scene.add(mesh)
      items.push({ distAt: d, x: Math.sin(d * .047) * 2.55, y: 1.15, taken: false, mesh, isEggo })

      // Obstáculo em outra pista
      if (d > 48 && Math.abs(d - UPSIDE_START) > 18 && Math.abs(d - UPSIDE_END) > 18) {
        const safeX = Math.sin((d + 5) * .047) * 2.55
        const choices = LANE_X.filter(x => Math.abs(x-safeX) > (inUpside ? 2.05 : 1.55) && !ramps.some(r => Math.abs(r.at-d-5) < 5 && Math.abs(r.x-x) < 2))
        const obstacleX = choices.length ? choices[Math.floor(rnd()*choices.length)] : -Math.sign(safeX)*2.35
        const oMesh = inUpside
          ? Models.demodog()
          : Models.umbrella(Util.pick([0xff6f59, 0xf2c14e, 0x17b8c9, 0xa61c2b]))
        oMesh.position.set(obstacleX, 0, -200)
        const warning = new THREE.Mesh(warningGeo, warningMat)
        warning.rotation.x = -Math.PI / 2
        warning.position.y = .035
        oMesh.add(warning)
        scene.add(oMesh)
        obstacles.push({ distAt: d + 5, x: obstacleX, hit: false, mesh: oMesh, isDemodog: inUpside })
      }
    }

    // Harry de óculos escuros e bicicleta vermelha!
    harry = HarryModel.create('maceio')
    harry.root.rotation.y = Math.PI // apontando reto para -Z (frente da ciclovia)
    harry.root.scale.setScalar(1.0)
    scene.add(harry.root)

    particles = new ParticleSystem(scene, 700)
    motes = new AmbientMotes(scene, { count: 100, box: [24, 12, 32], size: 0.05, color: '#fff5cf', opacity: 0.5 })
  }

  function enter() {
    state = 'play'
    time = 0
    dist = 0
    score = 0
    pace = 10
    lateral = jumpBuffer = cameraX = 0
    playerX = 0
    playerY = 0
    playerVy = 0
    invuln = 0
    shake = 0
    upsideBlend = 0
    upsideAnnounced = false
    sunBackAnnounced = false
    buildWorld()
    Input.setTouchLayout(TOUCH)
    Sound.music('maceio')
    UI.clearToasts()
    UI.toast(Copy.maceio.goal(GOAL), CFG.C.oceanDeep, 3.6)
  }

  function exit() {
    Input.setTouchLayout(null)
  }

  function update(dt) {
    time += dt
    if (Input.hit('mute')) Sound.toggleMute()
    if (state !== 'play') {
      particles.update(dt)
      harry.update(dt, { speed: 0, grounded: true })
      return
    }

    // Avanço na pista
    const mult = QS.get('fast') === '1' ? 2.6 : 1
    const desired = Input.held('brake') ? 8 : Input.held('pedal') ? 22 : SPEED
    pace = Util.damp(pace, desired, desired < pace ? 4.5 : 2.1, dt)
    const speed = pace * mult
    dist += speed * dt
    const dir = Input.axisX() || Number(Input.hit('right')) - Number(Input.hit('left'))
    lateral = Util.damp(lateral, dir * 9.6, dir ? 12 : 18, dt)
    playerX = Util.clamp(playerX + lateral * dt, -3.45, 3.45)
    if (Math.abs(playerX) >= 3.45) lateral = 0
    jumpBuffer = Input.rawHit('Space') || (Input.hit('jump') && !Input.hit('pedal')) ? .14 : Math.max(0, jumpBuffer - dt)
    if (jumpBuffer > 0 && playerY === 0) {
      jumpBuffer = 0
      playerVy = 10.4
      Sound.sfx('jump')
    }
    playerY = Math.max(0, playerY + (playerVy - 14 * dt) * dt)
    playerVy -= 28 * dt
    if (playerY === 0 && playerVy < 0) playerVy = 0
    if (invuln > 0) invuln -= dt
    if (shake > 0) shake = Math.max(0, shake - dt * 1.5)

    // Transição Mundo Invertido!
    const inUpside = dist >= UPSIDE_START && dist <= UPSIDE_END
    if (inUpside && !upsideAnnounced) {
      upsideAnnounced = true
      Sound.sfx('portal')
      Sound.music('upside')
      UI.toast(Copy.maceio.upsideWarning, CFG.C.upsideRed, 3.4)
      particles.burst({ x: playerX, y: 1.5, z: -1, count: 32, type: 'spark', colors: ['#e6293d', '#6d28d9', '#ffffff'] })
    }
    if (dist > UPSIDE_END && !sunBackAnnounced) {
      sunBackAnnounced = true
      Sound.sfx('portal')
      Sound.music('maceio')
      UI.toast(Copy.maceio.backToSun, CFG.C.turquoise, 2.8)
      particles.burst({ x: playerX, y: 1.5, z: -1, count: 32, type: 'star', colors: ['#ffe28a', '#17b8c9', '#ffffff'] })
    }

    upsideBlend = Util.damp(upsideBlend, inUpside ? 1 : 0, 3.5, dt)
    coast.update(dist, time, upsideBlend)
    walkers(time)
    for (const r of ramps) {
      const z = dist - r.at
      r.mesh.visible = z > -90 && z < 9
      r.mesh.position.set(r.x + coast.offset(z), 0, z)
      if (!r.used && z >= -.9 && z < 1.5 && playerY === 0 && Math.abs(playerX - r.x) < 1.1) {
        r.used = true
        playerVy = 12
        playerY = .22
        pace = Math.min(24, pace + 5)
        harry.celebrate()
        particles.burst({x:playerX, y:.3, z:0, type:'star', count:16, colors:['#ffd868','#ffffff']})
      }
    }
    scene.fog.color.set('#9fe5f4').lerp(new THREE.Color('#2a0d1c'), upsideBlend)
    sunLight.color.set('#fff4d4').lerp(new THREE.Color('#e8455a'), upsideBlend)
    hemiLight.intensity = Util.lerp(0.72, 0.42, upsideBlend)
    motes.setColor(upsideBlend > 0.4 ? '#ff8a98' : '#fff5cf', upsideBlend > 0.4 ? 0.85 : 0.4)

    // Cenário lateral em loop
    for (const pr of props) {
      pr.z += speed * dt
      if (pr.z > 14) pr.z -= 144
      pr.mesh.position.z = pr.z
      pr.mesh.position.x = pr.x + coast.offset(pr.z)
      if (pr.palm) pr.mesh.rotation.z = .043 * Math.sin(time * 1.65 + pr.x)
      if (pr.boat) {
        pr.mesh.position.y = .12 * Math.sin(time * 1.6 + pr.phase)
        pr.mesh.rotation.z = .07 * Math.cos(time * 1.6 + pr.phase)
      }
    }

    // Portais
    for (const po of portals) {
      const z = -(po.distAt - dist)
      po.mesh.position.set(coast.offset(z), 0, z)
      po.mesh.visible = z > -110 && z < 15
    }

    // Itens coletáveis
    for (const it of items) {
      if (it.taken) continue
      const z = -(it.distAt - dist)
      it.mesh.visible = z > -105 && z < 10
      it.mesh.position.set(it.x + coast.offset(z), it.y + Math.sin(time * 5 + it.distAt) * 0.18, z)
      it.mesh.rotation.y += dt * 3.2
      if (it.mesh.userData.wings) {
        const w = Math.sin(time * 22) * 0.45
        it.mesh.userData.wings[0].rotation.z = w
        it.mesh.userData.wings[1].rotation.z = -w
      }
      if (Math.abs(z) < 1.25 && Math.abs(playerX - it.x) < 1.22) {
        it.taken = true
        it.mesh.visible = false
        score++
        harry.celebrate()
        Sound.sfx('snitch')
        particles.burst({ x: playerX, y: playerY + 1.2, z: 0, count: 16, type: 'star', colors: ['#ffe28a', '#f2c14e', '#ffffff'] })
      }
    }

    // Obstáculos
    for (const ob of obstacles) {
      const z = -(ob.distAt - dist)
      ob.mesh.visible = !ob.hit && z > -105 && z < 10
      const ox = ob.x + (ob.isDemodog ? .69 * Math.sin(time * 2.3 + ob.distAt) : 0)
      ob.mesh.position.set(ox + coast.offset(z), 0, z)
      if (ob.isDemodog && ob.mesh.visible) ob.mesh.userData.animate(time * 8 + ob.distAt)
      if (!ob.hit && invuln <= 0 && Math.abs(z) < 1.0 && Math.abs(playerX - ox) < 0.95 && playerY < 1.15) {
        ob.hit = true
        ob.mesh.visible = false
        invuln = 1.1
        shake = 0.12
        lostPoint = score > 0
        score = Math.max(0, score - 1)
        Sound.sfx('hurt')
        particles.burst({ x: playerX, y: 0.9, z: 0, count: 16, type: 'spark', colors: ['#ff6f59', '#ffffff'] })
      }
    }

    // Atualiza Harry
    harry.root.position.set(playerX, playerY, 0)
    const steer = Math.tanh(lateral / 9)
    harry.root.rotation.y = Math.PI - steer * .32 - Math.atan2(coast.offset(-3), 3)
    harry.root.rotation.z = steer * .23
    harry.root.rotation.x = Util.damp(harry.root.rotation.x, playerY > 0 ? -playerVy * .013 : 0, 14, dt)
    harry.root.visible = true
    harry.update(dt, { speed: speed * .5, grounded: playerY === 0 })

    cameraX = Util.damp(cameraX, playerX * .46, 6, dt)
    camera.position.x = cameraX + coast.offset(7.7) * .72 + (Math.random() - .5) * shake
    camera.position.y = 4.25 + playerY * .14 + (Math.random() - .5) * shake
    camera.lookAt(cameraX * .55 + coast.offset(-9) * .69, 1.05 + playerY * .09, -9)

    particles.setScale(Gfx.pxPerUnit(camera))
    particles.update(dt)
    motes.update(dt, new THREE.Vector3(0, 4, -8), Gfx.pxPerUnit(camera))

    // Chegada
    if (dist >= RUN_DIST) {
      Input.setTouchLayout(null)
      Store.data.maceioBest = Math.max(Store.data.maceioBest, score)
      if (score >= GOAL || QS.get('fast') === '1') {
        state = 'win'
        Store.data.maceioDone = true
        Store.save()
        Sound.sfx('win')
        particles.burst({ x: playerX, y: 1.8, z: -1, count: 40, type: 'confetti', colors: ['#f2c14e', '#17b8c9', '#a61c2b', '#ffffff'] })
      } else {
        state = 'fail'
        Store.save()
      }
    }
  }

  function render() {
    Gfx.render(scene, camera, {
      bloom: { strength: Util.lerp(0.18, 0.42, upsideBlend), radius: 0.45, threshold: 0.85 },
      grade: {
        vignette: Util.lerp(0.35, 0.72, upsideBlend),
        sat: Util.lerp(1.1, 1.18, upsideBlend),
        tint: [Util.lerp(1, 1.08, upsideBlend), Util.lerp(1, 0.84, upsideBlend), Util.lerp(1, 0.96, upsideBlend)]
      }
    })
  }

  function ui(ctx) {
    const crossing = Math.min(Math.abs(dist - UPSIDE_START), Math.abs(dist - UPSIDE_END))
    if (crossing < 15) {
      const edge = ctx.createRadialGradient(640, 360, 185, 640, 360, 700)
      edge.addColorStop(0, 'rgba(0,0,0,0)')
      edge.addColorStop(1, dist < 320 ? '#b62052' : '#ffe6ac')
      ctx.save()
      ctx.globalAlpha = .82 * (1 - crossing / 15)
      ctx.fillStyle = edge
      ctx.fillRect(0, 0, CFG.W, CFG.H)
      ctx.restore()
    }
    UI.pill(ctx, 20, 16, 460, 52, { r: 26 })
    ctx.font = `700 18px ${CFG.FONT_DISPLAY}`
    ctx.fillStyle = CFG.C.crimsonDeep
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(`★ ${score} / ${GOAL}`, 42, 43)

    ctx.fillText(Math.round(pace * 3.6) + ' km/h', 375, 43)

    // Barra de progresso da orla
    const pct = Util.clamp(dist / RUN_DIST, 0, 1)
    ctx.fillStyle = 'rgba(35, 20, 28, 0.14)'
    UI.rrect(ctx, 150, 34, 200, 16, 8)
    ctx.fill()
    ctx.fillStyle = upsideBlend > 0.4 ? CFG.C.upsideRed : CFG.C.turquoise
    UI.rrect(ctx, 150, 34, Math.max(12, 200 * pct), 16, 8)
    ctx.fill()

    if (invuln > 0) {
      ctx.fillStyle = 'rgba(255,80,50,' + Math.max(0, invuln - .85) + ')'
      ctx.fillRect(0, 0, CFG.W, CFG.H)
      ctx.fillStyle = '#fff7ea'
      ctx.fillText(lostPoint ? '−1' : 'Impacto', 495, 43)
    }

    // Badge cidade
    UI.pill(ctx, 995, 16, 265, 48, {
      r: 24,
      bg: upsideBlend > 0.4 ? 'rgba(130, 16, 32, 0.92)' : 'rgba(10, 94, 120, 0.9)',
      border: CFG.C.gold
    })
    ctx.font = `700 16px ${CFG.FONT_DISPLAY}`
    ctx.fillStyle = CFG.C.goldBright
    ctx.textAlign = 'center'
    ctx.fillText(upsideBlend > 0.4 ? '⚡ Mundo Invertido!' : Copy.maceio.city, 1127, 41)

    // Ajuda discreta no rodapé (desktop)
    if (!Input.touchMode && state === 'play') {
      ctx.save()
      ctx.font = `600 14px ${CFG.FONT_TEXT}`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = 'rgba(18, 6, 10, 0.85)'
      ctx.shadowBlur = 6
      ctx.fillStyle = '#fff7ea'
      ctx.fillText(Copy.maceio.help, CFG.W / 2, 694)
      ctx.restore()
    }

    // Modal de vitória / retry
    if (state === 'win' || state === 'fail') {
      ctx.fillStyle = 'rgba(18, 6, 12, 0.65)'
      ctx.fillRect(0, 0, CFG.W, CFG.H)
      UI.pill(ctx, 330, 220, 620, 290, { r: 28 })
      ctx.textAlign = 'center'
      ctx.font = `700 34px ${CFG.FONT_DISPLAY}`
      ctx.fillStyle = state === 'win' ? CFG.C.emerald : CFG.C.crimson
      ctx.fillText(state === 'win' ? Copy.maceio.winTitle : Copy.maceio.failTitle, 640, 286)
      ctx.font = `600 19px ${CFG.FONT_TEXT}`
      ctx.fillStyle = CFG.C.ink
      const body = state === 'win' ? Copy.maceio.winBody(score) : Copy.maceio.failBody(score, GOAL)
      UI.drawWrapped(ctx, body, 640, 342, 540, 28)

      if (state === 'win') {
        UI.button(ctx, BTN_AGAIN, { primary: false })
        UI.button(ctx, BTN_NEXT)
      } else {
        UI.button(ctx, BTN_RETRY)
      }
    }
  }

  function click(x, y) {
    const pt = { x, y }
    if (state === 'win') {
      if (UI.inBox(pt, BTN_AGAIN)) { Sound.sfx('click'); enter() }
      else if (UI.inBox(pt, BTN_NEXT)) { Sound.sfx('click'); Scenes.go('interlude', { key: 'toBrasilia' }) }
    } else if (state === 'fail') {
      if (UI.inBox(pt, BTN_RETRY)) { Sound.sfx('click'); enter() }
    }
  }

  return { enter, exit, update, render, ui, click, canPause: () => state === 'play' }
})())
