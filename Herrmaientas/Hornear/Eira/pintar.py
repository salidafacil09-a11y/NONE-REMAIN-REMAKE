# 2 de 2 (primero va uv.py). Eira sana: le saca la sangre a la remera, a la venda y al pantalón, y le devuelve la piel al brazo derecho (espejo del izquierdo).
# La original (eira.jpg) no se toca; sale eira_sana.jpg
import numpy as np, cv2, ctypes, os, subprocess
from scipy.spatial import cKDTree
from scipy.ndimage import distance_transform_edt
AQ=os.path.dirname(os.path.abspath(__file__)); A_=AQ+'/../../../arte/'; S_=AQ+'/../horneado/'
Z=np.load(S_+'uv_eira.npz'); hue,pos,tri,FN,P,I=Z['hue'].astype(int),Z['pos'],Z['tri'],Z['FN'],Z['P'],Z['I']
im=cv2.imread(A_+'eira.jpg').astype(np.float32)/255; lab=cv2.cvtColor(im,cv2.COLOR_BGR2LAB); out=lab.copy(); N=1024; den=tri>=0
# normal suave por punto (soldando vértices iguales)
K=np.round(P*2000).astype(int); _,inv=np.unique(K,axis=0,return_inverse=True); VN=np.zeros((inv.max()+1,3)); 
for j in range(3): np.add.at(VN,inv[I[:,j]],FN)
VN/=np.linalg.norm(VN,axis=1,keepdims=True)+1e-9
nf=np.zeros((N,N,3),np.float32); nf[den]=FN[tri[den]]
ns=np.zeros((N,N,3),np.float32); T3=P[I]; TN=VN[inv[I]]
td=tri[den]; p=pos[den]; a,b,c=T3[td,0],T3[td,1],T3[td,2]; v0,v1,v2=b-a,c-a,p-a; d00=(v0*v0).sum(1);d01=(v0*v1).sum(1);d11=(v1*v1).sum(1);d20=(v2*v0).sum(1);d21=(v2*v1).sum(1);q=d00*d11-d01*d01+1e-20; bv=((d11*d20-d01*d21)/q)[:,None]; bw=((d00*d21-d01*d20)/q)[:,None]
n=TN[td,0]*(1-bv-bw)+TN[td,1]*bv+TN[td,2]*bw; ns[den]=n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
L,A,B=lab[...,0],lab[...,1],lab[...,2]
dil=lambda m,r: cv2.dilate(m.astype(np.uint8),cv2.getStructuringElement(2,(2*r+1,2*r+1)))>0
subprocess.run(['gcc','-O3','-march=native','-ffast-math','-shared','-fPIC',AQ+'/relleno.c','-o',S_+'relleno.so','-lm'],check=True); lib=ctypes.CDLL(S_+'relleno.so')
def rellena(img,hueco,dentro,fuente,niv=4,it=10):
    # de chico a grande: primero la forma, después el detalle
    IM=[img.astype(np.float32)];H=[hueco];D=[dentro];F=[fuente]
    for k in range(niv-1):
        w=D[-1].astype(np.float32); g=cv2.resize(IM[-1]*w[...,None],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); gw=cv2.resize(w,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); s=gw.shape
        IM.append(g/np.maximum(gw,1e-3)[...,None]); D.append(gw>.4); H.append((cv2.resize(H[-1].astype(np.float32),(s[1],s[0]),interpolation=cv2.INTER_AREA)>.02)&D[-1]); F.append((cv2.resize(F[-1].astype(np.float32),(s[1],s[0]),interpolation=cv2.INTER_AREA)>.98)&D[-1])
    cur=None
    for k in range(niv-1,-1,-1):
        x=IM[k].copy(); s=x.shape[:2]
        if cur is None:
            m=(H[k]|~D[k]); ix=distance_transform_edt(m,return_indices=True)[1]; y=x[ix[0],ix[1]]; y=cv2.GaussianBlur(y,(0,0),2); x[H[k]]=y[H[k]]
        else: u=cv2.resize(cur,(s[1],s[0]),interpolation=cv2.INTER_CUBIC); x[H[k]]=u[H[k]]
        x=np.ascontiguousarray(x,np.float32); f=lambda m:m.astype(np.uint8).copy().ctypes.data_as(ctypes.c_void_p); h_,f_,d_=[m.astype(np.uint8).copy() for m in (H[k],F[k],D[k])]
        lib.rellena(x.ctypes.data_as(ctypes.c_void_p),h_.ctypes.data_as(ctypes.c_void_p),f_.ctypes.data_as(ctypes.c_void_p),d_.ctypes.data_as(ctypes.c_void_p),s[1],s[0],it if k else 5); cur=x
    return cur
