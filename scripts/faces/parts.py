"""Scompone i cento ritratti in parti e le salva fra i file temporanei. Lo lancia build.py."""
import json,sys; from concurrent.futures import ProcessPoolExecutor
from seg import *; from hints import *
E=json.load(open(HERE+'/eyes.json')); looks=json.load(open(TMP+'/looks.json'))
def pick(L3,q):
    l,a,b=L3[...,0],L3[...,1],L3[...,2]; c=np.hypot(a,b); h=np.degrees(np.arctan2(b,a))%360
    return {'tutti':l>-1,'pelle':(h>15)&(h<85)&(c>13),'chiari':(l>48)&(c<24),'carichi':c>46,'rosa':(h>330)|(h<14),
     'scuri':l<24,'luce':l>62,'grigi':c<14,'viola':(h>265)&(h<335)&(c>8),'non scuri':l>=28,'medi':l<45,'bruni':(h>8)&(h<85)&(c>5),'blu':(h>190)&(h<300)&(c>5),'rossi':((h<85)|(h>325))&(c>9)}[q]
def part(i):
    a,lb,k,key=segment(i,looks[i-1],HINT.get(i,{})); L3=lab(a); L=L3[...,0]; c=np.hypot(L3[...,1],L3[...,2]); h=np.degrees(np.arctan2(L3[...,2],L3[...,1]))%360
    ys,xs=np.mgrid[0:64,0:64]; ex,ey,ed=EYES.get(i) or E[str(i)]
    if i==29:  # maglione bianco su fondo bianco: è vestito tutto quello che sta sotto il contorno
        arc=np.where(xs<24,59-(xs-10)*.75,np.where(xs>40,50.5+(xs-43)*.85,44)); sh=(xs>=10)&(xs<=53)&(ys>=arc-.5)&((xs<18)|(xs>43)|(ys>50)); lb[sh&(lb==B)]=C; lb[sh&(lb==H)&((xs<13)|(xs>43))]=C
        k29=(xs>=10)&(xs<=53)&~sh&((xs<18)|(xs>43))&(ys>44)&(L>60)
    for x0,y0,x1,y1,da,to,q in FIX.get(i,[]):
        m=(xs>=x0)&(xs<=x1)&(ys>=y0)&(ys<=y1)&(lb==da)&pick(L3,q); lb[m]=to
    if i==43: lb[(lb==5)&(c>22)]=H
    sk=lb==S; med=np.median(L[sk&(abs(xs-ex)<9)]) if sk.any() else 60
    grey=bool(re.search('grey|white',looks[i-1]))
    face=(abs(xs-ex)<ed+4)&(ys>ey-9)&(ys<ey+15)
    # dentro il viso è pelo solo quello scuro, o quello grigio
    bad=face&(lb==H)&~((L<med-17)|((c<13)&grey)|(~((h>12)&(h<88))&(c>14)))
    lb[bad]=S
    if i not in BEARD: lb[(lb==H)&(ys>ey+3)&(ys<CHIN.get(i,ey+17)-2)&(abs(xs-ex)<ed+1)]=S
    # occhi, labbra, occhiali: non si ricolorano
    for s in(-1,1):
        z=(abs(xs-(ex+s*ed))<=3)&(abs(ys-ey)<=1); lb[z&((lb==H)|(lb==S)&((L>med+9)|(L<med-14)))]=X
        z=(abs(xs-(ex+s*ed))<=3)&(abs(ys-ey)<=3); lb[z&(lb==H)&(L>58)&(c<16)]=X
    lip=(abs(xs-ex)<=5)&(ys>=ey+6)&(ys<=CHIN[i]-2)&((h<24)|(h>325))&(c>20)&(lb!=B)&(lb!=C)
    if lip.any():   # solo la bocca: la riga dove il rosso è più fitto, e quelle accanto
        w=np.convolve((lip*np.clip(c-18,0,40)).sum(1),[1,1,1],'same'); w*=np.exp(-((np.arange(64)-(ey+.64*(CHIN[i]-ey)))/3.5)**2); lb[lip&(abs(ys-w.argmax())<=2)]=X
    if i in GLASSES: lb[(abs(xs-ex)<=ed+6)&(ys>=ey-5)&(ys<=ey+5)&((lb==H)&((abs(xs-ex)<ed+4)))]=X
    if i in SHORT and i not in BOB: lb[(lb==H)&(((ys>ey+16)&(abs(xs-ex)>9))|(ys>ey+21))]=C
    jw=CHIN[i]
    if i in BOB: lb[(lb==H)&(ys>jw+11)]=C
    if i in GRIGI: lb[((lb==S)|(lb==X))&(ys>ey+8)&(ys<=jw)&(abs(xs-ex)<ed+6)&(c<14)&(L>42)]=H
    if i in SHORT and i not in BEARD and i not in BOB:   # sotto il mento non c'è pelo: è collo, oppure bavero
        z=(lb==H)&(ys>=jw-3); lb[z&(abs(xs-ex)<=8)]=S; lb[z&(abs(xs-ex)>8)]=C
    if i in SHORT and i in BEARD and i not in BOB: lb[(lb==H)&(ys>=jw-4)&(abs(xs-ex)>11)]=C
    lb[(lb==S)&(L<14)&(ys>ey+6)&(ys<jw+4)&(nd.convolve((lb==H).astype(int),np.ones((3,3),int),mode='constant')>=3)&(i not in SHORT)]=H
    for x0,y0,x1,y1,da,to,q in FIX2.get(i,[]): lb[(xs>=x0)&(xs<=x1)&(ys>=y0)&(ys<=y1)&(lb==da)&pick(L3,q)]=to
    if i in BALD: lb[lb==H]=S
    if i==29: lb[k29]=B; lb[(ys>44)&(xs>43)&(lb==H)&(ys>=50.5+(xs-43)*.85-1.5)]=C; lb[(ys>50)&(xs<17)&(lb==H)&(ys>=59-(xs-10)*.75-2)]=C
    # riflessi bianchi e granelli di un altro colore sulla pelle: si riportano alla tinta che hanno attorno
    s_=(lb==S)&(ys<jw); cm=np.median(c[s_]); fl=np.nanmedian(np.lib.stride_tricks.sliding_window_view(np.pad(np.where((lb==S)[...,None],L3,np.nan),((3,3),(3,3),(0,0)),constant_values=np.nan),(7,7),(0,1)),axis=(-1,-2))
    shine=s_&(L>fl[...,0]+11)&(c<.5*cm); speck=s_&(np.hypot(L3[...,1]-fl[...,1],L3[...,2]-fl[...,2])>26)&(c>cm)&(ys<ey+10)
    if i in GLASSES: shine&=abs(ys-ey)>7; speck&=abs(ys-ey)>7
    if i in GLARE: x0,y0,x1,y1=GLARE[i]; shine|=(lb==S)&(xs>=x0)&(xs<=x1)&(ys>=y0)&(ys<=y1)&(L>86)&(c<13)
    if i==9: speck=s_&(h<36)&(c>27)&(ys<ey+9)
    lab_n,k=nd.label(speck); size=nd.sum(speck,lab_n,range(1,k+1)) if k else []
    for n_,sz in enumerate(size,1):
        if sz>4 and i!=9: speck[lab_n==n_]=False
    good=s_&~shine&~speck&(c>.6*cm)&(abs(h-np.median(h[s_]))<16)
    for y,x in zip(*np.nonzero(shine|speck)):
        q=good&(abs(ys-y)<=4)&(abs(xs-x)<=4)
        if q.sum()>6: d=abs(L-(fl[y,x,0]+(5 if shine[y,x] else 0)))+np.hypot(ys-y,xs-x)*.8; d[~q]=1e9; yy,xx=np.unravel_index(d.argmin(),d.shape); a[y,x]=a[yy,xx]
    # negli occhi non si ricolora solo l'occhio: le ombre attorno sono pelle
    if i not in GLASSES:
        eye=np.zeros((64,64),bool)
        for s in(-1,1):
            w,v=(4.2,3.6) if i in BIG else (3.2,2); z=(abs(xs-(ex+s*ed))<=w)&(abs(ys-ey)<=v); eye|=z
            if i in BIG: lb[z&((lb==S)&((L>med+7)|(L<med-22)|(c<9))|(lb==H)&(ys>ey-3))]=X
        lb[(lb==X)&(ys<ey+5)&(ys>ey-8)&~eye]=S
    if i==9:   # il rossore a macchia accanto all'occhio
        m=np.isin(lb,(S,X))&(h<36)&(c>27)&(L>50)&(ys<ey+9)&(np.minimum(abs(xs-(ex-ed)),abs(xs-(ex+ed)))>2.2); a[m]=np.median(a[good],0); lb[m]=S
    if i in (29,30,41,56):  # ciocche chiare finite nello sfondo
        for _ in range(3): lb[(lb==B)&(nd.convolve((lb==H).astype(int),np.ones((3,3),int),mode='constant')>=4)&(ys<ey+16)]=H
    d=SHIFT.get(i,0)
    if d: a=np.roll(a,d,0); lb=np.roll(lb,d,0); a[:d]=a[d]; lb[:d]=B; ey+=d
    return a,lb.astype(np.uint8),(ex,ey,ed),key
def all_parts():
    import warnings; warnings.simplefilter('ignore')
    with ProcessPoolExecutor(4) as p: R=list(p.map(part,range(1,101)))
    np.savez_compressed(TMP+'/parts.npz',a=np.array([r[0] for r in R]),lb=np.array([r[1] for r in R]),eye=np.array([r[2] for r in R]))
