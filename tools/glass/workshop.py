"""Build the editable workshop and web mesh in an isolated factory-startup Blender."""
from pathlib import Path
import bpy
from math import pi
from mathutils import Vector

root = Path(__file__).resolve().parents[2]
archive = Path.home() / 'Portfolio Design Archive' / 'Blender'
archive.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()


def finish(name, rgb, metal=.5, rough=.3, emit=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    shader.inputs['Base Color'].default_value = (*rgb,1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    if emit:
        shader.inputs['Emission Color'].default_value = (*rgb,1)
        shader.inputs['Emission Strength'].default_value = emit
    return m


pitch = finish('Carbon', (.014,.018,.024), .28)
steel = finish('Steel', (.16,.18,.21), .63)
ceramic = finish('Porcelain', (.76,.64,.51), .24)
floor = finish('Reflective deck', (.08,.09,.105), .7,.22)
teal = finish('Pilot', (0,.79,.96),0,.26,2)
orange = finish('Safety', (1,.33,.04),0,.26,4)
white = finish('Skylight', (.78,.88,1),0,.22,3)


def shape(name, p, size, mat, bevel=.015, parent=None, axle=False):
    if axle:
        bpy.ops.mesh.primitive_cylinder_add(vertices=24)
    else:
        bpy.ops.mesh.primitive_cube_add()
    obj=bpy.context.object
    obj.name=name
    obj.dimensions=size
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    obj.parent=parent
    obj.location=p
    obj.data.materials.append(mat)
    if bevel:
        edge=obj.modifiers.new('Milled edges','BEVEL')
        edge.width=bevel
        edge.segments=2
    return obj


def rail(name,a,b,w,d,mat,parent=None):
    a,b=Vector(a),Vector(b)
    delta=b-a
    bar=shape(name,(a+b)/2,(w,d,delta.length),mat,w*.12,parent)
    bar.rotation_euler=delta.to_track_quat('Z','Y').to_euler()


# Camera at (0,-16,1.1) looking along +Y. A small reveal between
# rear panels leaves the photographic lunar view visible through the bay.
shape('Rear wall',(-2,1,4),(21,.24,9),pitch)
shape('Window sill',(10.1,1,1.1),(3.3,.26,2.25),steel)
shape('Window lintel',(10.1,1,6.85),(3.3,.26,3.3),pitch)
shape('Deck',(0,-8,-.07),(26,20,.14),floor)
shape('Ceiling',(0,-8,8.42),(26,20,.18),pitch)
for side in (-1,1):
    shape('Side wall',(side*11.95,-8,4.2),(.22,20,8.4),pitch)
    for y in (.38,-4,-9,-14):
        x=10.4*side
        rail('Strut',(x,y,0),(x,y,7.8),.34,.45,steel)
        rail('Knee',(x,y,5.7),(x-2*side,y,7.7),.48,.45,steel)
        rail('Caution',(x-side*.18,y-.25,1.1),(x-side*.18,y-.25,3.4),.046,.04,orange)
    for z in (.15,.54,6.8):
        shape('Conduit',(side*11.8,-8,z),(.26,17,.23),steel)
    for x in (2,6,10):
        shape('Expansion joint',(side*x,-8,.001),(.018,18,.005),pitch,0)
        shape('Deck guide',(side*x,.4,.055),(.38,.16,.11),orange)
    shape('Support',(side*8.4,.52,3.6),(.31,.45,7.4),pitch)
    rail('Reinforcement',(side*8.34,.5,1.57),(side*7.03,.5,.14),.32,.36,steel)

for i in (-1,0,1):
    shape('Overhead casing',(i*2.63,.3,7.08),(2.65,.56,.34),steel)
    shape('Overhead light',(i*2.63,0,7.08),(2.44,.11,.11),white)


def hinge(name,pos,r,parent=None):
    h=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(h)
    h.parent=parent
    h.location=pos
    for y,ratio,depth,mat in [(0,1,.39,pitch),(-.22,.8,.09,steel),(-.28,.44,.03,teal),(-.32,.31,.06,pitch)]:
        obj=shape('Bearing',(0,y,0),(2*r*ratio,2*r*ratio,depth),mat,.009,h,True)
        obj.rotation_euler.x=pi/2
    return h


base=bpy.data.objects.new('Loader',None)
bpy.context.collection.objects.link(base)
base.location=(-8.75,-1.6,0)
for z,w,h,mat in [(0.1,1.4,.2,pitch),(.22,1.23,.10,steel),(.32,.86,.1,teal),(.40,.85,.13,pitch)]:
    shape('Turntable',(0,0,z),(w,w,h),mat,.02,base,True)
shoulder=hinge('Shoulder',(0,0,.62),.34,base)
rail('Upper',(0,0,0),(-.42,0,1.35),.45,.4,ceramic,shoulder)
rail('Hydraulic',(.32,0,.03),(-.12,0,1.22),.105,.13,steel,shoulder)
elbow=hinge('Elbow',(-.42,0,1.35),.3,shoulder)
rail('Forearm',(0,0,0),(.98,0,-.71),.36,.36,ceramic,elbow)
rail('Intake',(0,-.177,0),(.85,-.177,-.62),.06,.025,pitch,elbow)
wrist=hinge('Wrist',(.98,0,-.71),.21,elbow)
rail('Chuck',(0,0,0),(.27,0,-.24),.28,.26,steel,wrist)
for s in (-1,1):
    rail('Clamp',(.26,0,-.25),(.35+.17*s,0,-.37+.14*s),.082,.22,pitch,wrist)
    rail('Tip',(.35+.17*s,0,-.37+.14*s),(.52+.13*s,0,-.53+.09*s),.074,.19,steel,wrist)

# Merge all stationary parts and each rigid linkage by parent to minimize draw calls.
for joint in (None,base,shoulder,elbow,wrist):
    group=[o for o in bpy.context.scene.objects if o.type=='MESH' and o.parent==joint]
    bpy.ops.object.select_all(action='DESELECT')
    for obj in group:
        obj.select_set(True)
    bpy.context.view_layer.objects.active=group[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()

bpy.ops.export_scene.gltf(filepath=str(root/'public/portals/projects.glb'),export_format='GLB')
bpy.ops.object.camera_add(location=(0,-16,1.1),rotation=(pi/2,0,0))
camera=bpy.context.object
camera.data.lens=26.4
bpy.context.scene.camera=camera
for p,color in [((-6,-4,6),(1,.73,.54)),((5,-1,6),(.56,.8,1))]:
    bpy.ops.object.light_add(type='AREA',location=p)
    lamp=bpy.context.object.data
    lamp.energy=750
    lamp.size=5
    lamp.color=color
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(archive/'projects.blend'))
