"""I volti degli abitanti, ricavati dai cento ritratti PixelLab di client/public/art/people.

  python3 scripts/faces/build.py [foglio.png]

Scrive client/public/art/crowd/c001.png… e client/src/faces-data.ts (i colori delle figurine per strada).
Chi ha che volto dipende solo dall'elenco degli abitanti: rilanciandolo escono gli stessi. Va rilanciato
se cambiano gli abitanti di server/crowd-gen.ts. Con un argomento salva anche un foglio con tutti i volti.
Servono Python 3 con numpy, scipy, opencv e Pillow, e Node."""
import collections, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from seg import ROOT, TMP
JS="""const p=await import(process.argv[1]+'/server/people.ts'),c=await import(process.argv[1]+'/server/crowd-gen.ts');
console.log(JSON.stringify({looks:p.PEOPLE.map(x=>x.look),who:c.RESIDENTS.map(r=>({id:r.id,sex:r.sex,age:r.age,folk:r.folk,trade:r.trade.id,city:r.city}))}))"""
_d=__import__('json').loads(subprocess.run(['node','--input-type=module','-e',JS,ROOT],capture_output=True,text=True,check=True).stdout)
__import__('json').dump(_d['looks'],open(TMP+'/looks.json','w'))
from parts import all_parts; all_parts()
from gen import *
from PIL import ImageDraw
R=_d['who']; MAN={i:'woman' not in looks[i-1] for i in range(1,101)}
MAN.update({93:False})
FOLK={'anglo':'NNNMMASE','latino':'MMMMMA','lusitano':'MMMA','franco':'NNMMA','italiano':'MMMN','nordico':'NNNNNM','slavo':'NNNNM','levante':'MMMM','arabo':'MMMM','indiano':'S','estasia':'E','sudest':'EES','africano':'A','steppa':'EN'}
NAT={'A':'nero nero nero nero castano_scuro castano_scuro castano','E':'nero nero nero nero castano_scuro castano_scuro castano','S':'nero nero nero castano_scuro castano_scuro','M':'nero nero nero castano_scuro castano_scuro castano_scuro castano castano rosso biondo','N':'castano castano castano biondo biondo biondo rosso castano_scuro castano_scuro nero'}
WHITE=[24,36,49,62,77,100]; SUIT=[4,5,28,45,60,73,78,68,80]; WORK=[7,17,33,79,96,22,88,12,86,63,91]; EASY=[90,94,66,69,27,30,40,42,48,74,25,44,16,11,13,76,21,9,41,1,63]
WEAR={**dict.fromkeys(['corsia','farmacia'],WHITE),**dict.fromkeys(['consulente','contabile','pm','tribunale','sportello','croupier','docente'],SUIT),**dict.fromkeys(['guardia','agente','custode','metro','taxi','camion','elettricista','porto','cargo'],WORK),**dict.fromkeys(['reti','analista','matricola','dj','senza','corriere','musicista','elettronica','archivista','bar','fotoreporter','giornalista'],EASY)}
used=collections.Counter(); usedpair=collections.Counter(); town=collections.defaultdict(set); trade=collections.Counter(); hairs=collections.defaultdict(list); out=[]
def score(i,r,air,q):
    if MAN[i]!=(r['sex']=='m'): return None
    if i==51: return None
    old=i in OLD; kid=i in KID; g=r['age']; s=used[i]*3.0
    if old and g<44: return None
    if kid and g>42: return None
    if g>=57 and not old: s+=7
    if 44<=g<57 and not old: s+=2.5
    if g<27 and not kid: s+=1.2
    if air not in AIR[i]: 
        if air=='A' and 'M' in AIR[i] and i not in (22,49,60,71,88): s+=5
        elif air=='S' and 'M' in AIR[i]: s+=2.5
        elif air in 'MN' and set(AIR[i])&set('MN'): s+=4
        else: return None
    elif AIR[i][0]!=air: s+=.6
    if i in town[r['city']]: s+=9
    if i in (2,14,19,20,56,43,46): s+=1.5   # troppo riconoscibili: meno copie
    return s+q.random()*1.5
