// src/scenes/interlude.js — tela de transição poética entre capítulos

Scenes.register('interlude', (() => {
  let scene, camera, motes
  let cfg = Copy.interlude.toMaceio
  let t = 0
  let went = false

  function enter(params = {}) {
    cfg = Copy.interlude[params.key] || Copy.interlude.toMaceio
    t = 0
    went = false

    scene = new THREE.Scene()
    scene.background = Tex.sky([
      [0, '#19070e'],
      [0.55, '#44101d'],
      [1, '#1a0912']
    ])
    camera = new THREE.PerspectiveCamera(45, CFG.W / CFG.H, 0.2, 60)
    camera.position.set(0, 0, 10)
    motes = new AmbientMotes(scene, { count: 200, box: [18, 10, 12], size: 0.14, color: '#ffe28a', opacity: 0.8 })
  }

  function proceed() {
    if (went) return
    went = true
    Scenes.go(cfg.next)
  }

  function update(dt) {
    t += dt
    motes.update(dt, new THREE.Vector3(0, 0, 0), Gfx.pxPerUnit(camera))
    if (t > 0.6 && Input.hit('action')) proceed()
    if (t >= 3.2) proceed()
  }

  function render() {
    Gfx.render(scene, camera, {
      bloom: { strength: 0.24, radius: 0.4, threshold: 0.85 },
      grade: { vignette: 0.55, sat: 1.05 }
    })
  }

  function ui(ctx) {
    const a = Util.smoothstep(0, 0.55, t)
    ctx.save()
    ctx.globalAlpha = a
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'

    ctx.font = `700 18px ${CFG.FONT_TEXT}`
    ctx.fillStyle = CFG.C.gold
    ctx.fillText(`★ ${cfg.badge} ★`, CFG.W / 2, 265)

    ctx.font = `700 62px ${CFG.FONT_DISPLAY}`
    ctx.fillStyle = '#fff7ea'
    ctx.fillText(cfg.big, CFG.W / 2, 336)

    ctx.font = `600 22px ${CFG.FONT_TEXT}`
    ctx.fillStyle = '#ffe5b8'
    UI.drawWrapped(ctx, cfg.small, CFG.W / 2, 408, 760, 32)

    if (t > 0.8) {
      ctx.font = `600 14px ${CFG.FONT_TEXT}`
      ctx.fillStyle = 'rgba(255, 240, 210, 0.65)'
      ctx.fillText('Clique ou aperte Espaço para continuar', CFG.W / 2, 540)
    }
    ctx.restore()
  }

  function click() { if (t > 0.4) proceed() }

  return { enter, update, render, ui, click }
})())
