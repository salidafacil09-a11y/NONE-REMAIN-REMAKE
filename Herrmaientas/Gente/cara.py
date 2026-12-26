# las caras, dibujadas de frente en metros (cairo) y después llevadas a la textura por el lugar que ocupa cada punto
import os,sys; AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
import numpy as np, cv2, cairocffi as cairo
from PIL import Image
PPM=8000 # píxeles por metro
class Lienzo:
    def __init__(s,x0,x1,y0,y1,ppm=PPM): s.x0,s.y1,s.p=x0,y1,ppm; s.W=int(round((x1-x0)*ppm)); s.H=int(round((y1-y0)*ppm)); s.M=np.ones((s.H,s.W,3),np.float32); s.E=np.zeros((s.H,s.W,4),np.float32)
    def capa(s,f,suave=0): # dibuja f(contexto en metros, y para arriba) y devuelve cobertura (0-1)
        su=cairo.ImageSurface(cairo.FORMAT_A8,s.W,s.H); c=cairo.Context(su); c.scale(s.p,-s.p); c.translate(-s.x0,-s.y1); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_source_rgba(0,0,0,1); f(c); su.flush(); a=np.frombuffer(su.get_data(),np.uint8).reshape(s.H,su.get_stride())[:,:s.W].astype(np.float32)/255
        return cv2.GaussianBlur(a,(0,0),suave*s.p) if suave else a
    def mul(s,f,col,al=1,suave=0,dentro=None): # oscurece o tiñe la piel
        a=s.capa(f,suave)*al; a=a if dentro is None else a*dentro; s.M*=1-a[...,None]*(1-np.array(col,np.float32))
    def ojo(s,f,col,al=1,suave=0,dentro=None,cubre=False): # color de verdad (lineal)
        a=s.capa(f,suave)*al; a=a if dentro is None else a*dentro; a=a[...,None]; s.E[...,:3]=s.E[...,:3]*(1-a)+np.array(col,np.float32)*a
        if cubre: s.E[...,3:]=np.maximum(s.E[...,3:],a)
def poli(P,cierra=True):
    def f(c):
        c.move_to(*P[0])
        for q in P[1:]: c.line_to(*q) if len(q)==2 else c.curve_to(*q)
        if cierra: c.close_path(); c.fill()
        else: c.stroke()
    return f
def suave(P,cierra=True,ancho=None,t=.5): # curva de Catmull-Rom que pasa por los puntos
    P=[np.array(p,float) for p in P]; n=len(P)
    def f(c):
        c.move_to(*P[0]); 
        for i in range(n if cierra else n-1):
            a,b=P[i],P[(i+1)%n]; p0=P[i-1] if (cierra or i>0) else a; p3=P[(i+2)%n] if (cierra or i+2<n) else b; c.curve_to(*(a+(b-p0)*t/3*1.0),*(b-(p3-a)*t/3*1.0),*b)
        if cierra: c.close_path(); c.fill()
        else: c.set_line_width(ancho); c.stroke()
    return f
def elipse(x,y,a,b,g=0):
    def f(c): c.save(); c.translate(x,y); c.rotate(g); c.scale(a,b); c.arc(0,0,1,0,2*np.pi); c.restore(); c.fill()
    return f
