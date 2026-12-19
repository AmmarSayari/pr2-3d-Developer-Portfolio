"""Build the polar receiver with Blender --factory-startup -b --python-exit-code 1."""
from pathlib import Path
from math import cos, sin, pi
from mathutils import Vector
import random
import bpy

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "public/portals/contact.glb"
EDIT = Path.home() / "Portfolio Design Archive" / "Blender" / "contact.blend"
OUT.parent.mkdir(exist_ok=True, parents=True)
EDIT.parent.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
random.seed(37)


def material(name, rgb, metal=0, emission=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb, 1)
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*rgb, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = 0.51
    if emission:
        shader.inputs["Emission Color"].default_value = (*rgb, 1)
        shader.inputs["Emission Strength"].default_value = emission
    return mat


steel = material("Anodized braces", (.048, .08, .14), .66)
alloy = material("Frosted aluminum", (.34, .43, .62), .58)
dish = material("Ceramic panels", (.63, .68, .83), .32)
snow = material("Powder", (.67, .81, 1.0))
stone = material("Ice basalt", (.032, .049, .079))
slate = material("Granite", (.065, .091, .144))
lamp = material("Station light", (1, .32, .045), emission=7)
beacon = material("Beacon", (1, .03, .01), emission=4)


def mesh(name, points, faces, mats, indices=None):
    data = bpy.data.meshes.new(name)
    data.from_pydata(points, [], faces)
    data.update()
    for mat in mats:
        data.materials.append(mat)
    if indices:
        for f, idx in zip(data.polygons, indices):
            f.material_index = idx
    obj = bpy.data.objects.new(name, data)
    bpy.context.collection.objects.link(obj)
    return obj


def tube(a, b, radius, mat=steel, n=7):
    direction = Vector(b) - Vector(a)
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=radius, depth=direction.length,
                                       location=(Vector(a) + Vector(b)) / 2)
    obj = bpy.context.object
    obj.rotation_euler = direction.to_track_quat("Z", "Y").to_euler()
    obj.data.materials.append(mat)
    return obj


