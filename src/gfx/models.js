// src/gfx/models.js — modelos 3D procedurais para Recife, Maceió e Brasília

const Models = (() => {
  function mat(color, rough = 0.72, metal = 0.08, emissive = 0x000000, emInt = 0) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, emissive, emissiveIntensity: emInt })
  }

  function box(parent, w, h, d, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
    m.position.set(x, y, z)
    m.rotation.set(rx, ry, rz)
    m.castShadow = true
    m.receiveShadow = true
    parent.add(m)
    return m
  }

  // ─── Coqueiro (Recife & Maceió) ───────────────────────────────────────────
  function palmTree(h = 4.6) {
    const g = new THREE.Group()
    const mTrunk = mat(0x8d6342, 0.9)
    const mLeaf = mat(0x2f9b4e, 0.75)
    const segs = 5
    for (let i = 0; i < segs; i++) {
      const r = 0.24 - i * 0.025
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r, h / segs, 7), mTrunk)
      seg.position.set(Math.sin(i * 0.35) * 0.18, (i + 0.5) * (h / segs), 0)
      seg.rotation.z = -0.06 * i
      seg.castShadow = true
      g.add(seg)
    }
    const topX = Math.sin((segs - 1) * 0.35) * 0.2
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const frond = new THREE.Group()
      frond.position.set(topX, h, 0)
      frond.rotation.y = a
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 1.85), mLeaf)
      blade.position.set(0, -0.1, 0.9)
      blade.rotation.x = 0.35
      blade.castShadow = true
      frond.add(blade)
      g.add(frond)
    }
    // Cocos
    const mCoco = mat(0x52361f, 0.85)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 7), mCoco)
      c.position.set(topX + Math.cos(a) * 0.2, h - 0.18, Math.sin(a) * 0.2)
      g.add(c)
    }
    return g
  }

  // ─── Casario colonial do Recife Antigo (fundo cenográfico) ────────────────
  function recifeHouse(colorHex, w = 3.2, h = 5.4) {
    const g = new THREE.Group()
    const mWall = mat(colorHex, 0.78)
    const mTrim = mat(0xfff5e4, 0.75)
    const mRoof = mat(0xb24a34, 0.82)
    const mWin  = mat(0xffd479, 0.3, 0.1, 0xffbe55, 0.55)

    box(g, w, h, 2.6, mWall, 0, h / 2, 0)
    // Telhado inclinado
    const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.76, 1.4, 4), mRoof)
    roof.position.set(0, h + 0.7, 0)
    roof.rotation.y = Math.PI / 4
    g.add(roof)
    // Moldura superior
    box(g, w + 0.2, 0.22, 2.75, mTrim, 0, h, 0)
    // Janelas iluminadas
    const cols = w > 3.5 ? 3 : 2
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < cols; c++) {
        const wx = ((c + 0.5) / cols - 0.5) * (w - 0.6)
        const wy = 1.8 + r * 1.9
        if (wy < h - 0.8) {
          box(g, 0.52, 0.88, 0.08, mTrim, wx, wy, 1.32)
          box(g, 0.4, 0.74, 0.1, mWin, wx, wy, 1.33)
        }
      }
    }
    return g
  }

  // ─── Demodog low-poly fofo (inimigo em Recife e no Mundo Invertido) ───────
  function demodog() {
    const g = new THREE.Group()
    const mSkin = mat(0x4a4554, 0.82)
    const mMouth = mat(0xc82333, 0.45, 0.1, 0x7c101b, 0.35)
    const mTeeth = mat(0xf5f0e6, 0.4)

    box(g, 0.56, 0.42, 0.86, mSkin, 0, 0.44, 0)
    // Perninhas
    const legs = []
    for (const [lx, lz] of [[-0.2, 0.28], [0.2, 0.28], [-0.2, -0.28], [0.2, -0.28]]) {
      const l = box(g, 0.13, 0.32, 0.13, mSkin, lx, 0.18, lz)
      legs.push(l)
    }
    // Cabeça-flor icônica do Demogorgon/Demodog (5 pétalas)
    const head = new THREE.Group()
    head.position.set(0, 0.56, 0.48)
    g.add(head)
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), mMouth)
    head.add(core)
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      const petal = new THREE.Group()
      petal.rotation.z = a
      box(petal, 0.16, 0.32, 0.08, mSkin, 0, 0.22, -0.02, -0.45)
      box(petal, 0.11, 0.24, 0.05, mMouth, 0, 0.21, 0.02, -0.45)
      box(petal, 0.04, 0.06, 0.04, mTeeth, 0, 0.3, 0.06, -0.45)
      head.add(petal)
    }
    g.userData = { legs, head }
    return g
  }

  // ─── Relíquia Mágica / Carta de Hogwarts flutuante ────────────────────────
  function magicRelic(idx = 0) {
    const g = new THREE.Group()
    const mGold = mat(0xf2c14e, 0.28, 0.55, 0xc98b18, 0.45)
    const mCrim = mat(0xa61c2b, 0.4, 0.2, 0x6b0f1a, 0.3)
    const mCream = mat(0xfff4d6, 0.6, 0.05, 0xffdf99, 0.25)

    if (idx === 0) {
      // Carta de Hogwarts com selo vermelho
      box(g, 0.72, 0.48, 0.08, mCream)
      const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 12), mCrim)
      seal.rotation.x = Math.PI / 2
      g.add(seal)
    } else if (idx === 1) {
      // Chapéu Seletor
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.08, 14), mat(0x5b3b24, 0.85))
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.72, 12), mat(0x6d472b, 0.85))
      cone.position.y = 0.36; cone.rotation.z = 0.22
      g.add(brim, cone)
    } else if (idx === 4) {
      // Pomo de Ouro
      g.add(snitch())
    } else {
      // Estrela / Medalhão Grifinória
      const oct = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mGold)
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.05, 8, 20), mCrim)
      g.add(oct, ring)
    }

    // Halo brilhante
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: Tex.glow('#ffe28a'), transparent: true, opacity: 0.34, depthWrite: false
    }))
    sp.scale.set(1.35, 1.35, 1)
    g.add(sp)
    return g
  }

  // ─── Pomo de Ouro (Maceió / Recife) ───────────────────────────────────────
  function snitch() {
    const g = new THREE.Group()
    const mGold = mat(0xffd75e, 0.2, 0.75, 0xd4961a, 0.45)
    const mWing = mat(0xfff9ea, 0.25, 0.15, 0xffe9a6, 0.4)
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 14), mGold)
    g.add(ball)
    const wings = []
    for (const sx of [-1, 1]) {
      const wp = new THREE.Group()
      wp.position.set(sx * 0.22, 0.04, 0)
      box(wp, 0.42, 0.04, 0.16, mWing, sx * 0.2, 0, 0)
      g.add(wp)
      wings.push(wp)
    }
    g.userData.wings = wings
    return g
  }

  // ─── Waffle Eggo (Stranger Things collectible em Maceió) ──────────────────
  function eggo() {
    const g = new THREE.Group()
    const mWaf = mat(0xe6a844, 0.65, 0.05, 0x9c6614, 0.25)
    const mBut = mat(0xfff1a8, 0.4)
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.12, 16), mWaf)
    disc.rotation.x = Math.PI / 2
    g.add(disc)
    box(g, 0.18, 0.18, 0.16, mBut, 0, 0, 0.02)
    return g
  }

  // ─── Guarda-sol de praia (obstáculo Maceió) ───────────────────────────────
  function umbrella(colorHex = 0xff6f59) {
    const g = new THREE.Group()
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), mat(0xf4efe6, 0.6))
    pole.position.y = 0.75
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.45, 8), mat(colorHex, 0.65))
    top.position.y = 1.45
    top.castShadow = true
    g.add(pole, top)
    return g
  }

  // ─── Jangada estilizada de Maceió (decoração no mar) ──────────────────────
  function jangada() {
    const g = new THREE.Group()
    box(g, 1.2, 0.16, 2.4, mat(0xb58654, 0.85), 0, 0.08, 0)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 7), mat(0x7c5734, 0.85))
    mast.position.set(0, 1.35, 0.2)
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.0), new THREE.MeshStandardMaterial({
      color: 0xfff7ea, roughness: 0.7, side: THREE.DoubleSide
    }))
    sail.position.set(0.35, 1.55, -0.1)
    sail.rotation.y = 0.35
    g.add(mast, sail)
    return g
  }

  // ─── Portal Mágico / Portal do Mundo Invertido ────────────────────────────
  function portalArch(colorHex = 0xf2c14e, innerHex = 0xffe28a) {
    const g = new THREE.Group()
    const mFrame = mat(colorHex, 0.35, 0.4, colorHex, 0.55)
    const torus = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.22, 12, 28, Math.PI), mFrame)
    torus.position.y = 1.4
    box(g, 0.42, 1.5, 0.42, mFrame, -2.2, 0.75, 0)
    box(g, 0.42, 1.5, 0.42, mFrame,  2.2, 0.75, 0)
    const veil = new THREE.Mesh(
      new THREE.CircleGeometry(2.05, 24),
      new THREE.MeshBasicMaterial({ color: innerHex, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    )
    veil.position.y = 1.45
    g.add(torus, veil)
    g.userData.veil = veil
    return g
  }

  // ─── MONUMENTOS DE BRASÍLIA ───────────────────────────────────────────────

  // 1) Colégio Militar de Brasília (CMB · 01 DA TURMA)
  function cmbGate() {
    const g = new THREE.Group()
    const mCream = mat(0xf3ece0, 0.75)
    const mNavy  = mat(0x1f3557, 0.65)
    const mGold  = mat(0xf2c14e, 0.35, 0.45)

    // Prédio principal ao fundo + pilares de entrada
    box(g, 11.5, 3.6, 2.4, mCream, 0, 1.8, -2.2)
    box(g, 11.8, 0.4, 2.7, mNavy, 0, 3.7, -2.2)
    // Colunas frontais
    for (const px of [-3.6, 3.6]) {
      box(g, 0.75, 3.8, 0.75, mCream, px, 1.9, 0.6)
      box(g, 0.95, 0.28, 0.95, mGold, px, 3.9, 0.6)
    }
    // Arco/placa superior "CMB · 01 DA TURMA"
    const signMat = new THREE.MeshBasicMaterial({ map: Tex.sign('COLÉGIO MILITAR DE BRASÍLIA', 'ANA · 01 DA TURMA ★', { bg: '#1b3152', border: '#f2c14e' }) })
    const sign = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.55, 0.28), [mNavy, mNavy, mNavy, mNavy, signMat, signMat])
    sign.position.set(0, 4.35, 0.6)
    g.add(sign)

    // Bandeira dourada / estrela 01
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), mat(0xf2c14e, 0.25, 0.5, 0xd4961a, 0.5))
    star.position.set(0, 5.55, 0.6)
    g.add(star)
    return g
  }

  // 2) Catedral Metropolitana de Brasília (icônicas colunas hiperboloides brancas)
  function catedralBrasilia() {
    const g = new THREE.Group()
    const mWhite = mat(0xf7f5f0, 0.55, 0.05)
    const mGlass = mat(0x63c5e8, 0.15, 0.25, 0x1d7ca8, 0.25)

    // Base espelho d'água
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.8, 0.22, 24), mat(0x28a5c7, 0.18, 0.2))
    pool.position.y = 0.11
    g.add(pool)

    // Cone central de vitral azulado
    const dome = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.5, 4.8, 16, 1, true), mGlass)
    dome.position.y = 2.5
    g.add(dome)

    // 16 arcos brancos inclinados formando a coroa da Catedral
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      const rib = new THREE.Group()
      rib.rotation.y = a
      // Parte inferior convergente
      box(rib, 0.22, 3.6, 0.42, mWhite, 2.5, 1.8, 0, 0, 0, 0.42)
      // Coroa superior aberta
      box(rib, 0.2, 2.2, 0.36, mWhite, 1.9, 4.3, 0, 0, 0, -0.35)
      g.add(rib)
    }
    return g
  }

  // 3) Congresso Nacional (torres gêmeas + cúpula + tigela)
  function congressoNacional() {
    const g = new THREE.Group()
    const mWhite = mat(0xf3f1ec, 0.6)
    const mGlass = mat(0x3a5f7d, 0.25, 0.45)

    // Plataforma horizontal
    box(g, 10.5, 1.3, 3.4, mWhite, 0, 0.65, 0)
    // Torres gêmeas (H)
    box(g, 1.1, 6.2, 1.6, mWhite, -0.9, 3.8, -0.4)
    box(g, 1.1, 6.2, 1.6, mWhite,  0.9, 3.8, -0.4)
    box(g, 1.8, 0.55, 0.6, mGlass, 0, 3.6, -0.4)
    // Cúpula do Senado (esquerda)
    const senate = new THREE.Mesh(
      new THREE.SphereGeometry(1.45, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      mWhite
    )
    senate.position.set(-3.1, 1.3, 0.35)
    g.add(senate)
    // Tigela da Câmara (direita, invertida)
    const chamber = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 18, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45),
      mWhite
    )
    chamber.position.set(3.2, 2.85, 0.35)
    g.add(chamber)
    return g
  }

  // 4) Ponte JK (3 arcos diagonais brancos sobre o Lago Paranoá)
  function ponteJK() {
    const g = new THREE.Group()
    const mWhite = mat(0xf6f4ef, 0.55)
    const mRoad  = mat(0x525763, 0.85)
    const mLake  = mat(0x2ca8cc, 0.2, 0.2)

    box(g, 12, 0.12, 4.4, mLake, 0, 0.06, 0)
    box(g, 12, 0.28, 1.6, mRoad, 0, 0.55, 0)
    for (let i = 0; i < 3; i++) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 10, 22, Math.PI), mWhite)
      arch.position.set(-3.6 + i * 3.6, 0.55, 0)
      arch.rotation.y = (i % 2 === 0 ? 0.32 : -0.32)
      arch.castShadow = true
      g.add(arch)
    }
    return g
  }

  // 5) Palco de Medicina (Monumento central a ser iluminado!)
  function medicineStage() {
    const g = new THREE.Group()
    const mMarble = mat(0xf6f4ee, 0.55)
    const mBlue   = mat(0x005da8, 0.5, 0.15)
    const mGreen  = mat(0x008a4e, 0.5, 0.15)
    const mGold   = mat(0xf2c14e, 0.3, 0.5)

    // Base circular em degraus
    const step1 = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.35, 24), mMarble)
    step1.position.y = 0.175
    const step2 = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.35, 24), mBlue)
    step2.position.y = 0.5
    g.add(step1, step2)

    // Arco estilizado + placa Medicina
    for (const px of [-2.4, 2.4]) {
      box(g, 0.45, 3.4, 0.45, mMarble, px, 2.35, -1.2)
    }
    const signMat = new THREE.MeshBasicMaterial({
      map: Tex.sign('MEDICINA', 'FUTURA DRA. ANA ♥', { bg: '#005da8', border: '#f2c14e', subFg: '#a8ffcf' })
    })
    const board = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, 0.26), [mBlue, mBlue, mBlue, mBlue, signMat, signMat])
    board.position.set(0, 4.1, -1.2)
    g.add(board)

    // Cruz/emblema da Medicina no centro (acende quando pronto!)
    const emblem = new THREE.Group()
    emblem.position.set(0, 2.05, 0.2)
    const mEmblem = mat(0x768599, 0.35, 0.4, 0x000000, 0)
    box(emblem, 0.42, 1.45, 0.24, mEmblem)
    box(emblem, 1.45, 0.42, 0.24, mEmblem)
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.08, 10, 26), mGreen)
    emblem.add(ring)
    g.add(emblem)

    // Luz de destaque (inicia apagada, acende quando tudo está pronto)
    const light = new THREE.PointLight(0xffe28a, 0, 18)
    light.position.set(0, 3.2, 0.8)
    g.add(light)

    g.userData = { emblem, mEmblem, light, ring }
    return g
  }

  // ─── Símbolos coletáveis em Brasília ──────────────────────────────────────
  function brasiliaSymbol(idx) {
    const g = new THREE.Group()
    const mGold = mat(0xf2c14e, 0.25, 0.65, 0xd4961a, 0.45)
    const mCrim = mat(0xa61c2b, 0.4, 0.2, 0x6b0f1a, 0.3)
    const mTeal = mat(0x17b8c9, 0.35, 0.3, 0x0d7a88, 0.35)

    if (idx === 0) {
      // Medalha 01 do CMB
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 18), mGold)
      disc.rotation.x = Math.PI / 2
      box(g, 0.34, 0.55, 0.06, mCrim, 0, 0.48, 0)
      g.add(disc)
    } else if (idx === 1) {
      // Varinha da Grifinória
      const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.15, 10), mat(0x633b1f, 0.7))
      wand.rotation.z = -0.55
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), mGold)
      tip.position.set(0.32, 0.48, 0)
      g.add(wand, tip)
    } else {
      // Estetoscópio Dourado
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 10, 20, Math.PI * 1.3), mTeal)
      arch.rotation.z = 0.8
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 14), mGold)
      bell.rotation.x = Math.PI / 2
      bell.position.set(0, -0.4, 0)
      g.add(arch, bell)
    }

    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: Tex.glow('#ffe28a'), transparent: true, opacity: 0.72, depthWrite: false
    }))
    halo.scale.set(2.0, 2.0, 1)
    g.add(halo)
    return g
  }

  return {
    palmTree, recifeHouse, demodog, magicRelic, snitch, eggo,
    umbrella, jangada, portalArch,
    cmbGate, catedralBrasilia, congressoNacional, ponteJK, medicineStage, brasiliaSymbol
  }
})()
