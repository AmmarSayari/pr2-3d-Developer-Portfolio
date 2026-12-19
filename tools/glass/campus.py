"""Camera-mapped K01 diorama. Build in a fresh Blender 5.2 background process.

The camera is at (0,7,0) in Three coordinates, looking down -Z. The principal
point matches the architectural vanishing point. K01 is a design illustration,
not a survey. Geometry is intentionally detailed only inside the flight envelope.
"""
from pathlib import Path
from math import sin, cos, pi, radians
from random import Random
from collections import defaultdict

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
ARCHIVE = Path.home() / "Portfolio Design Archive" / "Blender"
PUBLIC = ROOT / "public" / "portals"
PUBLIC.mkdir(parents=True, exist_ok=True)
ARCHIVE.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
rng = Random(2019)
rand = rng.uniform
tau = 2*pi
geometry = defaultdict(lambda: ([], []))
W,H,F,CX,CY=1672,941,1000,1296,349


def point(u,v,depth):
    """Unproject a point on the source onto a plane at the given depth."""
    return Vector(((u-CX)*depth/F, depth, 7+(CY-v)*depth/F))


def lift(u,v,h):
    return point(u,v,(7-h)*F/(v-CY))


def face(name,*points):
    vs,fs=geometry[name]
    fs.append(tuple(range(len(vs),len(vs)+len(points))))
    vs.extend(points)


def box(name,x,y,z,w,d,h):
    base = [(x,y,z),(x+w,y,z),(x+w,y+d,z),(x,y+d,z)]
    top = [(u,v,z+h) for u,v,_ in base]
    face(name,*top)
    for i in range(4):
        j=(i+1)%4
        face(name,base[i],base[j],top[j],top[i])


def branch(start,end,width,group="Trunks",n=6):
    a,b=Vector(start),Vector(end)
    axis=(b-a).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    rim=[width*(u*cos(t*tau/n)+v*sin(t*tau/n)) for t in range(n)]
    for i,p in enumerate(rim):
        q=rim[i-1]
        face(group,a+p,a+q,b+q*.65,b+p*.65)


def facade(side,x,y,n,h,levels):
    # Cast concrete exterior. Two depth planes at each window reveal,
    # separate balustrades, carved bands and overhanging parapets.
    name="Teaching wings"
    length=n*5.5
    start=x-12 if side<0 else x
    box(name,start+(.85 if side>0 else 0),y,.05,11.15,length,h*levels)
    for j in range(levels):
        z=.05+j*h
        edge=x-.95 if side<0 else x-.1
        box(name,edge,y,z,1.05,length,.65)
        box(name,edge,y,z+h-.55,1.05,length,.55)
        box("Cornices",edge-.04,y,z+h-.08,1.14,length,.1)
        for i in range(n):
            b=y+i*5.5
            box("Colonnade",edge,b,z,.95,.68,h)
            box("Cornices",edge,b+2.76,z,.7,.17,h)
            if j:
                for t in range(5):
                    box("Railings",x-side*.08,b,z+.66+t*.18,.045,5.5,.038)
                for t in (1.55,3.7):
                    box("Railings",x-side*.08,b+t,z+.65,.045,.045,.74)
        for i in range(3):
            a=start+.2+i*4
            box(name,a,y-.92,z,3.97,1.03,.93)
            box(name,a,y-.92,z+h-.9,3.97,1.03,.88)
            box(name,a,y-.92,z,.45,1.03,h)
            box("Glazing",a+.42,y-.34,z+.93,3.53,.36,h-1.8)
            box("Glazing",a+2.4,y-.48,z+.93,.09,.48,h-1.8)
            if j:
                for t in range(5):
                    box("Railings",a,y-.92,z+.94+t*.18,3.98,.045,.045)
    box(name,start,y-.91,levels*h,12,length+.9,.86)
    box("Cornices",start,y-.95,levels*h+.86,12,length+.96,.09)


facade(-1,-12.42,22.1,2,4.3,3)
facade(1,10.6,28,3,4.3,3)
for sign in (-1,1):
    for depth in (45,66,87):
        facade(sign,sign*12.25,depth,3,3.85,3)
