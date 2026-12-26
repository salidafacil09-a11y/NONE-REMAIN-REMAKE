# los protagonistas como los quiere orto.py: triángulos, uv y textura
import os,sys; AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[AQUI,os.path.join(AQUI,'..','gente')]
import json
import numpy as np
from PIL import Image
from orto import orto, reja
A=os.path.join(AQUI,'..','..','arte',''); D=json.load(open(A+'personajes.json'))
class P_:
    def __init__(s,id,tex=None):
        d=D[id]; b=open(A+id+'.bin','rb').read(); nv,ni=d['nv'],d['ni']; o=0
        P=np.frombuffer(b,'<i2',nv*3,o).reshape(-1,3)/16000; o+=nv*6; uv=np.frombuffer(b,'<u2',nv*2,o).reshape(-1,2)/65535; o+=nv*4; SI=np.frombuffer(b,'u1',nv*4,o).reshape(-1,4); o+=nv*4; SW=np.frombuffer(b,'u1',nv*4,o).reshape(-1,4); o+=nv*4; I=np.frombuffer(b,'<u2',ni,o).reshape(-1,3).astype(np.int32)
        s.V=P; s.I=I; s.P=P[I]; s.uv=np.stack([uv[:,0],1-uv[:,1]],1); s.g={'uv':s.uv}; s.SI=SI; s.SW=SW; im=Image.open(tex or A+id+'.jpg').convert('RGB'); s.S=im.size[0]; s.img=np.asarray(im).astype(np.float32)/255; s.d=d
if __name__=='__main__':
    for id,t in (('vera',None),('eira','eira_sana.jpg'),('diarco',None)):
        m=P_(id,t and A+t); y1=m.V[:,1].max(); print(id,m.S,'alto',y1,'z',m.V[:,2].min(),m.V[:,2].max(), 'esc',m.d['scale']); h=m.V[m.V[:,1]>y1-.27]; print(h.min(0),h.max(0)); E=4000; O,T,Z=orto(m,m.img,-.11,.11,y1-.27,y1+.01,E); print(O.shape,O.max()); Image.fromarray(reja(O,T,-.11,y1+.01,E,tri=False)).save(f'/tmp/or_{id}.png')
