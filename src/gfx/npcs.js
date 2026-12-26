// src/gfx/npcs.js — NPCs low-poly de Harry Potter e Stranger Things em Brasília

const NPCs = (() => {
  function mat(color, rough = 0.72, metal = 0.08) {
    return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal })
  }

  function box(p, w, h, d, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
    mesh.position.set(x, y, z)
    mesh.rotation.set(rx, ry, rz)
    mesh.castShadow = true
    mesh.receiveShadow = true
    p.add(mesh)
    return mesh
  }

  function create(id) {
    const g = new THREE.Group()
    const mSkin = mat(0xf4cba8, 0.75)
    const mEye  = mat(0x1a1418, 0.2)
    const mGold = mat(0xf2c14e, 0.35, 0.4)
    const mCrim = mat(0xa61c2b, 0.65)

    // Corpo base humanoide estilizado
    let torsoCol = 0x262938
    let legCol   = 0x1d202b
    let hairCol  = 0x5c3a21

    if (id === 'hermione') {
      torsoCol = 0x262530; legCol = 0x2b2b34; hairCol = 0x6e4427
    } else if (id === 'dumbledore') {
      torsoCol = 0x4b2a6b; legCol = 0x3b1f54; hairCol = 0xf0eef2
    } else if (id === 'eleven') {
      torsoCol = 0xf2a7bd; legCol = 0x2d4e85; hairCol = 0x5e3c24
    } else if (id === 'dustin') {
      torsoCol = 0x2f6f9c; legCol = 0x3d4854; hairCol = 0x4d311d
    }

    // Pernas
    box(g, 0.2, 0.56, 0.2, mat(legCol), -0.14, 0.28, 0)
    box(g, 0.2, 0.56, 0.2, mat(legCol),  0.14, 0.28, 0)
    // Tronco
    box(g, 0.56, 0.66, 0.34, mat(torsoCol), 0, 0.88, 0)
    // Braços
    const armL = box(g, 0.16, 0.52, 0.16, mat(torsoCol), -0.37, 0.86, 0, 0, 0, 0.1)
    const armR = box(g, 0.16, 0.52, 0.16, mat(torsoCol),  0.37, 0.86, 0, 0, 0, -0.1)
    // Cabeça
    const head = new THREE.Group()
    head.position.set(0, 1.44, 0)
    g.add(head)
    box(head, 0.46, 0.46, 0.44, mSkin)
    box(head, 0.06, 0.06, 0.04, mEye, -0.1, 0.03, 0.22)
    box(head, 0.06, 0.06, 0.04, mEye,  0.1, 0.03, 0.22)

    // Detalhes específicos de cada personagem
    if (id === 'hermione') {
      // Cabelo castanho volumoso + cachecol Grifinória + livro
      box(head, 0.56, 0.22, 0.52, mat(hairCol), 0, 0.18, -0.02)
      box(head, 0.58, 0.42, 0.24, mat(hairCol), 0, -0.05, -0.18)
      box(g, 0.6, 0.12, 0.38, mCrim, 0, 1.18, 0)
      box(g, 0.62, 0.04, 0.4, mGold, 0, 1.18, 0)
      box(g, 0.26, 0.32, 0.08, mat(0x8e3b2e), 0.42, 0.72, 0.2, 0.2)
    } else if (id === 'dumbledore') {
      // Barba longa branca + chapéu de bruxo roxo com estrela dourada
      box(head, 0.32, 0.58, 0.12, mat(hairCol), 0, -0.34, 0.2)
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.07, 14), mat(0x4b2a6b))
      brim.position.y = 0.25
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.62, 12), mat(0x4b2a6b))
      hat.position.y = 0.58; hat.rotation.z = -0.15
      head.add(brim, hat)
      box(g, 0.07, 0.7, 0.07, mat(0x633b1f), 0.44, 0.9, 0.18, 0.4)
    } else if (id === 'eleven') {
      // Jaqueta azul aberta sobre vestido rosa + cabelo curto + waffle Eggo
      box(g, 0.16, 0.64, 0.38, mat(0x2d4e85), -0.22, 0.88, 0.01)
      box(g, 0.16, 0.64, 0.38, mat(0x2d4e85),  0.22, 0.88, 0.01)
      box(head, 0.5, 0.18, 0.48, mat(hairCol), 0, 0.18, -0.02)
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 12), mat(0xe6a844))
      w.position.set(0.42, 0.72, 0.22)
      w.rotation.x = Math.PI / 2
      g.add(w)
    } else if (id === 'dustin') {
      // Boné clássico (azul, branco e vermelho) + cachinhos + walkie-talkie
      box(head, 0.52, 0.16, 0.48, mat(0x215596), 0, 0.2, 0)
      box(head, 0.48, 0.06, 0.26, mat(0xd12836), 0, 0.15, 0.24)
      box(head, 0.54, 0.22, 0.22, mat(hairCol), 0, 0.02, -0.18)
      // Walkie-talkie na mão
      box(g, 0.1, 0.22, 0.08, mat(0x222429), 0.42, 0.78, 0.18)
      box(g, 0.02, 0.24, 0.02, mat(0xcfd6de), 0.44, 0.98, 0.18)
    }

    // Indicador flutuante dourado acima da cabeça (apaga após conversar)
    const marker = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      new THREE.MeshStandardMaterial({ color: 0xf2c14e, emissive: 0xd4961a, emissiveIntensity: 0.7, roughness: 0.25 })
    )
    marker.position.y = 2.35
    g.add(marker)

    g.userData = { head, armL, armR, marker }
    return g
  }

  return { create }
})()
