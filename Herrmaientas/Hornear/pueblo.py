from comun import *
for n,S,al in (('asfalto',640,1),('revoque',512,0),('hormigon',512,0),('acanalada',256,0),('lona',256,0),('azulejo',256,0),('yeso',384,0),('pintura',256,0)):
    c=pfm(n+'.pfm'); u=(srgb(c[...,:3])*255).astype(np.uint8); p=cv2.copyMakeBorder(u,40,40,40,40,cv2.BORDER_WRAP); p=cv2.edgePreservingFilter(p,flags=1,sigma_s=5,sigma_r=.12); p=cv2.addWeighted(p,1.35,cv2.GaussianBlur(p,(0,0),2),-.35,0); u=p[40:-40,40:-40]; h=c[...,3]; h=(h-np.percentile(h,1))/(np.percentile(h,99)-np.percentile(h,1)+1e-6)
    if u.shape[0]!=S: u=cv2.resize(u,(S,S),interpolation=cv2.INTER_AREA)
    save(n+'.webp',u/255.,74,(np.round(cv2.resize(cv2.GaussianBlur(h,(0,0),1.2),(S,S),interpolation=cv2.INTER_AREA).clip(0,1)*31)/31) if al else None); cv2.imwrite(B+'v_'+n+'.jpg',u[...,::-1])
