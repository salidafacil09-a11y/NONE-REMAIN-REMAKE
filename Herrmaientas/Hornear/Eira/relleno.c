// rellena un agujero copiando pedazos de la parte limpia (PatchMatch + voto). im: h*w*3 float, hueco: 1 = rellenar, fuente: 1 = se puede copiar
#include <stdlib.h>
#include <string.h>
#include <math.h>
#define R 4
static unsigned s=12345; static unsigned rn(){ s^=s<<13; s^=s>>17; s^=s<<5; return s; }
static float dist(const float*im,const unsigned char*val,int w,int h,int ax,int ay,int bx,int by,float mx){ float d=0; int n=0; for(int y=-R;y<=R;y++){ for(int x=-R;x<=R;x++){ int px=ax+x,py=ay+y,qx=bx+x,qy=by+y; if(px<0||py<0||px>=w||py>=h||!val[py*w+px]) continue; const float*p=im+(py*w+px)*3,*q=im+(qy*w+qx)*3; float a=p[0]-q[0],b=p[1]-q[1],c=p[2]-q[2]; d+=a*a+b*b+c*c; n++; } if(n>12&&d>mx*(2*R+1)*(2*R+1)) return 1e9f; } return n?d/n:1e8f; }
void rellena(float*im,const unsigned char*hueco,const unsigned char*fuente,const unsigned char*dentro,int w,int h,int it){
  int N=w*h,*nx=malloc(N*4),*ny=malloc(N*4); float*D=malloc(N*4); unsigned char*ok=calloc(N,1); int*L=malloc(N*4),m=0;
  for(int y=R;y<h-R;y++)for(int x=R;x<w-R;x++){ int g=1; for(int j=-R;j<=R&&g;j++)for(int i=-R;i<=R;i++) if(!fuente[(y+j)*w+x+i]){g=0;break;} if(g){ok[y*w+x]=1;L[m++]=y*w+x;} } if(!m){return;}
  int x0=w,y0=h,x1=0,y1=0; for(int i=0;i<N;i++)if(hueco[i]){int x=i%w,y=i/w; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y;} x0=x0>R?x0-R:0;y0=y0>R?y0-R:0;x1=x1+R<w?x1+R:w-1;y1=y1+R<h?y1+R:h-1;
  for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){int i=y*w+x,k=L[rn()%m]; nx[i]=k%w; ny[i]=k/w;}
  float*S=malloc(N*16);
  for(int t=0;t<it;t++){
    for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){int i=y*w+x; if(dentro[i])D[i]=dist(im,dentro,w,h,x,y,nx[i],ny[i],1e8);}
    for(int pa=0;pa<4;pa++){ int f=pa&1, dd=f?-1:1; for(int yy=y0;yy<=y1;yy++)for(int xx=x0;xx<=x1;xx++){ int x=f?x1+x0-xx:xx,y=f?y1+y0-yy:yy,i=y*w+x; if(!dentro[i])continue;
      for(int k=0;k<2;k++){ int px=x-(k?0:dd),py=y-(k?dd:0); if(px<x0||px>x1||py<y0||py>y1)continue; int j=py*w+px; if(!dentro[j])continue; int qx=nx[j]+(k?0:dd),qy=ny[j]+(k?dd:0); if(qx<0||qy<0||qx>=w||qy>=h||!ok[qy*w+qx])continue; float d=dist(im,dentro,w,h,x,y,qx,qy,D[i]); if(d<D[i]){D[i]=d;nx[i]=qx;ny[i]=qy;} }
      for(int r=w>h?w:h;r>=1;r/=2){ int qx=nx[i]+(int)(rn()%(2*r+1))-r,qy=ny[i]+(int)(rn()%(2*r+1))-r; if(qx<0||qy<0||qx>=w||qy>=h||!ok[qy*w+qx])continue; float d=dist(im,dentro,w,h,x,y,qx,qy,D[i]); if(d<D[i]){D[i]=d;nx[i]=qx;ny[i]=qy;} } } }
    memset(S,0,N*16); for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){int i=y*w+x; if(!dentro[i])continue; float g=exp(-D[i]/18.f)+1e-4f; for(int j=-R;j<=R;j++)for(int k=-R;k<=R;k++){int px=x+k,py=y+j; if(px<0||py<0||px>=w||py>=h||!hueco[py*w+px])continue; float ww=g*exp(-(j*j+k*k)/6.f); const float*q=im+((ny[i]+j)*w+nx[i]+k)*3; float*o=S+(py*w+px)*4; o[0]+=ww*q[0];o[1]+=ww*q[1];o[2]+=ww*q[2];o[3]+=ww;} }
    for(int i=0;i<N;i++)if(hueco[i]&&S[i*4+3]>0)for(int c=0;c<3;c++)im[i*3+c]=S[i*4+c]/S[i*4+3];
  } free(nx);free(ny);free(D);free(ok);free(L);free(S); }
