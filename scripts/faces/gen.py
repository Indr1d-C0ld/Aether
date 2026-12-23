"""Un volto nuovo da un ritratto PixelLab: altri capelli, altri vestiti, un altro busto, dettagli. Le tinte vengono dagli originali."""
import numpy as np, json, re, random
from PIL import Image
from seg import TMP,lab,B,H,S,C,X
from hints import *
z=np.load(TMP+'/parts.npz'); A_,LB,EY=z['a'],z['lb'],z['eye']; looks=json.load(open(TMP+'/looks.json')); LL=lab(A_)
ys,xs=np.mgrid[0:64,0:64]
def ramp_of(i,l,n=7,m=None):
    """La scala di colori di una parte, dal buio alla luce, presa dal ritratto i."""
    m=(LB[i-1]==l) if m is None else m
    if l==H: m=m&(ys<EY[i-1][1])
    v=LL[i-1][m]; q=A_[i-1][m].astype(float); o=np.argsort(v[:,0]); v=v[o]; q=q[o]; lo,hi=np.percentile(v[:,0],[3,97])
    st=[]
    for t in np.linspace(0,1,n):
        w=np.exp(-((v[:,0]-(lo+t*(hi-lo)))/max(3,(hi-lo)/n*.6))**2)+1e-9; st.append((q*w[:,None]).sum(0)/w.sum())
    return np.array(st)
def paint(a,m,st,ref=None,minr=30,cap=None):
    """Ricolora: a ogni luminosità di partenza corrisponde un gradino della scala nuova."""
    if m.sum()<4: return a
    L=lab(a)[...,0]; v=L[m if ref is None or ref.sum()<20 else ref]; lo,hi=np.percentile(v,[3,97])
    if hi-lo<minr: c=(lo+hi)/2; lo,hi=c-minr/2,c+minr/2
    t=np.clip((L-lo)/(hi-lo),0,1)
    if cap is not None: t=np.where(cap,np.minimum(t,.5),t)
    t=t*(len(st)-1); o=a.copy()
    for k in range(3): o[...,k][m]=np.interp(t[m],range(len(st)),st[:,k]).round().astype(np.uint8)
    return o
HAIR={'nero':[1,12,48,20,52],'castano scuro':[8,3,76,9],'castano':[39,98,18,5],'rosso':[63,50,67],'biondo':[99,97,54],'grigio':[37,31,72,66,86],'bianco':[84,41,23,61],'blu':[10,42,100,26],'rosa':[33,55,75,89],'verde':[34,81,47]}
NEON={'viola':['#120624','#2c1054','#51208c','#8440c8','#c088f4'],'ciano':['#04161e','#0a3a4c','#107488','#2cb8c8','#a0f4f4'],'arancio':['#260a04','#6a1c08','#b84010','#f07a24','#ffc06a']}
hexa=lambda c:[int(c[i:i+2],16) for i in(1,3,5)]
def hair_ramp(k,r): return np.array([hexa(c) for c in NEON[k]],float) if k in NEON else ramp_of(r.choice(HAIR[k]),H)
CLOTH=[8,63,94,17,40,15,25,21,93,12,48,59,46,71,22,37,85,91,3,31,54,52,30,33,6,44]
EXTRA=[['#0a1e18','#14382c','#22604a','#3c8c68','#7cc49c'],['#1e0a10','#48141e','#801e2c','#b83a40','#e88a7c'],['#101a2e','#1e345c','#2f5690','#4d84c4','#a4ccf0'],['#1c1408','#4a3810','#8a6a1c','#c49a34','#f0d880'],
 ['#240c22','#4e1a48','#84307a','#bc5cac','#f0b0e0'],['#0c2226','#144048','#1e6a74','#36a0a4','#9ce0d8'],['#16161c','#2c2c38','#4a4a5c','#74748c','#b4b4cc'],['#2a1208','#5c2a10','#9a4c1c','#d07c38','#f4bc80'],['#0e1a0a','#26401a','#4a6c2c','#7c9c4c','#c4d89c']]
def cloth_ramp(r):
    if r.random()<.5: return ramp_of(r.choice(CLOTH),C)
    return np.array([hexa(c) for c in r.choice(EXTRA)],float)
