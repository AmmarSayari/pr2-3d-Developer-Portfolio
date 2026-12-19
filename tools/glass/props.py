"""Generate separate detailed objects for the weightless Experience room."""
from pathlib import Path
from math import cos, sin, pi
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree
import random
import bpy
import bmesh

root = Path(__file__).resolve().parents[2]
dest = Path.home() / "Portfolio Design Archive" / "Blender" / "props.blend"
dest.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
# Share a painted material; individual screens and printed surfaces retain UVs.
random.seed(123)
ivory, white, silver = (.84, .72, .55), (.92, .92, .99), (.35, .4, .5)
coal, black, gold = (.035,.045,.07), (.008,.012,.018), (1,.49,.035)
blue, cyan, red = (.04,.19,.8), (0,.78,.94), (.91,.063,.03)
mint, violet, kraft = (.04,.56,.29), (.45,.14,.88), (.62,.34,.15)
mat = bpy.data.materials.new("Orbit props")
mat.use_nodes = True
shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
shader.inputs["Roughness"].default_value = .44
paint = mat.node_tree.nodes.new("ShaderNodeVertexColor")
paint.layer_name = "Color"
mat.node_tree.links.new(paint.outputs[0], shader.inputs["Base Color"])


def finish(name):
    global color
    data = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.normal_update()
    # Short-range occlusion is baked in local coordinates so it stays locked
    # to each moving object without running SSAO on the entire phone display.
    tree=BVHTree.FromBMesh(bm)
    for vertex in bm.verts:
        normal=vertex.normal
        tangent=normal.orthogonal().normalized()
        bitangent=normal.cross(tangent)
        occ=0
        if not normal.length: continue
        for i in range(24):
            r=((i+.5)/24)**.5
            ray=normal*(1-r*r)**.5+(tangent*cos(i*2.4)+bitangent*sin(i*2.4))*r
            distance=tree.ray_cast(vertex.co+normal*.0018,ray,.22)[3]
            if distance is not None: occ+=1-distance/.22
        ao=max(.30,1-occ/24)**1.35
        for loop in vertex.link_loops:
            loop[color]=tuple(c*ao for c in loop[color][:3])+(1.,)
    bm.to_mesh(data)
    material=mat.copy()
    material.name=name+" finish"
    finishes={"Laptop":(.29,.56),"Tool":(.27,.48),"Pencil":(.51,.08),
              "Speaker":(.34,.23),"Headset":(.39,.04),"Cable":(.45,.07),
              "Blocks":(.25,.35),"Badge":(.56,.04)}
    roughness,metal=finishes.get(name,(.81,0))
    node=next(n for n in material.node_tree.nodes if n.type=="BSDF_PRINCIPLED")
    node.inputs["Roughness"].default_value=roughness
    node.inputs["Metallic"].default_value=metal
    data.materials.append(material)
    bpy.context.collection.objects.link(bpy.data.objects.new(name, data))
    bm.clear()
    color = bm.loops.layers.float_color.new("Color")


bm = bmesh.new()
color = bm.loops.layers.float_color.new("Color")


def solid(vertices, rgb, bevel=0):
    edges = set(e for vert in vertices for e in vert.link_edges)
    faces = set(f for e in edges for f in e.link_faces)
    for f in faces:
        for loop in f.loops:
            loop[color] = (*rgb, 1.)
    if bevel:
        result = bmesh.ops.bevel(bm, geom=list(edges)+list(vertices), offset=bevel,
                                 segments=3 if bevel > .01 else 1, affect="EDGES", clamp_overlap=True)
        faces.update(result["faces"])
    for f in faces:
        if f.is_valid:
            for loop in f.loops:
                loop[color] = (*rgb, 1.)


def box(center, size, rgb, bevel=0, angles=(0,0,0)):
    from mathutils import Euler
    m = Matrix.LocRotScale(Vector(center), Euler(angles), Vector(size))
    solid(bmesh.ops.create_cube(bm, size=1, matrix=m)["verts"], rgb, bevel)


def rod(a,b,r,rgb,r2=None,segments=12):
    vec = Vector(b)-Vector(a)
    m = Matrix.Translation((Vector(a)+Vector(b))/2) @ vec.to_track_quat('Z','Y').to_matrix().to_4x4()
    solid(bmesh.ops.create_cone(bm,cap_ends=True,segments=segments,radius1=r,
                                radius2=r if r2 is None else r2,depth=vec.length,matrix=m)["verts"],rgb)


