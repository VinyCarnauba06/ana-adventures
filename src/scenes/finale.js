// src/scenes/finale.js — Grande Final: Formatura 3ão · 01 do CMB · Torcida por Medicina!

Scenes.register('finale', (() => {
  let scene, camera, harry, stage, particles, motes
  let time = 0, nextFirework = 0.4
  let audience, letter, openedAt = null
  const BTN_OPEN = { x: 144, y: 414, w: 392, h: 64, label: 'Abrir a carta do Harry' }

  const BTN_BACK = { x: 60, y: 410, w: 250, h: 50, label: Copy.finale.back }
  const BTN_MENU = { x: 330, y: 410, w: 250, h: 50, label: Copy.finale.menu }

  function buildWorld() {
    scene = new THREE.Scene()
    scene.background = Tex.sky([
      [0, '#121c44'],
      [0.45, '#3b2458'],
      [0.8, '#a63345'],
      [1, '#f2b85e']
    ])

    camera = new THREE.PerspectiveCamera(44, CFG.W / CFG.H, 0.2, 120)
    camera.position.set(0, 4.4, 11.2)
    camera.lookAt(0, 2.3, 0)

    scene.add(new THREE.HemisphereLight(0xffe6b8, 0x261436, 0.9))
    const key = new THREE.DirectionalLight(0xffe2a8, 1.35)
    key.position.set(8, 16, 10)
    scene.add(key)

    // Chão noturno elegante
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 16, 0.2, 32),
      new THREE.MeshStandardMaterial({ color: 0x243347, roughness: 0.75 })
    )
    floor.position.y = -0.1
    scene.add(floor)

    // Palco de Medicina totalmente iluminado
    audience = City.crowd(scene, 30, (rig, i) => {
      const side = i%2 ? 1 : -1
      rig.position.set(side*(3.38 + Math.floor(i/10)*.67), .14*Math.floor(i/10), -5.2 + Math.floor(i%10/2)*.88)
      rig.rotation.y = -side*.74
    }, true)
    stage = Models.medicineStage()
    stage.position.set(0, 0, -1.6)
    stage.userData.light.intensity = 3.2
    stage.userData.mEmblem.color.setHex(0xffe28a)
    stage.userData.mEmblem.emissive.setHex(0xd4961a)
    stage.userData.mEmblem.emissiveIntensity = 0.95
    scene.add(stage)

    // Harry celebrando com capelo + estetoscópio + cachecol da Grifinória!
    harry = HarryModel.create('finale')
    harry.root.position.set(0.75, 0.68, 2.2)
    harry.root.scale.setScalar(1.25)
    scene.add(harry.root)
    letter = Models.magicRelic(0)
    for (const child of letter.children) if (child.isSprite) child.visible = false
    letter.scale.setScalar(.79)
    letter.position.set(0, -.335, .405)
    letter.rotation.z = -.12
    const fold = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-.35, .228, .042),
      new THREE.Vector3(0, 0, .042),
      new THREE.Vector3(.35, .228, .042)
    ])
    letter.add(new THREE.Line(fold, new THREE.LineBasicMaterial({ color: 0xa77540 })))
    harry.head.add(letter)
    harry.tongue.visible = false

    particles = new ParticleSystem(scene, 1100)
    motes = new AmbientMotes(scene, { count: 260, box: [24, 14, 20], size: 0.15, color: '#ffe28a', opacity: 0.85 })
  }

  function enter() {
    time = 0
    openedAt = null
    nextFirework = 0.3
    buildWorld()
    Sound.music('finale')
    Sound.sfx('win')
    UI.clearToasts()
  }

  function openLetter() {
    if (openedAt !== null) return
    openedAt = time
    harry.celebrate()
    particles.burst({ x: harry.root.position.x, y: 1.9, z: 3, count: 35, type: 'star', colors: ['#ffe28a', '#fff5e4'] })
  }

  function update(dt) {
    time += dt
    if (Input.hit('mute')) Sound.toggleMute()

    audience(time)
    stage.userData.emblem.rotation.y += dt * 1.5
    if (Input.hit('action')) openLetter()
    const reveal = openedAt === null ? 0 : Util.smoothstep(0, .55, time - openedAt)
    const approach = Util.smoothstep(0, 1.85, time)
    harry.root.position.set(.65 - .95 * approach, .68, .55 + 1.65 * approach)
    harry.root.scale.setScalar(1.38 + .16 * approach)
    harry.root.rotation.y = -.42 + .09 * Math.sin(time * 1.4)
    harry.update(dt, { speed: 1.65 * Math.sin(approach * Math.PI), grounded: true })
    letter.position.x = -.45 * reveal
    letter.position.y = -.335 + .3 * reveal
    letter.scale.setScalar(.79 * (1 - reveal))
    letter.visible = reveal < 1
    harry.tongue.visible = reveal > .72

    // Fogos de artifício / confetes dourados e da Grifinória e do palco de Medicina
    nextFirework -= dt
    if (nextFirework <= 0) {
      nextFirework = Util.rand(0.55, 1.15)
      const fx = Util.rand(-6.5, 6.5)
      const fy = Util.rand(3.8, 6.4)
      const fz = Util.rand(-4.5, -1.0)
      particles.burst({
        x: fx, y: fy, z: fz,
        count: 34,
        type: Math.random() > 0.4 ? 'star' : 'confetti',
        colors: ['#f2c14e', '#a61c2b', '#008a4e', '#17b8c9', '#ffffff'],
        speed: [2.2, 6.2],
        gravity: -4.2,
        life: [0.9, 1.6]
      })
    }

    camera.position.x = -3.9 + .18 * Math.sin(time * .35)
    camera.lookAt(-3.9, 2.2, -0.5)

    particles.setScale(Gfx.pxPerUnit(camera))
    particles.update(dt)
    motes.update(dt, new THREE.Vector3(0, 3.5, 0), Gfx.pxPerUnit(camera))
  }

  function render() {
    Gfx.render(scene, camera, {
      bloom: { strength: 0.18, radius: 0.4, threshold: 0.92 },
      grade: { vignette: 0.45, sat: 1.12, exposure: 0.95 }
    })
  }

  function ui(ctx) {
    ctx.save()
    if (openedAt === null) {
      ctx.textAlign = 'center'
      ctx.fillStyle = CFG.C.goldBright
      ctx.font = `700 17px ${CFG.FONT_TEXT}`
      ctx.fillText('UMA CARTA PARA ANA', 340, 221)
      ctx.fillStyle = '#fff7ea'
      ctx.font = `700 46px ${CFG.FONT_DISPLAY}`
      ctx.fillText('Olha quem chegou!', 340, 284)
      ctx.font = `600 21px ${CFG.FONT_TEXT}`
      ctx.fillText('O Harry trouxe uma mensagem da família.', 340, 333)
      UI.button(ctx, BTN_OPEN, { size: 22 })
      if (!Input.touchMode) {
        ctx.font = `600 16px ${CFG.FONT_TEXT}`
        ctx.fillText('Espaço ou Enter para abrir', 340, 512)
      }
      ctx.restore()
      return
    }
    const a = Util.smoothstep(0, .58, time - openedAt)
    ctx.globalAlpha = a
    ctx.translate(0, 60 + 40 * (1 - a))

    UI.pill(ctx, 40, 40, 600, 432, { r: 28, bg: 'rgba(28, 10, 20, 0.84)', border: CFG.C.gold })
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.font = `700 16px ${CFG.FONT_TEXT}`
    ctx.fillStyle = CFG.C.goldBright
    ctx.fillText(`★ ${Copy.finale.badge} ★`, 340, 82)

    ctx.font = `700 46px ${CFG.FONT_DISPLAY}`
    ctx.fillStyle = '#fff7ea'
    ctx.fillText(Copy.finale.line1, 340, 138)

    ctx.font = `600 19px ${CFG.FONT_TEXT}`
    ctx.fillStyle = '#ffe9c6'
    UI.drawWrapped(ctx, Copy.finale.line2, 340, 196, 520, 26)
    ctx.fillStyle = '#a8ffcf'
    UI.drawWrapped(ctx, Copy.finale.line3, 340, 292, 520, 26)

    ctx.font = `italic 700 16px ${CFG.FONT_TEXT}`
    ctx.fillStyle = CFG.C.gold
    ctx.fillText(Copy.finale.signature, 340, 384)

    UI.button(ctx, BTN_BACK, { primary: false })
    UI.button(ctx, BTN_MENU)
    ctx.restore()
  }

  function click(x, y) {
    if (openedAt === null) {
      if (UI.inBox({ x, y }, BTN_OPEN)) openLetter()
      return
    }
    if (time - openedAt < .58) return
    const pt = { x, y: y - 60 }
    if (UI.inBox(pt, BTN_BACK)) { Sound.sfx('click'); Scenes.go('brasilia', { skipIntro: true }) }
    else if (UI.inBox(pt, BTN_MENU)) { Sound.sfx('click'); Scenes.go('title') }
  }

  return { enter, update, render, ui, click }
})())
