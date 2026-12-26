# Las caras que se mueven de los cuatro enemigos. Es el mismo pintor que el de las protagonistas, sobre la textura gris de cada cuerpo: la piel
# se sigue tiñendo con la de cada uno. En la lámina, alfa 0 a .5 es cuánto tapa y de .5 a 1 cuánto es color de verdad
import pinta_c as pc
from pinta_c import *
from prot_g import Pg,GD
K={ # los mismos números de gente/cara.py: centro, ojo (dx, y, ancho, alto arriba, alto abajo, inclinación, pestaña, cola, mira, interior), color, ceja, boca (y, medio ancho)
 'saco':dict(c=.0100,o=(.0368,1.7175,.0205,.46,.34,.20,.20,.16,-.02,1.0),ir=((.24,.18,.10),(.60,.48,.28))),
 'chaleco':dict(c=-.0010,o=(.0385,1.7255,.0232,.44,.34,.17,.20,.22,-.04,.95),ir=((.19,.13,.09),(.52,.39,.27)),ce=[(.0105,1.7265),(.0115,1.7385),(.0260,1.7450),(.0480,1.7575),(.0620,1.7560),(.0635,1.7520),(.0450,1.7440),(.0260,1.7315)]),
 'campera':dict(c=-.0140,o=(.0353,1.7605,.0218,.56,.36,.10,.17,.26,0,1.35),ir=((.16,.14,.09),(.45,.40,.29)),ce=[(.0135,1.7705),(.0150,1.7768),(.0330,1.7850),(.0480,1.7852),(.0580,1.7800),(.0470,1.7812),(.0330,1.7795),(.0200,1.7730)],
   bo=dict(L=[(-22.5,79.6),(-18,80.7),(-12,81.8),(-4.6,80.7),(3,81.9),(9,80.8),(14,79.9)],c=(-4.2,80.8),hw=17.2,gl=3.7,gu=1.5,lin=(.30,.225,.225),cav=(.27,.150,.150),die=(.86,.835,.80),len=(.60,.30,.30),lab=(.760,.600,.585),som=(.660,.630,.620),mas=(-25,17,69,87.5))),
 'musculosa':dict(c=.0100,o=(.0365,1.7305,.0198,.50,.36,.11,.20,.20,0,1.1),ir=((.19,.13,.09),(.50,.37,.26)),ce=[(.0105,1.7365),(.0110,1.7425),(.0300,1.7515),(.0480,1.7560),(.0600,1.7520),(.0480,1.7495),(.0300,1.7440),(.0180,1.7380)],
   bo=dict(L=[(-14.2,103.2),(-10,103.9),(-3.5,104.8),(3,103.7),(9,104.8),(14.5,103.9),(19.6,103.0)],c=(2.8,104.0),hw=16.0,gl=3.0,gu=1.45,lin=(.30,.235,.23),cav=(.26,.150,.145),die=(.84,.805,.75),len=(.56,.28,.28),lab=(.735,.640,.630),som=(.655,.630,.620),mas=(-17,22.5,93.5,109.5))),
}
bez=lambda p,t:((1-t)**3)[:,None]*p[0]+(3*t*(1-t)**2)[:,None]*p[1]+(3*t*t*(1-t))[:,None]*p[2]+(t**3)[:,None]*p[3]
def config(id):
    k=K[id]; j=json.load(open(os.path.join(AQUI,f'{id}.json'))); X=lambda x:(x-j['o'][0])*j['s']*1000; Y=lambda y:y*j['s']*1000-1300; dx,ey,w,hu,hl,ti,pe,ala,mi,it=k['o']; t=np.linspace(0,1,24); g={}
    ar=bez(np.array([(-1,-.10),(-.62,hu*it*.92),(.38,hu*1.42),(1,.08)]),t); la=bez(np.array([(-1.06,-.12),(-.66,hu*it*.92+pe*.55),(.36,hu*1.42+pe*1.15),(1+ala,.20+ala*.42)]),t); ab=bez(np.array([(1,.08),(.62,-hl*1.15),(-.40,-hl*1.40),(-1,-.10)]),t)[::-1]; us=np.linspace(-1,1+ala*.86,22)
    a=np.interp(us,ar[:,0],ar[:,1]); l=np.interp(us,la[:,0],la[:,1]); b=np.interp(us,ab[:,0],ab[:,1]); f=us>1; a[f]=np.interp(us[f],[1,1+ala],[.08,.20+ala*.42]); b[f]=a[f]-.01; U=np.where(f,l*.5+a*.5,a+(l-a)*.5); L=np.minimum(b,U-.004)
    for n,s in (('I',-1),('D',1)):
        q=lambda v:[(float(X(k['c']+s*(dx+u*w))),float(Y(ey+(y+ti*u)*w))) for u,y in zip(us,v)][::s]
        d=g[n]=dict(U=q(U),L=q(L),iris=(float(X(k['c']+s*(dx+mi*w))),float(Y(ey+(.04+ti*mi)*w)),.46*w*j['s']*1000),gr=float(np.mean((l-a)[4:-4])*w*j['s']*1000*.95))
        if 'ce' in k: P_=[(float(X(k['c']+s*x)),float(Y(y))) for x,y in k['ce']]; d['ct']=P_[1:5][::s]; B_=[P_[0]]+P_[5:][::-1]; B_+=[P_[4]] if abs(P_[4][0]-P_[0][0])>abs(B_[-1][0]-P_[0][0])+.3 else []; d['cb']=B_[::s]
    g.update(e0=(round(float(X(k['c'])))-68.,round(float(Y(ey)))-24.),piel=(.735,.735,.735),pes=(.20,.165,.155),blan=(.755,.725,.710),ext=2.0,irc=k['ir'],par=(.700,.625,.610),pli=(.46,.38,.37))
    if 'bo' in k: g['boca']=k['bo']; g['m0']=(k['bo']['c'][0]-34,k['bo']['c'][1]-21)
    else: g['m0']=(g['e0'][0]+34,g['e0'][1]-34)
    return g