def make_one(r):
    q=random.Random('volto:'+r['id']); g=r['age']; air=q.choice(FOLK[r['folk']])
    c=sorted((s,i) for i in range(1,101) if (s:=score(i,r,air,q)) is not None); i=c[0][1]
    used[i]+=1; town[r['city']].add(i); man=MAN[i]
    # capelli
    k=q.choice(NAT[air].split()).replace('_',' '); wild=r['trade'] in('dj','musicista','estetista','matricola','bar')
    if g>=60: k=q.choice(['grigio','grigio','bianco','bianco','grigio',k])
    elif g>=46 and q.random()<.42: k='grigio'
    elif g<43 and (i not in BEARD) and q.random()<(.3 if wild else .11): k=q.choice(['blu','rosa','verde','viola','ciano','arancio'])
    for _ in range(6):
        if k in hairs[i] and g<46: k=q.choice(NAT[air].split()+['castano','rosso' if air in 'MN' else 'nero']).replace('_',' ')
    hairs[i].append(k); hr=hair_ramp(k,q)
    # vestiti
    near=[j for j in BODY if j!=i and MAN[j]==man and abs(EY[j-1][2]-EY[i-1][2])<=1.3 and -5<=JAW[i]-JAW[j]<=6]
    want=WEAR.get(r['trade']); body=None
    if i not in TURNED and i not in (20,19,15,51,56,2) and near:
        pr=[j for j in near if want and j in want]
        if want and i in want and q.random()<.5: body=None
        elif pr and q.random()<.75: body=min(pr,key=lambda j:(usedpair[(i,j)],trade[j],q.random()))
        elif used[i]>1 or q.random()<.6: body=min(near,key=lambda j:(usedpair[(i,j)],trade[j]*.5+q.random()*3))
    usedpair[(i,body)]+=1; trade[body or i]+=1
    coat=(body or i) in WHITE and r['trade'] in('corsia','farmacia','docente','estetista')
    cl=None if coat else (ramp(q.choice(NAVY)) if r['trade'] in('guardia','agente') and q.random()<.8 else cloth_ramp(q))
    sk=skin_ramp(air,q) if (air not in AIR[i] or q.random()<.55) else None
    ex=set()
    if i not in TURNED:
        if i not in GLASSES:
            if q.random()<(.3 if g>44 or r['trade'] in('docente','archivista','contabile','analista') else .13): ex.add('occhiali')
            elif q.random()<(.2 if r['trade'] in('dj','taxi','musicista') else .03): ex.add('occhiali da sole')
        if man and i not in BEARD and i not in (25,94) and g>21 and q.random()<.34: ex.add('barba corta')
        elif man and i not in BEARD and i not in (25,94) and g>25 and q.random()<.12: ex.add('baffi')
        if air=='N' and g<40 and q.random()<.25: ex.add('lentiggini')
        if q.random()<.1: ex.add('neo')
        if q.random()<.04: ex.add('cicatrice')
        if (i in SHORT) and q.random()<(.07 if man else .4): ex.add('orecchini')
        if g<50 and q.random()<.09: ex.add('led')
    bg=q.choice(BGS)
    args=dict(man=man,eyes=q.choice([(92,58,36),(92,58,36),(110,72,40)] if air in 'ASE' else [(92,58,36),(92,58,36),(110,72,40),(64,112,150),(70,120,84),(100,112,126)]) if i not in GLASSES else None,hair=hr,body=body,cloth=cl,tie=cloth_ramp(q),bg=bg,skin=sk,flip=q.random()<.5,extra=ex,frame=q.choice(['#1a1a24','#1a1a24','#2a1a14','#6a1c28','#1e3a5c','#3a3a4a']),
        warp=q.choice([None,None,'lungo','corto','largo','stretto']) if i not in TURNED|GLASSES and not ex&{'occhiali','occhiali da sole'} else None,
        lips=np.array([hexa(x) for x in q.choice([['#3c0c18','#8c1c34','#e05068'],['#30100c','#8a3a30','#d88070']])],float) if not man and i not in (20,58) and q.random()<.3 else None)
    return i,q,args,hr,(i,body,k,air,sorted(ex))