def line(points,r,rgb):
    for a,b in zip(points,points[1:]):
        rod(a,b,r,rgb,segments=7)


def ball(p,r,rgb):
    solid(bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r, matrix=Matrix.Translation(p))["verts"], rgb)


# Continuous strips for curved forms and soft highlights.
from mathutils import Euler
from math import exp
import numpy as np

def surface(rows, rgb, closed=False, caps=False):
    verts = [[bm.verts.new(p) for p in row] for row in rows]
    n = len(verts[0])
    for i,(a,b) in enumerate(zip(verts,verts[1:])):
        for j in range(n if closed else n-1):
            k=(j+1)%n
            face=bm.faces.new((a[j],a[k],b[k],b[j]))
            face.smooth=True
            shade=rgb if isinstance(rgb,tuple) else rgb[i]
            for loop in face.loops:
                loop[color]=(*shade,1.)
    if caps:
        for ring in (verts[0][::-1],verts[-1]):
            face=bm.faces.new(ring)
            for loop in face.loops:
                loop[color]=(*(rgb if isinstance(rgb,tuple) else rgb[0]),1.)

def power(x,e):
    return abs(x)**e * (-1 if x<0 else 1)

def profile(rings,rgb,ex=.73,vertical=False):
    rows=[]
    for d,w,h in rings:
        row=[]
        for i in range(48):
            a=i*pi/24
            x,z=w*power(cos(a),ex),h*power(sin(a),ex)
            row.append((x,z,d) if vertical else (x,-d,z))
        rows.append(row)
    surface(rows,rgb,True,True)

def sweep(points,rgb,radius,wide=None,up=(0,0,1),count=8):
    path=list(map(Vector,points))
    rows=[]
    for i,p in enumerate(path):
        v=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        x=v.cross(Vector(up)).normalized()
        y=v.cross(x)
        e=.28 if wide else 1
        rows.append([p+x*radius*power(cos(2*pi*j/count),e)+y*(wide or radius)*power(sin(2*pi*j/count),e) for j in range(count)])
    surface(rows,rgb,True,True)

# Quest shell, visor gasket, woven straps, lenses and moulding seams.
porcelain=(.81,.804,.785)
woven=(.47,.44,.407)
profile([(-.56,.62,.336),(-.54,.744,.397),(-.46,.8,.43),(-.16,.84,.45)],(.017,.016,.018))
profile([(-.28,.828,.443),(-.24,.883,.47),(-.12,.9,.474),(.265,.9,.474),(.298,.88,.465)],porcelain)
profile([(.291,.879,.466),(.308,.877,.465)],(.16,.15,.146))
profile([(.306,.876,.464),(.33,.874,.463),(.359,.854,.45),(.387,.763,.409),(.41,.61,.319),(.428,.41,.212),(.439,.19,.1),(.44,.01,.008)],white)
sweep([(.933*cos(t*pi/48),.48+1.07*sin(t*pi/48),-.085*sin(t*pi/48)) for t in range(49)],woven,.017,.117,count=12)
sweep([(0,.675-.89*cos(t*pi/48),.086+.698*sin(t*pi/48)) for t in range(49)],woven,.017,.131,(1,0,0),12)
for s in (-1,1):
    box((s*.925,.278,0),(.071,.745,.251),porcelain,.035)
    rod((s*.90,-.071,0),(s*.963,-.071,0),.124,porcelain,segments=32)
    rod((s*.962,-.071,0),(s*.967,-.071,0),.015,silver)
    box((s*.946,.61,0),(.047,.038,.279),white,.011)
    for j in range(5):
        box((s*.899,.132+j*.014,.111),(.007,.006,.052),black)
    for dx,z in [(.36,-.123),(.361,-.257),(.489,-.185)]:
        x=dx*s
        for y,r,c in [(.432,.059,ivory),(.436,.052,black),(.441,.042,(.11,.105,.1)),(.443,.037,black),(.446,.026,(.009,.018,.031))]:
            rod((x,-.393,z),(x,-y,z),r,c,segments=20)
        ball((x-.012,-.448,z+.014),.006,white)
    rod((s*.56,-.393,.16),(s*.56,-.423,.16),.009,black)