box("Library",-35,130,.1,70,20,12)
for t in range(32):
    box("Library",-34+t*2.1,129,4,1.65,1,5)
box("Library",-9,129,10,24,4,3)
box("Skyline",-200,245,0,400,6,14)
face("Sky",point(-500,1300,420),point(2150,1300,420),
     point(2150,-500,420),point(-500,-500,420))

# Lower plaza, six stone treads, pool terrace and upper plaza.
box("Paths",-65,1,-.2,130,195,.2)
box("Paths",-3.3,16.76,0,6.15,6.94,.8)
box("Paths",-9,23.7,0,18,95,2.38)
for i in range(6):
    box("Stairs",-3.3,16.76-.29*(i+1),0,6.15,.29,.8*(6-i)/7)
for i in range(11):
    for x in (-4.25,1.8):
        box("Stairs",x,23.7-.26*(i+1),.8,1.18,.26,1.58*(11-i)/12)
for x in (-5.8,3.05):
    box("Planters",x,9.93,0,2.35,13.76,1.12)
    box("Planters",x-.05,9.93,1.12,2.45,13.76,.13)
    for i in range(9):
        box("Planters",x-.15,25+i*10,2.38,1.88,3.6,.39)
for x in (-11.4,9.66):
    box("Planters",x,13.5,0,2.48,20,.67)


def pool_ring(r1,z1,r2,z2,name="Pool"):
    for i in range(112):
        a,b=tau*i/112,tau*(i+1)/112
        face(name,*[(-.36+r*cos(t),20.7+r*sin(t),z)
                     for r,z,t in [(r1,z1,a),(r1,z1,b),(r2,z2,b),(r2,z2,a)]])


pool_ring(2.56,.79,2.56,1.39)
pool_ring(2.56,1.39,2.52,1.46)
pool_ring(2.52,1.46,2.1,1.46)
pool_ring(2.1,1.46,2.1,1.25)
pool_ring(2.1,1.31,.01,1.31,"Water")
for i in range(38):
    a=tau*i/38
    length=rand(.12,.5)
    prev=Vector((-.36,20.7,1.31))
    height=rand(.3,1)
    for j in range(1,8):
        f=j/7
        p=Vector((-.36+cos(a)*length*f*f,20.7+sin(a)*length*f*f,1.31+height*4*f*(1-f)))
        branch(prev,p,.012,"Jet",4)
        prev=p

def spray(p,w,h,group="Branches",segments=20):
    # A ragged convex crown, with layered scalloped margins so sunlight
    # and branches break the silhouette organically as the camera moves.
    rim=[]
    for i in range(segments):
        t=i*tau/segments
        s=rand(.8,1.17)
        rim.append(p+Vector((cos(t)*w*s,rand(-.13,.13)*w,sin(t)*h*s)))
    center=p+Vector((0,-w*.44,0))
    for i,r in enumerate(rim):
        face(group,center,rim[i-1],r)


def acacia(u,v,top,width,h=0):
    base=lift(u,v,h)
    crown=point(u,top,base.y)
    w=width*base.y/F
    fork=base.lerp(crown,.52)
    branch(base,fork,.037*w)
    for j in range(10):
        t=tau*j/10
        tip=crown+w*Vector((.66*cos(t),.47*sin(t),rand(-.19,.13)))
        branch(fork,tip,.017*w)
        spray(tip,w*.47,w*.2)
        for k in range(8):
            twig=tip+w*Vector((rand(-.38,.38),rand(-.23,.22),rand(-.16,.16)))
            spray(twig,w*.13,.076*w,segments=9)


def palm(u,v,top,w):
    base=lift(u,v,2.72)
    apex=point(u,top,base.y)
    branch(base,apex,.157)
    r=w*base.y/F
    for i in range(21):
        a=i*2.4
        radial=Vector((cos(a),sin(a),0))
        side=Vector((-sin(a),cos(a),0))
        lift_end=rand(-.79,.53)
        prev=apex
        for j in range(1,9):
            t=j/8
            p=apex+r*(radial*t+Vector((0,0,.4*sin(pi*t)+lift_end*t)))
            for k in (-1,1):
                tip=p+r*(side*k*.145+radial*.16-Vector((0,0,.14)))
                face("Fronds",prev,p,tip)
            prev=p


