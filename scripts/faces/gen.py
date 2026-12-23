"""Un volto nuovo da un ritratto PixelLab: altri capelli, altri vestiti, un altro busto, dettagli. Le tinte vengono dagli originali."""
import numpy as np, json, re, random
from PIL import Image
from seg import TMP,lab,B,H,S,C,X
from scipy import ndimage as nd
from hints import *
from tints import *
z=np.load(TMP+'/parts.npz'); A_,LB,EY=z['a'],z['lb'],z['eye']; looks=json.load(open(TMP+'/looks.json')); LL=lab(A_)
ys,xs=np.mgrid[0:64,0:64]
def ramp_of(i,l,n=7,m=None):
    """La scala di colori di una parte, dal buio alla luce, presa dal ritratto i."""
    m=(LB[i-1]==l) if m is None else m
    if l==H: m=m&(ys<EY[i-1][1])
    if l==S:   # solo pelle vera: via rossetto, ombre viola, riflessi
        a_,b_=LL[i-1][...,1],LL[i-1][...,2]; h=np.degrees(np.arctan2(b_,a_)); m=m&(abs(h-np.median(h[m]))<15)&(np.hypot(a_,b_)>7)
    v=LL[i-1][m]; q=A_[i-1][m].astype(float); o=np.argsort(v[:,0]); v=v[o]; q=q[o]; lo,hi=np.percentile(v[:,0],[3,97])
    st=[]
    for t in np.linspace(0,1,n):
        w=np.exp(-((v[:,0]-(lo+t*(hi-lo)))/max(3,(hi-lo)/n*.6))**2)+1e-9; st.append((q*w[:,None]).sum(0)/w.sum())
    return np.array(st)
def by_light(st,v):
    """Il colore della scala a una certa luminosità; oltre i capi si scurisce o si schiarisce, senza cambiare tinta."""
    Ls=lab(st)[...,0]; o=np.argsort(Ls); Ls=Ls[o]; q=st[o]; w=np.clip(v,Ls[0],Ls[-1]); c=np.stack([np.interp(w,Ls,q[:,k]) for k in range(3)],-1)
    f=np.where(v<Ls[0],np.clip(v,1,None)/max(Ls[0],1),1)[...,None]; up=np.where(v>Ls[-1],(v-Ls[-1])/max(100-Ls[-1],1),0)[...,None]
    return np.clip(c*f+(255-c)*np.clip(up,0,1)*.35,0,255)
