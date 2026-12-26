# Las caras que se mueven: ojos con cejas (12 casilleros) y bocas (16) de cada protagonista, dibujados sobre su propia cara vista de frente.
# Las cejas y las pestañas son las originales corridas de lugar; la piel de abajo se rellena sola; lo que el original no tiene (el ojo muy
# abierto, el ojo cerrado, los dientes) se pinta con los colores de esa cara. Medidas en milímetros (y menos 1300)
import os,sys; AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQUI,os.path.join(AQUI,'..','gente')]
from base_c import *
import cairocffi as cairo
from scipy.interpolate import PchipInterpolator as Pch
EW,EH,MW,MH=136.,68.,68.,34.; CX,CY=256,128; SS=4; E=CX*SS/EW # px por mm al dibujar
G={
 'vera':dict(e0=(-63,78.),m0=(-31,26.),
  I=dict(U=[(-54,106.5),(-50,108.7),(-42,109.3),(-34,108.8),(-26,107.1),(-20,104.9),(-16,102.3),(-13,99)],L=[(-54,105.5),(-51.5,100.5),(-47.5,96.6),(-40,94.6),(-32,93.8),(-24,94),(-18,95.4),(-14.5,97.3),(-13,99)],
   ct=[(-51,130.2),(-48,129.8),(-43,128),(-36,124.6),(-28,121.3),(-20,119.6),(-12,119.2),(-6.5,118.4)],cb=[(-51,123.6),(-48,122.6),(-44,121),(-36,116),(-28,112),(-20,110.4),(-12,109.6),(-6.5,106)],iris=(-33.5,101.3,8.8),gr=2.6),
  D=dict(U=[(23,100.3),(26,103.4),(30,106),(36,108.3),(43,109.4),(50,109.7),(57,109.2),(62,108.2),(66,107.6)],L=[(23,100),(25,97.4),(29,95),(36,93.3),(43,92.5),(50,93),(55,95),(60,99.5),(63,103.5),(66,107.2)],
   ct=[(16,116.8),(22,118.4),(30,120.8),(38,123.2),(46,126.4),(52,129.6),(58,131.4),(65.5,129.4)],cb=[(16,105),(22,106.6),(28,108.4),(36,111.9),(44,115.4),(52,119.8),(58,121.8),(65.5,123)],iris=(41.5,101.2,8.6),gr=2.6),
  piel=(.965,.835,.735),pes=(.085,.055,.055),blan=(.905,.890,.875),irc=((.085,.060,.060),(.30,.235,.215)),par=(.905,.735,.645),pli=(.70,.50,.42),
  boca=dict(L=[(-21.5,45),(-15,45.9),(-8,47.1),(0,47.7),(10,48),(18,47),(24,46),(28.5,45.6)],c=(3.5,46.4),hw=24.5,gu=2.35,lin=(.33,.20,.16),cav=(.235,.085,.085),die=(.915,.885,.845),len=(.66,.325,.315),lab=(.865,.640,.560),som=(.80,.60,.50),mas=(-24.5,31.5,33,52))),
 'eira':dict(e0=(-68,72.),m0=(-33.5,28.),
  I=dict(U=[(-51,106.6),(-46,108.2),(-40,108.8),(-34,108.5),(-28,107.3),(-22,104.8),(-17,101.4),(-12,97.8)],L=[(-51,106.2),(-47,103),(-43,99.8),(-38,97.1),(-32,95.6),(-26,95.3),(-20,95.6),(-15,96.6),(-12,97.8)],
   ct=[(-52,126.6),(-44,126.4),(-36,124.2),(-28,120.8),(-20,117),(-14,114.4),(-9,112.2)],cb=[(-52,119),(-44,113.6),(-36,111.4),(-28,109.6),(-20,107),(-14,104.4),(-9,103)],iris=(-28.8,101.6,7.6),gr=2.3),
  D=dict(U=[(15,99),(19,102),(24,105),(30,107.4),(36,108.3),(42,108.3),(48,107.6),(54,107)],L=[(15,98.7),(19,97.1),(24,95.9),(30,95.1),(36,94.9),(42,96.3),(46,98.9),(50,102.9),(54,106.7)],
   ct=[(10,112.6),(16,115.4),(22,118.2),(30,121.6),(38,125),(44,127.2),(50,127)],cb=[(10,102.6),(16,105.4),(22,107.6),(30,109.6),(38,111),(44,113.6),(50,117)],iris=(32.2,101.6,7.6),gr=2.3),
  piel=(.900,.775,.735),pes=(.095,.080,.085),blan=(.860,.855,.865),irc=((.170,.180,.195),(.545,.565,.590)),par=(.690,.580,.565),pli=(.45,.34,.34),
  boca=dict(L=[(-19,48.6),(-12,48.8),(-5,48.7),(0,48.4),(6,48.8),(13,49.3),(20.5,49.6)],c=(.6,48.9),hw=20,gu=1.75,lin=(.40,.265,.255),cav=(.235,.090,.100),die=(.890,.870,.865),len=(.63,.320,.330),lab=(.770,.585,.570),som=(.735,.600,.575),mas=(-22.5,24,36,55))),
 'diarco':dict(e0=(-65,115.),m0=(-32,65.),borde=[(52.5,57,153.5),(-44,-48.5,157)],
  I=dict(U=[(-50.5,147.6),(-45,149),(-38,149),(-32,148.3),(-26,146.7),(-21,144.3),(-17,140.8),(-14,135.8)],L=[(-50.5,147),(-48,142),(-44,138.2),(-39,134.8),(-34,132.3),(-28,131.2),(-22,132.1),(-17,133.3),(-14,135.4)],
   ct=[(-50,175),(-46,172.4),(-40,168.8),(-33,164.4),(-26,161),(-19,158.2),(-13,156.4),(-10.5,155.5)],cb=[(-50,162),(-46,160.6),(-40,157.8),(-33,155.2),(-26,151.6),(-19,148),(-14,145),(-10.5,144.5)],iris=(-32.5,141.5,9.8),gr=2.5),
  D=dict(U=[(17,139.8),(20,143.5),(25,146.4),(31,148.2),(38,149.2),(44,149.7),(50,150.2),(57,152)],L=[(17,139),(19,135.8),(23,133.6),(28,132.5),(34,132.2),(40,133.3),(45,135.9),(49,140),(52,145),(57,151.6)],
   ct=[(14,155.6),(20,158.6),(26,161.4),(33,165.2),(40,168.8),(46,171.6),(52,171.4),(60,169)],cb=[(14,144.6),(20,146),(26,148.8),(33,152.6),(40,156.2),(46,158.8),(52,160),(60,160)],iris=(33.2,141.7,9.6),gr=2.5),
  piel=(.660,.465,.370),pes=(.045,.035,.035),blan=(.880,.880,.885),irc=((.030,.026,.030),(.150,.125,.120)),par=(.560,.375,.295),pli=(.36,.215,.16),
  boca=dict(L=[(-20.5,83.8),(-14,85.6),(-7,87.6),(0,87.3),(8,87.8),(15,86.6),(23.5,83.9)],c=(1.8,85.4),hw=21.5,gl=5.0,gu=2.6,lin=(.205,.100,.070),cav=(.165,.060,.055),die=(.890,.865,.830),len=(.52,.240,.225),lab=(.545,.335,.270),som=(.50,.335,.255),mas=(-24,28,71,93))),
}
P=lambda q:Pch([a[0] for a in q],[a[1] for a in q],extrapolate=True)
def dentro(q,xs): # curva, plana afuera de las puntas
    f=P(q); return f(np.clip(xs,q[0][0],q[-1][0]))
