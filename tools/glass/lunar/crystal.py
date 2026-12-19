def stations(name):
    # Front and rear intercepts of the same inclined cleavage, lip width,
    # crest depth, ridge depth, ridge setback and back width (percent).
    # The long right wall runs from the upper point down to the heel.
    return {'projects':[
        [(0,0,2,4,34,6,13),(22,13,2,3,19,1,6),
         (49,57,1,2,39,3,5),(68,73,3,5,22,9,14),
         (76,86,2,2,31,2,5)],
        [(0,0,3,5,15,7,16),(13,21,2,3,29,2,8),
         (46,39,1,2,42,1,3),(79,65,1,2,24,4,6),
         (93,85,2,3,33,2,8)],
        [(0,0,2,3,28,2,6),(15,24,1.4,2,18,1,4),
         (25,38,3.4,6,33,8,13),(40,43,1.3,2,15,1,5),
         (54,46,1,1.5,35,2,4),(61,52,2.8,5,24,8.25,14),
         (70,63,2,3,43,3,8),(77,74,1.2,2,14,1,4),
         (94,81,3,5,30,9,15),(97,94,1,2,42,2,6)],
        [(0,0,3,5,23,4,11),(13,21,2,4,37,7,15),
         (32,41,1,2,19,1,5),(68,57,2,3,39,4,7),
         (87,78,3,5,22,9,14)],
        [(0,0,2,3,29,3,9)]],
    'experience':[
        [(0,0,1,2,38,4,10),(9,16,2,4,22,8,15),(28,23,1,2,46,2,5),
         (42,33,1.4,3,25,3,7),(47,41,2.6,4,38,7,11),(54,58,1,2,19,1,4),
         (74,81,2,3,48,5,12),(92,86,1.1,2,24,2,5)],
        [(0,0,2.8,4,16,8,17),(11,19,1.6,3,39,3,8),(34,42,.8,1,51,1,4),
         (72,61,1,2,23,2,5),(84,79,1.4,2,34,5,11),(93,88,1,2,46,2,6)],
        [(0,0,.45,1,29,1,4),(7,13,1.3,2,17,3,8),(26,32,1,2,47,2,5),
         (35,39,2.2,4,26,7,14),(43,45,1.2,2,37,2,7),(63,54,.8,1,47,1,4),
         (76,66,1.9,3,19,5,10),(81,78,2.6,4,42,8,14),(94,89,1,2,32,3,8)],
        [(0,0,1,2,20,5,13),(18,11,1.3,2,45,8,14),(39,55,.8,1,32,2,4),
         (69,74,.8,2,17,4,9),(91,82,1.4,3,43,6,12)],
        [(0,0,.9,2,27,3,7)]],
    'education':[
        [(0,0,1,2,25,3,8),(19,31,1.6,3,41,4,8),(60,51,1,2,17,2,5),
         (76,67,2,4,34,7,13),(89,82,1.6,2,29,5,10)],
        [(0,0,3.1,5,19,9,19),(23,34,1.8,3,39,4,8),
         (62,56,.9,2,23,1,4),(85,73,1.2,2,36,4,7)],
        [(0,0,.45,1,39,2,6),(18,10,1.7,3,27,6,12),(26,19,1,2,14,1,4),
         (48,57,1.3,2,41,2,6),(53,64,2,4,31,7,13),(69,70,1,2,15,2,5),
         (88,78,1.7,3,37,5,9),(95,90,1,2,22,3,6)],
        [(0,0,1.3,3,33,7,14),(24,39,.9,2,16,2,6),(57,47,.7,1,40,2,5),
         (74,60,1.4,3,24,7,15),(87,83,.8,2,37,3,8)],
        [(0,0,1,2,29,4,8),(39,57,1.4,3,18,6,11)]],
    'contact':[
        [(0,0,1,2,32,3,7),(13,22,1.8,3,24,6,12),(41,33,1.3,2,39,2,5),
         (69,55,.8,1,18,1,4),(80,76,1.9,3,34,5,10)],
        [(0,0,2.7,4,14,7,15),(14,26,1,2,39,2,6),(45,37,.8,1,25,1,4),
         (59,51,1.7,3,31,5,10),(83,92,1,2,18,2,5)],
        [(0,0,.45,1,26,2,5),(9,18,1,2,37,3,8),(21,26,2.1,3,15,7,15),
         (38,31,1.2,2,34,2,6),(61,56,.8,1,19,1,4),(79,67,2.5,4,38,7,14),
         (85,81,1.4,2,24,3,7)],
        [(0,0,1.2,2,16,4,10),(17,28,.8,2,35,2,5),(32,43,1.5,3,27,8,16),
         (55,47,.7,1,19,3,6),(82,69,1,2,40,4,9),(93,89,1.3,2,18,7,12)]]
    }[name]

