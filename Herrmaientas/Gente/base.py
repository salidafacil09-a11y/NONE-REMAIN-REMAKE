# todo lo que se sabe de cada punto de la textura de un modelo: triángulo, lugar en 3D, normal, hueso, color original
import os,sys; AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
import numpy as np, ctypes, os, io, cv2
from PIL import Image
from glb import lee
L_=ctypes.CDLL(AQUI+'/ras.so')
def ras(uv,S):
    T=np.empty(S*S,np.int32); B=np.zeros(S*S*3,np.float32); u=np.ascontiguousarray(uv*S,np.float64); L_.ras(S,len(uv),u.ctypes.data_as(ctypes.c_void_p),T.ctypes.data_as(ctypes.c_void_p),B.ctypes.data_as(ctypes.c_void_p)); return T.reshape(S,S),B.reshape(S,S,3)
def llena(I,ok,pasos=64):
    I=np.ascontiguousarray(I,np.float32); S=I.shape[0]; n=1 if I.ndim==2 else I.shape[2]; o=np.ascontiguousarray(ok.astype(np.uint8)); L_.llena(S,n,I.ctypes.data_as(ctypes.c_void_p),o.ctypes.data_as(ctypes.c_void_p),pasos); return I
class Modelo:
    def __init__(s,n,S=2048):
        g=s.g=lee(f'{AQUI}/{n}.glb'); s.n=n; s.S=S; I=s.I=g['idx']; s.img=np.asarray(Image.open(io.BytesIO(g['img'])).convert('RGB')).astype(np.float32)/255
        if S!=2048: s.img=cv2.resize(s.img,(S,S),interpolation=cv2.INTER_AREA)
        P=s.P=g['pos'][I]; s.T,s.B=ras(g['uv'][I],S); s.ok=s.T>=0; t=np.where(s.ok,s.T,0); s.pos=(P[t]*s.B[...,None]).sum(2).astype(np.float32)
        nf=np.cross(P[:,1]-P[:,0],P[:,2]-P[:,0]); a=np.linalg.norm(nf,axis=1); s.area=a/2; s.nf=nf/np.maximum(a,1e-12)[:,None]
        # normal suave (por punto) para no pintar las facetas
        _,ix=np.unique(np.round(g['pos'],5),axis=0,return_inverse=True); ix=s.ix=ix.ravel(); N=np.zeros((ix.max()+1,3)); 
        for k in range(3): np.add.at(N,ix[I[:,k]],nf)
        N/=np.maximum(np.linalg.norm(N,axis=1),1e-12)[:,None]; s.ns=N[ix]; s.nor=(s.ns[I][t]*s.B[...,None]).sum(2).astype(np.float32); s.nor/=np.maximum(np.linalg.norm(s.nor,axis=2,keepdims=True),1e-9)
        # hueso principal de cada vértice
        W=np.zeros((len(g['pos']),len(g['nom']))); 
        for k in range(g['J'].shape[1]): np.add.at(W,(np.arange(len(W)),g['J'][:,k]),g['W'][:,k])
        s.W=W; s.hueso=np.array(g['nom'])[W.argmax(1)]
    def peso(s,*nom):
        w=sum(s.W[:,s.g['nom'].index(k)] for k in nom); t=np.where(s.ok,s.T,0); return (w[s.I][t]*s.B).sum(2)
