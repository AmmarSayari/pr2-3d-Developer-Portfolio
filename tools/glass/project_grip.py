"""Glass sample and articulated parallel-jaw end effector. Run with factory startup."""
import bpy
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector

target = Path(__file__).resolve().parents[2]/'public'/'portals'
proof = Path.home()/'Portfolio Design Archive'/'Blender'
proof.mkdir(exist_ok=True,parents=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
scene = bpy.context.scene

def material(name,rgb,metal=0,rough=.25,emit=0):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    p=next(n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
    p.inputs['Base Color'].default_value=(*rgb,1)
    p.inputs['Metallic'].default_value=metal
    p.inputs['Roughness'].default_value=rough
    p.inputs['Emission Color'].default_value=(*rgb,1)
    p.inputs['Emission Strength'].default_value=emit
    return m

steel=material('Titanium',(.44,.39,.36),.86,.24)
chrome=material('Machined',(.78,.75,.7),.95,.14)
graphite=material('Graphite',(.07,.065,.06),.76,.25)
void=material('Seal',(.006,.005,.007),.12,.58)
rubber=material('Elastomer',(.022,.021,.025),.03,.62)
shell=material('Ceramic',(.78,.66,.51),.28,.22)
pilot=material('BlueLED',(.01,.89,.92),0,.24,2)
ink=material('Tint',(.004,.028,.035),.34,.38)
glass=material('Optical',(.02,.66,.68),.55,.09,.12)
glint=material('Rim',(.24,.94,1),.45,.14,.78)

def group(name):
    obj=bpy.data.objects.new(name,None)
    bpy.context.collection.objects.link(obj)
    return obj

def finish(o,mat,bevel=0):
    o.parent=parent
    o.data.materials.append(mat)
    if bevel:
        b=o.modifiers.new('Fillet','BEVEL')
        b.width=bevel
        b.segments=2
        b.harden_normals=True
        o.modifiers.new('Face weights','WEIGHTED_NORMAL')
    return o

def slab(name,vertices,y,d,mat,edge):
    n=len(vertices)
    coords=[(x,a,z) for a in [y-d/2,y+d/2] for x,z in vertices]
    faces=[list(range(n)),list(range(n*2-1,n-1,-1))]
    faces.extend((i,i+n,n+(i+1)%n,(i+1)%n) for i in range(n))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(coords,[],faces)
    mesh.update()
    o=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o
    o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    o.select_set(False)
    return finish(o,mat,edge)

def tube(a,b,r,mat,edge=.008,n=40):
    a,b=Vector(a),Vector(b)
    if r>.6:
        n=max(n,80)
    bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=(b-a).length,location=(a+b)*.5,calc_uvs=False)
    o=bpy.context.object
    if r>.6:
        for f in o.data.polygons:
            f.use_smooth=len(f.vertices)==4
    o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
    return finish(o,mat,edge)

def fastener(pos,normal,r):
    p=Vector(pos)
    v=Vector(normal).normalized()*r
    for a,b,w,m,n in [(-.16,.05,1.25,void,12),(.04,.17,1,chrome,12),(.16,.18,.51,void,6)]:
        tube(p+a*v,p+b*v,w*r,m,.003 if m==chrome else 0,n)

parent=group('Crystal')
def ring(c):
    x,z,b=4-c,2.25-c,.65-c*.53
    return [(-x+b,z),(x-b,z),(x,z-b),(x,-z+b),(x-b,-z),(-x+b,-z),(-x,-z+b),(-x,z-b)]

slab('Obsidian',ring(.335),.035,.54,ink,.035)
coords=[]
profiles=[(0,.24),(0,.04),(.145,-.235),(.375,-.33),(.455,-.27),(.46,-.17)]
for offset,y in profiles:
    coords.extend((x,y,z) for x,z in ring(offset))
faces=[]
for j in range(len(profiles)-1):
    a=j*8
    for i in range(8):
        k=(i+1)%8
        faces.append((a+i,a+k,a+k+8,a+i+8))
mesh=bpy.data.meshes.new('Bevel')
mesh.from_pydata(coords,[],faces)
mesh.update()
o=bpy.data.objects.new('Facets',mesh)
bpy.context.collection.objects.link(o)
finish(o,glass)
for delta,y in [(.012,-.005),(.145,-.24),(.38,-.338)]:
    for i,(x,z) in enumerate(ring(delta)):
        u,w=ring(delta)[i-1]
        tube((x,y,z),(u,y,w),.008,glint,0,6)

for side in (-1,1):
    parent=group('PortJaw' if side==-1 else 'StarboardJaw')
    def cut(points,y,d,mat,edge):
        slab('Jaw',[(x*side,z) for x,z in points],y,d,mat,edge)
    profile=[(4.025,1.46),(4.21,1.74),(4.41,1.52),(4.74,1.08),(4.74,.57),(4.62,.42),
             (4.62,-.42),(4.74,-.57),(4.74,-1.08),(4.41,-1.52),(4.21,-1.74),(4.025,-1.46)]
    cut(profile,.04,1.34,steel,.045)
    for s in [-1,1]:
        def shape(points,y,d,m,e):
            cut([(a,b*s) for a,b in points],y,d,m,e)
        shape([(4.43,.59),(4.58,.8),(4.58,1.29),(4.22,1.72),(4.05,1.77),(3.24,1.57),(3.24,1.45),(4.15,1.45),(4.36,1.22)],-.465,.59,steel,.035)
        shape([(4.29,.75),(4.3,1.21),(4.16,1.48),(3.16,1.48),(3.16,.9),(4.08,.7)],-.5,.34,rubber,.068)
        shape([(4.08,.72),(4.27,.75),(4.27,1.31),(4.16,1.47),(4.02,1.45)],-.03,.65,rubber,.032)
        fastener((4.50*side,-.766,.99*s),(0,-1,0),.11)
        fastener((4.39*side,-.766,1.31*s),(0,-1,0),.068)
        for i in range(4):
            x=3.31+.115*i
            tube((x*side,-.671,1.026*s),(x*side,-.671,1.37*s),.018,void,0,10)
        fastener((4.735*side,0,.8*s),(side,0,0),.104)
    for z in (-.3,.3):
        tube((side*3.45,.606,z),(4.29*side,.606,z),.115,chrome)

parent=group('Actuator')
tube((-3.6,.642,0),(3.99,.642,0),.33,graphite)
origin=Vector((3.7,.61,0))
axis=Vector((1,.82,.36)).normalized()
normal=axis.cross(Vector((0,0,1))).normalized()
up=normal.cross(axis).normalized()
for a,b,r,m,n in [(0,.8,.78,void,56),(.48,.89,.92,steel,64),(.88,1.2,1.05,graphite,64),
                   (1.2,1.245,1.04,chrome,64),(1.24,1.53,1.06,graphite,64),(1.52,2.12,.98,void,64),
                   (1.59,1.68,1.005,pilot,64),(1.7,2.01,1,graphite,64),(2,3.95,1.13,shell,16),
                   (2.05,2.18,1.14,shell,48),(3.86,4.92,.92,graphite,64),(4.31,4.36,.94,chrome,64),
                   (4.55,5.14,1.18,graphite,16),(4.65,5,1.32,shell,12),(4.99,9.4,1.31,shell,12)]:
    tube(origin+axis*a,origin+axis*b,r,m,.025,n)
for t,r,count in [(1.03,1.05,12),(2.62,1.11,8),(5.25,1.28,8)]:
    for i in range(count):
        d=normal*cos(i*2*pi/count)+up*sin(i*2*pi/count)
        fastener(origin+t*axis+d*r,d,.069 if t<2 else .103)

def bearing(p,r):
    v=Vector((0,-1,0))
    for a,b,w,m in [(-1.18,1,1.02,graphite),(-.75,.77,1.08,shell),(.96,1.06,.86,chrome),(1.04,1.15,.8,graphite),(1.14,1.17,.6,pilot),(1.16,1.24,.53,void),(1.23,1.28,.38,steel)]:
        tube(p+a*r*v,p+b*r*v,r*w,m,.044,48)
    for i in range(10):
        fastener(p+1.15*r*v+Vector((cos(pi*i*.2),0,sin(pi*i*.2)))*.69*r,v,.08)
joint=origin+axis*9.5
hip=Vector((13.8,10,-3.2))
bearing(joint,1.74)
bearing(hip,2)
delta=(hip-joint).normalized()
for a,b,w,m in [(0,1.6,1.32,graphite),(1.5,2.4,1.24,chrome),(2.4,2.66,1.47,steel),(2.64,8,1.44,shell),(8,9,1.41,graphite),(9,(hip-joint).length,1.37,shell)]:
    tube(joint+a*delta,joint+delta*b,w,m,.065,12)
for p in [Vector((-1.7,.18,-.7)),Vector((-1.58,-.23,-.66))]:
    tube(joint+p+delta*.9,hip+p-delta*1.2,.167,chrome,.025,24)
for a,b,r,m in [(0,.65,2.87,graphite),(.65,.91,2.57,steel),(.9,1.4,2.09,void),(1.39,1.56,2,pilot),(1.56,2.83,1.95,shell)]:
    tube((hip.x,hip.y,a-6),(hip.x,hip.y,b-6),r,m,.046)

for g in [o for o in scene.objects if o.type=='EMPTY']:
    parts=list(g.children)
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts:o.select_set(True)
    bpy.context.view_layer.objects.active=parts[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()

bpy.ops.export_scene.gltf(filepath=str(target/'project-grip.glb'),export_format='GLB',export_texcoords=False)
bpy.ops.object.camera_add(location=(0,-16,0),rotation=(pi/2,0,0))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=16
for p,size,color,power in [((-4,-4,5),4,(1,.84,.68),520),((5,2,4),3,(.75,.88,1),700),
                          ((-4,1,-3),2,(.28,.89,.92),280),((3,-4,-4),1.5,(.95,.76,.66),240),
                          ((0,-7,1),7,(.81,.91,1),360),((13,0,10),8,(1,.86,.69),2800),
                          ((14,14,5),7,(.45,.77,1),3000)]:
    bpy.ops.object.light_add(type='AREA',location=p)
    l=bpy.context.object
    l.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
    l.data.energy=power
    l.data.color=color
    l.data.shape='RECTANGLE'
    l.data.size=size
    l.data.size_y=.38
scene.world.color=(.035,.038,.044)
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=True
scene.render.resolution_x=1280
scene.render.resolution_y=720
scene.render.resolution_percentage=100
scene.render.filepath=str(proof/'grip-proof.png')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(proof/'project-grip.blend'))
bpy.ops.render.render(write_still=True)

# Secondary portrait plate for the Home portal, using this same rig.
scene.camera.location=(-12,-33,6)
look=Vector((7.25,4,1.0))
scene.camera.rotation_euler=(look-scene.camera.location).to_track_quat('-Z','Y').to_euler()
scene.camera.data.ortho_scale=26
scene.render.resolution_x=864
scene.render.resolution_y=1120
# Contact shadow on the deck. The projected backdrop is behind the robot.
bpy.ops.mesh.primitive_plane_add(size=11,location=(hip.x,hip.y,-6.001))
shade=bpy.context.object
shadow=material('Contact',(0,0,0))
shade.data.materials.append(shadow)
tree=shadow.node_tree
uv=tree.nodes.new('ShaderNodeTexCoord')
distance=tree.nodes.new('ShaderNodeVectorMath')
distance.operation='DISTANCE'
distance.inputs[1].default_value=(.5,.5,0)
tree.links.new(uv.outputs['UV'],distance.inputs[0])
ramp=tree.nodes.new('ShaderNodeValToRGB')
ramp.color_ramp.elements[0].position=.16
ramp.color_ramp.elements[1].position=.50
ramp.color_ramp.interpolation='EASE'
tree.links.new(distance.outputs['Value'],ramp.inputs[0])
mix=tree.nodes.new('ShaderNodeMixShader')
black=tree.nodes.new('ShaderNodeEmission')
black.inputs[1].default_value=.001
transparent=tree.nodes.new('ShaderNodeBsdfTransparent')
tree.links.new(ramp.outputs[0],mix.inputs[0])
tree.links.new(black.outputs[0],mix.inputs[1])
tree.links.new(transparent.outputs[0],mix.inputs[2])
tree.links.new(mix.outputs[0],next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
bpy.ops.mesh.primitive_plane_add(size=2,location=look+(look-scene.camera.location).normalized()*17)
plate=bpy.context.object
plate.rotation_euler=scene.camera.rotation_euler
plate.scale=(24,13.5,1)
bg=material('Photo',(1,1,1))
plate.data.materials.append(bg)
tree=bg.node_tree
image=tree.nodes.new('ShaderNodeTexImage')
image.image=bpy.data.images.load(str(target/'projects.webp'))
node=tree.nodes.new('ShaderNodeEmission')
tree.links.new(image.outputs[0],node.inputs[0])
tree.links.new(node.outputs[0],next(n for n in tree.nodes if n.type=='OUTPUT_MATERIAL').inputs[0])
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=95
scene.render.filepath=str(target/'projects-portal.webp')
bpy.ops.render.render(write_still=True)
