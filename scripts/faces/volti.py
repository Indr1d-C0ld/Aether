"""Doppia vita: dodici facce, ognuna con otto trucchi (naturale, occhiali, tre parrucche, vent'anni di più, baffi finti, occhiali scuri).
Nascono dai ritratti PixelLab come gli altri abitanti; sotto il trucco i lineamenti restano gli stessi.

  python3 scripts/faces/volti.py [foglio.png]

Scrive client/public/art/crowd/v010…v127.png e client/src/faces-volti.ts. Non cambia nessun altro volto."""
from trio import *
from PIL import Image
from hints import *
# ritratto di partenza, uomo, capelli veri, vestito, sfondo
P_=[(11,True,'castano','#1c2a3c #2c4058 #405a78 #5c7a9a #86a2be','#e8c89a'),(62,False,'castano scuro','#3a1c2a #5c2e42 #82465e #a8667e #cc92a4','#a8c8c0'),
 (48,True,'castano scuro','#2a2014 #443422 #665034 #8a7050 #b09874','#90b8d0'),(40,False,'castano scuro','#1c3430 #2c5048 #427266 #629688 #90bcae','#e0b8a0'),
 (42,True,'castano','#2c1c34 #442c50 #624472 #866494 #ac8eb8','#c8c4a0'),(32,False,'castano scuro','#34201a #56352a #7c5040 #a4735e #c89c86','#a0c4a0'),
 (80,True,'castano scuro','#1a2440 #2a3a62 #40558a #5e76ae #8aa0ce','#d8c0b8'),(21,False,'castano','#2a3018 #444c28 #64703e #88965c #b0bc88','#b8b4d8'),
 (89,True,'castano scuro','#381a18 #5a2a26 #82403a #a86058 #cc8e84','#a8c4d8'),(82,False,'castano','#202834 #344050 #4e5e72 #708298 #9caec0','#dcc48c'),
 (12,True,'castano','#24261e #3a3e30 #565c48 #787e66 #a0a68c','#b0a8b8'),(36,False,'castano','#401e30 #62304a #88486a #ae6c8e #d29ab6','#a4d0c8')]
TR=[('nudo',None,()),('occhiali',None,('tondi',)),('biondo','biondo',()),('corvo','nero',()),('rame','rosso',('lentiggini',)),('grigio','grigio',()),('baffi',None,()),('scuri',None,('occhiali da sole',))]
def mustache(o,l,i):
    """I baffi finti: folti, un po' storti, con le punte all'insù. Si vede che sono finti: è il bello."""
    o=o.copy(); ex=EY[i-1][0]; mo=int(MOUTH[i]); d,m,h=[np.array(hexa(c),float) for c in (('#1a100c','#3a2418','#6a4630') if lab(o)[...,0][l==S].mean()>52 else ('#2c1206','#7a4218','#c88440'))]; cx=int(round(ex)); y=mo-3
    for dx in range(-6,7):
        k=abs(dx)
        for dy in range(-2,3):
            top=0 if k==0 else -1 if k<4 else -2 if k>4 else -1; bot=0 if k==0 else 1 if k<4 else 0 if k<5 else -1
            if not top<=dy<=bot: continue
            if 0<=cx+dx<64 and l[y+dy,cx+dx]!=B: o[y+dy,cx+dx]=h if dy==top and k in(2,3) else d if dy==bot else m
    return o
def older(o,l,i):
    """Vent'anni di più: due segni accanto alla bocca, uno sotto gli occhi, uno sulla fronte."""
    o=o.copy(); ex,ey,ed=EY[i-1]; sk=l==S; dark=np.percentile(o[sk],10,axis=0); mo=int(MOUTH[i])
    def dot(x,y,k):
        x,y=int(round(x)),int(round(y))
        if 0<=x<64 and 0<=y<64 and l[y,x]==S: o[y,x]=(o[y,x]*(1-k)+dark*k).round()
    for s_ in(-1,1):
        for k in range(3): dot(ex+s_*(4.4+k*.6),mo-4+k*1.4,.5)
        for k in range(-1,2): dot(ex+s_*ed+k,ey+4,.38)
        dot(ex+s_*(ed+4),ey,.4); dot(ex+s_*(ed+4.5),ey+2,.4)
    for k in range(-4,5): 
        if k: dot(ex+k,ey-7+(abs(k)>3),.34)
    return o
if __name__=='__main__':
    dst=ROOT+'/client/public/art/crowd'; W=Image.new('RGB',(8*150,12*134),(16,14,26)); looks={}
    for n,(i,man,hr,cl,bg) in enumerate(P_):
        own=solid(hr) if hr!='castano scuro' else hair_ramp(hr,random.Random(f'volti:{i}'))
        for t,(name,wig,extra) in enumerate(TR):
            hair=hair_ramp(wig,random.Random('parrucca:'+wig)) if wig else own
            o,l=make(i,random.Random(f'volti:{i}'),man=man,hair=hair,cloth=ramp(cl.split()),bg=bg,extra=extra,frame='#3a2a20' if name!='scuri' else '#0c0c14')
            if name=='baffi': o=mustache(o,l,i)
            if name=='grigio': o=older(o,l,i)
            k=f'v{n+1:02d}{t}'; cs,ix=np.unique(o.reshape(-1,3),axis=0,return_inverse=True); im=Image.fromarray(ix.reshape(64,64).astype(np.uint8),'P'); im.putpalette(cs.astype(np.uint8).tobytes()); im.save(f'{dst}/{k}.png',optimize=True)
            def tone(z,zs):
                m=l==z; L=lab(o)[...,0][m]; v=o[m]; od=np.argsort(L); return [v[od[min(len(od)-1,int(len(od)*z1))]] for z1 in zs]
            cs3=tone(S,(.55,.2,.85))+tone(H,(.3,.7))+tone(C,(.35,.75)); eyes='n' if name=='scuri' else 'o' if name=='occhiali' else '-'
            looks[k]=''.join('%x'%min(15,round(int(c)/17)) for v in cs3 for c in v)+HAIR[i-1]+WEARS[i-1]+('m' if name=='baffi' else '-')+eyes+'--'+('v' if name=='grigio' else 'a')
            W.paste(Image.fromarray(o.astype(np.uint8)).resize((128,128),0),(t*150+4,n*134+3))
        print(n+1,i,len(cs))
    open(ROOT+'/client/src/faces-volti.ts','w').write('// Scritto da scripts/faces/volti.py: le facce di «Doppia vita», con ogni trucco.\nexport const VOLTI_LOOKS: Record<string, string> = {\n'+''.join(f'  {k}: "{v}",\n' for k,v in looks.items())+'};\n')
    if len(sys.argv)>1: W.save(sys.argv[1])
