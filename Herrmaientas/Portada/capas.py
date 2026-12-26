# separa la imagen de la noche en capas: fondo limpio, tira con las figuras, bastón con el trapo. Y le saca los pétalos pintados a las dos
import cv2,numpy as np,json,os; AQUI=os.path.dirname(os.path.abspath(__file__))# Antes: poner al lado noche.png (la pantalla de inicio) y tarde.png (el fondo del menú), y correrlo desde esta carpeta
a=cv2.imread('noche.png'); H,W=a.shape[:2]; i=a.astype(int); R,G,B=i[...,2],i[...,1],i[...,0]
def petalos(im,ymax,f):
    m=f(im.astype(int)); m[ymax:]=0; n,l,s,ce=cv2.connectedComponentsWithStats(m.astype(np.uint8),connectivity=8); o=np.zeros(m.shape,np.uint8); L=[]
    for k in range(1,n):
        x,y,w,h,ar=s[k]
        if 14<ar<700 and w<46 and h<46: o[l==k]=255; L.append((int(ce[k][0]),int(ce[k][1]),int(ar)))
    return o,L
def apaga(t):
    # el atardecer antes de que salga el rayo: se clona el cielo de al lado, y por el hueco entre las torres se ve el horizonte
    H,W=t.shape[:2]; T=t.astype(np.float32); p=T.copy(); fila=lambda y,x0,x1:np.linspace(T[y,x0-6:x0].mean(0),T[y,x1:x1+6].mean(0),x1-x0)
    for y in range(404,418): p[y,968:1116]=fila(y,968,1116)
    m=np.zeros((H,W),np.uint8); m[150:414,1002:1080]=255; m[350:414,972:1112]=255; k=np.clip((np.arange(H)-262)/80,0,1)[:,None,None]; src=(np.roll(p,98,axis=1)*(1-k)+np.roll(p,-112,axis=1)*k).astype(np.uint8); src=cv2.GaussianBlur(src,(0,0),.1); x,y,w,h=cv2.boundingRect(m); a=cv2.seamlessClone(src,p.astype(np.uint8),m,(x+w//2,y+h//2),cv2.NORMAL_CLONE).astype(np.float32)
    # las torres: su propio color, tomado de donde no les pega la luz, con el borde redibujado
    G=8; q=np.zeros((80*G,130*G),np.uint8); P=lambda L:[np.round((np.array(L,np.float32)-[976,410])*G).astype(np.int32)]
    cv2.fillPoly(q,P([(993,419.5),(1000,417.6),(1015,417),(1030,417.6),(1037.6,419.5),(1037.2,425),(1034.6,441),(1037,455),(1041,471),(1041,490),(993,490)]),255); cv2.fillPoly(q,P([(1044.2,419.5),(1052,417.6),(1066,417),(1081,417.8),(1088,419.5),(1088,490),(1041,490),(1041,471),(1045,455),(1047.3,441),(1044.6,425)]),255); al=cv2.resize(q,(130,80),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    for y in range(412,474):
        iz,de=T[max(y,421),1004:1012].mean(0),T[max(y,421),1070:1078].mean(0); ci=(T[y,1097:1105].mean(0)+T[y,970:978].mean(0))*.5*.95 if y<466 else T[466,1097:1105].mean(0)*.8
        for x in range(1008,1074):
            to=iz+(de-iz)*np.clip((x-1010)/62,0,1); k=al[y-410,x-976]; v=min(1,(x-1008)/8,(1073-x)/8); base=a[y,x] if y<417 else T[y,x]; n=ci if y>=417 else a[y,x]; a[y,x]=base*(1-v)+(to*k+n*(1-k))*v
    return np.clip(a,0,255).astype(np.uint8)
RAYO=(956,144,1128,480)
if __name__=='__main__':
    m,L=petalos(a,560,lambda q:((q[...,2]-q[...,1])>6)&(q.mean(2)>140)&(np.abs(q[...,2]-q[...,0])<40)); print('noche',L)
    for x,y,r in [(1270,451,9)]: cv2.circle(m,(x,y),r,255,-1)
    t=cv2.imread('tarde.png'); mt,Lt=petalos(t,330,lambda q:(q[...,0]>140)&(q[...,2]>190)&(q[...,1]>120)); print('tarde',Lt)
    # figuras: se borran del fondo y quedan en una tira aparte, alineada al píxel
    CJ=[(481,622,503,652),(514,598,546,662),(706,616,730,652),(884,604,910,656),(1012,626,1034,650),(1178,594,1210,656),(1512,602,1540,660)]
    f=np.zeros((H,W),np.uint8); V=a.mean(2)
    for x0,y0,x1,y1 in CJ:
        c=V[y0:y1,x0:x1]; b=cv2.medianBlur(a[y0-0:y1].mean(2).astype(np.uint8),41)[:,x0:x1]; f[y0:y1,x0:x1]=((c-b>9)*255).astype(np.uint8)
    f=cv2.dilate(cv2.morphologyEx(f,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)),np.ones((5,5),np.uint8))
    # bastón: recorte fino alrededor de la forma, y el trapo por color
    pol=np.array([[1431,117],[1452,120],[1449,170],[1437,240],[1371,727],[1343,730],[1410,290],[1420,190]]); p=np.zeros((H,W),np.uint8); cv2.fillPoly(p,[pol],255); rojo=((R-B>5)&(R-G>10)&(R<130)).astype(np.uint8)*255; rojo[:180]=0; rojo[560:]=0; rojo[:,:1395]=0; rojo[:,1740:]=0; n,l,s,_=cv2.connectedComponentsWithStats(rojo); rojo=np.where(s[:,4][l]>60,rojo,0).astype(np.uint8); rojo=cv2.morphologyEx(rojo,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    g=np.full((H,W),cv2.GC_BGD,np.uint8); d=cv2.dilate(p,np.ones((13,13),np.uint8)); g[d>0]=cv2.GC_PR_BGD; g[p>0]=cv2.GC_PR_FGD; g[cv2.erode(p,np.ones((9,9),np.uint8))>0]=cv2.GC_FGD; g[rojo>0]=cv2.GC_FGD; x0,x1=1320,1760; cr=g[90:760,x0:x1].copy(); cv2.grabCut(a[90:760,x0:x1],cr,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK); pal=np.zeros((H,W),np.uint8); pal[90:760,x0:x1]=np.where((cr==1)|(cr==3),255,0); pal=np.maximum(cv2.morphologyEx(pal,cv2.MORPH_OPEN,np.ones((3,3),np.uint8)),rojo); pal[731:]=0
    n,l,s,_=cv2.connectedComponentsWithStats(pal); pal=np.where((l>0)&(s[:,4][l]>400),pal,0).astype(np.uint8)
    al=cv2.GaussianBlur(pal,(0,0),.9); al=np.clip((al.astype(float)-90)/(200-90)*255,0,255).astype(np.uint8)
    # fondo: sin pétalos, sin figuras y sin nada de lo que se mueve
    q=cv2.dilate(m,np.ones((7,7),np.uint8)); fo=cv2.inpaint(a,np.maximum(q,f),5,cv2.INPAINT_TELEA); fo=cv2.inpaint(fo,cv2.dilate(pal,np.ones((9,9),np.uint8)),7,cv2.INPAINT_TELEA); 
    lim=cv2.inpaint(a,cv2.dilate(m,np.ones((7,7),np.uint8)),5,cv2.INPAINT_TELEA); ta=cv2.inpaint(t,cv2.dilate(mt,np.ones((9,9),np.uint8)),5,cv2.INPAINT_TELEA); to=ta.copy(); ta=apaga(ta)
    from PIL import Image
    X=(1332,104,1732,744); S=os.path.join(AQUI,'..','..','arte',''); rgb=lambda z:Image.fromarray(cv2.cvtColor(z,cv2.COLOR_BGR2RGB)); rgb(fo).save(S+'inicio_fondo.webp',quality=94,method=6); rgb(lim[592:664]).save(S+'inicio_gente.webp',quality=94,method=6)
    # debajo de lo transparente queda el color del borde: así no aparece un halo
    co=cv2.inpaint(a,255-cv2.erode(pal,np.ones((3,3),np.uint8)),3,cv2.INPAINT_TELEA) if False else a.copy(); k=cv2.erode(pal,np.ones((3,3),np.uint8))>0; num=cv2.blur(np.where(k[...,None],a,0).astype(np.float32),(9,9)); den=cv2.blur(k.astype(np.float32),(9,9))[...,None]; co=np.where(k[...,None],a,np.where(den>0,num/np.maximum(den,1e-4),20)).astype(np.uint8)
    im=np.dstack([cv2.cvtColor(co,cv2.COLOR_BGR2RGB),al])[X[1]:X[3],X[0]:X[2]]; Image.fromarray(im).save(S+'inicio_baston.webp',quality=90,method=6,exact=True); rgb(ta).save(S+'menu_1.webp',quality=90,method=6); rgb(to[RAYO[1]:RAYO[3],RAYO[0]:RAYO[2]]).save(S+'menu_1_rayo.webp',quality=92,method=6)
    # el ícono para la pantalla del celular: el rayo y las torres de la noche
    ic=cv2.convertScaleAbs(a[108:528,756:1176],alpha=1.22,beta=-14); [cv2.imwrite(S+f'../icono-{n}.png',cv2.resize(ic,(n,n),interpolation=cv2.INTER_AREA if n<420 else cv2.INTER_CUBIC),[cv2.IMWRITE_PNG_COMPRESSION,9]) for n in (192,512)]
    print('bastón en',X,'tira 592-664')
