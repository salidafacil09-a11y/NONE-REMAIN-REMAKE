# los cuatro cuerpos de los enemigos, tal como los usa el juego, para mirarlos de frente
from prot import *
GD=json.load(open(A+'gente.json')); TI=['nada','piel','pelo','remera','abrigo','pantalon','bota','panuelo','cuero','brazo','casco','estampa','camo','ribete','barba','dibujo','signo']
class Pg:
    def __init__(s,id):
        d=GD[id]; b=open(A+f'gente_{id}.bin','rb').read(); nv,ni=d['nv'],d['ni']; o=0
        P=np.frombuffer(b,'<i2',nv*3,o).reshape(-1,3)/16000; o+=nv*6; uv=np.frombuffer(b,'<u2',nv*2,o).reshape(-1,2)/65535; o+=nv*4; SI=np.frombuffer(b,'u1',nv*4,o).reshape(-1,4); o+=nv*4; SW=np.frombuffer(b,'u1',nv*4,o).reshape(-1,4); o+=nv*4; s.par=np.frombuffer(b,'u1',nv*4,o).reshape(-1,4); o+=nv*4; I=np.frombuffer(b,'<u2',ni,o).reshape(-1,3).astype(np.int32)
        s.V=P; s.I=I; s.P=P[I]; s.uv=np.stack([uv[:,0],1-uv[:,1]],1); s.g={'uv':s.uv}; s.SI=SI; s.SW=SW; im=Image.open(A+f'gente_{id}.webp').convert('RGBA'); s.S=im.size[0]; s.img=np.asarray(im).astype(np.float32)/255; s.d=d
if __name__=='__main__':
    from conv import convertir
    IDS={'e1':'saco','e2':'chaleco','e3':'campera','e4':'musculosa'}; F=[]
    for e,id in IDS.items():
        c=convertir(e); m=Pg(id); print(id,'s',round(c['s'],5),'o',np.round(c['o'],5),'alto',m.V[:,1].max()); json.dump(dict(s=float(c['s']),o=c['o'].tolist()),open(os.path.join(AQUI,f'{id}.json'),'w'))
        ok=np.where((m.par[m.I[:,0],0]==1)&(m.P.mean(1)[:,1]>1.3))[0]; q=m.P[ok].reshape(-1,3); print('   piel cabeza',len(ok),q.min(0).round(3),q.max(0).round(3)); y1=1.66; y0=1.42; O,T,Z=orto(m,m.img,-.085,.085,y0,y1,5000,ok=ok); a=(np.clip(O[...,:3],0,1)*255).astype(np.uint8); a[T<0]=(255,0,255); F.append(reja(a.astype(np.float32)/255,T,-.085,y1,5000,tri=False))
    Image.fromarray(np.concatenate(F,1)).resize((2200,int(2200*F[0].shape[0]/sum(f.shape[1] for f in F)))).save('/tmp/fg.jpg',quality=93)