# ---------- brazo derecho ----------
R=np.isin(hue,[11,12,13,23])&den; IZ=np.isin(hue,[7,9,22,8,6,3])&den
piel=IZ&(A>5)&(B>7)&(L>30)&(A<19)  # piel limpia del lado izquierdo (ni venda, ni correa)
piel&=~dil(IZ&~piel&((B<3)),2); venda=dil((hue==8)&den,5); mk=piel&np.isin(hue,[7,9,22])&~venda&~((hue==9)&(pos[...,1]>.822))
esp=np.array([-1,1,1.]); tp=pos[mk]; tn=nf[mk]; tc=lab[mk]
BA=lambda n1,n2: np.hstack([n1,n1[:,:1]**2,n1[:,2:3]**2,n1[:,:1]*n1[:,2:3],n2*.6,np.ones((len(n1),1))])
_m=BA(ns[mk],tn); _x=np.linalg.solve(_m.T@_m+np.eye(_m.shape[1])*30,_m.T@tc); suc=(hue[mk]!=7)&(tp[:,1]>.765)&(tc[:,0]<(_m@_x)[:,0]-4.5); print('manchas de la muñeca',suc.sum()); tp,tn,tc=tp[~suc],tn[~suc],tc[~suc]; mk2=mk.copy(); mk2[mk]=~suc; mk=mk2
t=cKDTree(np.hstack([tp,tn*.012])); qp=pos[R]*esp; qn=nf[R]*esp; d,i=t.query(np.hstack([qp,qn*.012]),k=6); w=1/(d+.0015)**2; w/=w.sum(1,keepdims=True); cop=(tc[i]*w[...,None]).sum(1)
# donde el izquierdo tiene la venda no hay de dónde copiar: el tono sale de cómo le da la luz pintada al resto del brazo
def base(p,n1,n2): x=np.hstack([n1,n1[:,:1]**2,n1[:,2:3]**2,n1[:,:1]*n1[:,2:3],n2*.6,np.ones((len(n1),1))]); return x
M=base(tp,ns[mk]*1.,tn); sel=(tc[:,0]>48); X=np.linalg.solve(M[sel].T@M[sel]+np.eye(M.shape[1])*30,M[sel].T@(tc[sel])); mod=base(qp,ns[R]*esp,qn)@X
z=pos[R][:,1]
# pinceladas: ruido en el espacio del cuerpo, estirado a lo largo del brazo
def ru(p,esc,sem):
    r=np.random.RandomState(sem); o=0
    for k in range(9): f=r.normal(size=3)*esc*np.array([1,.45,1]); o=o+np.sin(p@f+r.uniform(0,6.28))
    return o/3
