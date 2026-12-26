const Coast = (() => {
  function build(scene) {
    const strips = []
    function band(left, right, height, material, cols = 1) {
      const geo = new THREE.PlaneGeometry(right - left, 160, cols, 100)
      const mesh = new THREE.Mesh(geo, material)
      mesh.rotation.x = -Math.PI / 2
      mesh.position.set((left + right) / 2, height, -56)
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      scene.add(mesh)
      const attr = geo.attributes.position
      attr.setUsage(THREE.DynamicDrawUsage)
      strips.push({ attr, base: attr.array.slice(), step: cols + 1 })
      return mesh
    }
    const road = Tex.boardwalk()
    road.repeat.set(1, 16)
    band(-4.8, 4.8, 0, new THREE.MeshStandardMaterial({ map: road, roughness: .87 }))
    const sand = Tex.sand()
    sand.repeat.set(3, 34)
    band(4.8, 17, -.04, new THREE.MeshStandardMaterial({ map: sand }))
    band(-14, -4.8, -.015, new THREE.MeshStandardMaterial({ color: 0xe2d8bf }))
    band(-78, -14, -.045, new THREE.MeshStandardMaterial({ color: 0x64965c }))
    const sea = new THREE.ShaderMaterial({
      uniforms: { clock: { value: 0 }, travel: { value: 0 }, night: { value: 0 } },
      vertexShader: `varying vec2 vUv;
        void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vUv;
        uniform float clock,travel,night;
        void main(){
          float y=vUv.y*160.+travel;
          float x=vUv.x*76.;
          float shore=x-1.7-.46*sin(y*.44+clock)-.35*sin(clock*1.7+y*.13);
          if(shore<0.) discard;
          float wave=sin(y*2.+sin(x*3.+clock)+clock);
          float ripples=sin(shore*3.3+clock*2.+wave*.5);
          vec3 sea=mix(vec3(.12,.85,.72),vec3(.015,.28,.52),smoothstep(0.,18.,shore));
          sea+=.045*wave+.04*ripples;
          float foam=1.-smoothstep(.08,.5,shore);
          foam+=smoothstep(.82,1.,ripples)*exp(-.37*shore)*.84;
          sea=mix(sea,vec3(.92,1.,.96),clamp(foam,0.,1.));
          sea=mix(sea,vec3(.46,.82,.92),smoothstep(28.,98.,vUv.y*160.-24.));
          gl_FragColor=vec4(mix(sea,sea*vec3(.38,.06,.22),night),1.);
          #include <encodings_fragment>
        }`
    })
    band(11, 87, -.018, sea)
    for (const x of [-4.66,4.66]) band(x-.075,x+.075,.022,new THREE.MeshStandardMaterial({color:0xfff1bc}))
    const skyCanvas = document.createElement('canvas')
    skyCanvas.width = 512
    skyCanvas.height = 256
    const ctx = skyCanvas.getContext('2d')
    const sky = new THREE.CanvasTexture(skyCanvas)
    sky.encoding = THREE.sRGBEncoding
    let shade = -1
    function paintSky(t) {
      const key = Math.round(t * 48)
      if (key === shade) return
      shade = key
      const gradient = ctx.createLinearGradient(0,0,0,155)
      gradient.addColorStop(0,'#197dca')
      gradient.addColorStop(.6,'#76d8f4')
      gradient.addColorStop(1,'#fff4da')
      ctx.fillStyle = gradient
      ctx.fillRect(0,0,512,256)
      const rng = Util.rng(31)
      ctx.filter = 'blur(2px)'
      for (let i=0;i<10;i++) {
        const x=rng()*540-20, y=12+rng()*82
        for (let k=0;k<7;k++) {
          ctx.fillStyle='rgba(255,253,235,.26)'
          ctx.beginPath()
          ctx.ellipse(x+k*7,y+4*rng(),10+rng()*9,2+rng()*7,0,0,Math.PI*2)
          ctx.fill()
        }
      }
      ctx.filter = 'none'
      const dusk = ctx.createLinearGradient(0,0,0,120)
      dusk.addColorStop(0,'#100f29')
      dusk.addColorStop(.68,'#56214f')
      dusk.addColorStop(1,'#e04239')
      ctx.globalAlpha=t
      ctx.fillStyle=dusk
      ctx.fillRect(0,0,512,256)
      ctx.globalAlpha=1
      sky.needsUpdate=true
    }
    paintSky(0)
    scene.background=sky
    let origin=0
    const path = s => 7*Math.sin(s*.044)+2.8*Math.sin(s*.083)
    const offset = z => path(origin-z)-path(origin)
    function update(dist,time,blend) {
      origin=dist
      road.offset.y=dist*.1
      sand.offset.y=dist*34/160
      sea.uniforms.clock.value=time
      sea.uniforms.travel.value=dist
      sea.uniforms.night.value=blend
      paintSky(blend)
      for(const {attr,base,step} of strips) {
        for(let i=0;i<attr.count;i+=step) {
          const dx=offset(-56-base[3*i+1])
          for(let j=i;j<i+step;j++) attr.setX(j,base[3*j]+dx)
        }
        attr.needsUpdate=true
      }
    }
    return { update, offset }
  }
  return { build }
})()
