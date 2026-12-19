import math, random
from math import cos, sin, pi


def build(mesh, box):
    cx, cy = 1.15, -3.1
    rng = random.Random(179745)
    batches = {}

    def strip(key, angles, profile, end=None, rake=False):
        verts, faces = batches.setdefault(key, ([], []))
        n = len(profile)
        start = len(verts)
        for i, a in enumerate(angles):
            for r, z in (end if i and end else profile):
                t=max(0.,(z+1.45)/4.41) if rake else 0.
                u=a+(.14-.038*cos(a))*cos(a)*t*t
                verts.append((cx + r*cos(u), cy + r*sin(u), z))
        for i in range(len(angles)-1):
            for j in range(n-1):
                k = start + i*n + j
                faces.append((k, k+n, k+n+1, k+1))

    def arc(a,b,count):
        return [a+(b-a)*i/count for i in range(count+1)]

    ceiling = [
        ("Inner graphite", "303031", .32, .59),
        ("Inner graphite variation", "2D2D2E", .32, .60),
        ("Charcoal graphite", "292A2B", .27, .63),
        ("Charcoal graphite variation", "2C2C2D", .28, .62),
        ("Outer graphite", "202123", .23, .68),
        ("Outer graphite variation", "232324", .24, .67)]
    walls = [
        ("Pressure wall graphite", "1B1E20", .32, .61),
        ("Pressure wall carbon", "191C1E", .31, .63),
        ("Pressure wall slate", "1D1F21", .32, .60)]
    groove = ("Recessed joints", "0C0D0F", .14, .78)
    edge = ("Graphite seam edges", "242322", .38, .49)

    def panel(key,a,b,gap,lip,p,q,steps):
        aa,bb = a+gap+lip,b-gap-lip
        strip(key,arc(aa,bb,steps),p)
        strip(edge,[a+gap,aa],q,p)
        strip(edge,[bb,b-gap],p,q)
        strip(groove,[a-gap,a+gap],q)

    rings = [(4.89,5.55,20,.075),(5.55,10.2,16,.075),(10.2,15.,12,.155)]
    z = 2.96
    for row,(ri,ro,count,phase) in enumerate(rings):
        pitch = 2*pi/count
        inner = ri + (.018 if row else 0)
        outer = ro - (.018 if row < 2 else 0)
        for i in range(count):
            a = phase+i*pitch
            r = (ri+ro)*.5
            key = ceiling[2*row+int(rng.random()<.35)]
            p = [(inner,z),(outer,z)]
            q = [(inner,z+.012),(outer,z+.012)]
            panel(key,a,a+pitch,.009/r,.006/r,p,q,(20,22,8)[row])
        if row < 2:
            strip(groove,arc(0,2*pi,256),
                  [(ro-.023,z+.001),(ro-.010,z+.017),
                   (ro+.010,z+.017),(ro+.023,z+.001)])

    # A continuous dark liner catches grazing rays at panel intersections.
    strip(groove,arc(0,2*pi,192),[(4.90,z+.030),(15.,z+.030)])
    radius = 14.9
    # Elliptical haunch tangent to the ceiling and to the lower cylinder.
    # Offset the reveal along the section normal so depth survives the turn.
    def course(depth):
        return [(10.218+(4.682+depth)*sin(t),-1.45+(4.41+depth)*cos(t))
                for t in arc(0,pi/2,25)] + [(radius+depth,-3.5)]
    skin=course(0.)
    bevel=course(.003)
    bed=course(.023)
    # Wider crown panels, narrower returns at the sides. Keep both
    # shoulders of each reveal registered across adjacent courses.
    stops=[-.797,-.31,.185,.726]+arc(.948,2*pi-.797,12)
    def joint(a):
        scale=.44+.56*min(1.,(cos(a)/.70)**2)
        return tuple(width*scale/radius for width in (.009,.013,.019))
    for left,right in zip(stops,stops[1:]):
        a,b=pi/2+left,pi/2+right
        g,h,w=joint(a)
        gb,hb,wb=joint(b)
        key = walls[rng.choice([0,0,0,1,2])]
        density=49 if -.80 <= left < .95 else 27
        strip(key,arc(a+w,b-wb,round((b-a)*density)),skin,rake=True)
        strip(edge,[a+h,a+w],bevel,skin,True)
        strip(edge,[b-wb,b-hb],skin,bevel,True)
        strip(groove,[a+g,a+h],bed,bevel,True)
        strip(groove,[b-hb,b-gb],bevel,bed,True)
        strip(groove,[a-g,a+g],bed,rake=True)

    for key,(verts,faces) in batches.items():
        name,color,metal,rough = key
        mesh(name,verts,faces,color,metal=metal,rough=rough,smooth=key in walls)