OSC=(.030,.022,.020)
def ojo(L,s,ex,ey,w,hu=.62,hl=.40,tilt=.10,iris=(.10,.055,.030),pest=.17,ala=.24,mira=0,r=.47,pl=None,interior=1.35,somb=1,ir_y=.04):
    # s: hacia dónde queda afuera (+1 la izquierda del personaje). u,v en anchos de ojo
    Q=lambda u,v:(ex+s*u*w,ey+(v+tilt*u)*w); q=lambda *P:[Q(*P[0])]+[sum((Q(*p) for p in t),()) for t in P[1:]]
    arr=[(-1,-.10),((-.62,hu*interior*.92),(.38,hu*1.42),(1,.08))]; aba=[((.62,-hl*1.15),(-.40,-hl*1.40),(-1,-.10))]
    par=L.capa(poli(q(arr[0],*arr[1:],*aba))); L.E[...,3]=np.maximum(L.E[...,3],par)
    # alrededor: hundido, párpado
    L.mul(elipse(*Q(0,.12),w*1.28,w*.92),(.70,.56,.53),.55*somb,w*.30); L.mul(elipse(*Q(-.95,.05),w*.42,w*.5),(.62,.46,.44),.5*somb,w*.22)
    L.mul(poli(q((-.72,hu*.98+.10),((-.30,hu*1.35+.12),(.45,hu*1.42+.10),(1.02,.42))),False) if False else (lambda c:(c.set_line_width(w*.055),poli(q((-.70,hu*.86+.14),((-.30,hu*1.22+.20),(.45,hu*1.28+.18),(1.04,.42))),False)(c))),(.42,.26,.23),.62,w*.02)
    # blanco, sombra del párpado, iris, pupila, brillo
    L.ojo(elipse(*Q(0,0),w*1.6,w*1.4),(.50,.455,.43),1,0,par,True); L.ojo(elipse(*Q(-1.0,-.08),w*.20,w*.14),(.42,.20,.17),.8,w*.03,par)
    cx=mira; L.ojo(elipse(*Q(cx,ir_y),w*r,w*r),tuple(np.array(iris)*.22),1,w*.012,par); L.ojo(elipse(*Q(cx,ir_y),w*r*.84,w*r*.84),iris,1,w*.03,par); L.ojo(elipse(*Q(cx,ir_y-.20*r/.47),w*r*.62,w*r*.42),tuple(np.minimum(np.array(iris)*2.6+.02,1)),.75,w*.07,par); L.ojo(elipse(*Q(cx,ir_y),w*r*.40,w*r*.40),(.006,.005,.005),1,w*.012,par)
    L.ojo(poli(q(arr[0],*arr[1:],((.7,hu*.55),(-.5,hu*.42),(-1,-.10)))),(.05,.035,.035),.62,w*.10,par); x,y=Q(cx,ir_y); L.ojo(elipse(x-.15*w,y+.17*w,w*.082,w*.090),(.90,.90,.92),1,w*.01,par); L.ojo(elipse(x+.16*w,y-.20*w,w*.04,w*.04),(.5,.5,.52),.55,w*.012,par)
    # pestañas: gruesas arriba y hacia afuera
    pe=poli(q((-1.06,-.12),((-.66,hu*interior*.92+pest*.55),(.36,hu*1.42+pest*1.15),(1.0+ala,.20+ala*.42)),((.98,.20),(.80,.12),(.94,-.02)),((.36,hu*1.26),(-.58,hu*interior*.80),(-1.0,-.16))))
    L.mul(pe,OSC,1,w*.012); L.ojo(pe,OSC,1,w*.012)
    lo=lambda c:(c.set_line_width(w*.050),poli(q((-.55,-hl*.93),((-.1,-hl*1.24),(.62,-hl*1.02),(1.0,.05))),False)(c)); L.mul(lo,(.16,.09,.08),.80,w*.02); L.ojo(lo,(.05,.03,.03),.55,w*.02)
    L.mul(lambda c:(c.set_line_width(w*.06),poli(q((-.75,-hl*1.05-.16),((-.2,-hl*1.6-.12),(.5,-hl*1.45-.12),(.9,-.24))),False)(c)),(.62,.44,.42),.42*somb,w*.06)
