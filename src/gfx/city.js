const City = (() => {
  function crowd(scene, count, placement, seated = false) {
    const cloth = [0x197e8b,0xef636c,0xffbc44,0x395184,0xf6ead0,0x9c4267]
    const skins = [0xb57354,0x754338,0xffc397,0xd79572]
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,6), new THREE.MeshStandardMaterial({roughness:.82}),count*10)
    mesh.castShadow = true
    mesh.frustumCulled = false
    scene.add(mesh)
    const color = new THREE.Color(), rig = new THREE.Object3D(), limb = new THREE.Object3D()
    rig.add(limb)
    let idx = 0, painted = false
    function part(c,x,y,z,w,h,d,angle=0,roll=0) {
      limb.position.set(x,y,z)
      limb.rotation.set(angle,0,roll)
      limb.scale.set(w,h,d)
      limb.updateMatrixWorld()
      mesh.setMatrixAt(idx,limb.matrixWorld)
      if (!painted) mesh.setColorAt(idx,color.setHex(c))
      idx++
    }
    return time => {
      idx=0
      for (let i=0;i<count;i++) {
        const phase=time*5.5+i*7.13, stride=Math.sin(phase)
        placement(rig,i,time)
        rig.scale.setScalar(.86+.055*(i%4))
        rig.updateMatrixWorld()
        const skin=skins[i%4], shirt=cloth[i%6], hair=i%3 ? 0x37242a : 0x91512a
        part(shirt,0,.97,0,.235,.36,.153)
        part(skin,0,1.41,0,.166,.196,.16)
        part(hair,0,1.51,-.035,.176,.135,.17)
        part(0x223551,0,.67,0,.2,.145,.147)
        for(const side of [-1,1]) {
          const a=side*stride
          part(skin,side*.24,seated?1.27+.08*a:.94,seated?0:-.11*a,.064,.285,.071,seated?0:a*.5,seated?-side*(.6+.37*a):side*.13)
          part(0x334366,side*.105,.4,seated ? 0 : .12*a,.092,.32,.09,seated ? 0 : -a*.42)
          part(0xffedd4,side*.105,.089,seated ? .05 : .05+.24*a,.093,.077,.154)
        }
      }
      mesh.instanceMatrix.needsUpdate=true
      painted=true
    }
  }

  function crab(scene) {
    const root=new THREE.Group()
    scene.add(root)
    const geo=new THREE.SphereGeometry(1,14,10)
    const shell=new THREE.MeshStandardMaterial({color:0xde4231,roughness:.34})
    const gold=new THREE.MeshStandardMaterial({color:0xffb82b,metalness:.42,roughness:.35})
    const ink=new THREE.MeshStandardMaterial({color:0x22172f})
    const pearl=new THREE.MeshBasicMaterial({color:0xfff2cf})
    function oval(parent,mat,x,y,z,w,h,d,roll=0) {
      const part=new THREE.Mesh(geo,mat)
      part.position.set(x,y,z)
      part.scale.set(w,h,d)
      part.rotation.z=roll
      part.castShadow=true
      parent.add(part)
      return part
    }
    oval(root,shell,0,.77,0,1.12,.69,.7)
    oval(root,gold,0,.56,.25,1.03,.45,.52)
    const claws=[]
    for(const side of [-1,1]) {
      oval(root,ink,side*.34,1.19,.5,.21,.25,.15)
      oval(root,pearl,side*.34-.04,1.27,.633,.06,.07,.03)
      for(let j=0;j<3;j++) oval(root,shell,side*(.74+j*.19),.35,.39-j*.31,.13,.46,.12,side*.67)
      const claw=new THREE.Group()
      claw.position.set(side*.83,.7,.18)
      root.add(claw)
      oval(claw,shell,side*.38,.25,0,.55,.16,.16,side*.56)
      oval(claw,shell,side*.8,.63,0,.415,.36,.3)
      for(const dir of [-1,1]) oval(claw,gold,side*.82+.21*dir,.91,0,.13,.32,.18,-dir*.45)
      claws.push(claw)
    }
    for(let i=-1;i<=1;i++){
      const spike=new THREE.Mesh(new THREE.ConeGeometry(.162,.38,6),gold)
      spike.position.set(i*.236,1.52-Math.abs(i)*.07,0)
      root.add(spike)
    }
    return {root, claws, hp:3, cooldown:0, active:false, phase:0}
  }
  return {crowd,crab}
})()
