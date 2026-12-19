from math import sin, cos, pi

def build(mesh,box):
    cx,cy=.70,1.
    top,bottom=-2.44,-2.66
    n=480
    da=2*pi/n
    gap=n//20
    half=7.92*sin(gap*da)
    join=cy-4.85*cos(gap*da)
    mats={
        'Graphite titanium':('454D56',.83,.235,0),
        'Brushed graphite':('39424C',.81,.27,0),
        'Cool steel panels':('505963',.85,.215,0),
        'Polished gunmetal':('69737D',.91,.17,0),
        'Dark annular trim':('222931',.83,.24,0),
        'Recesses':('0D1218',.53,.39,0),
        'Fascia':('454345',.64,.35,0),
        'Satin rail':('90969D',.78,.255,0),
        'Contact shoe':('534437',.73,.245,0),
        'Amber diffuser':('FF650F',.15,.24,4.5),
        'Warm filament':('FFB77A',.08,.19,10),
        'Ramp steel':('353C45',.86,.19,0)}
    batches={k:([],[]) for k in mats}
    def face(k,*points):
        v,f=batches[k]
        j=len(v)
        v.extend(points)
        f.append(tuple(range(j,len(v))))
    def p(a,b,z,i,flat=False):
        t=i*da
        return cx+a*sin(t),join if flat and cos(t)>=cos(gap*da)-1e-8 else cy-b*cos(t),z
    panels=['Graphite titanium','Brushed graphite','Graphite titanium','Cool steel panels']
    def band(k,A,B,start=0,end=n):
        for i in range(start,end):
            a,b,c,d=[p(*r[:3],j,*r[3:]) for r,j in ((A,i),(B,i),(B,i+1),(A,i+1))]
            # Narrow insulating breaks through the rail caps only.
            if i%30==0 and A[0] in (7.342,7.64):
                e,f=[tuple(x+.16*(y-x) for x,y in zip(u,v)) for u,v in ((a,d),(b,c))]
                face('Recesses',a,b,f,e)
                a,b=e,f
            face(k or panels[(i//30+int(A[0]*3))%4],a,b,c,d)
    for i in range(n):
        face(panels[i//30%4],(cx,cy,top),p(2.64,1.34,top,i),p(2.64,1.34,top,i+1))
        face('Recesses',(cx,cy,bottom),p(7.92,4.85,bottom,i+1,True),p(7.92,4.85,bottom,i,True))
    profile=[
        (2.64,1.34,0,'Recesses'),(2.655,1.355,0,None),
        (5.12,2.61,0,'Recesses'),(5.136,2.626,0,None),
        (7.28,3.735,0,'Recesses'),(7.313,3.75,0,'Satin rail'),
        (7.342,3.766,.018,'Polished gunmetal'),(7.394,3.791,.018,'Satin rail'),
        (7.407,3.799,.012,'Dark annular trim'),(7.413,3.803,-.006,'Recesses'),
        (7.461,3.833,-.006,'Contact shoe'),(7.48,3.844,.001,'Amber diffuser'),
        (7.505,3.861,.008,'Warm filament'),(7.548,3.894,.008,'Amber diffuser'),
        (7.568,3.908,.001,'Contact shoe'),(7.584,3.92,-.006,'Recesses'),
        (7.615,3.948,-.006,'Dark annular trim'),(7.625,3.957,.016,'Satin rail'),
        (7.64,3.971,.026,'Polished gunmetal'),(7.68,4.005,.024,'Dark annular trim'),
        (7.702,4.023,0,'Recesses'),(7.733,4.044,0,None),(7.92,4.85,0,None)]
    def ring(r):
        return r[0],r[1],top+r[2],r[0]==7.92
    for A,B in zip(profile,profile[1:]):
        band(A[3],ring(A),ring(B))
    for i in range(0,n,30):
        for a,b,c,d in [(1.15,.585,2.64,1.34),(2.655,1.355,5.12,2.61),
                         (5.136,2.626,7.28,3.735),(7.733,4.044,7.92,4.85)]:
            if a>7 and i==0: continue
            w,u=.007/(da*a),.007/(da*c)
            face('Recesses',p(a,b,top+.001,i-w),p(c,d,top+.001,i-u),
                 p(c,d,top+.001,i+u),p(a,b,top+.001,i+w))
    # Return the recessed steel to full depth against both ramp shoulders.
    def edge(i,h,inset):
        d=inset*min(1,(i-gap)/2,(n-gap-i)/2)
        return p(7.92-d,4.85-d,top-h,i)
    def course(k,h,d,j,e,l=gap,r=n-gap):
        for i in range(l,r):
            face(k,edge(i,h,d),edge(i,j,e),edge(i+1,j,e),edge(i+1,h,d))
    course('Satin rail',0,0,.014,.006)
    course('Fascia',.014,.006,.041,.006)
    course('Dark annular trim',.041,.006,.047,.023)
    for l,r in [(24,49),(49,129),(129,351),(351,430),(430,456)]:
        course('Warm filament' if l in (49,351) else 'Fascia',.047,.023,.087,.023,l,r)
    course('Polished gunmetal',.087,.023,.095,.006)
    course('Fascia',.095,.006,.109,.006)
    course('Recesses',.109,.006,.116,.088)
    course('Recesses',.116,.088,.134,.088)
    course('Polished gunmetal',.134,.088,.142,.037)
    for l,r in [(24,45),(52,432),(439,456)]:
        course('Fascia',.142,.037,.201,.037,l,r)
    for l in (45,432):
        course('Dark annular trim',.142,.037,.148,.071,l,l+7)
        course('Warm filament',.148,.071,.195,.071,l,l+7)
        course('Satin rail',.195,.071,.201,.037,l,l+7)
        for i in (l,l+7):
            q=[edge(i,h,d) for h,d in [(.142,.037),(.148,.071),(.195,.071),(.201,.037)]]
            face('Recesses',*(q[::-1] if i==l else q))
    course('Dark annular trim',.201,.037,.22,0)
    for i in range(30,456,12):
        for h,j,d in [(.014,.041,.004),(.142,.201,.035)]:
            if h>.14 and (45<=i<=52 or 432<=i<=439): continue
            face('Recesses',edge(i-.09,h,d),edge(i-.09,j,d),edge(i+.09,j,d),edge(i+.09,h,d))
    def ramp(t,s):
        return (cx-.46*t+s*(half+(2.75-half)*t),join+(-7.35-join)*t,top-.207*t)
    for j in range(4):
        t,u=j/4,(j+1)/4
        for l,r in [(-1,-.335),(-.335,.335),(.335,1)]:
            face('Ramp steel',ramp(t,l),ramp(u,l),ramp(u,r),ramp(t,r))
        for s in [-.996,-.335,.335,.996]:
            q=[ramp(t,s-.0036),ramp(u,s-.0036),ramp(u,s+.0036),ramp(t,s+.0036)]
            face('Recesses',*((x,y,z+.0015) for x,y,z in q))
        q=[ramp(t,-1),ramp(t+.003,-1),ramp(t+.003,1),ramp(t,1)]
        face('Recesses',*((x,y,z+.0018) for x,y,z in q))
    a,b,c,d=ramp(0,-1),ramp(1,-1),ramp(1,1),ramp(0,1)
    A,B,C,D=[(x,y,bottom) for x,y,z in (a,b,c,d)]
    face('Fascia',a,A,B,b)
    face('Fascia',b,B,C,c)
    face('Fascia',c,C,D,d)
    face('Recesses',A,D,C,B)
    for k,(v,f) in batches.items():
        if f: mesh('Hero Platform | '+k,v,f,*mats[k])
