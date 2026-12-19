import math, random
from math import *
from mathutils import Vector, noise


def build(mesh, box):
    rng = random.Random(1797456174823)
    R = rng.uniform
    palette = ['17191C', '1D2024', '22262B', '282C31', '30343A',
               '363A3F', '191C21', '25292F', '3C4045']
    batches = [([], []) for c in palette]
    indices = [{} for c in palette]

    def world(p):
        d = 4256.0 / (-p.y / 4.0 - 470.0)
        return ((p.x - 836.0) * d / 1600.0, d - 16.0,
                -2.66 + p.z * d / 1600.0)

    budgets=iter([6500,3900,1310,850,860,710,690])

    def plates(vertices,triangles,axis,offsets,gap):
        # Oblique joint cuts. Trace boundary loops so each fragment has its
        # own recessed fracture face and a narrow weathered lip.
        axis.normalize()
        out=[]
        for number,offset in enumerate(offsets):
            direction=axis+Vector((0,(.17,-.12,.23)[number],(-.23,.18,-.05)[number]))
            pivot=sum(vertices,Vector())/len(vertices)
            pivot+=axis*(offset-axis.dot(pivot))
            def signed(v):
                fault=noise.noise(v*.024,noise_basis='PERLIN_NEW')*12
                return direction.dot(v-pivot)+fault
            dist=[signed(v) for v in vertices]
            halves=[[],[]]
            cuts={}
            links={}
            for tri in triangles:
                section=[]
                polys=[[],[]]
                for a,b in zip(tri,tri[1:]+tri[:1]):
                    sign=int(dist[a]>0)
                    polys[sign].append(a)
                    if sign!=int(dist[b]>0):
                        key=tuple(sorted((a,b)))
                        if key not in cuts:
                            cuts[key]=len(vertices)
                            vertices.append(vertices[a].lerp(vertices[b],dist[a]/(dist[a]-dist[b])))
                        k=cuts[key]
                        section.append(k)
                        for poly in polys: poly.append(k)
                for side,poly in enumerate(polys):
                    for j in range(2,len(poly)):
                        halves[side].append((poly[0],poly[j-1],poly[j]))
                if section:
                    a,b=section
                    if dist[tri[0]]>0: a,b=b,a
                    links[b]=a
            while links:
                k=next(iter(links))
                loop=[]
                while k in links:
                    loop.append(k)
                    k=links.pop(k)
                center=sum((vertices[j] for j in loop),Vector())/len(loop)
                m=len(vertices)
                vertices.append(center)
                for i,j in enumerate(loop):
                    halves[0].append((m,loop[i-1],j))
                    halves[1].append((m,j,loop[i-1]))
                for j in loop:
                    v=vertices[j]
                    chip=noise.noise(v*.067,noise_basis='PERLIN_NEW')
                    vertices[j]=v.lerp(center,.012+.063*max(0,chip+.23))
            out.append(halves[0])
            triangles=halves[1]
        out.append(triangles)
        vs,fs=[],[]
        for i,part in enumerate(out):
            ids={}
            delta=axis*((i-len(offsets)*.5)*gap)
            for tri in part:
                for j in tri:
                    if j not in ids:
                        ids[j]=len(vs)
                        vs.append(vertices[j]+delta)
                fs.append(tuple(ids[j] for j in tri))
        return vs,fs
    def stone(cx, gy, rx, ry, height, lean, back, n, detail, tone=0):
        nonlocal rng,R
        rng=random.Random(1797456174823+int(cx)*11 if cx!=-30 else 1797456174823)
        R=rng.uniform
        verts, faces = [], []
        phase = R(0, 2*pi)
        tilt = R(-.13, .13)
        skew = R(-.16, .16)
        angles = [phase + 2*pi*(i + R(-.19, .19))/n for i in range(n)]
        radii = [R(.83, 1.11) for i in range(n)]
        peaks = [R(-.09, .09) for i in range(n)]
        profile = [(-.075, .94), (.19, 1.0), (.53, .86),
                   (.79, .68), (.95, .39)]
        if detail < 2:
            profile = [(-.12, 1.), (.48, .87), (.88, .48)]
        for j, (t, scale) in enumerate(profile):
            shift = R(-.035, .035)
            for i, a in enumerate(angles):
                r = scale*radii[i]*R(.94, 1.065)
                x = cos(a + shift)*r
                y = sin(a + shift)*r
                h = t + (peaks[i] + tilt*x + skew*y)*max(0, t)
                if j:
                    h += R(-.035, .035)
                verts.append(Vector((cx + rx*x + lean*t,
                                     -4*gy + 4*ry*y + 4*back*t,
                                     height*h)))
            if j:
                for i in range(n):
                    a = (j-1)*n+i
                    b = (j-1)*n+(i+1)%n
                    c, d = b+n, a+n
                    if rng.random() < .5:
                        faces.extend([(a,b,c), (a,c,d)])
                    else:
                        faces.extend([(a,b,d), (b,c,d)])
        lo = len(verts)
        verts.append(Vector((cx, -4*gy, -height*.13)))
        verts.append(Vector((cx+lean, -4*(gy-back), height*1.015)))
        k = (len(profile)-1)*n
        for i in range(n):
            q = (i+1)%n
            faces.extend([(lo,q,i), (lo+1,k+i,k+q)])
        budget=next(budgets) if detail else len(faces)
        level=0
        while len(faces)<budget:
            edges = {}
            nextfaces = []
            scores={}
            for tri in faces:
                for i in range(3):
                    a,b=sorted((tri[i-1],tri[i]))
                    p,q=verts[a],verts[b]
                    scores[a,b]=(p-q).length*(.08 if max(p.z,q.z)<0 else 1)*(.52 if (p.y+q.y)/2>-4*gy+ry else 1)
            chosen=set(sorted(scores,key=scores.get,reverse=True)[:(budget-len(faces))//2])
            def split(a,b):
                key = (min(a,b), max(a,b))
                if key in edges:
                    return edges[key]
                p, q = verts[a], verts[b]
                v = p.lerp(q, R(.37,.63))
                s = min((p-q).length, rx*.66, height*.72)
                s *= (.094,.11,.114,.095)[min(3,level)]
                if v.z > 0:
                    v += Vector((R(-s,s), R(-s,s), R(-s,s)))
                edges[key] = len(verts)
                verts.append(v)
                return len(verts)-1
            for a,b,c in faces:
                flags=[tuple(sorted(pair)) in chosen for pair in ((a,b),(b,c),(c,a))]
                count=sum(flags)
                if not count:
                    nextfaces.append((a,b,c))
                    continue
                while not flags[0] or (count==2 and not flags[1]):
                    flags=flags[1:]+flags[:1]
                    a,b,c=b,c,a
                d=split(a,b)
                if count==1:
                    nextfaces.extend([(a,d,c),(d,b,c)])
                elif count==2:
                    e=split(b,c)
                    nextfaces.extend([(a,d,c),(d,b,e),(d,e,c)])
                else:
                    e,f=split(b,c),split(c,a)
                    nextfaces.extend([(a,d,f),(d,b,e),(f,e,c),(d,e,f)])
            faces = nextfaces
            level+=1
        for p in verts:
            if p.z<=0: continue
            x,y=p.x-cx,p.y+gy*4
            u=(x+(.64 if cx<800 else -.48)*p.z+.17*y+2*sin(.11*p.z)+3*sin(.05*x))/max(12,rx*.24)
            notch=max(0,1-abs(u-round(u))*5)**2
            depth=notch*min(.057,height*.16/max(1,rx))
            p.x-=x*depth
            p.y-=y*depth
            p.z*=1-.48*depth
            if cx==1619:
                p.z*=1-.16*x/rx
                p.x-=.32*p.z
        if detail:
            axis=Vector((1 if cx<800 else -1,.24,.68 if cx!=193 else .37)).normalized()
            origin=axis.dot(Vector((cx,-4*gy,.44*height)))
            stops={-30:[.06,.44],105:[-.38,.29],1619:[-.28,.32]}.get(cx,[.1])
            verts,faces=plates(verts,faces,axis,[origin+rx*t for t in stops],min(.65,rx*.006))
            for v in verts:
                if v.z>0:
                    q=v*.046
                    v+=Vector(tuple(noise.noise(q+Vector(d),noise_basis='PERLIN_NEW')
                                    for d in ((0,0,0),(7,21,1),(12,4,8))))*min(4.5,height*.09)
        # Compress the upper faces along a tilted bedding plane. Keep the
        # intervening risers steep and break their lips with erosion.
        pitch=min(29,height*.33)
        for v in verts:
            if v.z<=0: continue
            local=Vector((v.x-cx,v.y+4*gy,v.z))
            rise=local.z+(.29 if cx<800 else -.33)*local.x+.13*local.y
            rise+=noise.noise(local*.026,noise_basis='PERLIN_NEW')*5
            t=rise/pitch
            t-=floor(t)
            u=max(0,min(1,(t-.34)/.32))
            strength=.44+.16*noise.noise(local*.019,noise_basis='PERLIN_NEW')
            v.z+=min(1,v.z/pitch)*pitch*strength*(u*u*(3-2*u)-t)
            if cx in (1590,1675):
                # Local chip-out along the exposed toe's inclined joints.
                line=(local.x-.72*local.z+.23*local.y)/17
                line+=.18*noise.noise(local*.052,noise_basis='PERLIN_NEW')
                groove=max(0,1-4.2*abs(line-round(line)))
                v.z+=min(1,v.z/9)*(3.2*noise.noise(local*.098,noise_basis='PERLIN_NEW')-4.6*groove)
        # Remove enclosed scraps isolated by the warped fracture cuts.
        adjacent=[set() for _ in verts]
        for a,b,c in faces:
            adjacent[a].update((b,c))
            adjacent[b].update((a,c))
            adjacent[c].update((a,b))
        unseen=set(range(len(verts)))
        discard=set()
        while unseen:
            chunk=set()
            todo=[unseen.pop()]
            while todo:
                index=todo.pop()
                chunk.add(index)
                todo.extend(adjacent[index]&unseen)
                unseen.difference_update(adjacent[index])
            if min(verts[i].z for i in chunk)>0:
                if len(chunk)<45:
                    discard.update(chunk)
                else:
                    # Extend the inner fracture cap into the buried core.
                    root=max(chunk,key=lambda i:len(adjacent[i]))
                    verts[root]=Vector((cx,-4*gy,-.04*height))
        faces=[f for f in faces if f[0] not in discard]
        # Cut the visible bulges back to intersecting steep planes. Moving
        # along camera rays preserves every projected edge and the footprint.
        if cx in (193,-30):
            for v in verts:
                if v.z<3: continue
                x=v.x
                front=-v.y*.25
                screen=front-v.z
                if cx==193:
                    a=x-218+.58*(855-screen)
                    limit=867-.21*abs(a)-.105*(865-screen)-max(0,5-abs(a+12)*.8)
                else:
                    a=x-64+.40*(737-screen)
                    limit=835-.13*abs(a)-.12*(765-screen)-max(0,11-abs(a)*.78)
                cut=max(0,front-limit)
                cut=min(cut*.76,v.z*.49,ry*.41)
                v.y+=4*cut
                v.z-=cut
        converted = [world(v) for v in verts]
        base = rng.choice([1,2,2,3]) + tone
        for a,b,c in faces:
            shade = max(0,min(5,base))
            vs, fs = batches[shade]
            lookup=indices[shade]
            face=[]
            for i in (a,b,c):
                point=converted[i]
                if point not in lookup:
                    lookup[point]=len(vs)
                    vs.append(point)
                face.append(lookup[point])
            fs.append(tuple(face))

    stone(-30,796,177,53,201,-27,13,11,3)
    def foot_block():
        # Sections from buried rear edge over a continuous sloping crest.
        vs,fs=batches[1]
        start=len(vs)
        count,ring=80,48
        profile=[(3,873,878),(15,850,882),(39,813,884),(66,788,885),
                 (86,777,886),(101,774,886),(121,776,885),(150,782,882),
                 (184,791,880),(207,799,878),(230,815,877),(250,836,875),
                 (271,859,873),(278,870,872)]
        for i in range(count):
            x=3+275*i/(count-1)
            for (x0,h0,y0),(x1,h1,y1) in zip(profile,profile[1:]):
                if x<=x1: break
            t=(x-x0)/(x1-x0)
            top=h0+t*(h1-h0)
            toe=y0+t*(y1-y0)
            span=toe-top
            width=min(1,span/76)**.8
            ridge=toe-32*width
            for j in range(ring):
                if j<13:
                    f=j/13
                    gy=ridge-(1-f)*28*width
                    z=(ridge-top)*(1-(1-f)**1.34)-29*width*(1-f)
                elif j<=44:
                    f=(j-13)/31
                    sy=top+span*(.25*f+.75*f**1.32)
                    gy=ridge+(toe-ridge)*min(1,3.65*f,.185+1.16*f,.70+.30*f)
                    z=gy-sy
                else:
                    gy=toe-(j-44)*13.75*width
                    z=-6*width
                p=Vector((x,-4*gy,z))
                if z>0:
                    sy=gy-z
                    a=x-105-.65*(sy-774)
                    face=min(1,z/15)
                    cut=face*min(13*width,max(0,-a-66)*.095+max(0,a)*.22)
                    cut-=face*max(0,1-abs(a+46)/38)*4
                    q=Vector((x+.6*z,gy*2,z*.54))
                    rough=noise.noise(q*.055,noise_basis='PERLIN_NEW')*4
                    rough+=noise.noise(q*.168,noise_basis='PERLIN_NEW')*2.1
                    cut+=face*min(1,max(0,(a+35)/34))*rough*1.06
                    p.y+=4*cut
                    p.z+=min(1,z/9)*rough*.85-cut
                    p.x+=face*noise.noise(q*.105,noise_basis='PERLIN_NEW')*1.45
                vs.append(world(p))
            if i:
                for j in range(ring):
                    a=start+(i-1)*ring+j
                    b=start+(i-1)*ring+(j+1)%ring
                    fs.extend(((a,b,b+ring),(a,b+ring,a+ring)))
        end=start+(count-1)*ring
        for j in range(1,ring-1):
            fs.extend(((start,start+j+1,start+j),(end,end+j,end+j+1)))
    foot_block()
    stone(1619,876,117,40,82,13,5,9,3)
    stone(193,850,80,26,57,-19,3,8,2)
    stone(268,859,74,16,32,-9,2,7,2)
    stone(1697,854,78,34,67,10,4,7,2)
    stone(1590,928,87,28,23,8,2,7,1)
    stone(1675,924,68,30,32,11,3,7,1)
    scatter=random.Random(7981).uniform
    def flake(x,y,s):
        # A buried footprint and a tilted broken top, with a long cleavage edge.
        angle=scatter(-pi,pi)
        ca,sa=cos(angle),sin(angle)
        width=scatter(.32,.87)
        h=s*scatter(.32,.86)
        dx=scatter(-.42,.42)
        vs,fs=batches[int(scatter(6,9))]
        start=len(vs)
        for top in (False,True):
            for a,b in ((-1,-1),(1,-1),(1,1),(-1,1)):
                u=a*scatter(.48,1.09)
                w=b*width*scatter(.53,1.08)
                if top:
                    u=.69*u+dx
                    w*=.65
                z=h*(scatter(.52,.81)+.23*a+.12*b) if top else -h*.32
                vs.append(world(Vector((x+s*(u*ca-w*sa),-4*y+s*(u*sa+w*ca),z))))
        for a,b,c,d in ((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
            fs.extend(((start+a,start+b,start+c),(start+c,start+d,start+a)))

    for x0,y0,size in [(12,878,13),(81,889,6),(174,880,9),(244,876,11),
                       (310,873,14),(284,908,8),(44,930,14),(201,938,18),
                       (1508,901,10),(1557,919,12),(1640,906,9),(1680,913,8)]:
        for j in range(21):
            f=scatter(0,1)
            x=x0+scatter(-1,1)*(12+40*f)
            if x0>1400: x=max(1493+f*11,x)
            gy=y0+scatter(-1,1)*(4+14*f)
            s=1.25+size*(1-f)**3*scatter(.35,1.15)
            flake(x,gy,s)
    for j in range(108):
        x=scatter(-10,333)
        flake(x,886-.05*x+scatter(-2,9),scatter(1.3,6.5))
    def spall(x,y,size,h):
        # Short joint-bounded wedges, with a broken shoulder and inclined crown.
        vs,fs=batches[int(scatter(6,9))]
        first=len(vs)
        n=6
        phase=scatter(0,2*pi)
        tilt=scatter(-.29,.29)
        shape=[]
        for i in range(n):
            a=phase+(i+scatter(-.18,.18))*2*pi/n
            r=scatter(.72,1.14)
            shape.append((cos(a)*r,sin(a)*r))
        for k,(z,r) in enumerate(((-.25,1),(.54,.94),(.64,.76),(.91,.62))):
            for i,(a,b) in enumerate(shape):
                scale=r*scatter(.88,1.07)
                p=Vector((x+size*(a*scale-.24*z),-4*y+size*.79*b*scale,
                          h*(z if not k else z+tilt*a+.13*b+scatter(-.045,.045))))
                vs.append(world(p))
                if k:
                    lo=first+(k-1)*n
                    j=lo+i
                    l=lo+(i+1)%n
                    fs.extend(((j,l,l+n),(j,l+n,j+n)))
        for i in range(1,n-1):
            m=first+3*n
            fs.extend(((first,first+i+1,first+i),(m,m+i,m+i+1)))
    for x,y,r in [(9,885,17),(64,889,11),(150,886,12),(218,879,20),
                  (289,878,15),(326,874,10),(14,930,26),(56,938,17),
                  (97,923,12),(163,942,20),(219,935,25),(252,930,15),
                  (287,920,13),(323,932,10),(1506,901,11),(1518,918,18),
                  (1538,938,22),(1526,902,27),(1550,904,23),(1510,925,9)]:
        for j in range(6):
            s=r*(1 if j==0 else scatter(.22,.75))
            lift=1.16 if x in (1526,1550) else 1
            spall(x+scatter(-1,1)*(r-s)*1.75,y+scatter(-.3,.3)*r,s,lift*s*scatter(.38,.93))
        for j in range(16):
            reach=1.27 if x>1400 else 2
            flake(x+scatter(-reach,reach)*r,y+scatter(-.52,.55)*r,scatter(1.1,5.2))
    for j in range(80):
        x=scatter(-5,336) if j<60 else scatter(1490,1560)
        flake(x,scatter(888,936) if j<60 else scatter(914,941),scatter(1.6,5.8))
    for i,(vs,fs) in enumerate(batches):
        if fs:
            mesh('Basalt foreground %02d'%i,vs,fs,palette[i],
                 metal=0,rough=.76 if i<6 else .69,smooth=i<6)
