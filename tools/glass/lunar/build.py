"""Build the nine independent 05A assemblies. Run with Blender --background --factory-startup."""
import bpy
import importlib
import sys
import math
from mathutils import Vector
from pathlib import Path

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
sys.path.insert(0, str(here.parent))
import scene as kit

kit.start("lunar")
parts = "oculus shell ridge stones dais deck lamps planet crystal".split()
placements = [(-3.185,0,-.425),(.14,0,.195),(2.82,0,-.24),(5.85,0,-.325)]
names = ['projects','experience','education','contact']
def mesh(name, verts, faces, color, metal=0, rough=.5, emit=0, bevel=0, smooth=False):
    assert verts and faces and all(math.isfinite(f) for v in verts for f in v)
    assert all(0 <= k < len(verts) for face in faces for k in face)
    obj=kit.mesh(parent,name,verts,faces,color,bevel,metal,emit)
    mat=obj.data.materials[0]
    mat.node_tree.nodes.get("Principled BSDF").inputs["Roughness"].default_value=rough
    if smooth:
        for poly in obj.data.polygons:
            poly.use_smooth=True
    if part=='crystal':
        obj.location=placements[next(i for i,x in enumerate(names) if name.startswith(x))]
    if name.startswith("Downlight"):
        obj.location=(10.124178,4.023096,2.603002)
        obj.rotation_mode='QUATERNION'
        obj.rotation_quaternion=Vector((0,0,-1)).rotation_difference(Vector((-.2700364,-.18619925,-.94467467)))
    return obj

def box(name, center, size, color, metal=0, rough=.5, emit=0, bevel=0):
    return kit.box(parent,name,center,size,color,bevel,metal=metal,emit=emit)

for part in parts:
    parent=kit.group('Lunar_'+part)
    importlib.import_module(part).build(mesh, box)
    print(part, len(parent.children), sum(len(o.data.loop_triangles) for o in parent.children))
kit.finish()
