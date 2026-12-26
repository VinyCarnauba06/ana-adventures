// src/main.js — inicialização do motor 3D (WebGL) + UI 2D e loop principal do Ana's Adventure

(async function boot() {
  const glCanvas = document.getElementById('gl')
  const uiCanvas = document.getElementById('ui')
  const uiCtx    = uiCanvas.getContext('2d')
  const bootEl   = document.getElementById('boot')

  function resizeUI() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    uiCanvas.width  = Math.round(CFG.W * dpr)
    uiCanvas.height = Math.round(CFG.H * dpr)
    uiCtx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  resizeUI()
  window.addEventListener('resize', () => { resizeUI(); Gfx.resize() })

  Gfx.init(glCanvas)
  Input.init(uiCanvas)
  if (document.fonts) await document.fonts.ready.catch(() => {})

  const unlockOnce = () => Sound.unlock()
  window.addEventListener('pointerdown', unlockOnce, { passive: true })
  window.addEventListener('keydown', unlockOnce, { passive: true })

  // Cena inicial (aceita ?scene=title|recife|maceio|brasilia|finale|interlude&fast=1 para QA)
  const initialScene = QS.get('scene') || 'title'
  Scenes.jump(initialScene, initialScene === 'interlude' ? { key: QS.get('key') || 'toMaceio' } : {})

  if (bootEl) bootEl.classList.add('done')

  let last = performance.now()
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    const t0 = performance.now()

    for (const c of Input.takeClicks()) Scenes.click(c.x, c.y)
    UI.update(dt)
    Scenes.update(dt)
    Scenes.render()

    uiCtx.clearRect(0, 0, CFG.W, CFG.H)
    UI.beginFrame()
    Scenes.drawUI(uiCtx)
    UI.drawToasts(uiCtx)
    UI.drawTouch(uiCtx)
    UI.endFrame(uiCanvas)

    Input.endFrame()
    Gfx.noteFrame(performance.now() - t0, dt)
    requestAnimationFrame(frame)
  }

  requestAnimationFrame(ts => { last = ts; requestAnimationFrame(frame) })
})()