def join(name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in bpy.context.scene.objects:
        if o.type == "MESH" and not o.name.startswith("Polar"):
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
    bpy.ops.object.join()
    bpy.context.object.name = "Polar_" + name
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")


def radial(r, a, z):
    return Vector((r * cos(a), r * sin(a), z))


# Station deck, bearing, floodlights and triangulated support pylon
tube((0, 0, -.1), (0, 0, .09), .84, steel, 32)
tube((0, 0, .09), (0, 0, .15), .74, alloy, 32)
tube((0, 0, .15), (0, 0, .19), .59, steel, 24)
tube((0, 0, .19), (0, 0, .76), .19, steel, 16)
tube((0, -.26, .79), (0, .26, .79), .21, alloy, 20)
for i in range(16):
    angle = 2 * pi * i / 16
    tube(radial(.79, angle, .09), radial(.79, angle, .23), .009)
    tube(radial(.79, angle, .23), radial(.79, angle + pi/8, .23), .009)
    if i % 2:
        tube(radial(.74, angle, .08), radial(.74, angle, .16), .038, lamp)
    else:
        tube(radial(.56, angle, .17), radial(.165, angle, .81), .039)
        tube(radial(.56, angle, .17), radial(.24, angle + pi/4, .67), .021, alloy)
# Access stairs, service module, rail posts and rim-mounted lamps.
for i in range(9):
    tube((.44+.043*i,-.48,.18-.018*i),(.44+.043*i,-.62,.18-.018*i),.017,alloy)
for x in [-1.1,-.94,1.06,1.29]:
    tube((x,0,-.1),(x,0,.145),.018,steel)
    tube((x,0,.135),(x,0,.16),.055,steel)
    tube((x,0,.159),(x,0,.17),.026,lamp)
for i in range(36):
    a=2*pi*i/36
    tube(radial(.79,a,.092),radial(.8,a,.142),.01,alloy)
join("Observatory")

# Dish faces into the open space on camera left. Local w is its optical axis.
w = Vector((-.439, -.245, .865)).normalized()
u = w.cross(Vector((0, 0, 1))).normalized()
v = w.cross(u)
vertex = Vector((0, 0, .985))


def polar(r, a, depth=0):
    return vertex + w * (.295 * r*r + depth) + r * (u * cos(a) + v * sin(a))


def surface(depth, mat, reverse):
    n = 64
    vertices = [vertex + w * depth]
    faces = []
    for j in range(10):
        for i in range(n):
            vertices.append(polar((j + 1)/10, i*2*pi/n, depth))
            a = j*n + i + 1
            b = j*n + (i+1)%n + 1
            f = (0, a, b) if not j else (a-n, a, b, b-n)
            faces.append(f[::-1] if reverse else f)
    obj = mesh("Paraboloid", vertices, faces, [mat])
    for p in obj.data.polygons:
        p.use_smooth = True


surface(0, dish, False)
surface(-.025, steel, True)
for i in range(48):
    a = 2*pi*i/48
    tube(polar(1, a, -.012), polar(1, a + pi/24, -.012), .021, alloy)
    if i % 2 == 0:
        tube(polar(.12, a, -.18), polar(1, a, -.04), .016, alloy)
        tube(polar(.12, a, -.18), polar(.62, a, -.025), .014)
        for j in range(5):
            tube(polar(j/5, a), polar((j+1)/5, a), .0045, steel, 4)
    if i % 16 == 0:
        tube(polar(.87, a), vertex + w*.85, .014)
tube(vertex + w*.78, vertex + w*.95, .06, steel, 12)
tube(vertex + w*.95, vertex + w*.995, .033, beacon)
tube((0, 0, .79), vertex - w*.05, .155)
for j in range(48):
    a=2*pi*j/48
    b=a+pi/24
    tube(polar(.66,a,-.07),polar(1,b,-.035),.008,steel,5)
    tube(polar(.33,a,-.14),polar(.66,b,-.07),.008,alloy,5)
    for r in [.35,.65,.82]:
        tube(polar(r,a,.003),polar(r,b,.003),.003,steel,4)
tube(vertex+w*.81,vertex+w*.87,.071,alloy,20)
join("Reflector")

# The ridge follows the silhouette in the approved polar scene at 1050x591.
# Depth varies across the rock face. Project snow and basalt from the front.
points, faces = [], []
crest=[(640,358),(661,344),(707,294),(727,286),(754,255),(784,265),
       (831,241),(857,249),(899,245),(923,245),(980,245),(1008,220),(1050,205)]
cols,rows=161,49
for i in range(cols):
    px=640+410*i/(cols-1)
    l,r=next((l,r) for l,r in zip(crest,crest[1:]) if l[0]<=px<=r[0])
    top=l[1]+(r[1]-l[1])*(px-l[0])/(r[0]-l[0])
    for j in range(rows):
        t=j/(rows-1)
        py=top+(358-top)*t
        depth=-2.5*t-.23*sin(px*.057+t*3)-.15*sin(px*.14-t*4)-random.uniform(0,.068)
        points.append(((px-915)/45,depth,(245-py)/45))
        if j and i:
            k=i*rows+j
            faces.append((k-rows-1,k-rows,k,k-1))
ridge=mesh("Polar_Ridge",points,faces,[stone])
uv=ridge.data.uv_layers.new()
for loop in ridge.data.loops:
    x,_,z=ridge.data.vertices[loop.vertex_index].co
    uv.data[loop.index].uv=((915+45*x)/1050,1-(245-45*z)/591)
bpy.ops.object.select_all(action="SELECT")
bpy.ops.wm.save_as_mainfile(filepath=str(EDIT))
bpy.ops.export_scene.gltf(filepath=str(OUT), export_format="GLB", export_yup=True)