mod[:,0]+=ru(qp,60,1)*1.0+ru(qp,150,2)*.5; mod[:,1]+=ru(qp,50,3)*.5; mod[:,2]+=ru(qp,45,4)*.4
# sombra suave en el pliegue del codo y un poco más rosado en codo y nudillos
cod=np.exp(-((z-1.045)/.018)**2); mod[:,0]-=2.2*cod; mod[:,1]+=1.2*cod
fd=d[:,0]; vt=np.clip((fd-.007)/.016,0,1); vt=vt*vt*(3-2*vt); nue=cop*(1-vt[:,None])+mod*vt[:,None]
# el hombro limpio queda como estaba
roj=np.zeros((N,N),bool); roj[R]=(A[R]>17.5)|(L[R]<30); roj=dil(roj&R,2); m=np.ones((N,N),np.float32); dist=distance_transform_edt(~roj); m=np.clip(1-dist/9,0,1).astype(np.float32); al=np.where(np.isin(hue[R],[12,13,23]),1,m[R]); 
out[R]=lab[R]*(1-al[:,None])+nue*al[:,None]
# ---------- remera ----------
xx,yy=np.meshgrid(np.arange(N),np.arange(N)); 
for (x0,y0,x1,y1) in ((12,280,212,560),(22,836,242,990)):
    s=(slice(y0,y1),slice(x0,x1)); D=den[s]&np.isin(hue[s],[0,1,2,3]); l=lab[s]; a_=l[...,1]; 
    san=D&((a_>3.6)|((l[...,2]>5.0)&(l[...,0]<62))); san=cv2.morphologyEx(san.astype(np.uint8),cv2.MORPH_OPEN,np.ones((2,2)))>0
    # tela: gris claro. Lo oscuro de verdad (correas, pantalón) queda afuera
    lis=cv2.GaussianBlur(l[...,0],(0,0),3.5); osc=(lis<33)&(a_<3.6); tela=D&~osc
    cc=cv2.connectedComponents(tela.astype(np.uint8))[1]; ids=np.bincount(cc[tela]); tela=cc==ids.argmax()
    tela=cv2.morphologyEx(tela.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((9,9)))>0; tela&=D
    h=dil(san&tela,6)&tela; f=tela&~dil(san,4)&cv2.erode(tela.astype(np.uint8),np.ones((5,5))).astype(bool)
    # la sombra grande sale del cuerpo (hacia dónde mira cada punto); lo que se copia es el detalle
    q=base(pos[s].reshape(-1,3),ns[s].reshape(-1,3),nf[s].reshape(-1,3)); q=np.hstack([q,(pos[s].reshape(-1,3)[:,1:2]-1.1)*6]); g=(f).reshape(-1); X=np.linalg.solve(q[g].T@q[g]+np.eye(q.shape[1])*40,q[g].T@l.reshape(-1,3)[g]); lf=(q@X).reshape(l.shape).astype(np.float32); lf[...,0]=np.clip(lf[...,0],40,80); lf=np.where(tela[...,None],lf,0)
    print('remera',x0,'tela',tela.sum(),'hueco',h.sum(),'fuente',f.sum()); r=rellena(l-lf,h,tela,f); nu=r+lf; e=cv2.GaussianBlur(h.astype(np.float32),(0,0),1.6)[...,None]; e=np.maximum(e,h[...,None]*1.); o=out[s]; o[tela]=(l*(1-e)+nu*e)[tela]
# ---------- venda y pantalón: les queda el dibujo, se les va lo rojo ----------
for (x0,y0,x1,y1) in ((0,505,95,575),(860,676,1014,782),(585,325,650,410),(765,890,925,1010),(80,500,160,590)):
    s=(slice(y0,y1),slice(x0,x1)); D=den[s]&~((A[s]>7)&(L[s]>58)); l=out[s].copy(); roj=D&(lab[s][...,1]>4.2); 
    if roj.sum()<10: continue
    g=D&~dil(roj,3); a0,b0=np.median(l[...,1][g]),np.median(l[...,2][g]); k=np.clip((l[...,1]-2.6)/5,0,1)*D; k=cv2.GaussianBlur(k.astype(np.float32),(0,0),1.2)
    pant=y0 in(325,890) or x0==80; lb=cv2.GaussianBlur(l[...,0],(0,0),5); ref=np.median(l[...,0][g]); 
    l2=l.copy(); l2[...,1]=l[...,1]*(1-k)+a0*k; l2[...,2]=l[...,2]*(1-k)+b0*k; det=l[...,0]-lb; l2[...,0]=l[...,0]+k*((ref-lb)*(.75 if pant else .85)-det*(.45 if pant else .25)); o=out[s]; o[D]=l2[D]
fin=cv2.cvtColor(out.astype(np.float32),cv2.COLOR_LAB2BGR).clip(0,1)
# ---------- lo que está fuera de las piezas: se extiende el borde, para que de lejos no se cuele la sangre vieja ----------
col=fin*den[...,None]; w=den.astype(np.float32); pil=[(col,w)]
while pil[-1][1].shape[0]>1: c_,w_=pil[-1]; pil.append((cv2.resize(c_,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA),cv2.resize(w_,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)))
c_,w_=pil[-1]; u=(np.asarray(c_).reshape(1,1,3)/max(1e-6,float(np.ravel(w_)[0]))).astype(np.float32)
for c_,w_ in pil[-2::-1]: g=cv2.resize(u,(c_.shape[1],c_.shape[0]),interpolation=cv2.INTER_NEAREST); e=np.clip(w_,0,1)[...,None]; u=np.where(e>.02,c_/np.maximum(e,1e-4),g).astype(np.float32)
ix=distance_transform_edt(~den,return_distances=True,return_indices=True); cerca=(~den)&(ix[0]<9); bl=fin[ix[1][0],ix[1][1]]; u=np.where(cerca[...,None],bl,u); fin=np.where(den[...,None],fin,u)
cv2.imwrite(A_+'eira_sana.jpg',(fin*255).round().astype(np.uint8),[1,90])
