# lo que se ponen en la cabeza: cascos, máscaras, gorras. Todo en metros del modelo (como la malla original), pegado al hueso de la cabeza
import os,sys; AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
import numpy as np
from orto import orto
# cabeza de cada uno: centro (x, z), medio ancho, medio largo, altura del borde (por encima de las cejas) y de la coronilla
CZ={'e1':(.010,.000,.108,.130,1.770,1.890),'e2':(-.001,.004,.105,.132,1.772,1.886),'e3':(-.014,.004,.106,.128,1.795,1.900),'e4':(.010,.002,.108,.134,1.770,1.892)}
# en qué parte de la textura va cada cosa (x, y, ancho, alto, en puntos de 1024): chapa pintada y varios (forro, vidrio, lana, cuero)
LUG={'e1':dict(chapa=(264,570,209,55),varios=(292,0,281,47)),'e2':dict(chapa=(895,179,129,126),varios=(421,687,80,144)),'e3':dict(chapa=(4,4,0,0),varios=(0,0,528,69)),'e4':dict(chapa=(240,529,127,127),varios=(368,529,129,127))}
LLEVA={'e1':['mascara'],'e2':['casco','obra','moto','soldar','gorra','gorro'],'e3':['gorra','gorro','moto'],'e4':['casco','obra','moto','soldar','gorra','gorro']}
MAR=4
def tile(n,q,u,v): # u, v de 0 a 1 adentro de esa muestra -> puntos de 1024
    x,y,w,h=LUG[n]['chapa' if q=='chapa' else 'varios']; i={'forro':0,'vidrio':1,'lana':2,'cuero':3,'pelo':2}.get(q,0)
    if q=='chapa':
        if w==0: return tile(n,'cuero',u,v)
        return x+MAR+u*(w-2*MAR),y+MAR+v*(h-2*MAR)
    if w>2.2*h: a=w/4; x+=i*a; w=a
    else: x+=(i%2)*w/2; y+=(i//2)*h/2; w/=2; h/=2
    return x+MAR+u*(w-2*MAR),y+MAR+v*(h-2*MAR)
class Pieza:
    def __init__(s,n): s.n=n; s.P=[]; s.U=[]; s.par=[]; s.I=[]
    def tri(s,A,uv,par,fuera): # A: tres puntos; fuera: hacia dónde mira
        A=[np.array(a,float) for a in A]; nn=np.cross(A[1]-A[0],A[2]-A[0])
        if np.linalg.norm(nn)<1e-9: return
        if nn@np.asarray(fuera,float)<0: A=[A[0],A[2],A[1]]; uv=[uv[0],uv[2],uv[1]]
        k=len(s.P); s.P+=A; s.U+=[tile(s.n,uv_[0],uv_[1],uv_[2]) for uv_ in uv]; s.par+=[par]*3; s.I.append((k,k+1,k+2))
    def cuad(s,a,b,c,d,uv,par,fuera): # a b c d en ronda
        s.tri((a,b,c),(uv[0],uv[1],uv[2]),par,fuera); s.tri((a,c,d),(uv[0],uv[2],uv[3]),par,fuera)
PI=np.pi; CH=(16,10); NA=(0,0)
def domo(p,n,anillos,seg,yof,par,te='chapa',th0=-PI,th1=PI,c=None,ce=None,dentro=False,frente=None):
    # anillos: (radio, alto, r de la textura 0-1 desde la coronilla). yof(th): cuánto sube o baja el borde. frente(th, i): multiplica el radio
    cx,cz,rx,rz,y0,yt=c or CZ[n]; T=np.linspace(th0,th1,seg+1); C=np.array([cx,(y0+yt)/2-.03,cz]); G=[]
    for i,(r,h,t) in enumerate(anillos):
        k=max(0,1-h/(yt-y0)*1.0) if h>0 else 1; f=[r*(frente(th,i) if frente else 1) for th in T]; G.append([((cx+np.sin(th)*rx*f[j],y0+h+yof(th)*k,cz+np.cos(th)*rz*f[j]),(te,.5+.5*t*np.sin(th),.5+.5*t*np.cos(th))) for j,th in enumerate(T)])
    for i in range(len(G)-1):
        for j in range(seg):
            a,b,c_,d=G[i][j],G[i][j+1],G[i+1][j+1],G[i+1][j]; m=(np.array(a[0])+b[0]+c_[0]+d[0])/4-C; m=-m if dentro else m
            if anillos[i+1][0]<1e-6: p.tri((a[0],b[0],c_[0]),(a[1],b[1],(te,.5,.5)),par,m)
            else: p.cuad(a[0],b[0],c_[0],d[0],(a[1],b[1],c_[1],d[1]),par,m)
    return G
def forro(p,n,r0,h0,seg,yof,c=None,frente=None,r1=.93,hondo=.45):
    cx,cz,rx,rz,y0,yt=c or CZ[n]; domo(p,n,[(r0,h0,.9),(r1,h0+.004,.6),(0,(yt-y0)*hondo,0)],seg,yof,NA,'forro',c=c,dentro=True,frente=frente)
def cinta(p,n,L,an,te,par,C,nor=None): # una cinta que pasa por los puntos L (ancho an, para arriba y abajo en nor)
    nor=np.array(nor or (0,1,0),float)*an/2
    for i in range(len(L)-1):
        a,b=np.array(L[i],float),np.array(L[i+1],float); m=(a+b)/2-C; p.cuad(a-nor,b-nor,b+nor,a+nor,((te,.1,.1),(te,.9,.1),(te,.9,.9),(te,.1,.9)),par,m)
PE=(2,2)
def cuero_c(p,n,todo=False): # el pelo que se ve por debajo del borde (el de arriba no se dibuja): un anillo; todo: la cabeza entera
    cx,cz,rx,rz,y0,yt=CZ[n]; yo=lambda th:-.024*(1-np.cos(th))/2; a={'e2':1.22,'e3':.95,'e4':1.05}[n] if not todo else 0
    q=[(.86,-.062,.95),(.92,-.010,.8),(.92,.020,.7)]+([(.84,.060,.45),(.50,.098,.2),(0,(yt-y0)*.93,0)] if todo else [])
    # la muestra de forro sirve: es lisa. Se tiñe con el pelo
    domo(p,n,q,10,yo,PE,'pelo',th0=a if a else -PI,th1=2*PI-a if a else PI)
def casco(n):
    p=Pieza(n); cx,cz,rx,rz,y0,yt=CZ[n]; H=yt-y0+.006; yo=lambda th:-.030*(1-np.cos(th))/2-.004*np.sin(th)**2; fr=lambda th,i:1.0
    domo(p,n,[(1.17,-.022,1.0),(1.045,-.004,.88),(1.03,.030,.72),(.90,.074,.50),(.58,H*.90,.27),(0,H,0)],12,yo,CH); forro(p,n,1.17,-.022,12,yo); cuero_c(p,n)
    for s in (-1,1): C=np.array([cx,y0,cz]); cinta(p,n,[(cx+s*rx*.93,y0-.014,cz+.018),(cx+s*rx*.80,y0-.075,cz+.030),(cx+s*rx*.44,y0-.150,cz+.066)],.011,'cuero',NA,C-np.array([0,.09,0]),(0,.25,1))
    return p
def obra(n):
    p=Pieza(n); cx,cz,rx,rz,y0,yt=CZ[n]; H=yt-y0+.016; yo=lambda th:-.014*(1-np.cos(th))/2; vi=lambda th,i:1+(.36*max(0,np.cos(th))**2.2 if i==0 else 0); domo(p,n,[(1.10,-.016,1.0),(1.02,.000,.86),(1.00,.036,.70),(.86,.080,.48),(.52,H*.92,.25),(0,H,0)],12,yo,CH,frente=vi); forro(p,n,1.10,-.016,12,yo,frente=lambda th,i:vi(th,i)); cuero_c(p,n)
    # el lomo del medio
    pr=np.array([(1.02,0),(1.00,.036),(.86,.080),(.52,H*.92),(0,H)])[::-1]; L=[(cz+t*rz,y0+np.interp(abs(t),pr[:,0],pr[:,1])-.001) for t in (-.99,-.86,-.52,0,.52,.86,.99)]; w=.017
    for i in range(6):
        (z0,h0),(z1,h1)=L[i],L[i+1]; a=(cx-w,h0,z0); b=(cx+w,h0,z0); c=(cx+w,h1,z1); d=(cx-w,h1,z1); up=np.array([0,.010,0]); no=np.array([0,1,(z0+z1-2*cz)*4]); no=no/np.linalg.norm(no)*.010; A,B,C_,D=[np.array(q)+no for q in (a,b,c,d)]; u=lambda q:('chapa',.5+(q[0]-cx)*3,.22+(q[2]-cz)*.8); p.cuad(A*[1,1,1]+[w*.35,0,0],B-[w*.35,0,0],C_-[w*.35,0,0],D+[w*.35,0,0],[u(q) for q in (A,B,C_,D)],CH,no); p.cuad(a,A+[w*.35,0,0],D+[w*.35,0,0],d,[u(q) for q in (a,A,D,d)],CH,(-1,.2,0)); p.cuad(b,B-[w*.35,0,0],C_-[w*.35,0,0],c,[u(q) for q in (b,B,C_,c)],CH,(1,.2,0))
    return p
def moto(n):
    p=Pieza(n); cx,cz,rx,rz,y0,yt=CZ[n]; c=(cx,cz+.004,rx*1.10,rz*1.13,y0,yt); o=lambda th:0; H=yt-y0+.012; seg=14; T=np.linspace(-PI,PI,seg+1)
    An=[(.80,-.166,1.0),(.97,-.128,.92),(1.03,-.068,.80),(1.03,-.002,.64),(1.0,.036,.52),(.84,.082,.34),(.50,H*.93,.18),(0,H,0)]; me=lambda th,i:1+(.13 if i<=1 else .09 if i==2 else 0)*max(0,np.cos(th))**3; Q=np.array([c[0],y0-.02,c[1]]); G=[]
    for i,(r,h,t) in enumerate(An): G.append([((c[0]+np.sin(th)*c[2]*r*me(th,i),y0+h-(.012*(1-np.cos(th))/2 if i<=1 else 0),c[1]+np.cos(th)*c[3]*r*me(th,i)),(.5+.5*t*np.sin(th),.5+.5*t*np.cos(th))) for th in T])
    for i in range(len(G)-1):
        for j in range(seg):
            vis=i==2 and abs((T[j]+T[j+1])/2)<1.30; a,b,cc,d=G[i][j],G[i][j+1],G[i+1][j+1],G[i+1][j]; m=(np.array(a[0])+b[0]+cc[0]+d[0])/4-Q
            if vis: q=[np.array(x[0])-np.array([m[0],0,m[2]])/np.linalg.norm([m[0],m[2]])*.005 for x in (a,b,cc,d)]; u0,u1=[(x+1.35)/2.7 for x in (T[j],T[j+1])]; p.cuad(*q,(('vidrio',u0,.95),('vidrio',u1,.95),('vidrio',u1,.05),('vidrio',u0,.05)),NA,m)
            elif An[i+1][0]<1e-6: p.tri((a[0],b[0],cc[0]),(('chapa',*a[1]),('chapa',*b[1]),('chapa',.5,.5)),CH,m)
            else: p.cuad(a[0],b[0],cc[0],d[0],[('chapa',*x[1]) for x in (a,b,cc,d)],CH,m)
    for j in range(seg): a,b=G[0][j][0],G[0][j+1][0]; p.tri((a,b,(cx,y0-.120,cz-.01)),(('forro',.1,.1),('forro',.9,.1),('forro',.5,.9)),NA,(0,-1,0))
    return p
def soldar(n):
    p=Pieza(n); cx,cz,rx,rz,y0,yt=CZ[n]; T=np.linspace(-1.42,1.42,7); F=[(.94,.088,.98),(1.13,.040,.80),(1.21,-.012,.62),(1.21,-.066,.40),(1.12,-.118,.20),(.84,-.160,.02)]; Q=np.array([cx,y0-.05,cz-.02]); G=[[(cx+np.sin(t)*rx*r*1.02,y0+h,cz+np.cos(t)*rz*r) for t in T] for r,h,v in F]
    for i in range(len(F)-1):
        for j in range(6):
            a,b,c,d=G[i][j],G[i][j+1],G[i+1][j+1],G[i+1][j]; m=(np.array(a)+b+c+d)/4-Q; vid=i==2 and j in (1,2,3,4); u=lambda k,w:(j+k)/6
            if vid: q=[np.array(x)-np.array([m[0],0,m[2]])/np.linalg.norm([m[0],m[2]])*.006 for x in (a,b,c,d)]; p.cuad(*q,(('vidrio',(j-1)/4,.05),('vidrio',j/4,.05),('vidrio',j/4,.95),('vidrio',(j-1)/4,.95)),NA,m)
            else: k=lambda q,v:('chapa',.5+(q/6-.5)*.70,.5+(.5-v)*.80); p.cuad(a,b,c,d,(k(j,F[i][2]),k(j+1,F[i][2]),k(j+1,F[i+1][2]),k(j,F[i+1][2])),CH,m)
            p.cuad(a,b,c,d,(('forro',.1,.1),('forro',.9,.1),('forro',.9,.9),('forro',.1,.9)),NA,-m)
    cuero_c(p,n,True); C=np.array([cx,y0+.02,cz]); A=np.linspace(1.35,2*PI-1.35,8); cinta(p,n,[(cx+np.sin(t)*rx*1.04,y0+.034-.012*(1-np.cos(t))/2,cz+np.cos(t)*rz*1.03) for t in A],.020,'cuero',NA,C); return p
def gorra(n):
    p=Pieza(n); cx,cz,rx,rz,y0,yt=CZ[n]; H=yt-y0+.002; yo=lambda th:-.018*(1-np.cos(th))/2; TE=(0,10); domo(p,n,[(1.02,-.010,.98),(1.02,.030,.72),(.86,.074,.45),(.48,H*.94,.22),(0,H,0)],10,yo,TE,'lana'); forro(p,n,1.02,-.010,10,yo,hondo=.3); cuero_c(p,n)
    # visera
    T=np.linspace(-.80,.80,5); A=[(cx+np.sin(t)*rx*1.0,y0-.008,cz+np.cos(t)*rz*1.0) for t in T]; B=[(cx+np.sin(t)*rx*1.02,y0-.020-.012*np.cos(t)*0-.006*abs(np.sin(t)),cz+np.cos(t)*rz*1.0+.074*np.cos(t*1.7)**.7) for t in T]
    for j in range(4): uv=(('lana',j/4,0),('lana',(j+1)/4,0),('lana',(j+1)/4,.5),('lana',j/4,.5)); p.cuad(A[j],A[j+1],B[j+1],B[j],uv,TE,(0,1,.3)); p.cuad(A[j],A[j+1],B[j+1],B[j],(('forro',.1,.1),('forro',.9,.1),('forro',.9,.9),('forro',.1,.9)),NA,(0,-1,-.3))
    return p
def gorro(n):
    p=Pieza(n); cx,cz,rx,rz,y0,yt=CZ[n]; H=yt-y0+.018; yo=lambda th:-.026*(1-np.cos(th))/2; TE=(0,10); domo(p,n,[(1.0,.026,.80),(1.01,.052,.62),(.80,.092,.38),(.40,H*.96,.18),(0,H,0)],11,yo,TE,'lana'); domo(p,n,[(1.03,-.014,1.0),(1.085,-.006,.96),(1.085,.026,.84),(1.0,.034,.78)],11,yo,TE,'lana'); forro(p,n,1.03,-.014,11,yo,hondo=.3); cuero_c(p,n); return p
def mascara(n,m):
    # la del jefe: una chapa cortada a medida, sin agujeros para los ojos: lleva pintado el ojo cerrado
    p=Pieza(n); cx=.010; e=3000; x0,x1,y0,y1=-.09,.11,1.56,1.82; cap=np.isin(m.R,[m.nom.index(q) for q in ('capucha','saco','parche','camisa')]); O,T,Z=orto(m,m.img,x0,x1,y0,y1,e,ok=~cap); X=[-.070,-.046,-.017,.017,.046,.070]; Y=[1.784,1.760,1.722,1.680,1.636,1.596]; an=[.74,1.0,1.02,.98,.80,.46]
    def z(x,y): i=int((x-x0)*e); j=int((y1-y)*e); w=Z[max(0,j-16):j+16,max(0,i-16):i+16]; w=w[(w>.03)&(w<.20)]; return float(w.max()) if len(w) else .05
    G=[]
    for r,y in enumerate(Y):
        f=[]
        for i,x in enumerate(X): f.append((cx+x*an[r],y+(.003*(1-abs(i-2.5)/2.5) if r==0 else -.010*(1-abs(i-2.5)/2.5) if r==5 else 0),.150-.006*(abs(r-2.2)/2.2)**2*2.4-(abs(x)/.070)**1.8*.070))
        G.append(f)
    dz=max(z(q[0],q[1])+.007-q[2] for r,f in enumerate(G) for q in f[1:5] if 0<r<5); G=[[(q[0],q[1],q[2]+dz) for q in f] for f in G]
    U=lambda r,i:('chapa',(Y[0]-Y[r])/(Y[0]-Y[-1]),1-(X[i]*an[r]+.071)/.142)
    for r in range(5):
        for i in range(5): a,b,c,d=G[r][i],G[r][i+1],G[r+1][i+1],G[r+1][i]; m_=np.array([(a[0]+b[0])/2-cx,0,.12]); p.cuad(a,b,c,d,(U(r,i),U(r,i+1),U(r+1,i+1),U(r+1,i)),CH,m_); p.cuad(a,b,c,d,(('forro',.1,.1),('forro',.9,.1),('forro',.9,.9),('forro',.1,.9)),NA,-m_)
    print('  máscara: corrida',round(dz,4)); return p
HACE=dict(casco=casco,obra=obra,moto=moto,soldar=soldar,gorra=gorra,gorro=gorro)
def tapa(n,q,m):
    # qué triángulos de pelo no se dibujan con eso puesto
    cx,cz,rx,rz,y0,yt=CZ[n]; P=m.P; my=m.R==m.nom.index('pelo') if 'pelo' in m.nom else np.zeros(len(P),bool); x=(P[...,0]-cx)/rx; z=(P[...,2]-cz)/rz; r=np.hypot(x,z); th=np.arctan2(x,z); y=P[...,1]
    if q=='mascara': return np.zeros(len(P),bool)
    if q=='moto': # todo lo que quede adentro; el pelo largo sale por abajo
        ad=y>y0-.150; return my&(ad.sum(1)>=2)
    if q=='soldar': fue=(np.abs(th)<1.45)&(y<y0+.058)&(r>.96); return my&fue.any(1)&(y.mean(1)>y0-.17)&(np.abs(th).mean(1)<1.35)&(y.max(1)<y0+.10)
    bo=y0-.030*(1-np.cos(th))/2-.004; arr=y>bo; lim={'casco':1.06,'obra':1.02,'gorra':1.0,'gorro':1.02}[q]; return my&((y.mean(1)>bo.mean(1)-.004)|(arr&(r>lim)).any(1)|((y>bo+.022).any(1)))
