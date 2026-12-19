import math, random
from math import *
from mathutils import Vector


def build(mesh, box):
    rng = random.Random(1797456)
    palette = [
        ("292F37", .88, .216),
        ("303843", .90, .192),
        ("222931", .86, .245),
        ("363C44", .87, .237),
        ("272F39", .91, .182),
        ("303741", .89, .214),
        ("222831", .88, .225),
        ("192128", .58, .37),
        ("647180", .92, .162),
        ("343E49", .86, .275),
    ]
    batches = [([], []) for _ in palette]

    def face(k, points):
        v, f = batches[k]
        n = len(v)
        v.extend(points)
        f.append(tuple(range(n, n + len(points))))

    def panel(x0, x1, y0, y1, k):
        gap = .005
        # Wider shoulders on the periodic expansion courses.
        b = .012 if r % 3 == 0 else .009
        a = x0 + (0 if x0 == -16 else gap)
        c = x1 - (0 if x1 == 16 else gap)
        d = y0 + (0 if y0 == -13 else .008)
        e = y1 - (0 if y1 == 11 else .008)

        def ring(inset, drop):
            t = inset * 1.55
            return [(x, y, -2.66 - drop)
                    for x, y in ((a+inset, d+t), (c-inset, d+t),
                                 (c-inset, e-t), (a+inset, e-t))]
        top = ring(b, 0)
        shoulder = ring(.003, .00035)
        lip = ring(0, .007)
        toe = ring(0, .014)
        low = ring(0, .055)
        face(k, top)
        for i in range(4):
            j = (i + 1) % 4
            face(8 if i in (0,3) else 9, [shoulder[i], shoulder[j], top[j], top[i]])
            face(7, [lip[i], lip[j], shoulder[j], shoulder[i]])
            face(7, [low[i], low[j], lip[j], lip[i]])
            if i in (0, 3) and (d > -13 if i == 0 else a > -16):
                dx, dy = (-gap*2, 0) if i == 3 else (0, -.016)
                face(7, [toe[i], (toe[i][0]+dx,toe[i][1]+dy,toe[i][2]),
                         (toe[j][0]+dx,toe[j][1]+dy,toe[j][2]), toe[j]])
        face(7, low[::-1])

    rows = [-13, -11.15, -9.06, -6.48, -4.62, -3.18,
            -1.12, 1.06, 3.21, 5.32, 7.27, 9.19, 11]
    for r, (y0, y1) in enumerate(zip(rows, rows[1:])):
        cuts = [-16]
        phase = (0.60, -1.05, 0.56, -0.86)[r % 4]
        pitch = (3.18, 3.55, 3.23, 3.38)[r % 4]
        for n in range(-5, 6):
            x = phase + n * pitch + rng.uniform(-.14, .14)
            if -14.7 < x < 14.7:
                cuts.append(x)
        cuts.append(16)
        last = -1
        for x0, x1 in zip(cuts, cuts[1:]):
            k = rng.randrange(7)
            if k == last:
                k = (k + 2) % 7
            panel(x0, x1, y0, y1, k)
            last = k

    box("Floor | recessed joint bed", (0, -1, -2.731),
        (32, 24, .106), "192128", metal=.58, rough=.37)
    for i, (verts, faces) in enumerate(batches):
        if not faces:
            continue
        color, metal, rough = palette[i]
        name = ("Floor | brushed slab " if i < 7 else
                "Deck | recessed seams " if i == 7 else "Floor | honed edges ")
        obj = mesh(name + str(i+1), verts, faces, color,
                   metal=metal, rough=rough)
        uv = obj.data.uv_layers.new(name="Brushed metal")
        # Each full plate has its own UV rectangle. Trim stays on the border.
        corners = ((0,0),(1,0),(1,1),(0,1))
        for loop in obj.data.loops:
            uv.data[loop.index].uv = corners[loop.vertex_index % 4] if i < 7 else (0,0)

    # Map the footprints onto the flat deck once. Relief rises vertically.
    rng = random.Random(829364)
    def ease(t):
        t=max(0,min(1,t))
        return t*t*(3-2*t)

    def deposit(left, nx, ny, count):
        label = "West" if left else "East"
        v,f=[],[]
        original=[]
        fines=random.Random(3518 if left else 2134)
        for j in range(ny+1):
            for i in range(nx+1):
                s=(i+(rng.uniform(-.18,.18) if 0<i<nx else 0))/nx
                t=j/ny
                row=(852 if left else 881)+t*(133 if left else 104)
                if left:
                    span=min(357,327+25*sin(10*t+1.5)+18*sin(22*t)+25*t)
                else:
                    span=min(189,152+44*t+20*sin(13*t+2)-9*sin(32*t))
                inset=-48+s*(span+48+rng.uniform(-1.6,1.6))
                u=inset if left else 1672-inset
                depth=4256/(row-470)
                x,y=(u-836)*depth/1600,depth-16
                shore=10+7*sin(6*x)+4*cos(14*x)+rng.uniform(-4,4)
                a=ease((t*(133 if left else 104)-shore)/30)
                b=ease((span-inset+6)/76)
                relief=.067+.024*sin(7*x+4*y)+.018*cos(10*y-3*x)
                relief+=.018*sin(18*x-9*y)+rng.uniform(-.023,.023)
                h=a*b*relief-.003
                original.append((x,y,-2.66+h))
                if left:
                    # Shallow lobes wind around the toe of the foreground rock.
                    fringe=shore*.65+6+8*cos(.037*u)+5*sin(.081*u+1.3)
                    cover=ease((row-852-fringe)/46)
                    h=cover*b*relief-.003
                # Small pockets accumulated against the inner stone toes.
                anchor=875 if left else 906
                pocket=exp(-((row-anchor)/14)**2)
                limit=357 if left else 189
                offset=max(0,limit-2-span)*pocket*s**3
                inset+=offset
                x+=offset*depth/1600*(1 if left else -1)
                h+=.022*pocket*ease((limit-inset)/26)*ease((inset-limit+112)/48)
                # Bury the free edge of each pocket instead of leaving a raised lip.
                h=(h+.003)*ease((1-s)*nx/2.1)-.003
                # Thin the deposit and interrupt the outer skirt with bare patches.
                margin=(1-s)*nx
                rake=1.4*sin(21*y+5*x)+fines.uniform(-1.7,1.7)
                taper=ease((margin+rake)/5.5)
                contact=exp(-((row-anchor)/9)**2)*ease((limit-inset)/30)
                h=(h+.003)*(.38+.19*fines.random())*taper-.002
                h+=.006*contact*ease(margin/2)
                h+=.004*fines.uniform(-1,1)*ease(margin/2)*ease(t*ny/3)
                if left:
                    # Keep a continuous fine layer below the rock, with a
                    # ragged taper on the aisle side and overscan at left.
                    apron=ease((row-862-5*sin(.048*u))/29)
                    inset+=max(0,354-span-offset)*apron*s**4
                    inset-=32*(1-s)**4
                    x=(inset-836)*depth/1600
                    drift=.026+.010*sin(5*x+6*y)+.006*cos(9*x-3*y)
                    edge=ease((margin+.6*rake)/4.5)
                    h=max(h,apron*edge*drift-.0025)+apron*edge*(.007+.004*sin(16*y+7*x))
                    # Loose fines settle into the last section of the transverse joint.
                    pocket=exp(-((y+6.48+.035*sin(29*x))/.135)**2)
                    h+=.014*pocket*ease(margin/1.65)*ease((7-margin)/3)
                if i==nx or not j: h=-.003
                v.append((x,y,-2.66+h))
                if i and j:
                    d=len(v)-1
                    c,b0,a0=d-1,d-nx-1,d-nx-2
                    pair=[(a0,c,d),(a0,d,b0)] if rng.random()<.5 else [(a0,c,b0),(b0,c,d)]
                    f.extend(pair if left else [tri[::-1] for tri in pair])
        mantle=mesh("Regolith | "+label+" mantle",v,f,"282C34",rough=.96,smooth=True)
        # Store powder concentration along the estimated boulder toes in U.
        trace=([(0,884),(80,889),(170,884),(255,878),(322,874)] if left else
               [(1515,905),(1570,912),(1640,903),(1670,905)])
        uv=mantle.data.uv_layers.new(name="Dust concentration")
        values=[]
        for x,y,z in v:
            col=836+1600*x/(16+y)
            row=470+4256/(16+y)
            foot=trace[0][1] if col<trace[0][0] else trace[-1][1]
            for (a,b),(c,d) in zip(trace,trace[1:]):
                if a<=col<=c:
                    foot=b+(d-b)*(col-a)/(c-a)
            falloff=exp(-((row-foot-4+2*sin(13*x))/13)**2)
            values.append((falloff*ease((z+2.66)/.009),0.0))
        for loop in mantle.data.loops:
            uv.data[loop.index].uv=values[loop.vertex_index]
        chips=[([],[]) for _ in range(3)]
        for _ in range(count):
            tri=rng.choice(f)
            p,q,r=[Vector(v[k]) for k in tri]
            a,b=rng.random(),rng.random()
            if a+b>1: a,b=1-a,1-b
            x,y,surface=p+a*(q-p)+b*(r-p)
            # Preserve the accepted scatter pattern while reseating each chip.
            op,oq,orr=(Vector(original[k]) for k in tri)
            ox,oy,z=op+a*(oq-op)+b*(orr-op)
            size=.009+.058*rng.random()**2.65
            px=836+1600*ox/(16+oy)
            py=470-1600*(z+size)/(16+oy)
            if (px+190*size>360 or py<850) if left else (px-190*size<1480 or py<880):
                continue
            if z < -2.659 and rng.random()<.55: continue
            size*=.76
            z=max(surface,-2.66)-size*.16
            verts,faces=rng.choice(chips)
            k=len(verts)
            angle=rng.uniform(0,2*pi)
            sy=rng.uniform(.48,.95)
            for i in range(5):
                theta=i*2*pi/5+rng.uniform(-.25,.25)
                dx,dy=cos(theta)*size,sin(theta)*size*sy
                verts.append((x+dx*cos(angle)-dy*sin(angle),
                              y+dx*sin(angle)+dy*cos(angle),z+size*rng.uniform(-.15,.34)))
            verts.extend([(x+.27*size,y,z+size*rng.uniform(.48,1.02)),(x,y,z-size*.74)])
            for i in range(5):
                n=k+(i+1)%5
                faces.extend([(k+i,n,k+5),(n,k+i,k+6)])
        # Small fractured grains sit on the shallow margins and nearby steel.
        fringe=[tri for tri in f if sum(v[k][2]+2.66 for k in tri)/3 < .012]
        for _ in range(99 if left else 64):
            p,q,r=[Vector(v[k]) for k in fines.choice(fringe)]
            a,b=fines.random(),fines.random()
            if a+b>1: a,b=1-a,1-b
            x,y,z=p+a*(q-p)+b*(r-p)
            u=836+1600*x/(16+y)
            row=470-1600*z/(16+y)
            if not ((3<u<356 and 854<row<941) if left else
                    (1484<u<1670 and 884<row<941)): continue
            z=max(-2.66,z)
            radius=fines.uniform(.006,.018)
            verts,faces=fines.choice(chips)
            k=len(verts)
            phase=fines.random()*2*pi
            for i in range(3):
                th=phase+2*pi*i/3
                verts.append((x+radius*cos(th),y+radius*sin(th),z-.002))
            verts.append((x+.18*radius,y,z+.67*radius))
            faces.extend([(k,k+2,k+1),(k,k+1,k+3),(k+1,k+2,k+3),(k+2,k,k+3)])
        if left:
            grains=random.Random(914)
            seam=[tri for tri in f if all(-6.74<v[k][1]<-6.19 and
                  312<836+1600*v[k][0]/(16+v[k][1])<359 for k in tri)]
            for _ in range(42):
                p,q,r=(Vector(v[k]) for k in grains.choice(seam))
                a,b=grains.random(),grains.random()
                if a+b>1: a,b=1-a,1-b
                x,y,z=p+a*(q-p)+b*(r-p)
                size=grains.uniform(.003,.011)
                if z < -2.659: continue
                verts,faces=grains.choice(chips)
                k=len(verts)
                phase=grains.random()*2*pi
                for i in range(3):
                    th=phase+2*pi*i/3
                    verts.append((x+size*cos(th),y+size*sin(th),z-.0015))
                verts.append((x,y,z+size*.56))
                faces.extend([(k,k+2,k+1),(k,k+1,k+3),(k+1,k+2,k+3),(k+2,k,k+3)])
        for idx,(verts,faces) in enumerate(chips):
            mesh("Regolith | "+label+" grit "+str(idx),verts,faces,
                 ("17191E","3A3E48","666364")[idx],rough=.84)

    deposit(True,46,34,351)
    deposit(False,32,26,190)
