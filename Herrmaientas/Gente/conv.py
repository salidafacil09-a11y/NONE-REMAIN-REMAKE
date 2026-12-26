# pasa los modelos nuevos (esqueleto de Mixamo, pose A) al esqueleto del juego: 24 huesos, brazos y piernas derechos para abajo, cadera a .95
import os,sys; AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
from glb import lee
import numpy as np
NOM=['hips','spine','spine2','chest','neck','head','clavL','armL','foreL','handL','clavR','armR','foreR','handR','legL','shinL','footL','toeL','legR','shinR','footR','toeR','fingL','fingR']; B={n:i for i,n in enumerate(NOM)}
PAD=dict(spine='hips',spine2='spine',chest='spine2',neck='chest',head='neck'); 
for A in 'LR': PAD.update({'clav'+A:'chest','arm'+A:'clav'+A,'fore'+A:'arm'+A,'hand'+A:'fore'+A,'fing'+A:'hand'+A,'leg'+A:'hips','shin'+A:'leg'+A,'foot'+A:'shin'+A,'toe'+A:'foot'+A})
ESC={'e1':1.13,'e2':1.12,'e3':1.10,'e4':1.11}
def hueso(n):
    if n in ('Hips','Spine','Spine1','Spine2','Neck','Head'): return {'Hips':'hips','Spine':'spine','Spine1':'spine2','Spine2':'chest','Neck':'neck','Head':'head'}[n]
    A='L' if n.startswith('Left') else 'R'; r=n.replace('Left','').replace('Right','')
    if r.startswith('Hand') and r!='Hand': return ('hand' if 'Thumb' in r else 'fing')+A
    return {'Shoulder':'clav','Arm':'arm','ForeArm':'fore','Hand':'hand','UpLeg':'leg','Leg':'shin','Foot':'foot','ToeBase':'toe'}[r]+A
def qv(a,b): # giro más corto que lleva a hasta b
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); c=np.cross(a,b); q=np.array([*c,1+a@b]); return q/np.linalg.norm(q)
def qm(a,b): x,y,z,w=a; X,Y,Z,W=b; return np.array([w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z])
qi=lambda q:q*np.array([-1,-1,-1,1]); 
def rot(q,v): u=q[:3]; return v+2*np.cross(u,np.cross(u,v)+q[3]*v)
ry=lambda a:np.array([0,np.sin(a/2),0,np.cos(a/2)])
def convertir(n):
    g=lee(f'{AQUI}/{n}.glb'); bi={k:v[:3,3] for k,v in g['bind'].items()}; s=.95/bi['Hips'][1]; o=np.array([bi['Hips'][0],0,bi['Hips'][2]]); T=lambda p:(np.asarray(p)-o)*s; P=T(g['pos'])
    N={}
    for k,v in bi.items():
        h=hueso(k)
        if h.startswith('fing') or 'Thumb' in k: continue
        N[h]=T(v)
    aj={}
    for A,S in (('L','Left'),('R','Right')):
        N['fing'+A]=np.mean([T(bi[f'{S}Hand{d}2']) for d in ('Index','Middle','Ring','Pinky')],0)*.55+np.mean([T(bi[f'{S}Hand{d}1']) for d in ('Index','Middle','Ring','Pinky')],0)*.45
        N['toe'+A][1]=max(N['toe'+A][1],.02); aj[A]=(T(bi[f'{S}HandIndex1'])-T(bi[f'{S}HandPinky1']),T(bi[f'{S}HandThumb2'])-N['hand'+A])
    G={k:np.array([0,0,0,1.]) for k in ('hips','spine','spine2','chest','neck','head','clavL','clavR')}; ab=np.array([0,-1.,0]); info={}
    for A in 'LR':
        p=np.array([0,0,0,1.])
        for k,h in (('arm','fore'),('fore','hand'),('hand','fing')):
            q=qm(qv(rot(p,ab),N[h+A]-N[k+A]),p)
            if k=='hand': # que el ancho de la palma quede mirando para adelante
                w=rot(qi(q),aj[A][0]); a=np.arctan2(w[0],w[2]); info['mano'+A]=round(float(np.degrees(a)),1); q=qm(q,ry(a)); t=rot(qi(q),aj[A][1]); info['pulgar'+A]=np.round(t/np.linalg.norm(t),2).tolist()
            G[k+A]=q; p=q
        G['fing'+A]=p; p=np.array([0,0,0,1.])
        for k,h in (('leg','shin'),('shin','foot')): q=qm(qv(rot(p,ab),N[h+A]-N[k+A]),p); G[k+A]=q; p=q
        d=N['toe'+A]-N['foot'+A]; a=np.arctan2(d[0],d[2]); s_=1 if A=='L' else -1; info['pie'+A]=round(float(np.degrees(a)),1); G['foot'+A]=G['toe'+A]=ry(a-s_*np.radians(9))
    bones={'hips':[0,.95,0]}; Q={}
    for k in NOM[1:]:
        p=PAD[k]; v=rot(qi(G[p]),N[k]-N[p]); bones[k]=[0,round(-float(np.linalg.norm(v)),4),0] if k[:-1] in ('fore','hand','fing','shin','foot') else [round(float(x),4) for x in v]; q=qm(qi(G[p]),G[k]); 
        if abs(q[3])<.99999: Q[k]=[round(float(x),4) for x in q]
    # pesos: se suman los de los huesos que ahora son uno
    W=np.zeros((len(P),24)); 
    for c in range(g['J'].shape[1]):
        hs=np.array([B[hueso(k)] for k in g['nom']])[g['J'][:,c]]; np.add.at(W,(np.arange(len(P)),hs),g['W'][:,c])
    return dict(g=g,P=P,uv=np.stack([g['uv'][:,0],1-g['uv'][:,1]],1),I=g['idx'],W=W,N=N,bones=bones,q=Q,s=s,o=o,info=info,scale=ESC[n])
def cuatro(W):
    ix=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,ix,1); w=w/w.sum(1,keepdims=True); u=np.floor(w*255+.5).astype(int); u[:,0]+=255-u.sum(1); ix=np.where(u>0,ix,0); return ix.astype(np.uint8),u.astype(np.uint8)
def guarda(p,P,uv,W,I,extra=b''):
    si,sw=cuatro(W); q=np.round(P*16000); assert np.abs(q).max()<32767; b=q.astype('<i2').tobytes()+np.round(np.clip(uv,0,1)*65535).astype('<u2').tobytes()+si.tobytes()+sw.tobytes()+extra+np.asarray(I).astype('<u2').tobytes(); open(p,'wb').write(b); return len(b)
if __name__=='__main__':
    import json
    M={}
    for n in ('e1','e2','e3','e4'):
        c=convertir(n); M[n]=dict(nv=len(c['P']),ni=c['I'].size,scale=c['scale'],bones=c['bones'],q=c['q']); print(n,'alto %.3f'%(c['P'][:,1].max()*c['scale']),c['info'],{k:c['bones'][k] for k in ('armL','foreL','handL','fingL','legL','shinL','footL','toeL','head')}); print('   bytes',guarda(f'{AQUI}/bin/{n}.bin',c['P'],c['uv'],c['W'],c['I']))
    json.dump(M,open(AQUI+'/bin/meta.json','w'))
