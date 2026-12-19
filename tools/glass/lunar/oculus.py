import math, random
from math import *
from mathutils import Vector

def build(mesh, box):
    cx, cy = 1.15, -3.1
    count, steps = 40, 8
    pitch = 2*pi/count
    phase = pi/2 + .018
    rng = random.Random(179745)
    batches = {}

    def batch(key):
        return batches.setdefault(key, ([], []))

    def point(a,r,z):
        return (cx+r*cos(a),cy+r*sin(a),z)

    # Trace only the exposed section, top to bottom then radially out.
    # The profile is open across the ceiling contact and hidden rear.
    def strip(key,profile,a=phase,b=phase+2*pi,n=count*steps,loop=True):
        v,f=batch(key)
        start=len(v)
        width=len(profile)
        for i in range(n if loop else n+1):
            t=a+(b-a)*i/n
            v.extend(point(t,r,z) for r,z in profile)
        for i in range(n):
            p=start+i*width
            q=start+((i+1)%n if loop else i+1)*width
            for j in range(width-1):
                f.append((p+j,q+j,q+j+1,p+j+1))

    # The near arc presents its outside wall at the upper corners.
    strip("Barrel backing",[(4.890,2.950),(4.890,3.440)])
    strip("Upper silver rim",[(4.604,3.440),(4.600,3.436),(4.600,3.424),
                              (4.603,3.421),(4.609,3.421)])
    strip("Upper black seal",[(4.609,3.421),(4.609,3.408),(4.627,3.408)])
    strip("Seal retaining strip",[(4.627,3.024),(4.602,3.024),(4.602,3.018),(4.605,3.018)])
    strip("Lower black seal",[(4.605,3.018),(4.605,3.002)])
    strip("Lower polished bead",[(4.605,3.002),(4.600,3.002),(4.600,2.986),
                                  (4.605,2.981),(4.616,2.981)])
    strip("Lower shadow line",[(4.616,2.981),(4.616,2.970)])
    strip("Secondary turned step",[(4.616,2.970),(4.608,2.970),(4.608,2.955),
                                    (4.613,2.950),(4.655,2.950)])
    strip("Stepped lower flange",[(4.655,2.950),(4.655,2.961),(4.696,2.961)])
    strip("Outer reveal",[(4.696,2.961),(4.696,2.953),(4.708,2.953)])
    strip("Flange trim",[(4.708,2.953),(4.708,2.950),(4.726,2.950)])
    strip("Stepped lower flange",[(4.726,2.950),(4.890,2.950)])

    def fastener(a,z,radius):
        v,f = batch("Recessed steel fasteners")
        base = len(v)
        c,s = cos(a),sin(a)
        rot = rng.uniform(0,pi/3)
        n=6
        # Turned shoulder, burnished land and recessed hex drive.
        for depth,size in ((.001,.016),(-.001,.015),(-.003,.012),
                           (-.003,.006),(-.001,.005)):
            for j in range(n):
                t = rot+j*2*pi/n
                u = size*cos(t)
                r = radius+depth
                v.append((cx+r*c-u*s,cy+r*s+u*c,z+size*sin(t)))
        for row in range(4):
            p = base+row*n
            for j in range(n):
                h = (j+1)%n
                f.append((p+j,p+j+n,p+h+n,p+h))
        sv,sf = batch("Hex sockets")
        p = len(sv)
        sv.extend(v[-n:])
        sf.append(tuple(p+j for j in reversed(range(n))))

    def plate(key,a,r,gap):
        # Straight hairline joint with a small machined return.
        v,f=batch(key)
        rows=(3.023,3.408)
        for j,z in enumerate(rows):
            row=len(v)
            for k in range(steps+3):
                edge=k in (0,steps+2)
                if k<=1:
                    t=a+gap+k*.0006
                elif k>=steps+1:
                    t=a+pitch-gap-(steps+2-k)*.0006
                else:
                    t=a+gap+(pitch-2*gap)*(k-1)/steps
                p=len(v)
                v.append(point(t,r+.003 if edge else r,z))
                if j and k:
                    q=p-steps-3
                    f.append((q-1,p-1,p,q))
        # Shallow exposed returns along the recessed gasket only.
        for k in (0,steps+2):
            for j,z in enumerate(rows):
                t=a+gap if not k else a+pitch-gap
                p=len(v)
                q=row+(j-len(rows)+1)*(steps+3)+k
                v.append(point(t,4.626,z))
                if j:
                    side=(q-steps-3,p-1,p,q)
                    f.append(side if not k else side[::-1])

    for i in range(count):
        a = phase+i*pitch
        gap = .00105
        r = 4.615+rng.uniform(-.0007,.0007)
        key = rng.choice(("Silver A","Silver A","Silver B","Silver C"))
        plate(key,a,r,gap)
        strip("Joint gasket",[(4.625,3.408),(4.625,3.023)],a-.007,a+.007,1,False)
        for z in (3.065,3.364):
            fastener(a+.0105,z,r-.0008)
            fastener(a+pitch-.0105,z,r-.0008)

    materials = {
        "Barrel backing": ("343D47", .76, .43),
        "Joint gasket": ("10161D",.15,.56),
        "Secondary turned step": ("62717E",.94,.29),
        "Seal retaining strip": ("87939E",.94,.24),
        "Outer reveal": ("171D21",.4,.48),
        "Flange trim": ("85929E",.91,.29),
        "Upper silver rim": ("C0CBD5", .93, .23),
        "Upper black seal": ("13191F", .12, .58),
        "Lower black seal": ("101419", .08, .56),
        "Lower polished bead": ("67727D", .94, .26),
        "Stepped lower flange": ("586470", .87, .36),
        "Lower shadow line": ("20262C", .55, .42),
        "Silver A": ("939FAE", .9, .335),
        "Silver B": ("8896A5", .91, .35),
        "Silver C": ("9CA8B4", .92, .32),
        "Recessed steel fasteners": ("86929F", .89, .34),
        "Hex sockets": ("475563", .65, .46)
    }
    for key,(verts,faces) in batches.items():
        color,metal,rough = materials[key]
        mesh("Skylight | "+key,verts,faces,color,metal=metal,rough=rough,
             bevel=0,smooth=True)
