(() => {
  const cache = {}

  function noiseCanvas(size, base, tones, count, min, max, seed) {
    const c = document.createElement('canvas')
    c.width = size; c.height = size
    const g = c.getContext('2d')
    const rnd = Util.rng(seed)
    g.fillStyle = base
    g.fillRect(0, 0, size, size)
    for (let i = 0; i < count; i++) {
      g.fillStyle = tones[Math.floor(rnd() * tones.length)]
      const r = min + rnd() * (max - min)
      const x = rnd() * size, y = rnd() * size
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          g.beginPath()
          g.arc(x + ox, y + oy, r, 0, Math.PI * 2)
          g.fill()
        }
      }
    }
    return c
  }

  function texture(canvas, linear = false) {
    const t = new THREE.CanvasTexture(canvas)
    t.encoding = linear ? THREE.LinearEncoding : THREE.sRGBEncoding
    t.wrapS = t.wrapT = THREE.RepeatWrapping
    t.anisotropy = 8
    return t
  }

  Tex.plaster = function () {
    return cache.plaster || (cache.plaster = texture(noiseCanvas(256, '#808080', ['rgba(255,255,255,0.12)', 'rgba(0,0,0,0.12)'], 2600, 0.6, 3.2, 5), true))
  }

  Tex.grass = function () {
    if (cache.grass) return cache.grass
    const c = noiseCanvas(512, '#55893f', ['rgba(120,165,72,0.35)', 'rgba(52,100,44,0.35)', 'rgba(150,160,80,0.18)'], 1500, 3, 14, 44)
    const g = c.getContext('2d')
    const rnd = Util.rng(45)
    const blades = ['#79a94c', '#4c7f36', '#95bd5c', '#3f6e30', '#a7b866']
    g.lineWidth = 1.4
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * 512, y = rnd() * 512
      g.strokeStyle = blades[Math.floor(rnd() * blades.length)]
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + (rnd() - 0.5) * 5, y - 3 - rnd() * 7)
      g.stroke()
    }
    return (cache.grass = texture(c))
  }

  Tex.cobble = function () {
    if (cache.cobble) return cache.cobble
    const c = noiseCanvas(512, '#5f5049', ['rgba(0,0,0,0.2)', 'rgba(150,130,115,0.2)'], 900, 1, 5, 21)
    const g = c.getContext('2d')
    const rnd = Util.rng(22)
    const tones = ['#a89282', '#9b8577', '#b89f8d', '#8c7769', '#ab9a8e']
    const rows = 8, cols = 6, w = 512 / cols, h = 512 / rows
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * w * 0.5
      for (let i = -1; i <= cols; i++) {
        const x = i * w + off + 3 + rnd() * 3, y = r * h + 3 + rnd() * 3
        const sw = w - 7 - rnd() * 4, sh = h - 7 - rnd() * 4
        const fill = g.createLinearGradient(x, y, x + sw * 0.3, y + sh)
        const tone = tones[Math.floor(rnd() * tones.length)]
        fill.addColorStop(0, '#c4b1a0')
        fill.addColorStop(0.35, tone)
        fill.addColorStop(1, '#76655a')
        g.fillStyle = fill
        g.beginPath()
        g.roundRect(x, y, sw, sh, 13)
        g.fill()
        for (let k = 0; k < 45; k++) {
          g.fillStyle = rnd() > 0.5 ? 'rgba(255,240,225,0.2)' : 'rgba(40,25,20,0.2)'
          g.fillRect(x + 4 + rnd() * (sw - 8), y + 4 + rnd() * (sh - 8), 2.5, 2.5)
        }
      }
    }
    return (cache.cobble = texture(c))
  }

  Tex.sand = function () {
    return cache.sand || (cache.sand = texture(noiseCanvas(512, '#e2bf82', ['rgba(255,236,190,0.45)', 'rgba(170,125,70,0.25)', 'rgba(255,255,255,0.2)', 'rgba(120,90,60,0.18)'], 9000, 0.6, 2.6, 61)))
  }

  Tex.boardwalk = function () {
    if (cache.boardwalk) return cache.boardwalk
    const size = 512
    const c = noiseCanvas(size, '#dfd1b8', ['rgba(255,255,255,0.3)', 'rgba(120,105,85,0.22)'], 3500, 0.8, 3, 71)
    const g = c.getContext('2d')
    g.drawImage(noiseCanvas(size, '#ac4a42', ['rgba(255,190,170,0.16)', 'rgba(70,20,20,0.2)'], 6000, 0.6, 2.4, 72), 0, 0, size, size, size * 0.14, 0, size * 0.72, size)
    g.fillStyle = 'rgba(255,245,224,0.8)'
    g.lineWidth = 5
    g.strokeStyle = '#ffe9cb'
    for (const x of [98,414]) {
      g.beginPath()
      g.moveTo(x-14,278)
      g.lineTo(x,262)
      g.lineTo(x+14,278)
      g.stroke()
    }
    g.fillRect(size * 0.14, 0, 10, size)
    g.fillRect(size * 0.86 - 10, 0, 10, size)
    return (cache.boardwalk = texture(c))
  }

  let pmrem = null

  Gfx.environment = function (scene) {
    if (scene.environment !== null || !scene.background || !scene.background.isTexture) return
    if (!pmrem) pmrem = new THREE.PMREMGenerator(Gfx.renderer)
    const source = scene.background.clone()
    source.mapping = THREE.EquirectangularReflectionMapping
    source.needsUpdate = true
    scene.environment = pmrem.fromEquirectangular(source).texture
    source.dispose()
    scene.traverse(o => {
      if (o.isHemisphereLight) o.intensity *= 0.72
      if (o.isDirectionalLight && o.castShadow) {
        o.shadow.mapSize.set(2048, 2048)
        o.shadow.radius = 3
        o.shadow.normalBias = 0.02
      }
    })
  }
})()
