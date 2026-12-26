// src/core/scenes.js — gerenciador de cenas com transição suave

const Scenes = (() => {
  const registry = {}
  let cur = null
  let paused = false
  let savedLayout = []
  const pauseButton = { x: 820, y: 16, w: 76, h: 48, label: 'Pausa' }
  const resumeButton = { x: 500, y: 330, w: 280, h: 60, label: 'Continuar' }
  const menuButton = { x: 500, y: 405, w: 280, h: 56, label: 'Menu' }

  function togglePause() {
    if (!paused) savedLayout = Input.layout
    paused = !paused
    Input.clearAll()
    Input.setTouchLayout(paused ? null : savedLayout)
  }
  let curName = null
  let tr = null
  let overlay = 0
  let overlayColor = '#1f080d'

  function register(name, scene) { registry[name] = scene }

  function swap(name, params) {
    if (cur && cur.exit) cur.exit()
    paused = false
    cur = registry[name]
    curName = name
    Input.setTouchLayout(null)
    Input.clearAll()
    if (!cur) throw new Error('Cena desconhecida: ' + name)
    if (cur.enter) cur.enter(params || {})
  }

  function go(name, params, opts = {}) {
    if (tr) return
    if (!cur) { swap(name, params); return }
    tr = {
      phase: 'out',
      t: 0,
      dur: opts.dur ?? 0.32,
      color: opts.color || '#1f080d',
      name,
      params,
      hold: opts.hold ?? 0
    }
    overlayColor = tr.color
  }

  function jump(name, params) { tr = null; overlay = 0; swap(name, params) }

  function update(dt) {
    if (tr) {
      tr.t += dt
      if (tr.phase === 'out') {
        overlay = Math.min(1, tr.t / tr.dur)
        if (tr.t >= tr.dur + tr.hold) {
          swap(tr.name, tr.params)
          tr.phase = 'in'
          tr.t = 0
        }
      } else {
        overlay = Math.max(0, 1 - tr.t / (tr.dur * 1.2))
        if (overlay <= 0) tr = null
      }
    }
    if (!tr && cur?.canPause?.() && Input.hit('pause')) togglePause()
    if (paused) return
    if (cur && cur.update && !(tr && tr.phase === 'out')) cur.update(dt)
  }

  function render() { if (cur && cur.render) cur.render() }

  function drawUI(ctx) {
    if (cur && cur.ui) cur.ui(ctx)
    if (paused) {
      ctx.save()
      ctx.fillStyle = 'rgba(23,8,20,.74)'
      ctx.fillRect(0, 0, CFG.W, CFG.H)
      ctx.textAlign = 'center'
      ctx.fillStyle = CFG.C.gold
      ctx.font = `700 40px ${CFG.FONT_DISPLAY}`
      ctx.fillText('Pausa', 640, 290)
      UI.button(ctx, resumeButton)
      UI.button(ctx, menuButton, { primary: false })
      ctx.restore()
    } else if (!tr && cur?.canPause?.()) UI.button(ctx, pauseButton, { primary: false, size: 16 })
    if (overlay > 0.001) {
      ctx.save()
      ctx.globalAlpha = overlay
      ctx.fillStyle = overlayColor
      ctx.fillRect(0, 0, CFG.W, CFG.H)
      ctx.restore()
    }
  }

  function click(x, y) {
    if (tr && tr.phase === 'out') return
    if (paused) {
      if (UI.inBox({ x, y }, resumeButton)) togglePause()
      else if (UI.inBox({ x, y }, menuButton)) {
        paused = false
        go('title')
      }
      return
    }
    if (!tr && cur?.canPause?.() && UI.inBox({ x, y }, pauseButton)) {
      togglePause()
      return
    }
    if (cur && cur.click) cur.click(x, y)
  }

  return {
    register, go, jump, update, render, drawUI, click,
    get current() { return cur },
    get name() { return curName },
    get busy() { return !!tr }
  }
})()