def draw(job):
    i,q,args,hr,inf=job; o,l=make(i,q,**args)
    def tone(lab_,qs):
        m=l==lab_
        if m.sum()<6: return None
        L=lab(o)[...,0][m]; v=o[m]; od=np.argsort(L); return ['#%02x%02x%02x'%tuple(int(x) for x in v[od[min(len(od)-1,int(len(od)*z1))]]) for z1 in qs]
    look=dict(skin=tone(S,(.55,.2,.85)) or ['#d49a72','#96603a','#fbe0c6'],hair=['#%02x%02x%02x'%tuple(int(x) for x in hr[int(z1*(len(hr)-1))]) for z1 in(.25,.6)],cloth=tone(C,(.35,.75)) or ['#24406e','#3a62a4'])
    if i in (4,16,38,44,53,59,71,79,88,90): look['bald']=1
    return o,look,inf
def traits(r,inf):
    """Sei lettere per la figurina: capelli, vestito, barba, occhiali, in testa, segno particolare; poi l'età."""
    i,body,_,_,ex=inf
    chin=BEARDS.get(i) or ('s' if 'barba corta' in ex else 'm' if 'baffi' in ex else '-')
    eyes='n' if i in SHADES or 'occhiali da sole' in ex else 'o' if i in GLASSES or 'occhiali' in ex else '-'
    top='c' if i in CAP else 'w' if i in WOOL else '-'
    mark='i' if 'led' in ex else 'e' if i in RINGS or 'orecchini' in ex else 't' if i in INK else '-'
    wear=WEARS[(body or i)-1]
    if wear=='L' and not((body or i) in WHITE and r['trade'] in('corsia','farmacia','docente','estetista')): wear='G'   # il camice ritinto diventa una giacca
    return HAIR[i-1]+wear+chin+eyes+top+mark+('v' if r['age']>=62 else 'g' if r['age']<24 else 'a')
if __name__=='__main__':
    dst=ROOT+'/client/public/art/crowd'; os.makedirs(dst,exist_ok=True); meta={}; info=[]
    jobs=[make_one(r) for r in R]   # le scelte in fila, i disegni in parallelo
    with ProcessPoolExecutor(6) as p: faces=list(p.map(draw,jobs,chunksize=8))
    for r,(o,look,inf) in zip(R,faces):
        info.append((r,o,inf)); t=lambda c:''.join('%x'%round(int(c[k:k+2],16)/17) for k in (1,3,5))
        meta[r['id']]=''.join(t(c) for c in look['skin']+look['hair']+look['cloth'])+traits(r,inf)
        cs,ix=np.unique(o.reshape(-1,3),axis=0,return_inverse=True); im=Image.fromarray(ix.reshape(64,64).astype(np.uint8),'P'); im.putpalette(cs.astype(np.uint8).tobytes()); im.save(f'{dst}/{r["id"]}.png',optimize=True)
    with open(ROOT+'/client/src/faces-data.ts','w') as f: f.write('// Scritto da scripts/faces/build.py: non si tocca a mano. Pelle (3), capelli (2), vestito (2), poi le lettere spiegate in scripts/faces/hints.py.\nexport const LOOKS: Record<string, string> = {\n'+'\n'.join(f'  {k}: "{v}",' for k,v in meta.items())+'\n};\n')
    print(len(R),'volti,',sum(os.path.getsize(f'{dst}/{f}') for f in os.listdir(dst))//1024,'kB; lo stesso originale serve al massimo',max(used.values()),'volte')
    if len(sys.argv)>1:
        W=Image.new('RGB',(28*66,14*66),(8,10,20))
        for n,(r,o,inf) in enumerate(info): W.paste(Image.fromarray(o),((n%28)*66+1,(n//28)*66+1))
        W.save(sys.argv[1])
