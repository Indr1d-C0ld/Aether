"""Chi lavora in tribunale: nove avvocati e otto giudici, nati anche loro dai ritratti PixelLab, con la toga e le facciole disegnate a mano.

  python3 scripts/faces/court.py [foglio.png]

Scrive client/public/art/crowd/a01…a09.png, g01…g08.png e client/src/faces-court.ts. Non cambia nessun altro volto."""
from trio import *
from PIL import Image
NERO=ramp('#08080e #12121a #1e1e2a #30303e #4a4a5a'.split()); BIANCO=ramp('#8a90a4 #b4bacb #d6dae4 #eceef4 #fcfcff'.split())
def toga(o,l,i,judge):
    """Sopra il vestito: la toga nera che scende dalle spalle, le facciole bianche, il cordone d'argento o la fascia rossa."""
    o,l=o.copy(),l.copy(); ex=EY[i-1][0]; cx=int(round(ex)); body=(l==C)|(l==5); rows=[y for y in range(30,64) if (l[y]==C).sum()>12]; top=min(rows) if rows else 54
    # la toga: ogni punto del vestito, con le pieghe
    for y in range(64):
        for x in range(64):
            if not body[y,x]: continue
            d=x-cx; e=.42+.16*np.sin(d*.9+(y-top)*.12*np.sign(d or 1))-.012*abs(d)+(.16 if y==0 or l[y-1,x]==B else 0)-(.1 if d>12 else 0)
            o[y,x]=np.array(NERO[int(np.clip(e,0,.999)*5)],float).round()
    neck=[y for y in range(36,64) if l[y,cx] in (C,5) ]; y0=min(neck) if neck else top
    # il colletto e le due facciole, un po' aperte in basso
    for y in range(y0-1,64):
        k=y-y0
        for d in range(-6,7):
            x=cx+d
            if not 0<=x<64 or not (body[y,x] or (k<=1 and l[y,x]!=B)): continue
            if k<=1 and abs(d)<=5-(k<0): v=.72-.05*abs(d)
            elif k>1 and 1<=abs(d)<=3+k*.16: v=.86-.13*(abs(d)-1)-.02*k-(.22 if d>0 else 0)*.5
            elif k>1 and abs(d)==0: v=.05
            else: continue
            o[y,x]=BIANCO[int(np.clip(v,0,.999)*5)]
    # il bordo: rosso per chi giudica, d'argento per chi difende
    c1,c2=((168,34,50),(214,74,78)) if judge else ((150,158,176),(214,220,232))
    for y in range(y0+2,64):
        w=6.4+(y-y0)*.42
        for s_ in (-1,1):
            x=int(round(cx+s_*w)); 
            if 0<=x<64 and body[y,x]: o[y,x]=c1 if (y%2 and not judge) or s_>0 else c2
            if judge and 0<=x+s_<64 and body[y,x+s_]: o[y,x+s_]=c1 if s_<0 else (118,20,40)
    return o,l
P_=dict(
 a01=(3,False,dict(hair=solid('castano'),bg='#a8b4c8'),'D'), a02=(95,True,dict(hair=solid('grigio'),bg='#c8b890',extra=('occhiali',),frame='#6a4a20'),'s'),
 a03=(67,False,dict(hair=solid('rosso'),bg='#b890a8'),''), a04=(88,True,dict(hair=solid('grigio'),bg='#90a8a0',extra=('occhiali',),frame='#1c1c26'),''),
 a05=(54,False,dict(hair=solid('castano scuro'),bg='#c0a888'),''), a06=(100,True,dict(hair=solid('rosso'),bg='#a0b888'),''),
 a07=(78,False,dict(hair=solid('nero'),bg='#d8a0b0'),''), a08=(11,True,dict(hair=solid('castano'),bg='#a0c0d8',extra=('lentiggini',)),''),
 a09=(86,False,dict(hair=solid('grigio'),bg='#8c98b8'),''),
 g01=(83,True,dict(hair=solid('grigio'),bg='#b0a078'),''), g02=(93,False,dict(hair=solid('bianco'),bg='#8898a8'),''), g03=(66,True,dict(hair=solid('bianco'),bg='#c8a878'),''), g04=(57,False,dict(hair=solid('nero'),bg='#a89880'),''),
 g05=(4,True,dict(hair=solid('castano scuro'),bg='#98a878'),''), g06=(20,False,dict(hair=solid('nero'),bg='#b8a0c0'),''), g07=(15,True,dict(hair=solid('bianco'),bg='#90b0b8'),''), g08=(41,False,dict(hair=solid('bianco'),bg='#a0a8d0'),''))
from hints import *
if __name__=='__main__':
    dst=ROOT+'/client/public/art/crowd'; W=Image.new('RGB',(9*200,400)); looks={}
    for n,(k,(i,man,kw,_)) in enumerate(P_.items()):
        o,l=make(i,q(k),man=man,**kw); o,l=toga(o,l,i,k[0]=='g')
        cs,ix=np.unique(o.reshape(-1,3),axis=0,return_inverse=True); im=Image.fromarray(ix.reshape(64,64).astype(np.uint8),'P'); im.putpalette(cs.astype(np.uint8).tobytes()); im.save(f'{dst}/{k}.png',optimize=True)
        def tone(z,zs):
            m=l==z; L=lab(o)[...,0][m]; v=o[m]; od=np.argsort(L); return [v[od[min(len(od)-1,int(len(od)*z1))]] for z1 in zs]
        ex=kw.get('extra',()); chin=BEARDS.get(i) or '-'; eyes='n' if i in SHADES else 'o' if i in GLASSES or 'occhiali' in ex else '-'
        cs3=tone(S,(.55,.2,.85))+tone(H,(.3,.7))+[np.array([28,28,38]),np.array([52,52,66])]
        looks[k]=''.join('%x'%min(15,round(int(c)/17)) for v in cs3 for c in v)+HAIR[i-1]+'G'+chin+eyes+'--'+('g' if k=='a08' else 'v' if k[0]=='g' else 'a')
        W.paste(Image.fromarray(o).resize((192,192),0),(n%9*200+4,n//9*200+4)); print(k,len(cs),'colori',looks[k])
    open(ROOT+'/client/src/faces-court.ts','w').write('// Scritto da scripts/faces/court.py: chi lavora in tribunale.\nexport const COURT_LOOKS: Record<string, string> = {\n'+''.join(f'  {k}: "{v}",\n' for k,v in looks.items())+'};\n')
    if len(sys.argv)>1: W.save(sys.argv[1])