BGS=[c for c in ('#a9d8f5 #8fc4e8 #b3f0fb #78dcfb #a8e4ee #d9d9d9 #c6c6ca #cfcbd2 #b0b4bf #ccd3dc #f8e6bf #fae3b4 #ecd9b0 #f6dcc0 #fde8a4 #fff0b0 #c6f8bc #a6ec9a #b2e2a6 #b8d8ac #cbe08e #b4ffc8 #fbfcfc #f2f0ec #8ccccf #74ac90 #e6c8c0 #dcc4e4 #c4b8e4 #f4c8d4 #9cb4dc #e0b890'.split())]
def jaw(i):
    lb=LB[i-1]; ex,ey,ed=EY[i-1]; w=[]
    for y in range(int(ey)+9,min(int(ey)+24,62)):
        row=np.isin(lb[y],(S,X,H)); x=int(round(ex)); n=0
        while x+n<63 and row[x+n]: n+=1
        k=0
        while x-k>0 and row[x-k]: k+=1
        w.append(n+k)
    w=np.array(w,float); d=w[:-2]-w[2:]; return int(ey)+9+int(np.argmax(d[:12]))+1
def low(i):
    """Dove finisce davvero la testa, scendendo dagli occhi: sotto c'è il vestito."""
    ex,ey,ed=EY[i-1]; q=[]
    for x in range(int(ex)-2,int(ex)+4):
        y=int(ey)+8
        while y<62 and LB[i-1][y+1,x] in (H,S,X): y+=1
        q.append(y)
    return int(np.median(q))
JAW={i:min(CHIN.get(i) or jaw(i),low(i)) for i in range(1,101)}
def mouth(i):
    ex,ey,ed=EY[i-1]; m=(LB[i-1]==X)&(ys>=ey+6)&(ys<JAW[i]-1)&(abs(xs-ex)<=5); t=ey+.66*(JAW[i]-ey)
    if m.sum()>=4:
        q=np.median(ys[m]); 
        if abs(q-t)<=4: return int(q)
    return int(round(t))
MOUTH={i:mouth(i) for i in range(1,101)}
def shift(m,dy,dx,fill=None):
    y=np.clip(np.arange(64)-dy,0,63); x=np.clip(np.arange(64)-dx,0,63); return m[y][:,x]
BODY=[i for i in SHORT if i not in TURNED and i not in (20,15,51,70,83,29,2,67,56,58,84,81,71,97,31,7)]
def swap(i,j,a,lb):
    """La testa di i sul busto di j."""
    ex,ey,ed=EY[i-1]; jx,jy,jd=EY[j-1]; dy=JAW[i]-JAW[j]; dx=int(round(ex-jx)); b=A_[j-1].copy(); lj=LB[j-1].copy()
    b=paint(b,lj==S,ramp_of(i,S),minr=20)
    keep=(lj==C)|((lj==S)&(ys>JAW[j])&(abs(xs-jx)<jd+5)); lj=np.where(keep,lj,B)
    b=shift(b,dy,dx); lj=shift(lj,dy,dx)
    far=abs(xs-ex)>ed+3.5
    head=((ys<=JAW[i]+1)&np.isin(lb,(H,S,X,5))&~(far&(ys>JAW[i]-1)))|(np.isin(lb,(H,5))&((i not in SHORT)|(ys<=JAW[i]-1)|(~far&(i in BEARD))))
    o=np.where(head[...,None],a,b); l=np.where(head,lb,lj)
    # fra mento e colletto non deve passare lo sfondo: ci va il collo, in ombra
    neck=ramp_of(i,S)[1]
    for x in range(int(ex-ed-2),int(ex+ed+3)):
        col=np.nonzero((l[JAW[i]-6:,x]!=B))[0]
        for y in range(JAW[i]-6,63):
            if l[y,x]==B and (l[y+1:min(64,y+15),x]!=B).any(): o[y,x]=neck; l[y,x]=S
    return o.astype(np.uint8),l.astype(np.uint8)