def paint(a,m,st,ref=None,lo=.8,hi=1.25,cap=None,mid=.55):
    """Ricolora una parte tenendo il chiaroscuro com'è: si sposta la luce media, e il contrasto cambia di poco."""
    if m.sum()<4: return a
    L=lab(a)[...,0]; v=L[m if ref is None or ref.sum()<20 else ref]; Ls=np.sort(lab(st)[...,0]); p=np.percentile(v,[5,50,95])
    s=np.clip((Ls[-1]-Ls[0])/max(p[2]-p[0],4),lo,hi); t=np.interp(mid*(len(Ls)-1),range(len(Ls)),Ls)+(L-p[1])*s
    if cap is not None: t=np.where(cap,np.minimum(t,Ls[len(Ls)//2]),t)
    o=a.copy(); o[m]=by_light(st,np.clip(t,0,100)[m]).round().astype(np.uint8); return o
hexa=lambda c:[int(c[i:i+2],16) for i in(1,3,5)]
ramp=lambda r:np.array([hexa(c) for c in r],float)
def hair_ramp(k,r): return ramp(r.choice(HAIRS[k]))
def skin_ramp(k,r): return ramp(r.choice(SKINS[k]))
def cloth_ramp(r): return ramp(r.choice(CLOTHS))
BGS=[c for c in ('#a9d8f5 #8fc4e8 #b3f0fb #78dcfb #a8e4ee #d9d9d9 #c6c6ca #cfcbd2 #b0b4bf #ccd3dc #f8e6bf #fae3b4 #ecd9b0 #f6dcc0 #fde8a4 #fff0b0 #c6f8bc #a6ec9a #b2e2a6 #b8d8ac #cbe08e #b4ffc8 #fbfcfc #f2f0ec #8ccccf #74ac90 #e6c8c0 #dcc4e4 #c4b8e4 #f4c8d4 #9cb4dc #e0b890'.split())]
JAW={i:CHIN[i]+SHIFT.get(i,0) for i in range(1,101)}
def mouth(i):
    ex,ey,ed=EY[i-1]; m=(LB[i-1]==X)&(ys>=ey+6)&(ys<JAW[i]-1)&(abs(xs-ex)<=5); t=ey+.66*(JAW[i]-ey)
    if m.sum()>=4:
        q=np.median(ys[m]); 
        if abs(q-t)<=4: return int(q)
    return int(round(t))
MOUTH={i:mouth(i) for i in range(1,101)}
def shift(m,dy,dx,fill=None):
    y=np.clip(np.arange(64)-dy,0,63); x=np.clip(np.arange(64)-dx,0,63); return m[y][:,x]
BODY=[i for i in SHORT if i not in TURNED and i not in (20,15,51,70,83,29,2,67,56,58,84,81,71,97,31,7,79,88)]
def even(st):
    """La stessa scala di luci, ma con la tinta media: niente scalini grigi o gialli."""
    import cv2
    L=lab(st[None].astype(np.uint8))[0]; k=np.argsort(L[:,0])[len(L)//2:]; m=np.median(L[k,1:],0); L[:,1:]=.3*L[:,1:]+.7*m; dl=np.clip(np.median(L[k,0])-L[:,0],0,35); w=np.clip((26-np.hypot(*m))/14,0,1); L[:,1:]*=(1+dl*.005)[:,None]; L[:,1]+=dl*(.04+.3*w); L[:,2]+=dl*.3*w
    return cv2.cvtColor(L[None].astype(np.float32),cv2.COLOR_LAB2RGB)[0].clip(0,1)*255.
def swap(i,j,a,lb):
    """La testa di i sul busto di j. Il collo si rifà con la pelle del viso, tenendo le ombre di quello che c'era."""
    ex,ey,ed=EY[i-1]; jx,jy,jd=EY[j-1]; ji,jj=JAW[i],JAW[j]; dy=ji-jj; dx=int(round(ex-jx)); b=A_[j-1].copy(); lj=LB[j-1].copy()
    if j in MARKS: b,lj=unmark(j,b,lj)
    lj=np.where((lj==C)|((lj==S)&(ys>jj)),lj,B); b=shift(b,dy,dx); lj=shift(lj,dy,dx); lj[:max(0,ji-9)]=B
    hair=np.isin(lb,(H,5))&((i not in SHORT)|(i in BOB)|(ys<=ji)); head=hair|(np.isin(lb,(S,X))&(ys<=ji)&(ys<62))
    # la pelle della testa, sotto le orecchie, non può sporgere dalla mandibola
    o=np.where(head[...,None],a,b); l=np.where(head,lb,lj)
    # il collo: dalla mandibola al colletto, largo com'era quello del busto
    row=[x for x in range(64) if lj[min(ji+3,63),x]==S]; near=[x for x in row if abs(x-ex)<13]
    if near: x0,x1=min(near),max(near)
    else: x0,x1=int(round(ex-ed-1)),int(round(ex+ed+1))
    jawx=[x for x in range(64) if l[ji-2,x] in (S,X,H) and head[ji-2,x] and abs(x-ex)<16]
    if jawx: x0,x1=max(x0,min(jawx)-1),min(x1,max(jawx)+1)
    for x in range(x0,x1+1):
        for y in range(ji-7,63):
            if l[y,x]==B and not head[y,x] and head[max(0,y-9):y,x].any() and (l[y+1:min(64,y+15),x]!=B).any(): l[y,x]=S; o[y,x]=0
    # dietro al collo di una felpa o di un bavero si vede la stoffa, non lo sfondo
    cd=np.sort(lab(b)[...,0][l==C]); dark=b[(l==C)&(lab(b)[...,0]<=cd[int(len(cd)*.12)])] if len(cd)>20 else None
    for y in range(max(0,ji-8),min(63,ji+14)):
        q=[x for x in range(64) if l[y,x]==C and abs(x-ex)<17]
        if q and dark is not None and min(q)<ex-3 and max(q)>ex+3:
            for x in range(min(q),max(q)):
                if l[y,x]==B: l[y,x]=C; o[y,x]=np.median(dark,0)
    neck=(l==S)&~head&(abs(xs-ex)<15)&(ys<ji+22); arm=(l==S)&~head&~neck; Lj=lab(o)[...,0]; Li=lab(a)[...,0]; st=even(ramp_of(i,S))
    face=(lb==S)&(ys>ey-6)&(ys<ji-1)&(abs(xs-ex)<ed+4); mi=np.median(Li[face]); lo=max(np.percentile(Li[face],10),mi-26)
    new=neck&(o.sum(-1)==0); old=neck&~new&(Lj>12); mj=np.median(Lj[old]) if old.sum()>5 else 50
    kk=np.clip(mi/60,.45,1); t=np.where(new,mi-9*kk,mi-4*kk+np.clip((Lj-mj)*.8,-15,9)*kk)
    top=np.zeros((64,64),bool)   # l'ombra del mento
    for x in range(64):
        q=np.nonzero(neck[:,x])[0]
        if len(q) and head[max(0,q[0]-1),x]: top[q[0]:q[0]+(3 if abs(x-ex)<ed+1 else 2),x]=True
    t=np.where(top&neck,mi-15*kk,t); t=np.maximum(np.round(t/4)*4,lo)
    # il contorno scuro resta solo dove il disegno d'origine ce l'aveva
    out=neck&(nd.convolve((l==B).astype(int),np.array([[0,0,0],[1,0,1],[0,0,0]]),mode='nearest')>0)
    if np.median(Li[(lb==S)&(nd.convolve((lb==B).astype(int),np.ones((3,3),int),mode='nearest')>0)]) < mi-22: t=np.where(out,lo-14*kk,t)
    o[neck]=by_light(st,t)[neck].round()
    if arm.sum()>3: o=paint(o,arm,st)
    return o.astype(np.uint8),l.astype(np.uint8)
def unmark(i,a,lb):
    """Toglie tatuaggi e cicatrici: riempie dai bordi e riporta ogni punto a un colore di pelle che c'è già."""
    import cv2
    m=np.zeros((64,64),np.uint8); L3=lab(a); sk=lb==S
    for x0,y0,x1,y1 in MARKS[i]:
        z1=(xs>=x0)&(xs<=x1)&(ys>=y0)&(ys<=y1)&(lb!=B)&(lb!=C); near=(xs>=x0-4)&(xs<=x1+4)&(ys>=y0-3)&(ys<=y1+3)&sk
        med=np.median(L3[near],0); m[z1&((np.linalg.norm(L3-med,axis=-1)>21)|(lb==H)|(lb==X))]=1
    if not m.any(): return a,lb
    ex=EY[i-1][0]; a=a.copy(); lb=lb.copy(); mir=np.clip(np.round(2*ex-xs).astype(int),0,63); ok=(m>0)&(m[ys,mir]==0)&(lb[ys,mir]==S)&(abs(xs-ex)>3)
    if ok.sum()>.6*m.sum():   # l'altra guancia, portata alla luce di questa
        ring=nd.binary_dilation(m>0,np.ones((3,3)),2)&(m==0)&sk; d=np.median(L3[ring][:,0])-np.median(L3[ys,mir][ring][:,0]) if ring.sum()>5 else 0
        a[ok]=by_light(ramp_of(i,S),np.round((L3[ys,mir][...,0]+d)/3)*3)[ok].round(); lb[ok]=S; m[ok]=0; sk=lb==S
        if not m.any(): return a,lb
    f=cv2.inpaint(a[...,::-1].copy(),m,3,cv2.INPAINT_TELEA)[...,::-1]; pal=np.unique(a[sk&(m==0)],axis=0); D=((f[m>0][:,None].astype(int)-pal[None].astype(int))**2).sum(-1)
    a=a.copy(); lb=lb.copy(); a[m>0]=pal[D.argmin(1)]; lb[m>0]=S; return a,lb
def tidy(a,lb):
    """Via i pixel persi nello sfondo e i forellini di sfondo dentro la figura."""
    n,k=nd.label(lb!=B,np.ones((3,3)))
    for q in range(1,k+1):
        if (n==q).sum()<=4: a[n==q]=np.median(a[lb==B],0); lb[n==q]=B
    n,k=nd.label(lb==B)
    for q in range(1,k+1):
        m=n==q
        if m.sum()<=5:
            for y,x in zip(*np.nonzero(m)):
                ring=[(v,u) for v in range(max(0,y-2),min(64,y+3)) for u in range(max(0,x-2),min(64,x+3)) if not m[v,u] and lb[v,u]!=B]
                if ring: v,u=min(ring,key=lambda t:(abs(t[0]-y)+abs(t[1]-x),a[t].sum())); a[y,x]=a[v,u]; lb[y,x]=lb[v,u]
    return a,lb
def px(o,x,y,c,al=1.):
    x,y=int(np.floor(x+.5)),int(np.floor(y+.5))
    if 0<=x<64 and 0<=y<64: o[y,x]=(np.array(c)*al+o[y,x]*(1-al)).round()
def make(i,r,clean=True,eyes=None,hair=None,body=None,cloth=None,tie=None,bg=None,skin=None,flip=False,extra=(),frame='#1a1a24',warp=None,lips=None,man=False):
    a=A_[i-1].copy(); lb=LB[i-1].copy(); ex,ey,ed=EY[i-1]; jw=JAW[i]
    if clean and i in MARKS: a,lb=unmark(i,a,lb)
    if body: a,lb=swap(i,body,a,lb)
    if eyes is not None:
        z1=(lb==X)&(abs(ys-ey)<=1.6)&((abs(xs-(ex-ed))<=1.5)|(abs(xs-(ex+ed))<=1.5)); L3=lab(a); c=np.hypot(L3[...,1],L3[...,2]); h=np.degrees(np.arctan2(L3[...,2],L3[...,1]))%360
        z1&=(c>17)&~((h>28)&(h<88))&(L3[...,0]>14)&(L3[...,0]<78)
        if z1.any(): a[z1]=np.clip(np.array(eyes,float)*(L3[...,0][z1][:,None]/46+.12),0,255).astype(np.uint8)
    L3=lab(a); c=np.hypot(L3[...,1],L3[...,2]); h=np.degrees(np.arctan2(L3[...,2],L3[...,1]))%360; tone=skin if skin is not None else ramp_of(i,S)
    if i not in GLASSES:   # le ombre rosse o viola accanto agli occhi sono pelle, non occhio
        z1=(lb==X)&(abs(ys-ey)<=4)&(np.minimum(abs(xs-(ex-ed)),abs(xs-(ex+ed)))>1.8)&((h<80)|(h>300))&(c>12)&(L3[...,0]>20)
        if i not in BIG: z1|=(lb==X)&(ys>ey+.4)&(ys<ey+4)&((h<42)|(h>330))&(c>24)
        a[z1]=by_light(tone,L3[...,0])[z1].round()
    z1=((lb==S)&(h>285)&(h<352)&(c>9)|np.isin(lb,(S,X))&(h>95)&(h<=285)&(c>4)&((lb==S)&(ys>ey-12)|(ys>ey+5))&(abs(xs-ex)<ed+9))&(L3[...,0]>12); a[z1]=by_light(tone,L3[...,0])[z1].round()   # ombre viola: pelle
    if man:   # rossetto no
        z1=(ys>ey+5)&(ys<jw)&(abs(xs-ex)<=7)&np.isin(lb,(X,S))&((h<30)|(h>320))&(c>24)&(L3[...,1]-lab(by_light(tone,L3[...,0]))[...,1]>7); a[z1]=(a[z1]*.25+by_light(tone,L3[...,0])[z1]*.75).round()
    if skin is not None:
        L3=lab(a); own=by_light(ramp_of(i,S),L3[...,0]); red=(lb==S)&((i not in GLASSES)&(ys>ey+1)&(ys<ey+11)&(abs(abs(xs-ex)-ed)<=3.6)|(abs(ys-MOUTH[i])<=3)&(abs(xs-ex)<=6)&(not man))&(L3[...,0]>48)&(L3[...,1]-lab(own)[...,1]>6); dv=(a.astype(float)-own)*.6
        z1=(lb==X)&(ys>ey+5)&(abs(xs-ex)<=6); k=.55 if man else .25; a[z1]=(a[z1]*(1-k)+by_light(skin,L3[...,0])[z1]*k).round()   # la bocca segue la pelle
        a=paint(a,lb==S,skin,lo=.85,hi=1.1); a[red]=np.clip(a[red]+dv[red],0,255).round()
    if hair is not None: a=paint(a,lb==H,hair,ref=(lb==H)&(ys<ey-3),lo=.5,hi=1.15,cap=(abs(xs-ex)<ed+2.5)&(ys>ey-6)&(ys<=ey+3))
    L3=lab(a); c=np.hypot(L3[...,1],L3[...,2]); cl=lb==C
    if cloth is not None and cl.any():
        white=cl&(L3[...,0]>66)&(c<13); main=cl&~white
        own=body or i
        if own in SOLO: main=cl
        elif own in CAMICIA:
            main=cl&(L3[...,0]<34); g=cl&~main&(c<14); a[g]=by_light(ramp(HAIRS['bianco'][0]),86+(L3[...,0]-86)*.45)[g].round()
        elif white.sum()>.5*cl.sum(): main=cl&(L3[...,0]>30)&(c<16)
        else:
            col=main&(c>18)&(L3[...,0]>22)
            if col.sum()>8:   # una cravatta o una maglia di un'altra tinta resta staccata dalla giacca
                hh=np.arctan2(L3[...,2],L3[...,1]); z0=np.exp(1j*hh); domi=np.angle(z0[main].mean()+1e-9); far=np.abs(np.angle(z0*np.exp(-1j*domi)))>1.0
                sec=col&far
                if 8<sec.sum()<.45*main.sum():
                    main=main&~sec
                    if tie is not None: a=paint(a,sec,tie,lo=.7,hi=1.4)
        a=paint(a,main,cloth,lo=.7,hi=1.25)
    if (lb==5).any(): a=paint(a,lb==5,tie if tie is not None else cloth,lo=.8,hi=1.6)
    sk=lb==S; dark=np.array(np.percentile(a[sk],12,axis=0)) if sk.any() else np.zeros(3); hi=np.percentile(a[sk],90,axis=0) if sk.any() else np.zeros(3)
    hd=hair[1] if hair is not None else ramp_of(i,H)[1]
    turned=i in TURNED
    if lips is not None: 
        z1=(lb==X)&(ys>ey+5)&(abs(xs-ex)<=6); a=paint(a,z1,lips,lo=.8,hi=1.4)
    mo=MOUTH[i]; ax=abs(xs-ex)
    if 'lentiggini' in extra:
        for s_ in(-1,1):
            for dx,dy in((0,4),(2,5),(-2,5),(1,6)): 
                if sk[int(ey+dy),int(round(ex+s_*ed+dx))]: px(a,ex+s_*ed+dx,ey+dy,dark,.38)
    if 'neo' in extra: px(a,ex+r.choice((-5,4)),mo-r.choice((3,-3)),dark*.5,.9)
    if 'cicatrice' in extra:
        s_=r.choice((-1,1)); 
        for k in range(5): px(a,ex+s_*(ed+1)+k*.5,ey-4+k*2,hi*.6+np.array([255,190,180])*.4,.85)
    if 'barba corta' in extra:
        z1=sk&(ys<=jw+1)&(ax<ed+6)&(((ax>=4)&(ys>mo+1-(ax-4)*1.0)&(ys>ey+4))|((ax<4)&(ys>mo+1))|((ax<=4)&(ys>=mo-3)&(ys<=mo-2))); a[z1]=(a[z1]*.64+hd*.36).round()
    if 'baffi' in extra:
        y=int(mo-3)
        for x in range(-4,5): px(a,ex+x,y,hd); 
        for x in(-5,-4,-3,3,4,5): px(a,ex+x,y+1,hd*.8+dark*.2)
    if 'occhiali' in extra or 'occhiali da sole' in extra or 'tondi' in extra:
        f=np.array(hexa(frame)); w=min(3,int(ed-1.5)); 
        for s_ in(-1,1):
            x0=int(round(ex+s_*ed)); 
            for dy in range(-2,3):
                for dx in range(-w,w+1):
                    edge=abs(dy)==2 or abs(dx)==w; corner=abs(dy)==2 and abs(dx)==w
                    if corner: continue
                    if edge: px(a,x0+dx,ey+dy,f)
                    elif 'occhiali da sole' in extra: px(a,x0+dx,ey+dy,[16,18,34] if dx+dy!=-1 else [96,120,170])
                    else: px(a,x0+dx,ey+dy,[225,240,255],.22)
            for k in range(w+1,w+5):
                x=x0+s_*k
                if 0<=x<64 and lb[int(ey)-1,x] in (S,): px(a,x,ey-1,f)
        for x in range(int(round(ex-ed))+w+1,int(round(ex+ed))-w): px(a,x,ey-1,f)
    if 'orecchini' in extra:
        for s_ in(-1,1):
            y=int(ey+7); run=[x for x in range(64) if sk[y,x] and abs(x-ex)<ed+7]
            if run:
                x=max(run) if s_>0 else min(run); px(a,x,y+1,[255,214,90]); px(a,x,y+2,[196,130,40])
    if 'led' in extra:
        s_=r.choice((-1,1)); col=r.choice(([46,242,255],[255,70,200],[80,255,150]))
        for k in range(3): px(a,ex+s_*(ed+3),ey-3-k,col if k!=1 else [240,255,255])
        px(a,ex+s_*(ed+2),ey-6,np.array(col)*.45); px(a,ex+s_*(ed+4),ey-2,np.array(col)*.45)
    if warp=='lungo': y=int(ey+4); a[:y]=a[1:y+1].copy(); lb[:y]=lb[1:y+1].copy(); a[y]=a[y+1] if False else a[y]
    if warp=='corto': y=int(ey+4); a[1:y+1]=a[:y].copy(); lb[1:y+1]=lb[:y].copy()
    if warp=='largo':
        x=int(round(ex)); a[:, :x]=a[:,1:x+1].copy(); lb[:, :x]=lb[:,1:x+1].copy()
    if warp=='stretto':
        x=int(round(ex)); a[:,1:x+1]=a[:, :x].copy(); lb[:,1:x+1]=lb[:, :x].copy()
    a,lb=tidy(a,lb)
    if bg is not None: a[lb==B]=hexa(bg)
    if flip: a=a[:,::-1]; lb=lb[:,::-1]
    return a,lb