def ceja(L,P,al=.93,col=(.10,.080,.075)):
    # P: contorno de la ceja en metros. Va con pelitos en el borde
    L.mul(suave(P),(.55,.42,.38),.55,.0016); L.mul(suave(P),col,al,.00032)
    rs=np.random.RandomState(4); P=np.array(P); n=len(P)//2; a=P[:n+1]; b=np.concatenate([P[n:],P[:1]])[::-1]
    def pelos(c):
        for i in range(46):
            t=rs.rand(); k=t*(len(a)-1); j=min(int(k),len(a)-2); u=a[j]+(a[j+1]-a[j])*(k-j); k2=t*(len(b)-1); j2=min(int(k2),len(b)-2); v=b[j2]+(b[j2+1]-b[j2])*(k2-j2); d=(a[min(j+1,len(a)-1)]-a[j]); d=d/(np.linalg.norm(d)+1e-9); m=v+(u-v)*rs.uniform(.55,.95); e=m+(u-v)*.22+d*rs.uniform(.0015,.0034); c.set_line_width(.00042); c.move_to(*m); c.line_to(*e); c.stroke()
    L.mul(pelos,col,.40,.00025)
def nariz(L,cx,yt,w,puente,fos=True):
    # cx, yt: abajo de la punta; w: medio ancho; puente: altura de donde sale
    for s in (-1,1): L.mul(suave([(cx+s*w*.42,puente),(cx+s*w*.40,(puente+yt)/2+.002),(cx+s*w*.86,yt+.007)],False,.0040),(.72,.56,.52),.42 if s<0 else .30,.0026); L.mul(suave([(cx+s*w*1.02,yt+.0062),(cx+s*w*1.10,yt+.0030),(cx+s*w*.90,yt+.0006)],False,.0009),(.34,.19,.17),.60,.0004)
    L.mul(suave([(cx-w*.95,yt+.0018),(cx-w*.3,yt-.0005),(cx,yt-.0022),(cx+w*.3,yt-.0005),(cx+w*.95,yt+.0018),(cx,yt+.0035)]),(.52,.34,.31),.85,.0012); L.mul(elipse(cx,yt-.0048,w*.52,.0040),(.70,.54,.50),.55,.0022)
    if fos:
        for s in (-1,1): L.mul(suave([(cx+s*w*.24,yt+.0008),(cx+s*w*.52,yt+.0026),(cx+s*w*.80,yt+.0018),(cx+s*w*.52,yt+.0002)]),(.10,.050,.045),.92,.00035)
    L.mul(elipse(cx,yt+.0085,w*.36,.0040),(1.20,1.16,1.14),.55,.0018); L.mul(elipse(cx,(puente+yt)/2+.004,w*.16,(puente-yt)*.30),(1.14,1.12,1.10),.5,.0016)
def boca(L,cx,y,w,gr=1,serio=.0012,labio=(.80,.50,.46),abajo=(.94,.62,.57)):
    # serio: cuánto bajan las comisuras
    c0=[(cx-w,y-serio),(cx-w*.45,y+.0006),(cx,y-.0006),(cx+w*.45,y+.0006),(cx+w,y-serio)]; a=.0036*gr; b=.0052*gr
    L.mul(suave([(cx-w,y-serio),(cx-w*.5,y+a*.80),(cx-w*.16,y+a*1.12),(cx,y+a*.84),(cx+w*.16,y+a*1.12),(cx+w*.5,y+a*.80),(cx+w,y-serio),(cx+w*.4,y),(cx,y-.0006),(cx-w*.4,y)]),labio,.85,.0005)
    L.mul(suave([(cx-w*.92,y-serio),(cx-w*.4,y),(cx,y-.0004),(cx+w*.4,y),(cx+w*.92,y-serio),(cx+w*.52,y-b*.88),(cx,y-b*1.06),(cx-w*.52,y-b*.88)]),abajo,.85,.0006); L.mul(elipse(cx,y-b*.52,w*.42,b*.20),(1.20,1.16,1.15),.55,.0008)
    L.mul(suave(c0,False,.00125),(.14,.060,.055),.95,.00025); 
    for s in (-1,1): L.mul(elipse(cx+s*w*1.02,y-serio*1.05,.0017,.0014),(.22,.11,.10),.8,.0005); L.mul(elipse(cx+s*w*1.12,y-serio-.0012,.0030,.0036),(.72,.56,.52),.4,.0018)
    L.mul(elipse(cx,y-b*1.75,w*.62,.0026),(.58,.42,.39),.62,.0019)