class Hoja_:
    def __init__(s,x0,y0,w,h): s.x0,s.y1=x0,y0+h; s.W,s.H=int(round(w*E)),int(round(h*E)); s.X,s.Y=np.meshgrid(x0+(np.arange(s.W)+.5)/E,s.y1-(np.arange(s.H)+.5)/E)
    def capa(s,f,su=0):
        u=cairo.ImageSurface(cairo.FORMAT_A8,s.W,s.H); c=cairo.Context(u); c.scale(E,-E); c.translate(-s.x0,-s.y1); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_source_rgba(0,0,0,1); f(c); u.flush(); a=np.frombuffer(u.get_data(),np.uint8).reshape(s.H,u.get_stride())[:,:s.W].astype(np.float32)/255; return cv2.GaussianBlur(a,(0,0),su*E) if su else a.copy()
def linea(pts,cierra=True):
    def f(c):
        c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]
        if cierra: c.close_path(); c.fill()
        else: c.stroke()
    return f
def trazo(pts,an): # línea de grosor variable: pts muchos puntos, an(k) grosor en mm con k de 0 a 1
    pts=np.array(pts,float); n=len(pts); d=np.gradient(pts,axis=0); d/=np.linalg.norm(d,axis=1,keepdims=True)+1e-9; N=np.stack([-d[:,1],d[:,0]],1); w=np.array([an(i/(n-1)) for i in range(n)])[:,None]/2; return linea(np.concatenate([pts+N*w,(pts-N*w)[::-1]]))
def elip(x,y,a,b,g=0):
    def f(c): c.save(); c.translate(x,y); c.rotate(g); c.scale(a,b); c.arc(0,0,1,0,2*np.pi); c.restore(); c.fill()
    return f
# los enemigos llevan un cuarto canal: 1 donde el color es de verdad (el blanco del ojo, los dientes) y 0 donde se tiñe con la piel de cada uno
COB=[None]
re=lambda c:(*c,1.)
def pon(I,a,col):
    c=np.asarray(col,np.float32); n=I.shape[2]; c=c[:n] if len(c)>=n else np.append(c,0.).astype(np.float32)
    if COB[0] is not None and a.shape==COB[0].shape: COB[0]=np.maximum(COB[0],a)
    return I*(1-a[...,None])+c*a[...,None]
