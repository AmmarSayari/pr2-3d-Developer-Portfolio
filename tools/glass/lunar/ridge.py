import math, random
from math import *
from mathutils import Vector

def build(mesh, box):
    rng = random.Random(1797456174)
    def clamp(v):
        return max(0.,min(1.,v))
    def fade(t):
        return t*t*(3-2*t)
    def lattice(i,j):
        k=(i*374761393+j*668265263+193117)&4294967295
        k=((k^(k>>13))*1274126177)&4294967295
        return ((k^(k>>16))&65535)/32767.5-1
    def noise(x,y):
        i,j=floor(x),floor(y)
        u,v=fade(x-i),fade(y-j)
        a=lattice(i,j)*(1-u)+lattice(i+1,j)*u
        b=lattice(i,j+1)*(1-u)+lattice(i+1,j+1)*u
        return a*(1-v)+b*v
    peaks = [(-14.1,9.8,1.5,1.35,1.06),(-12.0,9.9,1.23,1.3,1.32),
             (-10.64,9.17,1.65,1.16,.94),(-9.12,8.51,1.29,1.12,1.48),
             (-9.24,7.56,.59,.51,.78),(-9.98,8.29,.74,.79,1.09),
             (-7.43,9.66,1.82,1.2,.89),(-5.1,9.1,1.7,1.32,.67),
             (-2.7,8.95,1.12,1.1,.46),(.25,9.9,1.9,1.4,.45),
             (3.15,8.8,1.36,1.3,.55),(5.7,9.75,1.48,1.18,.79),
             (8.04,9.2,1.84,1.24,.84),(10.69,9.55,1.78,1.25,.99),
             (12.58,8.34,1.65,1.29,1.37),(14.4,9.7,1.65,1.35,1.32),
             (-13.04,8.15,1.13,1.04,1.29),(-11.34,9.34,1.55,.84,1.04),
             (-12.24,7.78,1.06,.84,1.18),
             (-8.14,9.68,1.73,.87,.94),(11.48,9.97,1.28,1.05,.91)]
    craters=[(rng.uniform(-15,15),rng.uniform(6.35,10.9),rng.uniform(.14,.48),rng.uniform(.75,1.15)) for k in range(55)]
    def height(x,y):
        edge=fade(clamp((abs(x)-2)/9))
        front=fade(clamp((y-6)/3))
        rear=fade(clamp((11.5-y)/1.65))
        w=noise(x*.77+3.7,y*.86)
        u=x+.14*w+.038*noise(x*2.4,y*2.1)
        v=y+.14*noise(x*.53,y*.88+19)
        m=0
        for a,b,c,d,h in peaks:
            dx,dy=(u-a)/c,(v-b)/d
            dx*=1+.23*sin(a*1.72)*tanh(4*dx)
            r=max(abs(dx+.27*dy),abs(dy-.19*dx),.71*abs(dx-dy),.68*abs(dx+dy))
            if abs(a)>7 and a!=-9.12:
                r=hypot(r,.31)-.31+.16*r
            p=h*max(0,1-r*.63)**1.12
            m=max(m,p)+.095*min(m,p)
        f=0
        a,b=u*1.95+.48*v,v*.95
        for amp in (.132,.077,.043,.025,.014):
            f+=amp*((1-abs(noise(a,b)))**2-.49)
            a,b=1.89*a+.72*b+17.1,1.89*b-.72*a-8.4
        z=-2.78+.41*front+.09*edge+.064*w
        z+=m+f*(.12+.45*m)+.013*noise(x*8.3,y*7.8)
        # Overlapping lava sheets. Broad sloping roofs meet short scarp faces.
        for cx,cy,top,width,length,dip,run in (
            (-9.44,8.58,-1.059,1.40,.67,.71,.32),
            (-9.63,8.19,-1.445,1.36,.56,.57,.45),
            (-9.69,7.79,-1.88,1.21,.39,.56,.42),
            (-11.95,9.59,-1.11,1.31,1.05,.51,.25),
            (-4.55,9.12,-1.81,2.17,.85,.22,.17),
            (-1.53,9.21,-1.99,2.42,1.05,.14,.12),
            (1.14,8.93,-2.04,2.48,.83,.13,.17),
            (3.12,8.39,-1.94,1.94,.64,.16,.19),
            (10.24,9.41,-1.54,1.72,.91,.31,.19),
            (12.22,8.49,-1.11,1.53,.95,.58,.38)):
            if abs(x-cx)>width+1.4: continue
            t=v-cy
            s=u-cx+.43*t
            roof=top-dip*s+run*t
            flank=max(-s-.07,s-width,-t-length,t-.16,-.67*s-.86*t-.73*length)
            z=max(z,roof-2.23*max(0,flank)+.19*f)
        # Jointed ribs splay out down the illuminated side of the left summit.
        crest=fade(clamp((y-7.17)/.53))*fade(clamp((9.05-y)/.4))
        if -9.85<x<-7.6:
            for offset,slope,amount in ((.06,.31,.11),(.29,.46,.16),(.55,.63,.125),(.91,.7,.077)):
                line=x+9.42-offset+slope*(y-8.52)+.041*noise(x*3,y*3)
                z+=amount*crest*(.44*exp(-((line+.095)/.085)**2)-exp(-(line/.073)**2))
        # Two families of oblique joints cut through the exposed flow fronts.
        joint=abs(noise(2.85*x+.98*y+.21*w,.79*y+6))
        cut=abs(noise(1.68*x-.8*y,.47*y-12))
        exposed=fade(clamp((m-.08)*1.65))
        z-=exposed*(.068*exp(-(joint/.12)**2)+.052*exp(-(cut/.10)**2))
        bed=(z+.24*x-.11*y+.039*w)/.33
        phase=bed-floor(bed)
        z+=.155*(fade(clamp((phase-.38)/.24))-phase)*(.46+.54*exposed)
        for a,b,r,s in craters:
            if abs(x-a)>r*1.5 or abs(y-b)>r*1.6: continue
            t=hypot(x-a,(y-b)/s)/r
            z+=r*(.35+.65*edge)*(.14*exp(-((t-.91)/.23)**2)-.31*max(0,1-t*t)**2)
        cap=-1.875+.92*edge+.032*noise(x*3.8,y*3.1)
        z=min(z,cap-.047*exp(-((x+12)/1.1)**2))
        # The secondary ridges weather down to broad shoulders. Preserve
        # the steep near scarp and the higher bench behind the beacon.
        if x < -10 or x>7:
            drop=(.106*exp(-((x+10.69)/.58)**2)+.105*exp(-((x+12.4)/.45)**2)
                  +.12*exp(-((x-10.4)/1.07)**2)+.08*exp(-((x-12.2)/.66)**2))
            influence=fade(clamp((-10-x)/.6 if x<0 else (x-7)/1.1))
            z-=influence*drop*fade(clamp((z+2.14)/.99))
            center=-11.11 if x<0 else 11.08
            ridge=-1.137 if x<0 else -1.356+.067*(x-center)
            saddle=ridge-.18*(x-center)**2-.65*(y-9.29+.19*w)**2+.044*w+.18*f
            z+=influence*(max(0,saddle-z)+.055*max(0,1-abs(z-saddle)/.22)**2)
        # Cut broad saddles through the inner lava field, tapering into the apron.
        inner=fade(clamp((6.5-abs(x))/2.9))
        channel=x+.31*(y-8.6)+.12*w
        incision=.09+.38*exp(-((channel+1.94)/.94)**2)
        incision+=.48*exp(-((channel-.77)/1.32)**2)+.24*exp(-((channel-3.91)/.69)**2)
        z-=inner*incision*fade(clamp((z+3.27)/.91))
        # Gently inclined dust fans bury the foot of the scarps.
        foot=fade(clamp((7.92-y+.085*w)/1.22))
        apron=-2.68+.30*(y-6.7)+.047*w+.011*noise(x*2.7,y*2.1)
        apron+=.14*exp(-((x+10.6+.62*(y-7))/1.4)**2)
        z+=foot*(apron-z)*(.94+.044*w)
        toe=fade(clamp((y-6)/(.51+.14*w+.08*noise(2.7*x,4.3))))
        return -3.4+(z+3.4)*rear*toe
    nx,ny=300,46
    vertices,faces=[],[]
    for j in range(ny+1):
        for i in range(nx+1):
            x=-16+32*(i+(rng.uniform(-.33,.33) if 0<i<nx else 0))/nx
            y=6+5.5*(j+(rng.uniform(-.33,.33) if 0<j<ny else 0))/ny
            z=height(x,y)
            # Broken benches in three discrete exposures. A slant through
            # depth carries each break down the face without serrating it.
            px=836+1552*x/(19.22+.48*y)
            for cx,cy,lean,profile in (
                (248,8.54,17,((-21,0),(-10,-.042),(-5,-.119),(2,.041),(9,.035),(22,0))),
                (326,9.62,-12,((-34,0),(-18,-.022),(-10,.058),(4,.046),(8,.031),(19,.033),(31,0))),
                (505,9.11,22,((-35,0),(-14,.034),(-4,.071),(5,-.148),(13,-.054),(36,0)))):
                d=px-cx+lean*(y-cy)+2.4*noise(3*x,3*y)
                if abs(d)>36 or abs(y-cy)>1.2: continue
                for (lo,a),(hi,b) in zip(profile,profile[1:]):
                    if lo<=d<hi:
                        z+=fade(clamp((1.2-abs(y-cy))/.72))*(a+(b-a)*(d-lo)/(hi-lo))
                        break
            vertices.append((x,y,z))
    for j in range(ny):
        for i in range(nx):
            a=j*(nx+1)+i
            b,c,d=a+1,a+nx+2,a+nx+1
            if abs(vertices[a][2]-vertices[c][2])+rng.uniform(-.045,.045)<abs(vertices[b][2]-vertices[d][2]):
                faces.extend(((a,b,c),(a,c,d)))
            else:
                faces.extend(((a,b,d),(b,c,d)))
    surface=list(faces)
    rim=list(range(nx+1))+[j*(nx+1)+nx for j in range(1,ny+1)]
    rim+=[ny*(nx+1)+i for i in range(nx-1,-1,-1)]
    rim+=[j*(nx+1) for j in range(ny-1,0,-1)]
    base=[]
    for i in rim:
        x,y,z=vertices[i]
        base.append(len(vertices) if z>-3.4 else i)
        if z>-3.4: vertices.append((x,y,-3.4))
    center=len(vertices)
    vertices.append((0,8.75,-3.4))
    for i,a in enumerate(rim):
        b,c,d=rim[i-1],base[i-1],base[i]
        if b!=c: faces.append((b,c,a))
        if a!=d: faces.append((c,d,a))
        faces.append((center,d,c))
    mesh("Lunar Highlands",vertices,faces,"808895",rough=.89,smooth=True)
    # Fractured slabs dipping toward camera right. The back edges and bases
    # penetrate the bedrock, leaving a thin casting lip on the downhill edge.
    vs,fs=[],[]
    for x,y,width,reach,drift in [(-9.37,8.51,.29,.85,.36),
                                  (-9.08,8.46,.22,.98,.49),
                                  (-8.84,8.48,.34,1.05,.65),
                                  (-8.45,8.42,.21,.86,.57)]:
        start=len(vs)
        for t,skew,span in ((0,.01,.78),(.54,-.045,1.),(1.,.035,.61)):
            a,b=x+t*drift+skew,y-reach*t
            z=height(a,b)
            for side in (0,1):
                xx,yy=a+width*span*side,b+.063*side
                toe=height(xx,yy)-.035+.05*side
                lip=z+.053-.50*width*span*side
                top=min(-1.028,lip+(toe-lip)*t**5)
                vs.extend(((xx,yy,top),(xx,yy,top-.38)))
        for k in (0,4):
            for i,j in ((0,2),(2,3),(3,1),(1,0)):
                a,b=start+k+i,start+k+j
                fs.extend(((a,a+4,b),(b,a+4,b+4)))
        fs.extend(tuple(start+i for i in tri) for tri in
                  ((0,2,3),(0,3,1),(8,11,10),(8,9,11)))
    mesh("Lunar Flow Plates",vs,fs,"77808D",rough=.88)
    # Broken basalt collars, seated on actual mesh vertices. Select by camera
    # azimuth so the exposed crowns stay out of the narrow lamp sightlines.
    basalt=random.Random(375)
    vs,fs=[],[]
    for px,r,depth in [(48,.16,0),(78,.11,0),(182,.15,0),(213,.27,0),
                       (237,.13,0),(310,.10,0),(422,.21,0),(623,.14,0),
                       (1033,.16,0),(1409,.23,0),(1534,.19,0),(1649,.25,0),
                       (89,.21,8.45),(168,.23,8.02),(208,.30,7.72),(228,.17,7.62),
                       (288,.19,7.52),(335,.16,7.76),(1507,.24,7.73),
                       (1552,.23,7.91),(1619,.26,8.03),(1660,.28,7.71)]:
        def score(p):
            x,y,z=p
            return abs(836+1552*x/(19.22+.48*y)-px)*.014+(abs(y-depth) if depth else -(z+.055)/(19.22+.48*y)*25)
        x,y,z=min(vertices[:(ny+1)*(nx+1)],key=score)
        z-=.18*r
        h=min(r*basalt.uniform(.49,.91),max(.035,-.98-z))
        turn=basalt.random()*pi
        shear=basalt.uniform(-.38,.38)
        start=len(vs)
        angles=[turn+i*pi/3+basalt.uniform(-.21,.21) for i in range(6)]
        for k,(scale,lift) in enumerate(((.85,-.94),(1.04,.03),(.45,.77))):
            for i,q in enumerate(angles):
                a=scale*basalt.uniform(.78,1.16)
                dx=a*cos(q)+shear*lift
                dy=.72*a*sin(q)
                dz=lift+.41*dx+basalt.uniform(-.23,.23)
                vs.append((x+r*dx,y+r*dy,z+min(h*dz,-.945-z) if dz>0 else z+r*dz))
                if k:
                    b=start+6*(k-1)
                    j=(i+1)%6
                    fs.extend(((b+i,b+j,b+6+i),(b+j,b+6+j,b+6+i)))
        for i in range(1,5):
            fs.extend(((start,start+i+1,start+i),(start+12,start+12+i,start+13+i)))
    mesh("Lunar Basalt",vs,fs,"646D7D",rough=.84)
    for group,col in enumerate(("454B55","989FAA","656B73")):
        vs,fs=[],[]
        for k in range(76):
            while True:
                a,b,c=[Vector(vertices[i]) for i in rng.choice(surface[nx*2*5:nx*2*31])]
                if abs(a.x)<15.62 and a.z>-3.05 and (abs(a.x)>7 or rng.random()<.14): break
            u,v=rng.random(),rng.random()
            if u+v>1: u,v=1-u,1-v
            p=a+(b-a)*u+(c-a)*v
            r=.025+.125*rng.random()**3.25
            r=min(r,max(.012,(-.95-p.z)/1.12))
            t=rng.uniform(0,2*pi)
            n=len(vs)
            for h in range(6):
                q=t+h*pi/3+rng.uniform(-.18,.18)
                s=r*rng.uniform(.72,1.18)
                vs.append((p.x+s*cos(q),p.y+.77*s*sin(q),p.z+r*rng.uniform(-.24,.18)))
            vs.extend(((p.x+.19*r,p.y-.12*r,p.z+r*rng.uniform(.48,1.12)),(p.x,p.y,p.z-.75*r)))
            for h in range(6):
                i,j=n+h,n+(h+1)%6
                fs.extend(((i,j,n+6),(j,i,n+7)))
        mesh("Lunar Talus "+str(group+1),vs,fs,col,rough=.94,smooth=True)

    # Broken ledges and their satellite blocks. Crown, shoulder and foot
    # share radial fractures, with the deepest ring embedded in the scree.
    scatter=random.Random(81903)
    vs,fs=[],[]
    blocks=[(208,7.86,.53,.59),(186,7.91,.44,.72),(232,7.58,.34,.72),
            (218,7.32,.27,.94),(92,7.98,.39,.81),(166,6.82,.26,.65),
            (322,7.57,.24,.73),(34,7.82,.28,.91),(1552,7.37,.31,.81),
            (1656,7.89,.51,.85),(1632,7.65,.34,.58),(1490,7.73,.26,.7)]
    for px,y,r,aspect in blocks:
        for piece in range(3):
            size=r*(1,.48,.31)[piece]
            x=(px-836)*(19.22+.48*y)/1552+(0,-.87,1.03)[piece]*r
            cy=y-(0,.16,.24)[piece]*r
            z=height(x,cy)
            start=len(vs)
            turn=scatter.uniform(0,pi)
            tilt=scatter.uniform(-.38,.22)
            profile=[(turn+i*pi/4+scatter.uniform(-.17,.17),scatter.uniform(.79,1.14)) for i in range(8)]
            for k,(scale,lift) in enumerate(((.78,-.78),(1,-.05),(.81,.55),(.43,.88))):
                for i,(angle,span) in enumerate(profile):
                    rad=scale*span*scatter.uniform(.88,1.09)
                    dx=cos(angle)*rad+.17*lift
                    dy=sin(angle)*rad*1.05
                    dz=lift*aspect+tilt*dx+.13*dy+scatter.uniform(-.11,.11)
                    vs.append((x+size*dx,cy+size*dy,min(-1.055,z+size*dz)))
                    if k:
                        a=start+8*(k-1)+i
                        b=start+8*(k-1)+(i+1)%8
                        fs.extend(((a,b,a+8),(b,b+8,a+8)))
            for i in range(1,7):
                fs.extend(((start,start+i+1,start+i),(start+24,start+24+i,start+25+i)))
    mesh("Lunar Breccia",vs,fs,"606671",rough=.91,smooth=True)

    # Prefer loose fans under joints. Barycentric sampling keeps each
    # pebble seated on the rendered triangles even across abrupt steps.
    patches=surface[nx*2*3:nx*2*17]
    fan_rng=random.Random(9274)
    fans=[]
    for start,head,drift,spread in ((96,7.48,.46,.33),(301,7.59,-.32,.26),(1547,7.61,.52,.39)):
        fan=[]
        for tri in patches:
            x,y,z=vertices[tri[0]]
            t=(head-y)/.88
            axis=(start-836)*(19.22+.48*y)/1552+drift*t
            if 0<t<1 and abs(x-axis)<.065+spread*t:
                fan.append(tri)
        fans.append(fan)
    for group,col in enumerate(("505660","79818B","A1A6AB")):
        angular=([],[])
        dusty=([],[])
        for k in range(461):
            if k==450:
                # Additional fan grains must not move the next material's scatter.
                original_stream=scatter.getstate()
            while True:
                tri=scatter.choice(patches)
                a,b,c=[Vector(vertices[i]) for i in tri]
                if abs(a.x)>15.6 or a.z< -3.11: continue
                density=.49+.4*noise(a.x*2+a.y*.81,a.y*2.9)
                if scatter.random()<density*(1 if 6.7<abs(a.x)<12.8 else .26): break
            u,v=scatter.random(),scatter.random()
            if u+v>1: u,v=1-u,1-v
            p=a+u*(b-a)+v*(c-a)
            r=.016+.077*scatter.random()**3.1
            if p.z < -3.29: r=min(r,.014)
            t=scatter.random()*pi
            ratio=scatter.uniform(.51,1.22)
            # Reuse off-camera stones first, leaving the sand distribution alone.
            if k>=450 or abs(p.x)>13.1:
                tri=fan_rng.choice(fan_rng.choice(fans))
                a,b,c=[Vector(vertices[i]) for i in tri]
                p=a+u*(b-a)+v*(c-a)
                r=.012+.033*fan_rng.random()**1.7
            # Blend normals on buried chips only. Preserve the positions,
            # winding and sharp faces of larger blocks on the high shoulder.
            vs,fs=dusty if p.x>6.1 and p.z< -1.93 else angular
            n=len(vs)
            for h in range(5):
                q=t+h*2*pi/5+scatter.uniform(-.21,.21)
                s=r*scatter.uniform(.72,1.25)
                vs.append((p.x+s*cos(q),p.y+s*ratio*sin(q),p.z+r*scatter.uniform(-.19,.16)))
            vs.extend(((p.x+r*.21,p.y-r*.14,p.z+r*scatter.uniform(.32,.95)),(p.x,p.y,p.z-r*.58)))
            for i in range(5):
                a,b=n+i,n+(i+1)%5
                fs.extend(((a,b,n+5),(b,a,n+6)))
        scatter.setstate(original_stream)
        mesh("Lunar Gravel "+str(group+1),*angular,col,rough=.97)
        mesh("Lunar Gravel Dust "+str(group+1),*dusty,col,rough=.97,smooth=True)