def unmark(i,a,lb):
    """Toglie tatuaggi e cicatrici: riempie dai bordi e riporta ogni punto a un colore di pelle che c'è già."""
    import cv2
    m=np.zeros((64,64),np.uint8); L3=lab(a); sk=lb==S
    for x0,y0,x1,y1 in MARKS[i]:
        z1=(xs>=x0)&(xs<=x1)&(ys>=y0)&(ys<=y1)&(lb!=B)&(lb!=C); near=(xs>=x0-4)&(xs<=x1+4)&(ys>=y0-3)&(ys<=y1+3)&sk
        med=np.median(L3[near],0); m[z1&((np.linalg.norm(L3-med,axis=-1)>21)|(lb==H)|(lb==X))]=1
    if not m.any(): return a,lb
    f=cv2.inpaint(a[...,::-1].copy(),m,3,cv2.INPAINT_TELEA)[...,::-1]; pal=np.unique(a[sk&(m==0)],axis=0); D=((f[m>0][:,None].astype(int)-pal[None].astype(int))**2).sum(-1)
    a=a.copy(); lb=lb.copy(); a[m>0]=pal[D.argmin(1)]; lb[m>0]=S; return a,lb
def px(o,x,y,c,al=1.):
    x,y=int(np.floor(x+.5)),int(np.floor(y+.5))
    if 0<=x<64 and 0<=y<64: o[y,x]=(np.array(c)*al+o[y,x]*(1-al)).round()
def make(i,r,clean=True,eyes=None,hair=None,body=None,cloth=None,tie=None,bg=None,skin=None,flip=False,extra=(),frame='#1a1a24',warp=None,lips=None):
    a=A_[i-1].copy(); lb=LB[i-1].copy(); ex,ey,ed=EY[i-1]; jw=JAW[i]
    if clean and i in MARKS: a,lb=unmark(i,a,lb)
    if body: a,lb=swap(i,body,a,lb)
    if eyes is not None:
        z1=(lb==X)&(abs(ys-ey)<=3); L3=lab(a); c=np.hypot(L3[...,1],L3[...,2]); h=np.degrees(np.arctan2(L3[...,2],L3[...,1]))%360
        z1&=(c>17)&~((h>28)&(h<88))&(L3[...,0]>14)&(L3[...,0]<78)
        if z1.any(): a[z1]=np.clip(np.array(eyes,float)*(L3[...,0][z1][:,None]/46+.12),0,255).astype(np.uint8)
    if skin is not None: a=paint(a,lb==S,skin,minr=20)
    if hair is not None: a=paint(a,lb==H,hair,ref=(lb==H)&(ys<ey-3),minr=24,cap=(abs(xs-ex)<ed+2.5)&(ys>ey-6)&(ys<=ey+3))
    L3=lab(a); c=np.hypot(L3[...,1],L3[...,2]); cl=lb==C
    if cloth is not None and cl.any():
        white=cl&(L3[...,0]>66)&(c<13); main=cl&~white
        if white.sum()>.5*cl.sum(): main=cl&(L3[...,0]>30)&(c<16)
        else:
            col=main&(c>18)&(L3[...,0]>22)
            if col.sum()>8:   # una cravatta o una maglia di un'altra tinta resta staccata dalla giacca
                hh=np.arctan2(L3[...,2],L3[...,1]); z0=np.exp(1j*hh); domi=np.angle(z0[main].mean()+1e-9); far=np.abs(np.angle(z0*np.exp(-1j*domi)))>1.0
                sec=col&far
                if 8<sec.sum()<.45*main.sum():
                    main=main&~sec
                    if tie is not None: a=paint(a,sec,tie)
        a=paint(a,main,cloth,minr=40)
    if (lb==5).any(): a=paint(a,lb==5,tie if tie is not None else cloth,minr=36)
    sk=lb==S; dark=np.array(np.percentile(a[sk],12,axis=0)) if sk.any() else np.zeros(3); hi=np.percentile(a[sk],90,axis=0) if sk.any() else np.zeros(3)
    hd=hair[1] if hair is not None else ramp_of(i,H)[1]
    turned=i in TURNED
    if lips is not None: 
        z1=(lb==X)&(ys>ey+5); a=paint(a,z1,lips,minr=16)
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
    if bg is not None: a[lb==B]=hexa(bg)
    if flip: a=a[:,::-1]; lb=lb[:,::-1]
    return a,lb
