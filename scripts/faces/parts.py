"""Scompone i cento ritratti in parti e le salva fra i file temporanei. Lo lancia build.py."""
import json,sys; from concurrent.futures import ProcessPoolExecutor
from seg import *; from hints import *
E=json.load(open(HERE+'/eyes.json')); looks=json.load(open(TMP+'/looks.json'))
def pick(L3,q):
    l,a,b=L3[...,0],L3[...,1],L3[...,2]; c=np.hypot(a,b); h=np.degrees(np.arctan2(b,a))%360
    return {'tutti':l>-1,'pelle':(h>15)&(h<85)&(c>13),'chiari':(l>48)&(c<24),'carichi':c>46,'rosa':(h>330)|(h<14)}[q]
def part(i):
    a,lb,k,key=segment(i,looks[i-1],HINT.get(i,{})); L3=lab(a); L=L3[...,0]; c=np.hypot(L3[...,1],L3[...,2]); h=np.degrees(np.arctan2(L3[...,2],L3[...,1]))%360
    ys,xs=np.mgrid[0:64,0:64]; ex,ey,ed=EYES.get(i) or E[str(i)]
    if i==29:  # maglione bianco su fondo bianco: è vestito tutto quello che sta sotto il contorno
        for x in range(9,54):
            w=np.nonzero((L[44:,x]<45))[0]
            if len(w): lb[44+w[0]:,x][lb[44+w[0]:,x]==B]=C
        lb[(ys>46)&(xs>10)&(xs<53)&(lb==B)&(abs(xs-30)<20)]=C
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
    lip=(abs(xs-ex)<=6)&(ys>=ey+6)&(ys<=ey+17)&((h<24)|(h>325))&(c>20)&(lb!=B)&~((ys>ey+13)&(lb==C)); lb[lip]=X
    if i in GLASSES: lb[(abs(xs-ex)<=ed+6)&(ys>=ey-5)&(ys<=ey+5)&((lb==H)&((abs(xs-ex)<ed+4)))]=X
    if i in SHORT: lb[(lb==H)&(((ys>ey+16)&(abs(xs-ex)>9))|(ys>ey+21))]=C
    if i in (30,41,56):  # ciocche chiare finite nello sfondo
        for _ in range(3): lb[(lb==B)&(nd.convolve((lb==H).astype(int),np.ones((3,3),int),mode='constant')>=4)&(ys<ey+16)]=H
    d=SHIFT.get(i,0)
    if d: a=np.roll(a,d,0); lb=np.roll(lb,d,0); a[:d]=a[d]; lb[:d]=B; ey+=d
    return a,lb.astype(np.uint8),(ex,ey,ed),key
def all_parts():
    with ProcessPoolExecutor(4) as p: R=list(p.map(part,range(1,101)))
    np.savez_compressed(TMP+'/parts.npz',a=np.array([r[0] for r in R]),lb=np.array([r[1] for r in R]),eye=np.array([r[2] for r in R]))
