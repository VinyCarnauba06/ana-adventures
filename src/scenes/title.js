// src/scenes/title.js — tela inicial 3D com diorama do Harry (Grifinória) + carta para a Ana

Scenes.register('title', (() => {
  let scene, camera, harry, relics = [], motes, particles
  let time = 0, lastPet = -2

  const BTN_PLAY = { x: 720, y: 472, w: 360, h: 58, label: Copy.title.play }
  const BTN_CONT = { x: 610, y: 472, w: 280, h: 56, label: Copy.title.resume }
  const BTN_REST = { x: 910, y: 472, w: 280, h: 56, label: Copy.title.restart }
  const BTN_MUTE = { x: 1204, y: 18, w: 56, h: 46, label: '🔊' }

  function buildWorld() {
    scene = new THREE.Scene()
    scene.background = Tex.sky([
      [0, '#18070f'],
      [0.45, '#4c1120'],
      [0.82, '#8c2832'],
      [1, '#df9a52']
    ])

    camera = new THREE.PerspectiveCamera(42, CFG.W / CFG.H, 0.2, 80)
    camera.position.set(3.2, 2.6, 7.6)
    camera.lookAt(3.2, 1.0, 0)

    scene.add(new THREE.HemisphereLight(0xfffaff, 0x765965, 1.03))
    const key = new THREE.DirectionalLight(0xfff6ed, 1.28)
    key.position.set(6, 10, 8)
    key.castShadow = true
    scene.add(key)

    const rim = new THREE.PointLight(0xffdda3, 1.35, 16)
    rim.position.set(-4, 3.5, -2)
    scene.add(rim)

    // Pedestal circular Grifinória
    const ped1 = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.6, 0.45, 28),
      new THREE.MeshStandardMaterial({ color: 0x6b0f1a, roughness: 0.55, metalness: 0.2 })
    )
    ped1.position.y = -0.22
    ped1.receiveShadow = true
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.08, 10, 32),
      new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.3, metalness: 0.6 })
    )
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.02
    scene.add(ped1, ring)

    // Harry no centro (com cachecol da Grifinória)
    harry = HarryModel.create('recife')
    harry.root.position.set(0, 0, 0.4)
    harry.root.rotation.y = 0.45
    harry.root.scale.setScalar(1.7)
    scene.add(harry.root)

    // Miniatura dos 3 mundos flutuando ao redor (Relíquia, Pomo de Ouro, Medalha)
    relics = [
      { mesh: Models.magicRelic(0), ang: 0.5, rad: 3.6, y: 2.3 },
      { mesh: Models.snitch(),      ang: 2.6, rad: 3.9, y: 1.9 },
      { mesh: Models.magicRelic(1), ang: 4.5, rad: 3.7, y: 2.5 }
    ]
    for (const r of relics) scene.add(r.mesh)

    particles = new ParticleSystem(scene, 400)
    motes = new AmbientMotes(scene, { count: 220, box: [18, 10, 14], size: 0.14, color: '#ffe28a', opacity: 0.85 })
  }

  function enter() {
    time = 0
    lastPet = -2
    buildWorld()
    Sound.music('title')
    UI.clearToasts()
  }

  function update(dt) {
    time += dt
    if (Input.hit('mute')) Sound.toggleMute()
    if (Input.hit('action')) {
      Sound.sfx('click')
      Scenes.go(Store.hasProgress() ? Store.nextScene() : 'recife')
      return
    }

    harry.root.position.y = Math.sin(time * 2) * 0.04
    harry.root.rotation.y = 0.5 + Math.sin(time * 0.8) * 0.3
    harry.update(dt, { speed: 0, grounded: true })

    for (const r of relics) {
      r.ang += dt * 0.45
      r.mesh.position.set(Math.cos(r.ang) * r.rad, r.y + Math.sin(time * 2.2 + r.ang) * 0.22, Math.sin(r.ang) * r.rad - 1.2)
      r.mesh.rotation.y += dt * 1.6
    }

    particles.setScale(Gfx.pxPerUnit(camera))
    particles.update(dt)
    motes.update(dt, new THREE.Vector3(0, 2, 0), Gfx.pxPerUnit(camera))
  }

  function render() {
    Gfx.render(scene, camera, {
      bloom: { strength: 0.16, radius: 0.4, threshold: 0.9 },
      grade: { vignette: 0.52, sat: 1.08, exposure: 1.0 }
    })
  }

  function ui(ctx) {
    // Título principal
    ctx.save()
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.font = `700 16px ${CFG.FONT_TEXT}`
    ctx.fillStyle = CFG.C.goldBright
    ctx.fillText('★ GRIFINÓRIA · 01 DO CMB · RUMO À MEDICINA ★', 900, 86)

    ctx.shadowBlur = 24
    ctx.shadowColor = 'rgba(242, 193, 78, 0.45)'
    ctx.font = `700 64px ${CFG.FONT_DISPLAY}`
    ctx.fillStyle = '#fff7ea'
    ctx.fillText(Copy.title.name, 900, 146)
    ctx.shadowBlur = 0

    ctx.font = `600 19px ${CFG.FONT_TEXT}`
    ctx.fillStyle = '#ffe5ba'
    ctx.fillText(Copy.title.subtitle, 900, 202)
    ctx.restore()

    // Carta de homenagem central
    UI.pill(ctx, 580, 248, 640, 190, { r: 26, bg: 'rgba(255, 248, 236, 0.92)', border: CFG.C.gold })
    ctx.save()
    ctx.textAlign = 'center'
    ctx.font = `700 18px ${CFG.FONT_DISPLAY}`
    ctx.fillStyle = CFG.C.crimson
    ctx.fillText('Para a Ana, com o Harry de protagonista:', 900, 286)
    ctx.font = `600 18px ${CFG.FONT_TEXT}`
    ctx.fillStyle = CFG.C.ink
    UI.drawWrapped(ctx, Copy.title.letter, 900, 322, 580, 27)
    ctx.restore()

    // Botões principais
    if (Store.hasProgress()) {
      UI.button(ctx, BTN_CONT, { size: 20 })
      UI.button(ctx, BTN_REST, { primary: false, size: 19 })
    } else {
      UI.button(ctx, BTN_PLAY, { size: 22 })
    }

    ctx.save()
    ctx.textAlign = 'center'
    ctx.font = `700 17px ${CFG.FONT_TEXT}`
    ctx.fillStyle = '#fff5da'
    const elapsed = time - lastPet
    if (elapsed < 1.25) {
      ctx.fillStyle = CFG.C.goldBright
      ctx.font = `700 36px ${CFG.FONT_DISPLAY}`
      ctx.globalAlpha = 1 - Util.smoothstep(.7, 1.25, elapsed)
      for (const x of [150, 242, 334]) ctx.fillText('♥', x, 177 - elapsed * 68 + Math.sin(elapsed * 5 + x) * 8)
    } else if (lastPet < 0) {
      ctx.fillText('Toque no Harry para fazer carinho', 250, 572)
    }
    ctx.restore()

    BTN_MUTE.label = Sound.muted ? '🔇' : '🔊'
    UI.button(ctx, BTN_MUTE, { primary: false, size: 18 })

    // Controles no rodapé
    ctx.font = `600 14px ${CFG.FONT_TEXT}`
    ctx.fillStyle = 'rgba(255, 242, 220, 0.8)'
    ctx.textAlign = 'center'
    ctx.fillText(Copy.title.controls, CFG.W / 2, 668)
  }

  function click(x, y) {
    const pt = { x, y }
    if (Math.hypot((x - 240) / 157, (y - 356) / 181) <= 1) {
      if (time - lastPet > .45) {
        lastPet = time
        harry.celebrate()
        harry.triggerEmote('pet')
      }
      return
    }
    if (UI.inBox(pt, BTN_MUTE)) { Sound.toggleMute(); return }
    if (Store.hasProgress()) {
      if (UI.inBox(pt, BTN_CONT)) { Sound.sfx('click'); Scenes.go(Store.nextScene()); return }
      if (UI.inBox(pt, BTN_REST)) { Sound.sfx('click'); Store.reset(); Scenes.go('recife'); return }
    } else if (UI.inBox(pt, BTN_PLAY)) {
      Sound.sfx('click')
      Scenes.go('recife')
      return
    }

  }

  return { enter, update, render, ui, click }
})())