def osc(I,a,col): I=I.copy(); I[...,:3]*=1-a[...,None]*(1-np.asarray(col,np.float32)); return I # multiplica
def rellena(I,M,it=7):
    # membrana: la piel de alrededor se estira por debajo de lo que se tapa (de chico a grande)
    M=M.astype(np.float32); 
    def baja(A): return cv2.resize(A,(max(1,A.shape[1]//2),max(1,A.shape[0]//2)),interpolation=cv2.INTER_AREA)
    L=[(I*(1-M[...,None]),1-M)]
    for _ in range(it): a,b=L[-1]; L.append((baja(a),baja(b)))
    O=L[-1][0]/np.maximum(L[-1][1],1e-4)[...,None]
    for a,b in L[-2::-1]:
        O=cv2.resize(O,(a.shape[1],a.shape[0]),interpolation=cv2.INTER_LINEAR); w=np.clip(b,0,1)[...,None]; O=np.where(w>.999,a,a+O*(1-w)); 
        for __ in range(3): O=np.where(w>.999,O,cv2.blur(O,(5,5)))
    return O.astype(np.float32)
class Cara:
    def __init__(s,id):
        s.id=id; g=s.g=G[id]; c=CFG[id]; m=P_(id,c['tex'] and A+c['tex']); ok=np.load(os.path.join(AQUI,f'ok_{id}.npy')); s.O={}
        for k,(x0,y0),w,h in (('e',g['e0'],EW,EH),('m',g['m0'],MW,MH)):
            H=Hoja_(x0,y0,w,h); O,T,Z=orto(m,m.img,x0/1000,(x0+w)/1000,1.3+y0/1000,1.3+(y0+h)/1000,E*1000,ok=ok); O=np.clip(O,0,1)[:H.H,:H.W]; v=(T[:H.H,:H.W]<0); v=cv2.dilate(v.astype(np.uint8),np.ones((5,5)))>0; s.O[k]=(H,rellena(O,v),v)
        s.prep()
    def prep(s):
        g=s.g; H,O,v=s.O['e']; s.S=None; M=np.zeros((H.H,H.W),np.float32); s.cap={}
        for k in 'ID':
            q=g[k]; xs=np.linspace(q['U'][0][0],q['U'][-1][0],60); U,L=P(q['U'])(xs),P(q['L'])(xs); M=np.maximum(M,H.capa(linea(np.concatenate([np.stack([xs,U+1.8],1),np.stack([xs,L-1.6],1)[::-1]])))); M=np.maximum(M,H.capa(trazo(np.stack([xs,(U+L)/2],1),lambda t:4.4)))
            if 'ct' not in q: continue
            ex=g.get('ext',0); xb=np.linspace(q['ct'][0][0]-ex,q['ct'][-1][0]+ex,60); M=np.maximum(M,H.capa(linea(np.concatenate([np.stack([xb,dentro(q['ct'],xb)+1.9],1),np.stack([xb,dentro(q['cb'],xb)-1.7],1)[::-1]]))))
        M=cv2.dilate((M>.02).astype(np.uint8),np.ones((5,5))).astype(np.float32); s.S=rellena(O,M); lu=lambda a:a[...,:3]@np.array([.3,.55,.15],np.float32)
        for k in 'ID':
            q=g[k]; d=np.clip((lu(s.S)-lu(O))/(lu(s.S)-.12),0,1) # cuánto tapa la pintura oscura
            if 'ct' not in q: xb=np.linspace(-1,1,60); mc=np.zeros_like(d)
            else: xb=np.linspace(q['ct'][0][0]-1-g.get('ext',0)*.5,q['ct'][-1][0]+1+g.get('ext',0)*.5,60); piso=np.where((xb>q['U'][0][0])&(xb<q['U'][-1][0]),P(q['U'])(np.clip(xb,q['U'][0][0],q['U'][-1][0]))+q['gr']*.5+.9,-99); mc=H.capa(linea(np.concatenate([np.stack([xb,dentro(q['ct'],xb)+1.6],1),np.stack([xb,np.maximum(dentro(q['cb'],xb)-1.2,piso)],1)[::-1]])),.40)
            xs=np.linspace(q['U'][0][0]-1.5,q['U'][-1][0]+1.5,60); U=dentro(q['U'],xs); gr=q['gr']; ml=H.capa(linea(np.concatenate([np.stack([xs,U+gr*.5+1.1],1),np.stack([xs,U-gr*.62],1)[::-1]])),.30)
            for n,ma in (('c',mc),('l',ml)):
                if n=='c' and 'ct' not in q: continue
                a=np.clip(d*ma*1.12-.03,0,1); C=np.where(a[...,None]>.04,(O-(1-a[...,None])*s.S)/np.maximum(a[...,None],.04),0); C=np.clip(C,0,1); s.cap[k+n]=(C*a[...,None],a)
        s.Sm=None
        if 'boca' not in g: return
        H,O,v=s.O['m']; b=g['boca']; x0,x1,y0,y1=b['mas']; M=H.capa(elip((x0+x1)/2,(y0+y1)/2,(x1-x0)/2,(y1-y0)/2)); M=cv2.dilate((M>.02).astype(np.uint8),np.ones((3,3))).astype(np.float32); s.Sm=rellena(O,M)
    # corre una capa: dy, dx en mm como función de x
    def corre(s,cap,dy,dx=None,H=None):
        H=H or s.O['e'][0]; C,a=cap; ddx=np.zeros_like(H.X) if dx is None else dx(H.X); mx=((H.X-ddx)-H.x0)*E-.5; my=(H.y1-(H.Y-dy(H.X-ddx)))*E-.5; f=lambda z:cv2.remap(z,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_LINEAR); return f(C),f(a)
    def ojos(s,c=0.,ab=0.,mira=0.,cej=(0,0,0),ndx=0.,baj=0.,apr=0.,ceno=0.,fren=0.,ir=1.,pinta=False,tris=0.):
        # c: cuánto cierra (0-1) · ab: cuánto abre de más (mm) · mira: mm para la izquierda del personaje · cej: cuánto sube la ceja adentro, al medio y afuera
        # baj: cuánto sube el párpado de abajo (mm) · apr: apretado con fuerza · ceño, frente: arrugas
        g=s.g; H,O,v=s.O['e']; I=s.S.copy(); X,Y=H.X,H.Y
        for k,sg in (('I',-1),('D',1)):
            q=g[k]; U0,L0=P(q['U']),P(q['L']); a,b=q['U'][0][0],q['U'][-1][0]; xs=np.linspace(a,b,90); u=(xs-a)/(b-a); bu=np.sin(np.pi*np.clip(u,0,1)); xi,xo=(b,a) if k=='I' else (a,b)
            Lw=L0(xs)+baj*bu; alt=U0(xs)-L0(xs); Un=U0(xs)+ab*bu**.7; cerr=Lw+alt*(.34-.10*apr)-.4*apr*bu; Un=Un*(1-c)+cerr*c; dU=Pch(xs,Un-U0(xs)); yc=lambda x:dU(np.clip(x,a,b))
            gr=q['gr']; sup=np.stack([xs,Un-gr*.45],1); inf=np.stack([xs,Lw],1)[::-1]; hu=H.capa(linea(np.concatenate([sup,inf])),.16) if c<.97 else np.zeros_like(X,dtype=np.float32); hu=hu*(1 if c<.97 else 0)
            # párpado: la piel entre donde estaba la pestaña y donde está ahora, con su pliegue
            if c>.05:
                pa=H.capa(linea(np.concatenate([np.stack([xs,U0(xs)+.9],1),np.stack([xs,np.minimum(Un,U0(xs)+.8)-.2],1)[::-1]])),.55); k_=np.clip((H.Y-np.interp(X[0],xs,Un)[None])/np.maximum(1,np.interp(X[0],xs,U0(xs)-Un)[None]+1),0,1).astype(np.float32); I=pon(I,pa*(.20+.34*k_)*min(1,c*1.6),g['par']); I=pon(I,pa*np.clip(1-np.abs(k_-.38)*2.6,0,1)*.22*c,np.minimum(1,np.array(g['piel'])*1.06+.02)); I=osc(I,H.capa(trazo(np.stack([xs[6:-6],(U0(xs)+.5-c*.9)[6:-6]],1),lambda t:1.0*np.sin(np.pi*t)**.8),.42)*.42*min(1,c*1.5),np.array(g['pli'])/np.array(g['piel']))
                I=osc(I,H.capa(elip((a+b)/2,np.mean(Un)+2.4,(b-a)*.36,2.2),1.3)*.16*c,(.62,.48,.46))
            if c<.97:
                if pinta or ab>.3 or abs(mira)>.3 or ir!=1:
                    # el ojo entero, pintado: blanco con sombra arriba y a los costados, iris, pupila y brillo
                    B=np.ones_like(I); B[...,:3]*=np.array(g['blan'],np.float32); t=np.clip((np.interp(X[0],xs,Un)[None]-gr*.4-Y)/6.5,0,1); B[...,:3]*=(.66+.34*np.clip(t*1.7,0,1))[...,None]; ex=np.clip(np.minimum(X-a,b-X)/9,0,1); B[...,:3]*=(.80+.20*ex)[...,None]
                    ix,iy,r=q['iris']; r=r*ir; cx=ix+mira; ci,cl=np.array(g['irc'][0]),np.array(g['irc'][1]); d=np.hypot(X-cx,(Y-iy))/r; B=pon(B,H.capa(elip(cx,iy,r,r),.30),re(ci)); w=np.clip((1-d)*3.2,0,1)*np.clip((iy+r*.30-Y)/(r*1.1),0,1); B=pon(B,(w*.85).astype(np.float32),re(cl)); ray=(np.sin(np.arctan2(Y-iy,X-cx)*17)*.5+.5)*np.clip((1-d)*3,0,1)*np.clip(d*2-.7,0,1); B=osc(B,(ray*.28).astype(np.float32),(.45,.45,.45)); B=pon(B,H.capa(elip(cx,iy+.2,r*.42,r*.42),.35),re(ci*.45)); B=pon(B,H.capa(elip(cx-1.9*r/8.5,iy+3.0*r/8.5,1.45*r/8.5,1.7*r/8.5),.22)*.95,(.95,.95,.96,1.)); B=pon(B,H.capa(elip(cx+2.6*r/8.5,iy-3.2*r/8.5,.9*r/8.5,.8*r/8.5),.3)*.45,(.86,.86,.88,1.))
                    so=np.clip(1-(np.interp(X[0],xs,Un)[None]-gr*.4-Y)/3.6,0,1); B=osc(B,(so*.55).astype(np.float32),(.42,.38,.40))
                else: B=O
                I=I*(1-hu[...,None])+B*hu[...,None]
                # párpado de abajo
                lo=trazo(np.stack([xs[8:-3],(Lw-.15)[8:-3]],1) if k=='D' else np.stack([xs[3:-8],(Lw-.15)[3:-8]],1),lambda t:.55+.65*(t if k=='D' else 1-t)); I=pon(I,H.capa(lo,.34)*.50,np.array(g['pes'])*1.6+.08); I=osc(I,H.capa(trazo(np.stack([xs[14:-14],(Lw-2.3-.6*baj)[14:-14]],1),lambda t:1.7*np.sin(np.pi*t)),.7)*(.16+.16*min(1,baj)),(.60,.42,.40))
            # pestaña: la de siempre, corrida
            C,al=s.corre(s.cap[k+'l'],lambda x:yc(x).astype(np.float32)); I=I*(1-al[...,None])+C
            if c>.6: # cerrado: la línea se afirma y se curva para abajo
                I=pon(I,H.capa(trazo(np.stack([xs[2:-1],Un[2:-1]],1) if k=='D' else np.stack([xs[1:-2],Un[1:-2]],1),lambda t:gr*(.34+.42*(t if k=='D' else 1-t))*np.sin(np.pi*np.clip(t*.94+.03,0,1))**.35),.30)*min(1,(c-.6)*2.6)*.92,g['pes'])
            if apr>0:
                sx=xo-sg*1.0; yo=float(U0(xo))-3.2
                for j,(dx,dy,l) in enumerate(((0,1.5,7),(0,-1.8,7.5),(-1.5,-5,6))): I=osc(I,H.capa(trazo([(sx-sg*(3-dx),yo+dy*.45),(sx+sg*l*.45,yo+dy*.9+.2),(sx+sg*l,yo+dy*1.5)],lambda t:1.0*np.sin(np.pi*min(.999,t*.85+.12))),.32)*.55*apr,(.50,.34,.32))
                I=osc(I,H.capa(trazo(np.stack([xs[14:-14],(Lw-2.6)[14:-14]],1),lambda t:1.2*np.sin(np.pi*t)),.4)*.40*apr,(.52,.36,.34))
            # ceja
            if 'ct' not in q: continue
            bi,bo=(q['ct'][-1][0],q['ct'][0][0]) if k=='I' else (q['ct'][0][0],q['ct'][-1][0]); fd=lambda x:np.interp((np.clip(x,min(bi,bo),max(bi,bo))-bi)/(bo-bi),[0,.12,.5,.88,1],[cej[0],cej[0],cej[1],cej[2],cej[2]]); f2=Pch(np.linspace(min(bi,bo),max(bi,bo),12),cv2.blur(fd(np.linspace(min(bi,bo),max(bi,bo),12)).reshape(1,-1).astype(np.float32),(3,1)).ravel()); C,al=s.corre(s.cap[k+'c'],lambda x:f2(np.clip(x,min(bi,bo),max(bi,bo))).astype(np.float32),(lambda x:np.full_like(x,-sg*ndx)) if ndx else None)
            if cej[0]<-1: I=osc(I,H.capa(elip(bi+sg*5,P(q['cb'])(bi+sg*5)+cej[0]-1.5,8,3),1.8)*.22,(.55,.40,.38))
            I=I*(1-al[...,None])+C
        for x0,x1,ym in g.get('borde',[]): w=np.clip((X-x1)/(x0-x1),0,1); w=np.maximum(w,np.clip((ym-Y)/2.5,0,1))[...,None].astype(np.float32); I=O*(1-w)+I*w # donde empieza el pelo queda como estaba
        if 'ct' in g['I']: m=(g['I']['ct'][-1][0]+g['D']['ct'][0][0])/2; yb=(P(g['I']['cb'])(g['I']['ct'][-1][0])+P(g['D']['ct'])(g['D']['ct'][0][0]))/2
        else: m=(g['I']['U'][-1][0]+g['D']['U'][0][0])/2; yb=max(q[1] for q in g['D']['U'])-.5; ceno*=.8; fren=0
        if ceno>0:
            for dx,l,w in ((-3.2,7.5,1.15),(2.9,8.5,1.25),(-.2,4.5,.7)): I=osc(I,H.capa(trazo([(m+dx*1.2,yb-2.5),(m+dx,yb+l*.35-1.5),(m+dx*.72,yb+l-1.5)],lambda t:w*np.sin(np.pi*min(.999,t*.9+.05))),.50)*.60*ceno,(.50,.34,.31))
        if fren>0:
            y=yb+cej[0]*.6+9
            for j,(dy,l) in enumerate(((0,15),(4.6,20))): I=osc(I,H.capa(trazo([(m-l,y+dy+1.2),(m-l*.45,y+dy-.3),(m,y+dy+.5),(m+l*.45,y+dy-.3),(m+l,y+dy+1.2)],lambda t:.95*np.sin(np.pi*t)**.7),.36)*.42*fren,(.56,.40,.37))
        return I
    def boca(s,ab=0.,an=1.,com=0.,red=0.,die=0.,dab=0.,lenq=0.,ten=0.,plie=0.,sub=0.,asi=0.,arr=0.):
        # ab: cuánto baja el labio de abajo (mm) · an: ancho · com: comisuras (+ arriba) · red: redonda · die: dientes de arriba (mm) · dab: de abajo
        # lenq: lengua · ten: labios apretados · plie: surcos al costado de la nariz · sub: cuánto sube el labio de arriba · asi: torcida · arr: tiembla
        g=s.g; b=g['boca']; H,O,v=s.O['m']; I=s.Sm.copy(); xc,yc=b['c']; hw=b['hw']*an; L=P(b['L']); t=np.linspace(-1,1,81); x0=xc+t*b['hw']; base=L(np.clip(x0,b['L'][0][0],b['L'][-1][0])); x=xc+t*hw; e=np.abs(t); bu=(1-e**(2.4-1.0*red)); 
        cu=com*e**1.6-com*.35*(1-e); pl=max(.85*red,.6 if com>0 else 0); base=base*(1-pl)+(base[40]*.4+np.mean(base[24:57])*.6)*pl; y=base+cu+asi*t*1.2; 
        if arr: y=y+arr*np.sin(t*7.5)*(1-e)*.9
        yu=y+sub*bu; yl=y-ab*bu**(.80 if red<.5 else .62); lar=b['L'][-1][0]-b['L'][0][0]
        # sombra debajo del labio de abajo y volumen del labio
        gl=b.get('gl',3.2); gl=gl*(1-.45*ten)*(1-.15*red); yb=yl-gl*(1-e**2.2)-.3; I=osc(I,H.capa(elip(xc,yl[40]-gl-3.4,hw*.52,2.0+.05*ab),1.0)*(.34+.02*min(8,ab)),np.array(b['som'])/np.array(g['piel']))
        la=H.capa(linea(np.concatenate([np.stack([x,yl+.3],1),np.stack([x,yb],1)[::-1]])),.55); I=pon(I,la*(.42 if s.id!='diarco' else .72)*(1-.4*ten),b['lab']); I=pon(I,H.capa(elip(xc-.5,yl[40]-gl*.42,hw*.34,gl*.20),.5)*.30,np.minimum(1,np.array(g['piel'])*1.10+.03))
        lu=H.capa(linea(np.concatenate([np.stack([x,yu+(1.9 if s.id!='diarco' else 2.6)*(1-e**1.8)*(1-.5*ten)],1),np.stack([x,yu-.2],1)[::-1]])),.5); I=pon(I,lu*(.36 if s.id!='diarco' else .55),np.array(b['lab'])*.93)
        if ab>.4:
            cav=H.capa(linea(np.concatenate([np.stack([x,yu],1),np.stack([x,yl],1)[::-1]])),.20); C=np.zeros_like(I); C[...,:3]=np.array(b['cav'],np.float32); C[...,:3]*=(.62+.75*np.clip((np.interp(H.X[0],x,yu)[None]-H.Y)/max(6,ab*1.1),0,1))[...,None]
            if lenq>0: C=pon(C,H.capa(elip(xc,yl[40]-.6,hw*.56,ab*.42*lenq),.7)*.9,re(b['len'])); C=osc(C,H.capa(trazo([(xc,yl[40]+ab*.30*lenq),(xc,yl[40]-.5)],lambda q:.8),.4)*.25,(.6,.5,.5))
            if die>0: xd=x[8:-8]; ud=yu[8:-8]; kd=(1-(np.abs(t[8:-8])/.82)**3).clip(0,1); C=pon(C,H.capa(linea(np.concatenate([np.stack([xd,ud+.6],1),np.stack([xd,ud-die*(.35+.65*kd)],1)[::-1]])),.22),re(b['die'])); C=osc(C,H.capa(lambda c:[(c.set_line_width(.22),linea([(xc+j*hw*.15,yu[40]),(xc+j*hw*.15,yu[40]-die*1.05)],False)(c)) for j in (-4,-3,-2,-1,0,1,2,3,4)],.12)*.30,(.55,.42,.40))
            if dab>0: xd=x[12:-12]; ld=yl[12:-12]; C=pon(C,H.capa(linea(np.concatenate([np.stack([xd,ld-.5],1),np.stack([xd,ld+dab*(1-(np.abs(t[12:-12])/.78)**4).clip(0,1)],1)[::-1]])),.22),re(np.array(b['die'])*.90)); C=osc(C,H.capa(lambda c:[(c.set_line_width(.22),linea([(xc+j*hw*.125,yl[40]),(xc+j*hw*.125,yl[40]+dab)],False)(c)) for j in (-4,-3,-2,-1,0,1,2,3,4)],.12)*.30,(.55,.42,.40))
            C=osc(C,H.capa(trazo(np.stack([x,yu-.7],1),lambda q:2.0),.7)*.42,(.38,.26,.26)); I=I*(1-cav[...,None])+C*cav[...,None]
            if COB[0] is not None: COB[0]=np.maximum(COB[0],cav)
        # la línea: gruesa al medio y afinada en las puntas, como la original
        gu=b['gu']*(1+.10*ten); I=pon(I,H.capa(trazo(np.stack([x,yu+.1],1),lambda q:gu*(.34+.66*np.sin(np.pi*q)**.55)),.36)*.94,b['lin'])
        if ab>.4: I=pon(I,H.capa(trazo(np.stack([x[4:-4],(yl-.2)[4:-4]],1),lambda q:1.05*np.sin(np.pi*q)**.4),.30)*.72,np.array(b['lin'])*1.1+.04)
        for sg,i in ((-1,0),(1,-1)): I=osc(I,H.capa(elip(x[i]+sg*.8,y[i]-.3,1.7,1.4),.7)*(.30+.12*abs(com)*.4),(.50,.34,.31))
        if ten>0:
            for sg in (-1,1): I=osc(I,H.capa(trazo([(xc+sg*(hw+2.2),yc+2.2),(xc+sg*(hw+3.4),yc-.8),(xc+sg*(hw+2.4),yc-4.2)],lambda q:1.0*np.sin(np.pi*min(.999,q*.9+.05))),.40)*.42*ten,(.54,.38,.35))
        if plie>0:
            for sg in (-1,1): I=osc(I,H.capa(trazo([(xc+sg*(b['hw']*.62),yc+12.5),(xc+sg*(b['hw']*1.02),yc+7),(xc+sg*(b['hw']*1.20),yc+.5)],lambda q:1.35*np.sin(np.pi*min(.999,q*.92+.04))),.45)*.42*plie,(.56,.40,.37))
        return I
def OJOS_(id):
    # cuánto hay que levantarle la punta de adentro para que se lea el miedo: depende de lo ceñuda que sea su cara
    FI,FM,FO={'vera':(10.5,5.2,-4.2),'eira':(10.0,5.0,-4.0),'diarco':(11.0,5.0,-5.0),'chaleco':(10.5,5.0,-5.0),'campera':(6.5,2.8,-2.4),'musculosa':(8.0,3.6,-3.4),'saco':(0,0,0)}[id]
    return [None,dict(c=.52),dict(c=1.),dict(c=.20,cej=(-2.6,-1.7,1.0),ndx=1.6,baj=.9,ceno=1.),dict(c=.68,cej=(-2.8,-1.9,.8),ndx=1.6,baj=1.1,ceno=1.),dict(c=1.,cej=(-3.4,-2.8,-1.2),ndx=2.0,baj=1.9,apr=1.,ceno=1.),
 dict(ab=2.6,ir=.86,cej=(FI+1.5,FM+.8,FO),ndx=1.4,fren=1.,pinta=True),dict(c=1.,cej=(FI,FM,FO-.4),ndx=1.4,fren=.8),dict(c=.32,cej=(FI-.8,FM-1,FO-.8),ndx=1.2,fren=.6,baj=.5),dict(ab=3.0,ir=.95,cej=(5.2,7.0,4.6),pinta=True,fren=.7),dict(mira=6.2,pinta=True),dict(mira=-6.2,pinta=True)]
def BOCAS_(id):
    RI={'vera':4.4,'eira':3.1,'diarco':4.4,'campera':3.4,'musculosa':3.4}[id]
    return [None,dict(ab=3.4,an=.92,die=1.7,lenq=.5),dict(ab=7.4,an=.90,die=2.0,lenq=.9,sub=.5),dict(ab=12.4,an=.92,die=2.6,lenq=1.,sub=1.4,plie=.5),dict(ab=3.6,an=.46,red=1.,sub=.9),dict(ab=7.6,an=.58,red=1.,sub=1.4,lenq=.6),
 dict(com=-2.0,ten=1.,an=.94),dict(ab=5.6,an=1.0,com=-.8,die=2.7,dab=2.5,sub=1.0,plie=.9,ten=.4),dict(ab=12.0,an=1.0,com=-.6,die=3.0,dab=2.0,lenq=.8,sub=2.0,plie=1.),
 dict(com=-2.8,an=.92,arr=.5),dict(ab=3.0,an=.86,com=-2.2,die=1.2,lenq=.4,arr=.4),dict(ab=7.8,an=.92,com=-2.4,die=1.8,lenq=.9,sub=.6,plie=.5),dict(ab=6.2,an=1.06,com=-1.8,die=3.0,dab=2.8,sub=1.3,plie=1.,ten=.6),dict(ab=5.6,an=.52,red=.8,sub=.9,lenq=.3),dict(com=RI,an=1.02,asi=.6,plie=.3),dict(ab=4.4,an=1.02,com=RI*.8,die=2.5,lenq=.6,sub=.4,plie=.4)]
def arma(id,muestra=None):
    s=Cara(id); W=np.zeros((512,1024,4),np.float32); chico=lambda a:cv2.resize(a,(a.shape[1]//SS,a.shape[0]//SS),interpolation=cv2.INTER_AREA); V=[]
    for L,k,f,n,cw,ch,y0 in ((OJOS_(id),'e',s.ojos,4,256,128,0),(BOCAS_(id),'m',s.boca,8,128,64,384)):
        H,O,v=s.O[k]
        for i,p in enumerate(L):
            I=O if p is None else np.clip(f(**p),0,1); d=np.abs(I-O).max(2); a=cv2.GaussianBlur(cv2.dilate((d>.012).astype(np.float32),np.ones((9,9))),(0,0),4); a=np.clip(a*1.5,0,1); m=6*SS; r=np.minimum(np.minimum(np.arange(H.W)[None],H.W-1-np.arange(H.W)[None]),np.minimum(np.arange(H.H)[:,None],H.H-1-np.arange(H.H)[:,None])); a=a*np.clip((r-SS*2)/m,0,1)
            if p is None: a=a*0
            x,y=(i%n)*cw,y0+(i//n)*ch; W[y:y+ch,x:x+cw,:3]=chico(I); W[y:y+ch,x:x+cw,3]=chico(a); V.append((k,i,I*a[...,None]+O*(1-a[...,None])))
    return s,np.clip(W,0,1),V
def lamina(ids,sal,E_=2.4):
    # cada casillero puesto sobre la cara entera
    filas=[]
    for id in ids:
        s,W,V=arma(id); c=CFG[id]; m=P_(id,c['tex'] and A+c['tex']); ok=np.load(os.path.join(AQUI,f'ok_{id}.npy')); g=s.g; y0,y1=c['y']; O,T,Z=orto(m,m.img,-.085,.085,y0,y1,E*1000,ok=None); T2=orto(m,m.img,-.085,.085,y0,y1,E*1000,ok=ok)[2]; ve=(Z<=T2+1e-5)&(T2>-9) if False else None; Of,Tf,Zf=orto(m,m.img,-.085,.085,y0,y1,E*1000,ok=ok); cara=(Tf>=0)&(np.abs(Z-Zf)<1e-4)
        def pega(I,k,X):
            x0,yy=g['e0'] if k=='e' else g['m0']; h=EH if k=='e' else MH; px=int(round((x0/1000+.085)*E*1000)); py=int(round((y1*1000-1300-yy-h)*E)); H_,W_=X.shape[:2]; a0,b0=max(0,-py),max(0,-px); sl=(slice(max(0,py),min(I.shape[0],py+H_)),slice(max(0,px),min(I.shape[1],px+W_))); X=X[a0:a0+sl[0].stop-sl[0].start,b0:b0+sl[1].stop-sl[1].start]; mk=cara[sl][...,None]; I[sl]=np.where(mk,X,I[sl])
        L=[]
        ojos={i:X for k,i,X in V if k=='e'}; bo={i:X for k,i,X in V if k=='m'}
        combos=[(0,0),(1,0),(2,0),(3,0),(3,6),(4,7),(5,12),(6,9),(6,10),(7,11),(8,9),(9,13),(10,0),(11,0),(0,1),(0,2),(0,3),(0,4),(0,5),(3,8),(8,11),(6,11),(0,14),(0,15)]
        for a,b in combos:
            I=np.clip(O.copy(),0,1); I[T<0]=(.35,.36,.38); pega(I,'e',ojos[a]); pega(I,'m',bo[b]); q=(cv2.resize(I,None,fx=E_/E,fy=E_/E,interpolation=cv2.INTER_AREA)*255).astype(np.uint8); cv2.putText(q,f'{a}/{b}',(4,14),0,.45,(255,255,0),1); L.append(q)
        n=8; filas+= [np.concatenate(L[i:i+n],1) for i in range(0,len(L),n)]; Image.fromarray((W*255).astype(np.uint8)).save(f'/tmp/atlas_{id}.png')
    Image.fromarray(np.concatenate(filas,0)).save(sal,quality=93)
def entrega(sal=A):
    J={}
    for id in ('vera','eira','diarco'):
        s,W,V=arma(id); g=s.g; Image.fromarray((W*255+.5).astype(np.uint8)).save(f'{sal}gestos_{id}.webp',quality=88,method=6,exact=True); J[id]=dict(e=[g['e0'][0]/1000,(1300+g['e0'][1])/1000],m=[round((g['e0'][0]-g['m0'][0])/MW,5),round((g['e0'][1]-g['m0'][1])/MH,5)],t=np.load(os.path.join(AQUI,f'ok_{id}.npy')).tolist())
    return J
if __name__=='__main__': lamina(sys.argv[2:],sys.argv[1])