for a in range(16):
    t=a*pi/8
    line([(.05*cos(t),-.442,.213+.02*sin(2*t)),(.05*cos(t+pi/8),-.442,.213+.02*sin(2*t+pi/4))],.004,silver)
finish("Headset")

# Flush LCDs and ink-printed, nonplanar pages. Separate texture draw per surface.
def sheet(name, image, pos, nx=1, ny=1, lit=False):
    data=bpy.data.meshes.new(name)
    pts=[pos(i/nx,j/ny) for j in range(ny+1) for i in range(nx+1)]
    faces=[(k,k+1,k+nx+2,k+nx+1) for j in range(ny) for i in range(nx) for k in [j*(nx+1)+i]]
    data.from_pydata(pts,[],faces)
    layer=data.uv_layers.new()
    for p in data.polygons:
        p.use_smooth=True
        for li in p.loop_indices:
            v=data.loops[li].vertex_index
            layer.data[li].uv=(v%(nx+1)/nx,v//(nx+1)/ny)
    ink=bpy.data.materials.new(name)
    ink.use_nodes=True
    nt=ink.node_tree
    bs=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
    tex=nt.nodes.new('ShaderNodeTexImage')
    tex.image=image
    nt.links.new(tex.outputs[0],bs.inputs["Base Color"])
    if lit:
        nt.links.new(tex.outputs[0],bs.inputs["Emission Color"])
        bs.inputs["Emission Strength"].default_value=.46
        bs.inputs["Roughness"].default_value=.24
    data.materials.append(ink)
    bpy.context.collection.objects.link(bpy.data.objects.new(name,data))

def photo(file):
    img=bpy.data.images.load(str(root/"public/assets/experience/iei/dossier"/file))
    img.scale(512,288)
    img.file_format='PNG'
    img.pack()
    return img

def paper(name,array):
    h,w=array.shape[:2]
    im=bpy.data.images.new(name,w,h)
    pixels=np.ones((h,w,4),dtype='float32')
    pixels[:,:,:3]=np.clip(array,0,1)
    im.pixels.foreach_set(pixels.ravel())
    im.pack()
    return im

alu=(.23,.247,.283)
box((0,0,.196),(1.874,.041,1.159),alu,.02)
box((0,-.022,.196),(1.859,.006,1.143),black,.003)
ball((0,-.025,.739),.01,coal)
screen=photo("website-preview.jpg")
sheet("LaptopLCD",screen,lambda u,v: (-.899+u*1.798,-.026,-.31+v*1.01),lit=True)
box((0,-.584,-.4),(1.877,1.169,.074),alu,.03)
box((0,-.414,-.363),(1.543,.642,.008),black,.004)
for s in (-1,1):
    rod((s*.59,-.035,-.368),(s*.84,-.035,-.368),.031,coal)
    for i in range(3):
        box((s*.938,-.144-i*.118,-.397),(.003,.085,.026),black,.001)
    for i in range(16):
        box((s*.845,-.129-.037*i,-.362),(.094,.009,.003),coal)
box((0,-.922,-.363),(.67,.41,.004),coal)
box((0,-.922,-.36),(.658,.397,.003),alu)
for j in range(6):
    for i in range(14):
        if j==5 and 4<=i<=9: continue
        x=(i-6.5)*.109
        y=-.149-.106*j
        box((x,y,-.351),(.097,.093,.025),(.018,.019,.022),.005)
        box((x-.021,y+.017,-.338),(.018,.009,.002),silver)
box((0,-.679,-.351),(.636,.093,.025),coal,.006)
finish("Laptop")
box((0,0,0),(1.805,.064,1.103),alu,.032)
box((0,-.033,0),(1.785,.009,1.085),black,.004)
ball((0,-.038,.507),.015,coal)
sheet("BlocksLCD",photo("platform/scenes-v2/lesson-conditions-v2.webp"),lambda u,v: (-.839+1.678*u,-.04,-.472+.944*v),lit=True)
rod((-.69,-.004,-.594),(.606,-.004,-.594),.028,porcelain)
rod((.606,-.004,-.594),(.681,-.004,-.594),.028,ivory,.005)
finish("Blocks")
# Slim laminated pass and fabric lanyard
box((0,0,-.22),(.78,.038,1.08),alu,.015)
box((0,-.021,-.22),(.755,.008,1.05),porcelain)
badge=np.full((384,256,3),.94)
yy,xx=np.mgrid[:384,:256]
for pos,c in [(95,(.56,.72,.9)),(41,(.14,.38,.81)),(-9,(.16,.23,.5))]:
    badge[yy<pos+37*np.sin(xx*.014+pos*.016-2)]=c
badge[332:]=(.22,.28,.394)
badge[322:325]=(.12,.28,.53)
for j in range(72):
    if random.random()>.4: badge[108:138,58+2*j:59+2*j]=(.09,.12,.21)
sheet("BadgePrint",paper("Pass",badge),lambda u,v:(-.37+.74*u,-.029,-.738+1.03*v))
box((0,-.031,.241),(.195,.019,.048),black,.009)
sweep([(.055*cos(t*pi/14),.061*sin(t*pi/14),.333+.098*sin(t*pi/14)) for t in range(29)],(.52,.38,.18),.015,up=(1,0,0))
box((0,0,.474),(.123,.07,.131),silver,.014)
ribbon=[(-.446+.446*cos(t*pi/32)+.081*sin(t*pi/32),.17*sin(t*pi/16),.55+.42*sin(t*pi/64)**2+.205*sin(t*pi/32)) for t in range(65)]
sweep(ribbon,(.015,.038,.205),.009,.081,(.42,.53,.75),12)
finish("Badge")

# Folder with irregular inserts, cord, label and bow
for j in range(12):
    box((random.uniform(-.035,.035),-.021*j,random.uniform(-.023,.023)),(1.574 if j==0 else 1.501,.019,1.122),random.choice([ivory,(.75,.66,.56),(.48,.32,.18)]) if j else kraft,.006,(0,random.uniform(-.044,.044),0))
box((-.029,-.244,0),(1.442,.014,1.147),(.48,.26,.102),.005)
box((-.38,-.242,.598),(.512,.015,.099),kraft,.004)
box((.274,-.257,.05),(.586,.008,.493),ivory)
sheet("FilesPrint",screen,lambda u,v:(.017+.516*u,-.263,-.12+.34*v))
for p in [-.246,-.217]:
    sweep([(p,-.27,.567),(p,-.264,-.571),(p,-.24,-.592),(p,.02,-.592),(p,.02,.64),(p,-.251,.64),(p,-.27,.567)],kraft,.012,up=(1,0,0))
for s in (-1,1):
    sweep([(-.239+s*.178*(1-cos(t*pi/16)),-.32+.024*sin(t*pi/8),.072*sin(t*pi/16)-.105*(1-cos(t*pi/16))) for t in range(33)],kraft,.011,up=(0,1,0))
    sweep([(-.235,-.322,0),(-.24+s*.097,-.361,-.18),(-.23+s*.091,-.368,-.428)],kraft,.01,up=(0,1,0))
    rod((-.761,-.29,s*.013),(.737,-.29,s*.013),.013,(.34,.185,.061))
ball((-.232,-.32,0),.035,kraft)
finish("Files")

# Printed map, gently buckled at folds
y,x=np.mgrid[:384,:512]
streets=np.full((384,512,3),(.786,.709,.625))
for i in range(33):
    a,b=random.randrange(512),random.randrange(384)
    streets[a%384:a%384+random.randrange(14,53),b:b+random.randrange(14,55)]=(.55,.639,.38)
for angle,step,width in [(.31,10,2),(-1.24,14,2),(.31,70,5),(-1.24,95,6),(-.57,125,4),(.83,119,5)]:
    u=x*cos(angle)+y*sin(angle)+5*sin(angle)*np.sin(y*.047)
    streets[u%step<width]=(.975,.932,.85)
d=abs(y-71-.44*x-36*np.sin(x*.018))
streets[d<11]=(.924,.873,.766)
streets[d<7]=(.31,.52,.734)
streets[::62,:]=(.63,.55,.46)
streets[:,::82]=(.63,.55,.46)
def map_pos(u,v):
    return ((u-.5)*2,.077*cos(11*u)+.127*sin(5*v+u*2),1.4*(v-.5))
sheet("MapPrint",paper("Districts",streets),map_pos,32,12)
for u,v,c in [(.282,.273,blue),(.65,.749,red),(.479,.57,gold)]:
    a,b,h=map_pos(u,v)
    rod((a,b,h),(a,b-.21,h),.009,silver)
    for t,r,end in [(.136,.059,.05),(.15,.05,.028),(.172,.028,.035),(.211,.045,.046)]:
        rod((a,b-t,h),(a,b-t-.031,h),r,c,end)
for u in (0,1):
    line([map_pos(u,i/12) for i in range(13)],.005,ivory)
finish("Map")

# Curled pages and print
ink=(.177,.256,.413)
page=np.full((384,640,3),(.937,.909,.855))
for x0 in [27,352]:
    for j in range(35):
        for k in range(random.randrange(8,12)):
            i=x0+22*k
            page[22+j*10:24+j*10,i:i+random.randrange(8,21)]=ink
    page[340:355,x0:x0+140]=ink
page[104:259,56:255]=(.95,.914,.887)
page[121:294,384:584]=(.95,.914,.887)
page[121:294:13,384:584]=silver
page[121:294,384:584:13]=silver
for i in range(180):
    j=int(128+min(i*1.2,(180-i)*1.6))
    page[j:j+3,i+64]=ink
    page[128:131,i+64]=ink
    j=int(192+34*sin(i*.069))
    page[j:j+4,i+393]=ink
def book(u,v):
    f=abs(u*2-1)
    return (u*2-1,-.19*sin(f*2.91)-.026*f*cos(v*4),1.28*(v-.5))
sheet("WorkbookPrint",paper("Geometry",page),book,32,4)
for s in (1,-1):
    for i in range(8):
        c=(.027,.084,.187) if i==7 else (random.uniform(.55,.79),.542,.424)
        rows=[]
        for k in range(17):
            a,b,_=book(.5+s*k/32,0)
            rows.append([(a*(1+.005*i),b+.042+i*.021-.026*abs(a)*cos(v*4),1.28*(v-.5)*(1+.004*i)) for v in (0,1)])
        surface(rows,c)
        for j in (0,1):
            surface([[(x,y,z),(x,y+.019,z)] for x,y,z in (r[j] for r in rows)],c)
        surface([[(x,y,z),(x,y+.02,z)] for x,y,z in rows[-1]],c)
finish("Workbook")
# Bluetooth conference speaker
profile([(-.18,.644,.52),(-.168,.723,.57),(-.116,.78,.6),(.008,.788,.609)],black,.68,True)
profile([(.006,.79,.61),(.029,.79,.61)],silver,.68,True)
profile([(.028,.789,.609),(.115,.747,.547),(.196,.583,.379),(.222,.305,.176),(.229,.001,.001)],coal,.68,True)
for i in range(-12,13):
    for j in range(1,9):
        x,y=i*.05+.023*(j%2),j*.051
        r=((x/.77)**2+(y/.576)**2)**.5
        if r>.88 or r<.25:continue
        z=.228-.093*r*r
        rod((x,y,z-.055),(x,y,z+.016),.014,black,segments=6)
for i in range(-1,2):
    x=i*.24
    rod((x,-.31,.13),(x,-.31,.204),.078,black,segments=20)
    rod((x-.027,-.31,.207),(x+.027,-.31,.207),.005,white)
    if i==1:rod((x,-.28,.207),(x,-.34,.207),.005,white)
rod((0,0,.226),(0,0,.235),.126,cyan,segments=32)
rod((0,0,.235),(0,0,.242),.114,black,segments=32)
finish("Speaker")

# Patch cable, strain relief and eight brass contacts
indigo=(.022,.061,.208)
cord=[(-.345+1.27*sin(a*.067)-.004*a,.09*sin(a*.12),.066+.321*sin(a*.134)-.012*a) for a in range(49)]
sweep(cord,indigo,.043,up=(0,1,0))
end=Vector(cord[-1])
rod(end,end-Vector((.084,0,0)),.047,alu)
rod(end-Vector((.084,0,0)),end-Vector((.19,0,0)),.055,indigo,.076)
box(end-Vector((.229,0,0)),(.143,.126,.133),indigo,.011)
box(end-Vector((.373,0,0)),(.155,.124,.15),silver,.007)
for i in range(8):
    box(end+Vector((-.412,-.064,-.057+i*.016)),(.071,.008,.009),(.805,.419,.125))
rod((-.41,0,.045),(-.31,0,.064),.054,alu)
rod((-.78,0,.044),(-.409,0,.044),.084,indigo,.052)
for i in range(5):
    x=-.52-.035*i
    rod((x,0,.044),(x-.012,0,.044),.077+i*.003,indigo)
box((-.784,0,.044),(.219,.156,.174),indigo,.021)
box((-.981,0,.044),(.237,.154,.19),silver,.009)
box((-.928,.064,.044),(.208,.093,.084),alu,.01,(0,0,.23))
for i in range(8):
    box((-1.046,-.08,-.035+.022*i),(.094,.01,.012),(.805,.419,.125))
finish("Cable")
rod((-.8,0,0),(.8,0,0),.056,(.79,.344,.025),segments=6)
rod((-.8,0,0),(-.909,0,0),.055,silver)
for i in range(5):
    x=-.814-i*.02
    rod((x,0,0),(x-.009,0,0),.058,alu)
rod((-.909,0,0),(-.987,0,0),.053,(.73,.181,.148))
rod((.8,0,0),(.96,0,0),.057,ivory,.006)
rod((.945,0,0),(1,0,0),.019,coal,.002)
finish("Pencil")
rod((-.9,0,0),(.16,0,0),.026,silver)
brass=(.574,.219,.017)
for a,b,r,q,c in [(.04,.13,.055,.069,brass),(.13,.173,.118,.119,brass),(.173,.256,.104,.075,brass),(.256,.333,.075,.12,brass),(.333,.793,.12,.125,black),(.793,.842,.125,.105,brass),(.842,.881,.104,.058,black)]:
    rod((a,0,0),(b,0,0),r,c,q,16)
for i in range(10):
    y,z=.12*sin(i*pi/5),.12*cos(i*pi/5)
    rod((.371,y,z),(.767,y,z),.009,coal,segments=6)
rod((-.942,0,0),(-.876,0,0),.006,coal,.029)
finish("Tool")

bm.free()
bpy.ops.export_scene.gltf(filepath=str(root/"public/portals/props.glb"),export_format="GLB",export_yup=True)
# Contact sheet of the exported models, kept outside the portfolio.
scene=bpy.context.scene
poses=[("Headset",.04,.65,-.25),("Laptop",.31,-.51,.15),("Blocks",.1,.24,-.43),("Badge",.1,.35,.35),("Workbook",.65,.45,-.28),("Map",.69,-.43,.37),("Files",.1,-.33,.34),("Speaker",.59,-.22,.21),("Cable",.26,-.18,.29),("Tool",.1,.3,.59),("Pencil",.1,-.4,-.49)]
for i,(key,rx,ry,rz) in enumerate(poses):
    for o in scene.objects:
        if o.name.startswith(key):
            o.location=((i%4-1.5)*2.56,0,(1-i//4)*2.22)
            o.rotation_euler=Euler((rx,-rz,ry),'YZX')
bpy.ops.object.camera_add(location=(0,-14,0),rotation=(pi/2,0,0))
scene.camera=bpy.context.object
scene.camera.data.type='ORTHO'
scene.camera.data.ortho_scale=10.38
scene.world=bpy.data.worlds.new("Space")
scene.world.color=(.029,.041,.07)
for p,c,e in [((4,-5,6),(1,.73,.54),680),((-5,-3,3),(.44,.65,1),280),((-2,3,6),(.59,.72,1),1150)]:
    bpy.ops.object.light_add(type='AREA',location=p)
    light=bpy.context.object
    light.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler()
    light.data.energy=e
    light.data.color=c
    light.data.size=5
scene.render.engine='CYCLES'
scene.cycles.samples=4
scene.cycles.use_denoising=True
scene.render.resolution_x=1440
scene.render.resolution_y=918
scene.render.resolution_percentage=100
scene.render.filepath=str(dest.with_name("props-review.png"))
bpy.ops.wm.save_as_mainfile(filepath=str(dest),relative_remap=False)
bpy.ops.render.render(write_still=True)
