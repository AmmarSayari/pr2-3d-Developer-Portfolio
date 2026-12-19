import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from scene import *
start('home')
hall=group('LunarHall')
box(hall,'Deep space',(0,40,0),(500,.1,150),'020510')
ring(hall,'Pressure wall',(0,1,1),13,.2,9,'232935',open_front=True)
# Open the ceiling to space and align the sphere behind its rolled rim.
for r,d,z,h,name in [(12.9,7.56,4.82,.34,'Ceiling'),(5.42,.18,4.62,.18,'Oculus'),
                      (5.28,.09,4.53,.06,'Inner seal'),(5.55,.045,4.51,.04,'Outer seal')]:
    ring(hall,name,(1.25,1,z),r,d,h,'6a7783')
bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,radius=2.42,location=(6.58,29,11.1))
planet=bpy.context.object
planet.name='Globe'
planet.parent=hall
for f in planet.data.polygons:f.use_smooth=True
box(hall,'Floor',(0,0,-3.58),(29,29,.35),'444955')
ring(hall,'Floating dais',(.65,1,-2.97),6.85,6.849,.38,'59626a')
for i,r in enumerate([6.76,6.32,5.6]):
    ring(hall,'Light track '+str(i),(.65,1,-2.775),r,.04,.02,'ffb970',emit=2)
for i in range(25):
    a=(i/24)*pi
    box(hall,'Rib',(12.6*cos(a),1+12.6*sin(a),.75),(.08,.18,8),'333943')
for i in range(38):
    a=pi*i/37
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(10*cos(a),9*sin(a),-3.1))
    o=bpy.context.object
    o.parent=hall
    o.name='Regolith'
    o.scale=(random.uniform(.45,1.9),1.1,random.uniform(.5,1.7))
    for v in o.data.vertices:v.co*=random.uniform(.75,1.18)
for i in range(12):
    a=pi*i/11
    x,y=6.94*cos(a)+.65,6.94*sin(a)+1
    for r,z,h in [(.14,-2.77,.16),(.115,-2.58,.27),(.098,-2.4,.09)]:
        ring(hall,'Marker',(x,y,z),r,r*.96,h,'6e7777',n=16)
g=group('PortalArray')
shapes=[
('projects','13efff',[(0,315),(65,79),(360,0),(271,315),(17,332)]),
('experience','82fff4',[(0,498),(84,104),(362,0),(255,489),(10,516)]),
('education','ffdeb3',[(0,305),(77,99),(290,0),(263,399),(43,425)]),
('contact','ffb46b',[(0,365),(8,116),(281,0),(212,403)])]
for label,tint,points in shapes:
    w=max(x for x,y in points)
    h=max(y for x,y in points)
    n=len(points)
    base=[((x-w/2)/100,(h/2-y)/100) for x,y in points]
    # Cut crystal: broad back, long clear body, diamond facets and a polished lip.
    # Offset the back toward the outside to show depth from the fixed front view.
    bias={'projects':-.15,'experience':-.13,'education':.095,'contact':.105}[label]
    cuts=[(.915,.26),(.982,.23),(1,.19),(1,-.09),(.986,-.123),(.946,-.183),(.931,-.185),(.926,-.19)]
    vs=[(x*s+bias*(d+.19)*2.22,d,z*s-(d+.19)*.23) for s,d in cuts for x,z in base]
    faces=[(j*n+i,(j+1)*n+i,(j+1)*n+(i+1)%n,j*n+(i+1)%n) for j in range(len(cuts)-1) for i in range(n)]
    rim=mesh(g,label+'Rim',vs,faces,tint,metal=.75)
    bevel=rim.data.uv_layers.new()
    for poly in rim.data.polygons:
        layer=poly.index//n
        for ix,coord in zip(poly.loop_indices,[(0,layer/7),(0,(layer+1)/7),(1,(layer+1)/7),(1,layer/7)]):
            bevel.data[ix].uv=coord
    rim.location=((-3.2,-.15,-.5),(0,0,0),(2.96,0,0),(6,0,0))[len(g.children)//2]
    face=mesh(g,label+'View',vs[-n:],[tuple(reversed(range(n)))],'111722')
    face.location=rim.location
    uv=face.data.uv_layers.new()
    for loop in face.data.loops:
        x,y,z=face.data.vertices[loop.vertex_index].co
        uv.data[loop.index].uv=(.5+x*100/w,.5+z*100/h)
finish()
