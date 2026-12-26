from prot import *
import cv2
CFG={'vera':dict(tex=None,y=(1.305,1.475),pz=.55,ps=.50),'eira':dict(tex='eira_sana.jpg',y=(1.312,1.482),pz=.60,ps=.36,mas=lambda q,ar:abs(q[0])<.062 and 1.394<q[1]<1.4245 and q[2]>.034 and ar<112),'diarco':dict(tex=None,y=(1.345,1.515),pz=.36,ps=.75)}
def cara_tris(m,c):
    # triángulos de adelante de la cabeza que tienen piel o blanco del ojo; los que quedan encerrados entre esos (una ceja entera) también
    y0,y1=c['y']; H=list(m.d['bones']).index('head'); q=m.P.mean(1); w=((m.SI[m.I]==H)*m.SW[m.I]).sum(2).mean(1)/255; n=np.cross(m.P[:,1]-m.P[:,0],m.P[:,2]-m.P[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    can=[t for t in np.where((w>.5)&(q[:,1]>y0-.03)&(q[:,1]<y1+.01)&(q[:,2]>.0)&(np.abs(q[:,0])<.082)&(n[:,2]>.0))[0]]; fr={}
    for t in can:
        u=m.uv[m.I[t]]*m.S; x0,yy0=np.floor(u.min(0)).astype(int); x1,yy1=np.ceil(u.max(0)).astype(int)+1; msk=np.zeros((yy1-yy0,x1-x0),np.uint8); cv2.fillPoly(msk,[np.round((u-[x0,yy0])).astype(np.int32)],1); px=m.img[yy0:yy1,x0:x1][msk>0]; L=px.mean(1); s=(px.max(1)-px.min(1))/(px.max(1)+1e-6); fr[t]=float(((L>c['pz'])&(s<c['ps'])).mean()) if len(px) else 0
    ok={t for t in can if fr[t]>.18}; k=lambda v:tuple(np.round(v*8000).astype(int)); ed={}
    for t in can:
        a=[k(v) for v in m.P[t]]
        for i in range(3): ed.setdefault(frozenset((a[i],a[(i+1)%3])),[]).append(t)
    while True:
        nu=[t for t in can if t not in ok and sum(any(o in ok for o in ed[frozenset((k(m.P[t][i]),k(m.P[t][(i+1)%3])))] if o!=t) for i in range(3))>=2 and fr[t]>.0]
        if not nu: break
        ok|=set(nu)
    if 'mas' in c: # párpados de Eira: chiquitos y oscuros
        for t in can:
            v=m.P[t]; ar=np.linalg.norm(np.cross(v[1]-v[0],v[2]-v[0]))*5e5
            if c['mas'](q[t],ar): ok.add(t)
    return np.array(sorted(ok)),fr
if __name__=='__main__':
    F=[]
    for id,c in CFG.items():
        m=P_(id,c['tex'] and A+c['tex']); ok,fr=cara_tris(m,c); print(id,len(ok)); E=6000; O,T,Z=orto(m,m.img,-.085,.085,*c['y'],E,ok=ok); a=(np.clip(O,0,1)*255).astype(np.uint8); a[T<0]=(255,0,255); Image.fromarray(a).save(f'/tmp/fr_{id}.png'); np.save(os.path.join(AQUI,f'ok_{id}.npy'),ok); F.append(a)
    Image.fromarray(np.concatenate(F,1)).resize((2000,667)).save('/tmp/fr4.jpg',quality=93)