def polished_slab(name,make,point,center,hull,depth):
    sections=stations(name)
    # Drops below the original perimeter at staggered intermediate depths.
    drops={
        'projects':[.095,.132,.086,.109,.141],
        'experience':[.130,.102,.085,.144,.117],
        'education':[.137,.091,.115,.143,.096],
        'contact':[.115,.142,.089,.124,.098,.137]}[name]
    # Signed horizontal offsets from the outer contour and vertical taper.
    breaks={
        'projects':{(0,0):(-.052,.061),(0,22):(-.074,.017),
                    (2,77):(.058,0),(2,97):(.034,.044)},
        'experience':{(0,0):(-.056,.075),(0,9):(-.086,.034),
                      (0,42):(-.064,0),(0,74):(-.052,0),
                      (2,76):(.071,0),(2,94):(.042,.043)},
        'education':{(0,0):(-.068,.018),(0,60):(-.052,0),
                     (4,39):(-.079,.056),(2,69):(.084,0),(2,95):(.033,.051)},
        'contact':{(0,0):(-.047,.104),(0,13):(-.073,.045),
                   (0,69):(-.056,0),(2,38):(.065,0),(2,85):(.089,.034)}
    }[name]
    front,lip,ridge,rear=[],[],[],[]
    for i,lines in enumerate(sections):
        a,b=hull[i],hull[(i+1)%len(hull)]
        def station(t,f):
            p=[x+(y-x)*t*.01 for x,y in zip(a,b)]
            return tuple(x+(c-x)*f*.01 for x,c in zip(p,center))
        for j,(t,u,nick,y,z,cut,width) in enumerate(lines):
            if name=='projects':
                nick=.45 if i==2 and t==0 else nick*(.41 if i>=3 else .74)
                y=min(y,1.8*nick)
            # Leave the apex sharp. Expose more of each natural chip below it
            # while keeping the image on the outermost plane.
            if i!=2 or t!=0:
                nick=min(6.5,nick*1.75+1.12)
                y+=.85*nick
            front.append(point(station(t,nick),0))
            lip.append(point(station(t,0),y*.01))
            # Intersect the diagonal at its own depth, never a common belt.
            m=t+(u-t)*(z-y)/(100*depth-y)
            x,mid,h=point(station(m,cut),z*.01)
            ox,_,oh=point(station(m,0),z*.01)
            if i==3:
                x=ox+(.034 if j==0 else -.025 if j==len(lines)-1 else 0)
                h=oh-drops[j]
            elif i==4 and t==0:
                x,h=ox-.029,oh-.098
            elif (i,t) in breaks:
                dx,fall=breaks[i,t]
                x,h=ox+dx,oh-fall
            ridge.append((x,mid,h))
            rear.append((station(u,0),width))
    def cap(scale):
        return [tuple(x+(c-x)*w*scale*.01 for x,c in zip(p,center)) for p,w in rear]
    def twice(poly):
        return sum(poly[i-1][0]*p[1]-p[0]*poly[i-1][1] for i,p in enumerate(poly))
    low,high=0,2
    for _ in range(36):
        scale=(low+high)/2
        if twice(cap(scale))>.82*twice(hull): low=scale
        else: high=scale
    n=len(front)
    verts=front+lip+ridge+[point(p,depth) for p in cap(scale)]
    faces=[tuple(range(3*n,4*n))]
    for k in range(n):
        j=(k+1)%n
        for row in range(3):
            a,b=k+row*n,j+row*n
            c,d=a+n,b+n
            if ridge[k][1]>ridge[j][1]:
                faces.extend([(d,c,b),(c,a,b)])
            else:
                faces.extend([(d,c,a),(d,a,b)])
    make('Rim',verts,faces)
    make('View',front,[tuple(reversed(range(n)))])

def build(mesh, box):
    slabs=[
        ('projects',360,332,'35DFFF',.56,[(0,315),(65,79),(360,0),(271,315),(17,332)]),
        ('experience',362,516,'51FDE2',.65,[(0,498),(84,104),(362,0),(255,489),(10,516)]),
        ('education',290,425,'D4E8FF',.59,[(0,305),(77,99),(290,0),(263,399),(43,425)]),
        ('contact',281,403,'FFD4A1',.54,[(0,365),(8,116),(281,0),(212,403)])]
    for name,w,h,color,depth,hull in slabs:
        center=(w*.5,h*.5)
        def point(p,y):
            return ((p[0]-w*.5)*.01,y,(h*.5-p[1])*.01)
        def make(suffix,verts,faces):
            ob=mesh(name+suffix,verts,faces,color if suffix=='Rim' else 'F6FCFF',
                    metal=.015,rough=.045,smooth=False)
            uv=ob.data.uv_layers.new(name='UVMap')
            for loop in ob.data.loops:
                x,y,z=verts[loop.vertex_index]
                uv.data[loop.index].uv=(.5+100*x/w,.5+100*z/h)
        polished_slab(name,make,point,center,hull,depth)
