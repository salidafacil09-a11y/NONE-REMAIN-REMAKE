# 1 de 2: a qué punto del cuerpo, a qué hueso y a qué cara corresponde cada punto de la textura de Eira. Lo usa pintar.py
import numpy as np, json, os
AQ=os.path.dirname(os.path.abspath(__file__)); A=AQ+'/../../../arte/'; S=AQ+'/../horneado/'; os.makedirs(S,exist_ok=True)
M=json.load(open(A+'personajes.json'))['eira']; b=open(A+'eira.bin','rb').read(); nv,ni=M['nv'],M['ni']; o=0
P=np.frombuffer(b,'<i2',nv*3,o).reshape(-1,3)/16000.; o+=nv*6
UV=np.frombuffer(b,'<u2',nv*2,o).reshape(-1,2)/65535.; o+=nv*4
SI=np.frombuffer(b,'u1',nv*4,o).reshape(-1,4); o+=nv*4; SW=np.frombuffer(b,'u1',nv*4,o).reshape(-1,4); o+=nv*4
I=np.frombuffer(b,'<u2',ni,o).reshape(-1,3)
N=1024; tri=np.full((N,N),-1,np.int32); pos=np.zeros((N,N,3),np.float32); hue=np.full((N,N),255,np.uint8)
px=np.stack([UV[:,0]*N,(1-UV[:,1])*N],1)
dom=SI[np.arange(nv),SW.argmax(1)]
FN=np.cross(P[I[:,1]]-P[I[:,0]],P[I[:,2]]-P[I[:,0]]); FN/=np.linalg.norm(FN,axis=1,keepdims=True)+1e-12
for t,(a,c,d) in enumerate(I):
    q=px[[a,c,d]]; x0,y0=np.floor(q.min(0)-1).astype(int); x1,y1=np.ceil(q.max(0)+1).astype(int); x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,N),min(y1,N)
    if x1<=x0 or y1<=y0: continue
    X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); e=(q[1,0]-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(q[1,1]-q[0,1])
    if abs(e)<1e-9: continue
    u=((X-q[0,0])*(q[2,1]-q[0,1])-(q[2,0]-q[0,0])*(Y-q[0,1]))/e; v=((q[1,0]-q[0,0])*(Y-q[0,1])-(X-q[0,0])*(q[1,1]-q[0,1]))/e; m=(u>=-.02)&(v>=-.02)&(u+v<=1.02)
    s=(slice(y0,y1),slice(x0,x1)); tri[s][m]=t; pos[s][m]=(P[a]+u[...,None]*(P[c]-P[a])+v[...,None]*(P[d]-P[a]))[m]; hue[s][m]=np.bincount(dom[[a,c,d]]).argmax()
np.savez(S+'uv_eira.npz',tri=tri,pos=pos,hue=hue,FN=FN,P=P,I=I,UV=UV,SI=SI,SW=SW)
print('cubierto',(tri>=0).mean())
