import math, random
from math import *
from mathutils import Vector

def build(mesh, box):
    batches={}
    def add(mat,verts,faces):
        v,f=batches.setdefault(mat,([],[]))
        k=len(v)
        for x,y,z in verts:
            if z < -1.6:
                x0=-6.95 if x<0 else 8.98
                x=(-7.08 if x<0 else 9.38)*21.2/19.8+(x-x0)*.73
                y=5.2+(y-3.8)*.73
                z=-2.4631+(z+2.65)*.65
            v.append((x,y,z))
        f.extend(tuple(k+i for i in face) for face in faces)

    shell=("363538",.81,.285,0.)
    black=("101216",.68,.36,0.)
    steel=("62636A",.88,.24,0.)
    bronze=("876044",.78,.28,0.)
    amber=("FF8C32",.24,.24,3.4)
    light=("FFE0A0",.08,.18,8.)
    core=("FFF1CF",.04,.16,13.)
    socket=("44362D",.79,.32,0.)
    pedestal=("28272A",.79,.29,0.)
    lip=("955B34",.84,.28,0.)

    def lathe(mat,origin,profile,yaw=0.,tilt=0.,n=48):
        x,y,z=origin
        c,s=cos(yaw),sin(yaw)
        ct,st=cos(tilt),sin(tilt)
        verts,faces,rings=[],[],[]
        for r,h in profile:
            ring=[]
            for i in range(n if r else 1):
                a=2*pi*i/n
                u,v=r*sin(a),-r*cos(a)
                w=v*ct+h*st
                ring.append(len(verts))
                verts.append((x+c*u-s*w,y+s*u+c*w,z+h*ct-v*st))
            rings.append(ring)
        for a,b in zip(rings,rings[1:]):
            for i in range(n):
                j=(i+1)%n
                if len(a)==1: faces.append((a[0],b[j],b[i]))
                elif len(b)==1: faces.append((a[i],a[j],b[0]))
                else: faces.append((a[i],a[j],b[j],b[i]))
        add(mat,verts,faces)


    def flush(label):
        for i,(mat,(v,f)) in enumerate(batches.items()):
            mesh(label+"_%02d"%i,v,f,*mat,smooth=mat in (shell,black,steel,pedestal,lip))
        batches.clear()

    for x in (-6.95,8.98):
        o=(x,3.8,-2.65)
        yaw=atan2(-x,19.8)+(.43 if x<0 else -.43)
        # One spun cap flows into the lower barrel without a horizontal joint.
        dome=[(0,-.228),(.293,-.228),(.302,-.214),(.311,-.12),
              (.319,.23),(.319,.558)]
        dome += [(.319*cos(i*pi/32),.558+.332*sin(i*pi/32)) for i in range(1,16)]
        lathe(shell,o,dome+[(0,.89)],n=56)
        # Roll the shoe into the deck. The mounting sole remains at Z -2.67.
        def foot(mat,profile):
            lathe(mat,o,[(r,(z+2.4631)/.65) for r,z in profile])
        foot(pedestal,[(0,-2.67),(.322,-2.67),(.329,-2.659),(.329,-2.641),
             (.327,-2.632),(.321,-2.623),(.312,-2.617),(.305,-2.607),
             (.302,-2.595),(.300,-2.588),(0,-2.588)])
        foot(lip,[(.323,-2.644),(.330,-2.644),(.331,-2.640),(.330,-2.635),
                  (.324,-2.634),(.323,-2.644)])
        # A rounded, recessed opal insert with a continuous amber perimeter.
        def contour(w,h,r,d):
            ring=[]
            for j,(sx,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
                for k in range(6):
                    t=(j+k/5)*pi/2
                    u=sx*(w-r)+r*cos(t)
                    v=sz*(h-r)+r*sin(t)
                    ring.append((x+d*sin(yaw)+u*cos(yaw),
                                 o[1]-d*cos(yaw)+u*sin(yaw),o[2]+.611+v))
            return ring
        prev=contour(.135,.148,.076,.194)
        for mat,w,h,r,d in [(shell,.124,.128,.060,.262),
                            (shell,.110,.115,.047,.312),
                            (socket,.101,.107,.041,.333),
                            (bronze,.094,.100,.037,.334),
                            (amber,.086,.091,.032,.330)]:
            curr=contour(w,h,r,d)
            add(mat,prev+curr,[(j,(j+1)%24,24+(j+1)%24,24+j) for j in range(24)])
            prev=curr
        add(core,prev+[(x+.330*sin(yaw),o[1]-.330*cos(yaw),o[2]+.611)],
            [(24,j,(j+1)%24) for j in range(24)])
        flush("Beacon_L" if x<0 else "Beacon_R")

    o=(-9.70,6.,-.66)
    yaw=atan2(10.,22.)+.27
    # Upright wall insert. Retain the wall datum and yaw. Each successive
    # chamfered perimeter steps inward to the slightly recessed opal face.
    def panel_ring(lo,hi,h,d,r):
        # Size about the diffuser axis for a 7 x 33 px mounted aperture.
        lo,hi=(.0035+(u-.0035)*.886 for u in (lo,hi))
        h*=.886
        r*=.886
        return [(o[0]+u*cos(yaw)+d*sin(yaw),o[1]+u*sin(yaw)-d*cos(yaw),o[2]+z)
                for u,z in ((lo+r,-h),(hi-r,-h),(hi,-h+r),(hi,h-r),
                            (hi-r,h),(lo+r,h),(lo,h-r),(lo,-h+r))]
    prev=panel_ring(-.109,.060,.239,-.006,.006)
    add(black,prev,[tuple(reversed(range(8)))])
    for mat,lo,hi,h,d,r in [
        (black,-.109,.060,.239,.005,.006),
        (bronze,-.105,.056,.235,.009,.005),
        (black,-.049,.052,.233,.009,.004),
        (bronze,-.044,.049,.229,.012,.004),
        (amber,-.038,.045,.223,.010,.003)]:
        curr=panel_ring(lo,hi,h,d,r)
        add(mat,prev+curr,[(j,(j+1)%8,8+(j+1)%8,8+j) for j in range(8)])
        prev=curr
    add(light,prev,[tuple(range(8))])
    flush("Sconce")
    # Shell mounting datum. Both luminous surfaces face local -Z.
    o=(0.,0.,0.)
    # Inverse projection of the white optical footprint on the measured tangent
    # plane. Clock the insert with the shortest rotation from -Z to the normal.
    def edge(i):
        u,v=sin(tau*i/64),-cos(tau*i/64)
        a=(.167179*u-.089551*v)/.048268
        b=(.201447*u+.180816*v)/.048268
        return u,v,1/sqrt(a*a+b*b)
    ring=[edge(i) for i in range(64)]
    add(("FFF9EC",.02,.22,16.),[(0,0,0)]+[(u*r,v*r,0) for u,v,r in ring],
        [(0,1+(i+1)%64,1+i) for i in range(64)])
    # Coplanar edge light and flush infill. No exposed vertical sidewall.
    # Downlight_02 is the ceiling patch. Bind the adjacent shell finish here.
    for mat,inner,outer in [(amber,1,1.025),(("636263",.12,.68,.13),1.025,None)]:
        strip=[]
        for u,v,r in ring:
            for d in (r*inner,r*outer if outer else .310):
                strip.append((d*u,d*v,0))
        add(mat,strip,[(i,(i+2)%128,(i+3)%128,i+1) for i in range(0,128,2)])
    lathe(black,o,[(0,.006),(.309,.006),(.309,.018),(.302,.024),(0,.024)],n=64)
    flush("Downlight")
