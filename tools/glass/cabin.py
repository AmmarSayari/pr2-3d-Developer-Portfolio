import sys, os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from scene import *
start('experience')
hull=group('ObservationDeck')
# Looking along +Y in Blender. Four concentric cuts give the viewport depth.
# Match the unequal top and bottom rails and short chamfers in the room reference.
outline=[(21,180),(76,83),(179,2),(484,28),(545,156),(488,246),(79,287)]
loop=[((x-290)*.0294,(163-y)*.0294) for x,y in outline]
n=len(loop)
for j,(s,t,y1,y2,mat) in enumerate([(1,1.025,.35,.32,'cccccc'),(1.025,1.04,.32,.1,'545555'),(1.04,1.08,.1,-.04,'866852'),(1.08,1.16,-.04,-.14,'545555'),(1.16,1.19,-.14,-.29,'ffac67'),(1.19,2.7,-.29,-1,'383946')]):
    v=[(x*scale,y,z*scale) for scale,y in [(s,y1),(t,y2)] for x,z in loop]
    mesh(hull,'Window rib '+str(j),v,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],mat,metal=.65,emit=1 if j==4 else 0)
for i,(x,z) in enumerate(loop):
    end,high=loop[(i+1)%n]
    angle=math.atan2(high-z,end-x)
    for t in [.2,.5,.8]:
        p=(1.124*(x+(end-x)*t),-.23,1.124*(z+(high-z)*t))
        socket=box(hull,'Lamp housing',p,(.82,.13,.19),'14171d',.036,metal=.7)
        socket.rotation_euler.y=-angle
        light=box(hull,'Recessed strip',(p[0],-.304,p[2]),(.68,.03,.067),'ffd7aa',.011,emit=2)
        light.rotation_euler.y=-angle
box(hull,'Deck',(0,-2,-4.04),(28,10,.18),'695446')
space=group('Space')
bpy.ops.mesh.primitive_uv_sphere_add(segments=80,ring_count=48,radius=52,location=(2,42,-59.4))
earth=bpy.context.object
earth.name='Earth'
earth.parent=space
box(space,'Starfield',(0,110,0),(310,.2,260),'010211')
finish()
