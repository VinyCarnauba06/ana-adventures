// src/gfx/textures.js — texturas procedurais (céus, calçadões, placas CMB/Medicina, atlas de partículas)

const Tex = (() => {
  const cache = {}

  function make(w, h, draw, opts = {}) {
    const c = document.createElement('canvas')
    c.width = w; c.height = h
    const ctx = c.getContext('2d')
    draw(ctx, w, h)
    const t = new THREE.CanvasTexture(c)
    t.encoding = opts.linear ? THREE.LinearEncoding : THREE.sRGBEncoding
    t.anisotropy = 4
    if (opts.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping }
    t.needsUpdate = true
    return t
  }

  function sky(stops) {
    return make(4, 512, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h)
      stops.forEach(([p, c]) => g.addColorStop(p, c))
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    })
  }

  function glow(color = '#ffffff') {
    const k = 'glow' + color
    return cache[k] || (cache[k] = make(128, 128, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
      g.addColorStop(0, color)
      g.addColorStop(0.28, color)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)
    }))
  }

  // Atlas: 0 coração, 1 estrela, 2 ponto macio, 3 brilho 4 pontas, 4 confete
  function atlas() {
    if (cache.atlas) return cache.atlas
    const S = 64
    cache.atlas = make(S * 5, S, (ctx) => {
      ctx.fillStyle = '#fff'
      // 0: coração
      ctx.save(); ctx.translate(S * 0.5, S * 0.52)
      ctx.beginPath()
      ctx.moveTo(0, 18)
      ctx.bezierCurveTo(-34, -4, -18, -26, 0, -10)
      ctx.bezierCurveTo(18, -26, 34, -4, 0, 18)
      ctx.fill(); ctx.restore()
      // 1: estrela
      ctx.save(); ctx.translate(S * 1.5, S * 0.52)
      ctx.beginPath()
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 11 : 26, a = (i / 10) * Math.PI * 2 - Math.PI / 2
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r)
      }
      ctx.closePath(); ctx.fill(); ctx.restore()
      // 2: ponto macio
      const g = ctx.createRadialGradient(S * 2.5, S / 2, 0, S * 2.5, S / 2, 28)
      g.addColorStop(0, 'rgba(255,255,255,1)')
      g.addColorStop(0.45, 'rgba(255,255,255,0.7)')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g; ctx.fillRect(S * 2, 0, S, S)
      // 3: brilho de 4 pontas
      ctx.fillStyle = '#fff'
      ctx.save(); ctx.translate(S * 3.5, S / 2)
      ctx.beginPath()
      ctx.moveTo(0, -29); ctx.quadraticCurveTo(3, -3, 29, 0); ctx.quadraticCurveTo(3, 3, 0, 29)
      ctx.quadraticCurveTo(-3, 3, -29, 0); ctx.quadraticCurveTo(-3, -3, 0, -29)
      ctx.fill(); ctx.restore()
      // 4: confete
      ctx.fillStyle = '#fff'
      ctx.fillRect(S * 4 + 18, 24, 28, 16)
    }, { linear: true })
    return cache.atlas
  }

  // Paralelepípedo do Recife Antigo
  function cobble() {
    return cache.cobble || (cache.cobble = make(256, 256, (ctx, w, h) => {
      const rnd = Util.rng(21)
      ctx.fillStyle = '#7e6a5e'
      ctx.fillRect(0, 0, w, h)
      const cols = ['#a89282', '#9b8577', '#b89f8d', '#8c7769']
      const rows = 8, colsN = 6
      const rw = w / colsN, rh = h / rows
      for (let r = 0; r < rows; r++) {
        const ox = (r % 2) * (rw * 0.5)
        for (let c = -1; c <= colsN; c++) {
          ctx.fillStyle = cols[Math.floor(rnd() * cols.length)]
          ctx.fillRect(c * rw + ox + 2, r * rh + 2, rw - 4, rh - 4)
        }
      }
    }, { repeat: true }))
  }

  // Calçadão da orla de Maceió (faixas de ciclovia + pedra portuguesa)
  function boardwalk() {
    return cache.boardwalk || (cache.boardwalk = make(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#e6d7bd'
      ctx.fillRect(0, 0, w, h)
      // Ciclovia avermelhada no centro
      ctx.fillStyle = '#b9433d'
      ctx.fillRect(w * 0.14, 0, w * 0.72, h)
      // Linhas das 3 pistas
      ctx.fillStyle = 'rgba(255, 245, 224, 0.78)'
      for (let y = 0; y < h; y += 36) {
        ctx.fillRect(w * 0.375, y, 5, 20)
        ctx.fillRect(w * 0.615, y, 5, 20)
      }
      // Bordas brancas
      ctx.fillStyle = '#fff5e0'
      ctx.fillRect(w * 0.14, 0, 5, h)
      ctx.fillRect(w * 0.86 - 5, 0, 5, h)
    }, { repeat: true }))
  }

  // Gramado de Brasília
  function grass() {
    return cache.grass || (cache.grass = make(256, 256, (ctx, w, h) => {
      const rnd = Util.rng(44)
      ctx.fillStyle = '#4c8c53'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = rnd() > 0.5 ? 'rgba(98, 165, 92, 0.35)' : 'rgba(54, 108, 62, 0.32)'
        ctx.fillRect(rnd() * w, rnd() * h, 4 + rnd() * 6, 4 + rnd() * 6)
      }
    }, { repeat: true }))
  }

  // Placa/faixa com texto nítido (para CMB 01 da Turma e Medicina)
  function sign(title, subtitle, opts = {}) {
    const key = `sign|${title}|${subtitle}|${opts.bg || ''}`
    return cache[key] || (cache[key] = make(512, 160, (ctx, w, h) => {
      ctx.fillStyle = opts.bg || '#7c1420'
      ctx.fillRect(0, 0, w, h)
      ctx.strokeStyle = opts.border || '#f2c14e'
      ctx.lineWidth = 10
      ctx.strokeRect(8, 8, w - 16, h - 16)
      ctx.fillStyle = opts.fg || '#fff7ea'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = '700 44px Fredoka, Trebuchet MS, sans-serif'
      let fs = 44
      while (fs > 18 && (ctx.font = `700 ${fs}px Fredoka, Trebuchet MS, sans-serif`, ctx.measureText(title).width > w - 50)) fs -= 2
      ctx.fillText(title, w / 2, subtitle ? 64 : 82)
      if (subtitle) {
        ctx.fillStyle = opts.subFg || '#ffe28a'
        ctx.font = '700 28px Nunito, Segoe UI, sans-serif'
        ctx.fillText(subtitle, w / 2, 118)
      }
    }))
  }

  return { sky, glow, atlas, cobble, boardwalk, grass, sign }
})()