class CaraG(Cara):
    def __init__(s,id):
        s.id=id; g=s.g=G[id]=config(id); m=s.m=Pg(id); s.ok=ok=np.where((m.par[m.I[:,0],0]==1)&(m.P.mean(1)[:,1]>1.3)&(m.P.mean(1)[:,2]>.0))[0]; s.O={}; im=m.img.copy(); im[...,3]=np.clip((im[...,3]-.56)/.38,0,1); ojo=m.par[:,1]==0
        for k,(x0,y0),w,h in (('e',g['e0'],EW,EH),('m',g['m0'],MW,MH)):
            H=Hoja_(x0,y0,w,h); O,T,Z=orto(m,im,x0/1000,(x0+w)/1000,1.3+y0/1000,1.3+(y0+h)/1000,E*1000,ok=ok); O=np.clip(O,0,1)[:H.H,:H.W]; T=T[:H.H,:H.W]; re_=ojo[m.I[ok][np.maximum(T,0),0]]&(T>=0); O[...,3]*=re_; v=cv2.dilate((T<0).astype(np.uint8),np.ones((5,5)))>0; s.O[k]=(H,rellena(O,v),v)
        s.prep()
def arma_g(id):
    s=CaraG(id); W=np.zeros((512,1024,4),np.float32); chico=lambda a:cv2.resize(a,(a.shape[1]//SS,a.shape[0]//SS),interpolation=cv2.INTER_AREA); V=[]
    for L,k,f,n,cw,ch,y0 in ((OJOS_(id),'e',s.ojos,4,256,128,0),(BOCAS_(id) if 'boca' in s.g else [],'m',s.boca,8,128,64,384)):
        H,O,v=s.O[k]
        for i,p in enumerate(L):
            if p is None: continue
            pc.COB[0]=np.zeros((H.H,H.W),np.float32) if k=='m' and id=='musculosa' else None; I=np.clip(f(**p),0,1); cob=pc.COB[0]; pc.COB[0]=None
            if cob is not None: a=np.clip(cob*1.6,0,1) # con barba: tapa solo lo que se dibujó, el resto queda como estaba
            else: d=np.abs(I-O).max(2); a=cv2.GaussianBlur(cv2.dilate((d>.012).astype(np.float32),np.ones((9,9))),(0,0),4); a=np.clip(a*1.5,0,1)
            r=np.minimum(np.minimum(np.arange(H.W)[None],H.W-1-np.arange(H.W)[None]),np.minimum(np.arange(H.H)[:,None],H.H-1-np.arange(H.H)[:,None])); a=a*np.clip((r-SS*2)/(6*SS),0,1); x,y=(i%n)*cw,y0+(i//n)*ch; W[y:y+ch,x:x+cw,:3]=chico(I[...,:3]); W[y:y+ch,x:x+cw,3]=chico((a*(.5+.5*I[...,3])).astype(np.float32)); V.append((k,i,I,a))
    return s,np.clip(W,0,1),V
li=lambda a:np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4); sr=lambda a:np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,1e-9)**(1/2.4)-.055)
def lamina_g(ids,sal,E_=2.4,PI=((.72,.42,.28),(.33,.16,.085),(.80,.52,.38),(.42,.21,.12))):
    filas=[]
    for id,pi in zip(ids,PI):
        s,W,V=arma_g(id); m=s.m; g=s.g; Image.fromarray((W*255).astype(np.uint8)).save(f'/tmp/atlas_{id}.png'); T_=[(.5,.5,.5)]*17; T_[1]=pi; T_[2]=(.03,.02,.015); T_[14]=(.10,.055,.035); T_[7]=(.10,.12,.09); T_[4]=(.10,.11,.13); T_[15]=(.6,.55,.5); T_=np.array(T_,np.float32); x0,x1,y0,y1=(g['e0'][0]+68-85)/1000,(g['e0'][0]+68+85)/1000,1.3+(g['e0'][1]-78)/1000,1.3+(g['e0'][1]+92)/1000; O,T,Z=orto(m,m.img,x0,x1,y0,y1,E*1000); p=m.par[m.I[np.maximum(T,0),0]]; k=np.clip((O[...,3]-.56)/.38,0,1)[...,None]; k=k*k*(3-2*k); C=li(O[...,:3])*(T_[p[...,0]]*(1-k)+T_[p[...,1]]*k)*2; C[T<0]=.1; cara=(T>=0)&(p[...,0]==1); L=[]
        def pega(C,k,q):
            I,a=q; X0,yy=g['e0'] if k=='e' else g['m0']; h=EH if k=='e' else MH; px=int(round((X0/1000-x0)*E*1000)); py=int(round((y1*1000-1300-yy-h)*E)); H_,W_=a.shape; a0,b0=max(0,-py),max(0,-px); sl=(slice(max(0,py),min(C.shape[0],py+H_)),slice(max(0,px),min(C.shape[1],px+W_))); I=I[a0:a0+sl[0].stop-sl[0].start,b0:b0+sl[1].stop-sl[1].start]; a=a[a0:a0+sl[0].stop-sl[0].start,b0:b0+sl[1].stop-sl[1].start]; R=I[...,3:]; col=li(I[...,:3])*(np.array(pi)*2*(1-R)+R); w=(a*cara[sl])[...,None]; C[sl]=C[sl]*(1-w)+col*w
        oj={i:(I,a) for k,i,I,a in V if k=='e'}; bo={i:(I,a) for k,i,I,a in V if k=='m'}
        for a,b in [(0,0),(1,0),(2,0),(3,0),(3,6),(4,7),(5,12),(6,9),(6,10),(7,11),(8,9),(9,13),(10,0),(11,0),(0,1),(0,2),(0,3),(0,4),(0,5),(3,8),(8,11),(6,11),(0,14),(0,15)]:
            if not bo and b and a==0: continue
            D=C.copy(); a in oj and pega(D,'e',oj[a]); b in bo and pega(D,'m',bo[b]); q=(np.clip(sr(cv2.resize(D.astype(np.float32),None,fx=E_/E,fy=E_/E,interpolation=cv2.INTER_AREA)),0,1)*255).astype(np.uint8); cv2.putText(q,f'{a}/{b}',(4,14),0,.45,(255,255,0),1); L.append(q)
        n=8; filas+=[np.concatenate((L[i:i+n]+[np.zeros_like(L[0])]*n)[:n],1) for i in range(0,len(L),n)]
    Image.fromarray(np.concatenate(filas,0)).save(sal,quality=93)
def entrega_g(J,sal=A,T=(768,384)):
    for id in K:
        s,W,V=arma_g(id); g=s.g; w=cv2.resize(W,T,interpolation=cv2.INTER_AREA); Image.fromarray((w*255+.5).astype(np.uint8)).save(f'{sal}gestos_{id}.webp',quality=88,method=6,exact=True); J[id]=dict(e=[round(g['e0'][0]/1000,4),round((1300+g['e0'][1])/1000,4)],m=[round((g['e0'][0]-g['m0'][0])/MW,5),round((g['e0'][1]-g['m0'][1])/MH,5)],b=int('boca' in g))
if __name__=='__main__':
    if len(sys.argv)>1: lamina_g(sys.argv[2:],sys.argv[1])
    else: J=entrega(); entrega_g(J); json.dump(J,open(A+'gestos.json','w'),separators=(',',':'))
