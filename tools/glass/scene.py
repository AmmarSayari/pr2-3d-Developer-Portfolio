"""Shared Blender authoring helpers. Run from repository root with Blender 5.2."""
import bpy, os, math, random
from math import sin,cos,pi
from pathlib import Path
from mathutils import Vector
random.seed(42)
def start(name):
    global scene,root,assets
    scene=bpy.data.scenes.new(name)
    bpy.context.window.scene=scene
    assets=Path(__file__).resolve().parents[2]/'public'/'portals'
    root=Path(os.environ.get('PORTFOLIO_ART',str(Path.home()/'Portfolio Design Archive'/'Blender')))
    root.mkdir(exist_ok=True,parents=True)
    assets.mkdir(exist_ok=True,parents=True)

def group(name):
    o=bpy.data.objects.new(name,None)
    scene.collection.objects.link(o)
    return o

def mesh(parent,name,vs,faces,color,bevel=0,metal=.15,emit=0):
    m=bpy.data.meshes.new(name)
    m.from_pydata(vs,[],faces)
    m.update()
    o=bpy.data.objects.new(name,m)
    o.parent=parent
    scene.collection.objects.link(o)
    mid=f'{color}_{metal}_{emit}'
    mat=bpy.data.materials.get(mid)
    if mat is None:
        mat=bpy.data.materials.new(mid)
        rgb=tuple((c/255)**2.2 for c in bytes.fromhex(color))+(1,)
        mat.diffuse_color=rgb
        mat.use_nodes=True
        b=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        b.inputs['Base Color'].default_value=rgb
        b.inputs['Metallic'].default_value=metal
        b.inputs['Roughness'].default_value=.32
        b.inputs['Emission Color'].default_value=rgb
        b.inputs['Emission Strength'].default_value=emit
    m.materials.append(mat)
    if bevel:
        mod=o.modifiers.new('Edge polish','BEVEL')
        mod.width=bevel
        mod.segments=3
    return o

def box(g,name,p,size,col,b=.015,**kw):
    x,y,z=[a/2 for a in size]
    o=mesh(g,name,[(i*x,j*y,k*z) for k in (-1,1) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],[(3,2,1,0),(4,5,6,7)]+[(i,(i+1)%4,(i+1)%4+4,i+4) for i in range(4)],col,b,**kw)
    o.location=p
    return o

def ring(g,name,p,r,d,h,col,n=96,open_front=False,**kw):
    v=[(a*cos(i*2*pi/n),a*sin(i*2*pi/n),z) for a,z in [(r,-h/2),(r,h/2),(r-d,h/2),(r-d,-h/2)] for i in range(n)]
    f=[(j*n+i,j*n+(i+1)%n,((j+1)%4)*n+(i+1)%n,((j+1)%4)*n+i) for i in range(n) for j in range(4)]
    if open_front:
        f=f[:(n//2)*4]
    o=mesh(g,name,v,f,col,**kw)
    o.location=p
    return o
def finish():
    name=scene.name
    cam=bpy.data.cameras.new('View')
    cam.lens=36*16/16.72
    c=bpy.data.objects.new('View',cam)
    scene.collection.objects.link(c)
    c.location=(0,-16,0)
    c.rotation_euler=(pi/2,0,0)
    scene.camera=c
    bpy.ops.export_scene.gltf(filepath=str(assets/(name+'.glb')),use_active_scene=True,export_apply=True,export_format='GLB')
    bpy.data.libraries.write(str(root/(name+'.blend')),{scene},fake_user=True,compress=True)
    print(name,len(scene.objects),'objects exported',assets)