for args in [(844,846,602,155,1.24),(505,718,490,157,.62),(1596,788,637,134,1.2),
             (955,654,522,132,1.13),(1474,546,454,83,1.1),(1131,497,437,65,2.74),
             (1429,498,447,58,2.75),(21,786,95,335,.7)]:
    acacia(*args)
for args in [(1072,500,394,65),(1430,460,390,62),(1223,464,388,49),
             (1352,462,392,52),(1340,436,384,34),(1247,447,386,34)]:
    palm(*args)
for x in (-4.8,4.2):
    for i in range(78):
        spray(Vector((x+rand(-.85,.85),10+.16*i,1.63)),.76,.52,"Hedges",12)

for name,(vs,fs) in geometry.items():
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vs,[],fs)
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)

view=bpy.data.cameras.new("View")
view.sensor_fit="HORIZONTAL"
view.lens=F/W*36
view.shift_x=(W/2-CX)/W
view.shift_y=(CY-H/2)/W
view.clip_end=2000
cam=bpy.data.objects.new("View",view)
scene.collection.objects.link(cam)
cam.location=(0,0,7)
cam.rotation_euler=(radians(90),0,0)
scene.camera=cam
scene.render.resolution_x=W
scene.render.resolution_y=H
scene.render.resolution_percentage=100
# WebGL shares one projected shader and the existing WebP, no duplicate texture.
bpy.ops.export_scene.gltf(filepath=str(PUBLIC/"education.glb"),export_cameras=True,
                          export_materials="NONE",export_lights=False)
mat=bpy.data.materials.new("K01 camera projection")
mat.use_nodes=True
nodes=mat.node_tree.nodes
nodes.clear()
link=mat.node_tree.links.new

def node(kind,x,y):
    n=nodes.new("ShaderNode"+kind)
    n.location=(x,y)
    return n

p=node("NewGeometry",-1050,100)
diff=node("VectorMath",-820,100)
diff.operation='SUBTRACT'
link(p.outputs[0],diff.inputs[0])
diff.inputs[1].default_value=(0,0,7)
xyz=node("SeparateXYZ",-600,100)
link(diff.outputs[0],xyz.inputs[0])
uv=node("CombineXYZ",50,100)
for i,(channel,factor,offset) in enumerate([(0,F/W,CX/W),(2,F/H,1-CY/H)]):
    div=node("Math",-400,180-260*i)
    div.operation="DIVIDE"
    link(xyz.outputs[channel],div.inputs[0])
    link(xyz.outputs[1],div.inputs[1])
    add=node("Math",-180,180-260*i)
    add.operation="MULTIPLY_ADD"
    link(div.outputs[0],add.inputs[0])
    add.inputs[1].default_value=factor
    add.inputs[2].default_value=offset
    link(add.outputs[0],uv.inputs[i])
plate=node("TexImage",240,100)
plate.image=bpy.data.images.load(str(PUBLIC/"education.webp"))
plate.image.pack()
plate.extension='EXTEND'
link(uv.outputs[0],plate.inputs[0])
shader=node("Emission",570,100)
link(plate.outputs[0],shader.inputs[0])
link(shader.outputs[0],node("OutputMaterial",800,100).inputs[0])
for obj in scene.objects:
    if obj.type=="MESH":
        obj.data.materials.append(mat)
scene.render.engine="CYCLES"
scene.cycles.samples=2
scene.cycles.use_denoising=False
scene.view_settings.view_transform="Standard"
bpy.ops.wm.save_as_mainfile(filepath=str(ARCHIVE/"education.blend"))
for title,pos,zoom in [("K01 matched",(0,0,7),1),("K01 travel",(.05,.042,7.035),1/.95),
                       ("K01 crest",(0,.084,7.07),1/.914)]:
    cam.location=pos
    view.lens=F*zoom/W*36
    view.shift_x=(W/2-CX)*zoom/W
    view.shift_y=(CY-H/2)*zoom/W
    scene.render.filepath=str(ARCHIVE/(title+".png"))
    bpy.ops.render.render(write_still=True)
