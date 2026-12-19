import * as T from 'three'

function surface(kind) {
  const c=document.createElement('canvas')
  c.width=c.height=512
  const p=c.getContext('2d')
  if(kind==='solar'){
    p.fillStyle='#060a15'
    p.fillRect(0,0,512,512)
    for(let x=0;x<512;x+=32)for(let y=0;y<512;y+=32){
      p.fillStyle='hsl('+(215+Math.random()*10)+' 78% '+(19+Math.random()*11)+'%)'
      p.fillRect(x+1,y+1,30,30)
      p.fillStyle='#c3ebff35'
      for(let k=4;k<32;k+=8)p.fillRect(x+k,y,1,32)
    }
    for(let i=0;i<512;i+=64){
      p.fillStyle='#82b6e6'
      p.fillRect(i,0,3,512)
      p.fillRect(0,i,512,3)
    }
    const gleam=p.createLinearGradient(0,0,480,200)
    gleam.addColorStop(0,'#4367ff18')
    gleam.addColorStop(.45,'#478dff26')
    gleam.addColorStop(1,'#04042145')
    p.fillStyle=gleam
    p.fillRect(0,0,512,512)
  } else {
    p.fillStyle='#bb7730'
    p.fillRect(0,0,512,512)
    for(let i=0;i<3800;i++){
      const x=Math.random()*512,y=Math.random()*512
      p.fillStyle='hsl(38 80% '+(18+Math.random()*66)+'%)'
      p.beginPath()
      p.moveTo(x,y)
      p.lineTo(x+Math.random()*45-20,y+Math.random()*41)
      p.lineTo(x-12,y+Math.random()*19)
      p.fill()
    }
  }
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
export function satellite(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'})
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(21,1.75,.1,60)
  camera.position.z=19
  const bus=new T.Group()
  scene.add(bus)
  const metal=(color,shininess=40,map=null)=>new T.MeshPhongMaterial({color,shininess,map,side:T.DoubleSide,specular:0x787f83})
  const white=metal(0xe0e7eb),titanium=metal(0x697881),black=metal(0x151b26)
  const gold=metal(0xffeecc,22,surface('gold'))
  // Blue silicon absorbs most of the sunlight. Keep the moving reflection
  // confined to the outer panel, independent of the bright aluminum rails.
  const cells=new T.MeshPhongMaterial({
    map:surface('solar'),color:0xc3dafa,specular:0x030509,shininess:18,
    emissive:0x020922
  })
  const tip=cells.clone()
  const lit=new T.MeshBasicMaterial({color:0x86f9ff})
  const cube=new T.BoxGeometry()
  function add(parent,shape,mat,x,y,z){
    const mesh=new T.Mesh(shape,mat)
    mesh.position.set(x,y,z)
    parent.add(mesh)
    return mesh
  }
  function box(parent,x,y,z,w,h,d,mat){
    const m=add(parent,cube,mat,x,y,z)
    m.scale.set(w,h,d)
    return m
  }
  function tube(parent,x,y,z,r,l,mat,r2=r){
    return add(parent,new T.CylinderGeometry(r,r2,l,24),mat,x,y,z)
  }
  box(bus,0,0,0,1.88,1.62,1.45,gold)
  for(const s of [-1,1]){
    box(bus,0,s*.83,0,2,.095,1.58,white)
    box(bus,s*.94,0,0,.09,1.64,1.54,titanium)
    for(const z of [-.74,.74])box(bus,s*.9,0,z,.062,1.63,.06,white)
    tube(bus,s*1.22,0,0,.14,.65,titanium).rotation.z=Math.PI/2
    tube(bus,s*1.04,0,0,.24,.23,black).rotation.z=Math.PI/2
    const wing=new T.Group()
    bus.add(wing)
    wing.rotation.x=-.24
    for(let n=0;n<3;n++){
      const x=s*(2.11+1.29*n)
      box(wing,x,0,0,1.28,1.79,.085,titanium)
      box(wing,x,0,.05,1.22,1.72,.02,s===1 && n===2?tip:cells)
      for(const sign of [-1,1]){
        box(wing,x+sign*.626,0,.06,.027,1.8,.032,white)
        box(wing,x,sign*.878,.05,1.25,.036,.04,white)
      }
    }
    tube(bus,s*.69,.99,-.45,.17,.24,titanium)
    tube(bus,s*.69,1.18,-.45,.15,.17,black,.085)
  }
  box(bus,.35,.12,.8,.77,.98,.16,black)
  for(let k=0;k<9;k++)box(bus,.35,-.29+k*.1,.9,.65,.038,.05,titanium)
  box(bus,.49,-.57,.8,.39,.067,.06,lit)
  tube(bus,-.43,1.35,.26,.026,1.02,white)
  tube(bus,-.43,1.85,.26,.063,.08,lit)
  tube(bus,0,-1.08,0,.4,.47,titanium)
  const dish=new T.Group()
  dish.position.set(-.34,-.76,.94)
  dish.rotation.x=.78
  dish.rotation.y=-.36
  bus.add(dish)
  const profile=[]
  for(let i=0;i<=16;i++)profile.push(new T.Vector2(i*.06,i*i*.00138))
  add(dish,new T.LatheGeometry(profile,48),white,0,0,0).rotation.x=Math.PI/2
  add(dish,new T.TorusGeometry(.96,.026,8,48),titanium,0,0,.35)
  for(let j=0;j<3;j++){
    const anchor=new T.Group()
    dish.add(anchor)
    anchor.rotation.z=j*2*Math.PI/3
    tube(anchor,0,.45,.6,.022,1.07,black).rotation.x=-.51
  }
  tube(dish,0,0,.86,.11,.23,gold).rotation.x=Math.PI/2
  scene.add(new T.HemisphereLight(0xc1d4ff,0x778fbf,1.15))
  const sun=new T.DirectionalLight(0xffe1ba,3.1)
  sun.position.set(-5,-4,3)
  const rim=new T.DirectionalLight(0xbcdeff,2.8)
  rim.position.set(4,3,-2)
  scene.add(sun,rim)
  const jet=document.getElementById('jet')
  const glint=document.getElementById('glint')
  const point=new T.Vector3()
  function project(x,y,z){
    point.set(x,y,z).applyMatrix4(bus.matrixWorld).project(camera)
    return [(1+point.x)/2,(1-point.y)/2]
  }
  function place(node,x,y,z){
    const [left,top]=project(x,y,z)
    node.style.left=left*100+'%'
    node.style.top=top*100+'%'
  }
  let width=0
  return t=>{
    if(width!==canvas.clientWidth){
      width=canvas.clientWidth
      const px=Math.min(1120,width*Math.min(2,devicePixelRatio))
      renderer.setSize(px,px/1.75,false)
    }
    bus.rotation.set(.34+.14*Math.sin(t*.41),-.38+.18*Math.sin(t*.32),.33+.08*Math.cos(t*.37),'ZXY')
    sun.position.z=3+2*Math.sin(t*.71)
    const flash=Math.pow(Math.max(0,Math.cos(t*1.25)),24)
    tip.emissive.setRGB(.001+.018*flash,.003+.042*flash,.016+.08*flash)
    renderer.render(scene,camera)
    place(glint,5.31,.86,-.14)
    glint.style.opacity=.8*flash
    place(jet,-.69,1.25,-.45)
    jet.style.transform='translate(-50%,-100%) rotate('+(-bus.rotation.z)+'rad)'
    jet.style.opacity=Math.max(0,1-Math.abs(t%8-3)*3)*(.82+.18*Math.sin(t*60))
    return project(-.34,-1.32,1.55)
  }
}
