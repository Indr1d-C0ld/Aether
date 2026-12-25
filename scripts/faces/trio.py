"""I tre della rivista: nati anche loro dai ritratti PixelLab, con capelli, vestiti e qualche ritocco scelti a mano.

  python3 scripts/faces/trio.py [foglio.png]

Scrive client/public/art/crowd/l01.png, l02.png, l03.png e client/src/faces-trio.ts. Non cambia nessun altro volto."""
import os, random, subprocess, sys, json
from seg import ROOT, TMP
if not os.path.exists(TMP+'/parts.npz'):
    js="const p=await import(process.argv[1]+'/server/people.ts');console.log(JSON.stringify(p.PEOPLE.map(x=>x.look)))"
    open(TMP+'/looks.json','w').write(subprocess.run(['node','--input-type=module','-e',js,ROOT],capture_output=True,text=True,check=True).stdout)
    from parts import all_parts; all_parts()
from gen import *
from PIL import Image
q=lambda s: random.Random('trio:'+s)
def grow(o,l,hr,to,ex,wide):
    """Allunga i capelli: due ciocche che scendono ai lati del viso fino alla riga `to`."""
    R_=[np.array(c,float) for c in hr]
    for side in (-1,1):
        for y in range(27,to):
            k=(y-27)/(to-27); inn=11.2+1.6*np.sin(k*2.2)-2.2*max(0,k-.7); out=wide-1.5*k+1.6*np.sin(y/4.6+side)
            if y>to-6: out-= (y-to+6)*.7; inn+=(y-to+6)*.35
            for d in np.arange(inn,out,.5):
                x=int(round(ex+side*d))
                if not 0<=x<64: continue
                if l[y,x] in (S,X) and d<12.4 and y<44: continue
                e=(d-inn)/max(1,out-inn); t=.62-.34*abs(e-.45)*2+.16*np.sin(d*2.3+y/7)
                if e<.1 or e>.92: t=.1
                o[y,x]=R_[int(np.clip(t,0,.999)*len(R_))]; l[y,x]=H
    return o,l
def solid(s): return hair_ramp(s,q(s))
def john():
    o,l=make(74,q('j'),hair=solid('castano scuro'),body=60,cloth=ramp('#10131c #1e2430 #2e3646 #424c60 #5c6880'.split()),tie=ramp('#2c0c12 #4e161e #7a2430 #a03c46 #c86a6c'.split()),bg='#b8c4a8',man=True,extra=()); return o,l
def melvin():
    o,l=make(27,q('m'),hair=solid('grigio'),body=71,cloth=ramp('#1a130a #30230f #4c391c #6c5430 #927648'.split()),bg='#8aa0a8',man=True,extra=('occhiali',),frame='#2a2420'); return o,l
def ringo():
    hr=solid('biondo'); o,l=make(85,q('r'),hair=hr,body=11,cloth=ramp('#0a0a10 #15151e #22222e #343442 #4c4c5e'.split()),bg='#a888a0',man=True,extra=('occhiali',),frame='#14141c'); o,l=o.copy(),l.copy(); bg=o[2,2].copy(); z1=(l==H)&(ys>26)&(abs(xs-EY[84][0])>9.5); o[z1]=bg; l[z1]=B
    o,l=grow(o,l,hr,55,EY[84][0],18.5)
    z1=(l!=S)&(l!=X)&(ys>32)&(ys<52)&(abs(xs-EY[84][0])<12.5)&((l==B)|(l==H)); o[z1]=np.array(hr[0]); l[z1]=H   # dietro al collo è ombra
    # la maglietta del gruppo: un cerchio e un fulmine, inventati
    cx=int(round(EY[84][0]))
    for y in range(54,64):
        for x in range(cx-7,cx+8):
            d=np.hypot(x-cx,y-61)
            if l[y,x]==C and 4.6<d<6.4: o[y,x]=(216,214,204)
    for y,x in ((57,1),(58,0),(59,-1),(60,-1),(60,0),(60,1),(61,0),(62,-1),(63,-2)):
        if l[y,cx+x]==C: o[y,cx+x]=(228,190,70)
    return o,l
if __name__=='__main__':
    dst=ROOT+'/client/public/art/crowd'; W=Image.new('RGB',(3*200,200)); looks={}
    LET={'l01':'sGs---a','l02':'sGso--v','l03':'lT-o--a'}
    for n,(i,f) in enumerate((('l01',john),('l02',melvin),('l03',ringo))):
        o,l=f(); cs,ix=np.unique(o.reshape(-1,3),axis=0,return_inverse=True); im=Image.fromarray(ix.reshape(64,64).astype(np.uint8),'P'); im.putpalette(cs.astype(np.uint8).tobytes()); im.save(f'{dst}/{i}.png',optimize=True)
        def tone(k,zs):
            m=l==k; L=lab(o)[...,0][m]; v=o[m]; od=np.argsort(L); return [v[od[min(len(od)-1,int(len(od)*z1))]] for z1 in zs]
        cs3=tone(S,(.55,.2,.85))+tone(H,(.3,.7))+tone(C,(.35,.75)); looks[i]=''.join('%x'%min(15,round(int(c)/17)) for v in cs3 for c in v)+LET[i]
        W.paste(Image.fromarray(o).resize((192,192),0),(n*200+4,4)); print(i,len(cs),'colori',looks[i])
    open(ROOT+'/client/src/faces-trio.ts','w').write('// Scritto da scripts/faces/trio.py: i tre della rivista.\nexport const TRIO_LOOKS: Record<string, string> = {\n'+''.join(f'  {k}: "{v}",\n' for k,v in looks.items())+'};\n')
    if len(sys.argv)>1: W.save(sys.argv[1])
