"""Separa ogni ritratto PixelLab in sfondo, capelli, pelle e vestiti: posizione, colore e vicini decidono insieme."""
import numpy as np, json, os, re, tempfile
from PIL import Image
from scipy import ndimage as nd
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(os.path.dirname(HERE)); P=ROOT+'/client/public/art/people/'
TMP=os.path.join(tempfile.gettempdir(),'aether-faces'); os.makedirs(TMP,exist_ok=True)
B,H,S,C,X=0,1,2,3,4   # sfondo, capelli, pelle, vestiti, altro (occhi, occhiali)
def lab(rgb):
    a=np.asarray(rgb,float)/255; a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
    m=np.array([[.4124,.3576,.1805],[.2126,.7152,.0722],[.0193,.1192,.9505]]); x=a@m.T/np.array([.9505,1,1.089])
    f=np.where(x>.008856,np.cbrt(x),7.787*x+16/116); return np.stack([116*f[...,1]-16,500*(f[...,0]-f[...,1]),200*(f[...,1]-f[...,2])],-1)
def load(i): return np.array(Image.open(f'{P}p{i:03d}.png').convert('RGB'))
def background(a,L,tol=11):
    n=64; bg=np.zeros((n,n),bool); key=np.median(np.concatenate([L[:6,:4].reshape(-1,3),L[:6,-4:].reshape(-1,3)]),0)
    near=np.linalg.norm(L-key,axis=-1)<tol
    lb,_=nd.label(near); ids=set(lb[0])|set(lb[:40,0])|set(lb[:40,-1]); ids.discard(0)
    return np.isin(lb,list(ids)),key,near
def hairlike(CL,look):
    """Quanto ogni colore può essere capelli, sapendo di che colore sono."""
    L,a,b=CL[:,0],CL[:,1],CL[:,2]; c=np.hypot(a,b); h=np.degrees(np.arctan2(b,a))%360
    m=re.search(r'(dyed blue|dyed pink|dyed green|dark brown|black|brown|blonde|red|grey|white)',look); k=m[1] if m else 'any'
    dark=L<24; skin=(h>18)&(h<88)&(c>13)&(L>26)
    if k in('grey','white','black') or 'bald' in look: ok=np.where(skin&(c>16),.03,1.)
    elif k=='dyed blue': ok=np.where((h>215)&(h<325)|(c<9),1.,.05)
    elif k=='dyed pink': ok=np.where(((h>325)|(h<14))&(c>18),1.,.05)
    elif k=='dyed green': ok=np.where((h>95)&(h<215)|(c<9),1.,.05)
    elif k=='red': ok=np.where((L<48)&(c>14)&((h<62)|(h>345)),1.,.12)
    elif k=='blonde': ok=np.where((h>58)|(L<45),1.,.12)
    else: ok=np.where(L<47,1.,.06)
    return np.where(dark,1.,ok)
def clean(lb,ys,cy):
    # isole piccole: prendono l'etichetta di chi le circonda
    for l,m in ((C,5),(H,3),(S,4)):
        q,n=nd.label(lb==l,np.ones((3,3)))
        for k in range(1,n+1):
            z=q==k
            if z.sum()<m:
                ring=nd.binary_dilation(z,np.ones((3,3)))&~z&(lb!=B)
                if ring.any(): lb[z]=np.bincount(lb[ring],minlength=5).argmax()
    # vestiti sopra il mento: non esistono
    up=(lb==C)&(ys<cy+8); 
    q,n=nd.label(lb==C)
    for k in range(1,n+1):
        z=q==k
        if ys[z].mean()<cy+13: lb[z]=S if z.sum()<40 else H
    return lb
def segment(i,look,hint={}):
    a=load(i); L=lab(a); bg,key,near=background(a,L,hint.get('bt',11))
    fg=~bg; ys,xs=np.mgrid[0:64,0:64]
    flat=a.reshape(-1,3); cols,idx=np.unique(flat,axis=0,return_inverse=True); idx=idx.reshape(64,64); CL=lab(cols)
    # centro del viso: baricentro della sagoma fra le righe 16 e 40
    m=fg[14:42]; cx=hint.get('cx',(xs[14:42][m]).mean()); top=ys[fg].min()
    cy=hint.get('cy',top+24 if top>4 else 30); 
    female='woman' in look; bald='bald' in look; long=bool(re.search('long|braids|ponytail|bob|curly',look))
    ell=((xs-cx)/hint.get('rx',8.5))**2+((ys-cy)/hint.get('ry',12))**2
    pr=np.zeros((64,64,3))+.02
    ch=cy+17
    pr[...,0]=np.where(ys<ch,.7,.12 if long else .02); pr[...,1]=np.where(ys<ch,.25,.06); pr[...,2]=np.where(ys<ch,.02,.9)
    f=ell<1; pr[f]=[.08,.9,.02]
    hi=(ys<top+7)&fg; pr[hi]=[.12,.85,.01] if bald else [.93,.06,.01]
    neck=(abs(xs-cx)<6)&(ys>=cy+10)&(ys<cy+18); pr[neck]=[.08,.6,.32]
    pr/=pr.sum(-1,keepdims=True)
    D=np.linalg.norm(CL[:,None]-CL[None],axis=-1); K=np.exp(-(D/6)**2)
    # la pelle ha una tinta: a>4, b>6 e luminosità media
    skinny=((CL[:,1]>2)&(CL[:,2]>5)&(CL[:,0]>18)).astype(float)*.9+.1
    r=pr.copy(); K=np.exp(-(D/hint.get('k',4.5))**2)
    hk=hairlike(CL,look)
    pw=pr**hint.get('p',.38)
    ec=((xs-cx)/11)**2+((ys-cy-1)/15)**2
    for it in range(24):
        T=np.zeros((len(cols),3))
        w=np.where(ec<1,1.5,1.)
        for l in range(3): T[:,l]=np.bincount(idx[fg],weights=(r[...,l]*w)[fg],minlength=len(cols))
        T=K@T; T[:,1]*=skinny**2; T[:,0]*=hk; T=(T+.15)/(T+.15).sum(0)**.6
        nb=np.stack([nd.uniform_filter(np.where(fg,r[...,l],1/3),3) for l in range(3)],-1)
        r=pw*T[idx]**1.25*(nb+.06)**1.6; r/=r.sum(-1,keepdims=True)
    lb=r.argmax(-1)+1; lb[bg]=B
    yl=hint.get('hairto',64 if long else cy+15)
    lb[(lb==H)&(ys>yl)]=C
    lb=clean(lb,ys,cy)
    if 'cap' in hint:
        y0=hint['cap']; lb[(lb==H)&(ys<y0)]=5
    return a,lb,dict(cx=float(cx),cy=float(cy),top=int(top)),key
