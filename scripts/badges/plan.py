"""Che cosa si vede in ogni traguardo: una scena per ciascun nome, dal bronzo al platino.

Una riga per serie: chiave = scena | scena | scena | scena.
Una scena è una lista di oggetti separati da «;», dal fondo al primo piano:
  nome[:argomento] [x y] [*scala] [@gradi] [~]      (~ = specchiato; 0 0 = centro del medaglione)
Con «^» davanti la scena resta dentro la cornice, come vista da una finestra; altrimenti può sporgere.
"""

PLAN = """
# ---------------------------------------------------------------- intrusione
t:proxy = breach | cave; hammer 7 5 *.65 | doors | skelkey 0 0 *1.1 @-45; spark 9 -9
t:firewall = wall; bomb 5 5 *.7 | wall; flames 0 4 | firehat 0 -5 *.95; fire 8 8 *.5 | ice
mg:grid = wall; lens 3 3 *.95 | clip 0 1; glasses 0 -1 *.75 | crt:ANY/#6affa0; check 9 8 *.5 | wall:paper; scissors 5 4 *.75
mg:gridclean = hand -2 2 *.95; quill 9 -7 *.5 | slipper | print; redx 0 0 *1.05 | glove:cyan -4 2 *.9; scalpel 7 -3 *.95
mg:gridmanual = toolbox:blue; redx *1.05 | driver -2 0 ~; hammer 2 0 | floppy:V3; xmark 7 7 *.55 | swiss 0 5 *.95; bolt 0 -9 *.55
t:monbypass = eye:cyan/closed | loop:magenta *1.15; tape 0 0 *.6 | cam; xmark 7 7 *.55 | crt; ghost 0 -2 *.55
t:breaker = crowbar -2 -1; lock 6 7 *.6 | picks 3 -3 *.95; lock:open -7 5 *.65 | burglar | globe; key 1 1 *.95 @-45
t:dict = bub:*** | book:AZ/navy | books -1 0; quill 9 -6 *.6 | bust:navy/brown/skin/none; openbook 0 -6 *.75
a:login = kbd 0 5; check 5 -7 *.7 | bulb | brain; eye:cyan 0 1 *.55 | kbd 0 11 *.8; bub:JOSHUA/navy 0 -4
nodes = coat; key 5 8 *.6 | keyring | pcap 0 -7 *.8; keyring 0 8 *.65 | bust:dred/brown/skin/crown -2 1; key 9 8 *.65 @-60
k:* = keyhole; eye:green 0 -1 *.5 | hardhat 0 -7 *.8; hammer -6 7 *.6 ~; wrench 6 7 *.6 | mouth; chip 0 3 *.45 | globe; bolt 3 0
hops = bounce:cyan | globe -2 2 *.9; plane 5 -8 *.6 | webs | graph:cyan
longroute = road | maze | maze:violet; yarn 6 6 *.65 | ship:sail
t:bdkit = door 0 1; moon 11 -10 *.4 | house -2 -2 *.95; burglar 8 8 *.5 | lock -7 -6 *.6; lock:open 7 -6 *.6; lock 0 7 *.7 | house 0 -2 *.95; key 5 8 *.7
gw = fist 0 -5 *.8; kbd 0 9 *.8 | server -4 0; burglar 7 6 *.6 | server -7 0 *.85; wolf 4 3 *.8 | swords 0 3 *.95; crown 0 -9 *.6
night = owl -2 2 *.95; moon 10 -9 *.45 | clock -2 2 *.9; moon:ice 9 -8 *.6 | moon:white 4 -4 *.9; bat 0 2 *.95 | house:slate -2 2 *.95; moon 10 -10 *.45
close = stopw -3 1; bang:yellow 9 5 *.65 | drop:red -4 0 *.95; snow 7 5 *.6 | brain:steel | razor; drop:red 8 9 *.4
ghost = dash | shadow | ghost | city:dark 0 1; ghost 0 -4 *.65
a:clientLogin = bust:violet/brown/skin/tie; star 10 -9 *.5 | house:sand -2 -1 *.95; coffee 8 8 *.55 | briefc 0 -1; key 5 5 *.7 | eye:violet/closed 0 -3 *.95; heart 0 8 *.6
den:vault = house:slate 0 -1 *.95; mouse 5 9 *.6 | paw | safe -2 0; glove:violet 6 5 *.7 | gem 0 6 *.85; cat 0 -7 *.6
den:soft = foot -6 3 *.8; foot 6 -3 *.8 ~ | cat | curtain; mask:white 0 2 *.6 | hang
z:loop = vhs 0 -1; loop:cyan 7 7 *.55 | corridor | mega | poker:11/dred
staff = bust:blue/brown/skin/cap; toolbox 8 10 *.5 | moai; shades 0 -5 *.75 | hardhat 0 -8 *.8; shake 0 6 *.85 | mount:navy 0 4; eagle 0 -2 *.95
bio = mic; check 8 6 *.6 | passport | face:skin2 -9 -5 *.6; face:ice 9 -5 *.6; face:skin/smile 0 4 *.8 | face:white/blank
biosample = coat:navy; lens 5 6 *.65 | tape 0 4 *.9; mic 6 -6 *.6 | cabinet -2 0; print 7 6 *.55 | bank; print:magenta 0 4 *.5
mg:scope = medal:1/copper | ear; note 9 -7 *.5 | fork | wave
z:modelli = print:cyan -5 -4 *.75; print:magenta 6 5 *.75 | house:sand -5 -5 *.65; keyring 5 4 *.8 | house:white 0 2 *.95; crown 0 -11 *.5 | face:skin; keyhole 0 0 *.5
z:badge = badge | turnst; heart:green 8 -9 *.4 | badge -3 0; rosette 7 7 *.5 | badge:red -9 2 *.6; badge:cyan 0 -2 *.7; badge:gold 9 2 *.6
z:pivot = door:open | mirror | cave; flash 1 8 *.65 @-25 | door:open -7 0 *.8; door:open 7 0 *.8 ~
daylight = sun 0 -4 *.95; burglar 0 7 *.6 | moai:sand | eyes -5 -8 *.55; eyes 8 -8 *.5; burglar 1 6 *.65 | car:yellow -3 -9 *.55; car:cyan 4 -1 *.6; car:red -3 8 *.65
office = person:blue/wave | bust:green/orange -2 0; badge 9 9 *.5 | punch | frame:gold/star
bm:fresh = bread; flames 0 8 *.6 | podium 0 -2 *1.1 | cal:0/green; bolt 7 6 *.55 | server -3 2; zzz 8 -7
bm:burned = server -2 0; bandaid 4 3 *.65 | sheet; print:navy 0 2 *.65 | alarm | cal:2/blue; bandaid 5 6 *.6
sur:seen = openbox 0 4; bang 0 -6 *.7 | thermo:cold | tornado | sax
sur:rival = corridor; eyes 0 0 *.45 | bed:red 0 -8 *.75; bed:blue 0 7 *.75 | crt:>_/#ff6a7a -8 -5 *.6; crt:>_/#7ef9ff 8 -5 *.6; bolt 0 6 *.65 | sword 0 2; bolt:cyan 8 -8 *.6
cit:bribe = bust:blue/brown; tag:$ 7 9 *.6 | briefc 0 5 *.9; bills 0 -8 *.6 | book:$/brown -1 0; pen 7 5 *.7 | hand:skin/palm 0 9; crowdp:blue/red/green 0 -4 *.75
cit:source = shadow -2 1; bub:... 9 -10 *.45 | openbox 0 5; cactus 0 -7 *.55 | bub -8 -7 *.5; bub:/cyan 8 -5 *.5 ~; bub:/yellow 0 7 *.55 | mole -2 0 *.95; briefc 9 9 *.45
op:mole = mole | mole 0 -7 *.6; mole -8 6 *.6; mole 8 6 *.6 | pawn:white -9 1 *.75; pawn:white 9 1 *.75; pawn:red 0 3 *.85 | wall; ear 0 0 *.75
bbs:deface = ^face:skin 0 -7 *.85; wall 0 14 *1.3; hand -8 1 *.3; hand 8 1 *.3 ~ | spray:magenta -4 2 *.95; heart:magenta 9 -4 *.5 | frame; quill 6 4 *.75 | neon:BBS/red 0 -3; spray:lime 6 9 *.5
pl:lever = button; ask 9 -9 *.5 | knobs | mixer 0 -3 *.95; hand:skin 3 9 *.55 | globe 0 -5 *.8; lever 0 9 *.7
pl:day = sun -3 -3 *.9; cloud 6 6 *.65 | stopw:green | glassh | cal; hand:skin/point -3 9 *.6
sh:kinds = door -2 1 *.9; bell 9 -10 *.5 | bread -8 -6 *.6; coffee 8 -6 *.6; flower -7 8 *.55; cam 8 8 *.5 | stall | shop 0 2; crown 0 -12 *.6
sh:deal = shoe 0 2 *.95; coin 9 -9 *.45 | cart 0 3 *.95; bread -1 -7 *.55; flower 8 -9 *.45 | clip -2 0 *.95; coffee 8 7 *.5 | shop 0 -5 *.7; crowdp:violet/orange/cyan 0 8 *.6
gift:hit = gift:red -1 1 *.95; check 9 8 *.6 | gift:blue 0 4 *.8; eye 0 -10 *.65 | hand:skin/palm 0 7 *.85; gift:green 0 -6 *.6 | openbox 0 6 *.95; gift:cyan -7 -6 *.5; gift:orange 7 -7 *.5; gift:violet 0 -11 *.4
bld:favor = tumbler:white -5 2 *.7; bell 8 -5 *.55 | door -3 1 *.9; potplant 9 7 *.5 | keyring 2 -3 *.8; potplant -6 6 *.6 | flats 0 2 *.92; crown 0 -13 *.55
bld:wall = wall:paper; tumbler 0 1 *.65 @90 | ear -3 0 *.95; note 9 -8 *.5 | tumbler -1 1 *.95; ear 9 7 *.45 | flats -2 0 *.9; ear 8 6 *.6
bld:own = frame -2 -2 *.85; hammer 7 7 *.6 | openbox 0 5; potplant 0 -8 *.6 | sofa 0 4 *.95; heart 0 -10 *.5 | sofa:violet 0 6 *.85; frame:gold/star 0 -8 *.55; crown 9 -12 *.35
bld:vote = hand:skin/palm 0 1 *.95; check 9 -9 *.45 | urn 0 1 *.95 | clip -3 0 *.95; gavel 7 7 *.6 | flats -3 0 *.88; urn 8 8 *.5
bld:rest = bed 0 5 *.95; zzz 3 -8 *.7 | clock -4 2 *.8; moon 9 -9 *.5 | sheep 0 4 *.9; zzz 5 -10 *.6 | bed:violet 0 7 *.85; anvil 0 -6 *.6; zzz 11 -11 *.45
bld:seen = door 0 1 *.95; eye 0 -2 *.45 | binoc 0 4 *.9; moon 9 -11 *.4 | flats:sand -8 2 *.6; flats:ice 8 2 *.6 | globe 0 5 *.85; flats 0 -7 *.55
tr:trip = loco 0 2 *.95 | cal:5/blue -4 -2 *.8; train 7 6 *.6 | suitc 0 3 *.95; ticket 8 -9 *.55 @20 | globe 0 -1 *.95; loco 0 10 *.55
tr:km = signp | railm | globe:net; pplane 7 -9 *.6 | moon:white 5 -5 *.85; railm -5 8 *.5
tr:city = passport; stamp 8 8 *.55 | mask:white -5 -3 *.7; passport 6 5 *.6 | keyring -5 -3 *.7; suitc:violet 5 5 *.65 | globe; pin 0 -6 *.6; pin -8 3 *.45; pin 8 4 *.45
tr:line = lever -7 2 *.75; train 6 -3 *.7 | flapb | capt:red 0 -2 *.95; whistle 7 10 *.5 | map:color; train -7 6 *.5; ship 7 -6 *.5
tr:style = train -7 -4 *.65; ship 6 6 *.6 | loco -4 -7 *.6; ship:sail 3 6 *.75 | ticket -6 -5 *.65 @-18; ticket:cyan 5 1 *.65 @12; ticket:gold -3 8 *.65 @-6 | globe 0 2 *.7; pplane 0 -11 *.5; train -11 6 *.42; ship 11 6 *.42
tr:sight = winv:alpi | winv:mare; nose 0 6 *.5 | winv:notte; face:skin/smile 6 7 *.55 | book:3/navy; winv:deserto 0 1 *.6
tr:talk = seat -6 3 *.8; bub 7 -7 *.6 | coffee -7 6 *.6; coffee 7 6 *.6 ~; bubs 0 -7 *.65 | bust:green/dark/skin/hat -8 2 *.65; lock 9 6 *.5; bub:/pink 5 -8 *.55 | openbook 0 6 *.8; train 0 -7 *.6
tr:scene = bang:yellow 8 -7 *.6; suitc:green -3 3 *.85 | scroll; quill 8 -7 *.55 | eyes 0 -8 *.65; porth 0 6 *.7 | book:1/dred -2 -4 *.8; loco 3 8 *.6
tr:free = door 0 1 *.95; noentry 0 -2 *.45 | swap 0 -8 *.6; seat -8 6 *.6; seat 8 6 *.6 ~ | seat 0 5 *.85; ghost 0 -4 *.65 | bindle; crown -8 -10 *.5
tr:check = passport:green; check 8 8 *.55 | cam 0 4 *.85; shades 0 -9 *.6 | suitc:blue 0 4 *.9; halo 0 -11 *.75 | globe -3 3 *.85; passport 8 -6 *.55; check 9 8 *.45
tr:job = headj | headj:magenta -3 1 *.9; chip 9 -8 *.5 | brain 0 -3 *.9; balloon 9 -9 *.4; chip 0 9 *.55 | bell 0 5 *.9; tray 0 -9 *.6
tr:hot = headj:#ff5a4a -2 1 *.9; noentry 9 -8 *.5 | brain 0 5 *.8; flames 0 -6 *.7 | headj -1 3 *.8; target 7 -7 *.6 | poster 0 0 *.95; headj:#ff5a4a 0 1 *.5
tr:clean = headj:#6affa0 -2 1 *.9; check 9 8 *.5 | brain:steel 0 0 *.95; lock 7 8 *.5 | photo -8 4 *.5 @-14; photo 8 4 *.5 @14; key 0 -4 *.75 | gem 0 5 *.7; headj:#6affa0 0 -6 *.6
arc:play = coin | joy | coins 0 4 *.85; joy 0 -8 *.55 | arcade 0 -1; house 9 9 *.45
arc:beat = podium 0 4 *.9; xmark 0 -9 *.55 | podium 4 4 *.8; bust:red/brown -9 -4 *.5 @-65 | arcade -4 0 *.85; eraser 8 7 *.6 | arcade 0 2 *.9; star -9 -11 *.4; star 0 -13 *.5; star 9 -11 *.4
arc:medals = medal:3/copper | medal:3/copper -9 -3 *.6; medal:2/silver 0 5 *.65; medal:1/gold 9 -3 *.6 | bust:blue/orange 0 -2 *.9; medal:1/gold 0 9 *.5 | medal:6/gold 0 1; sparks
arc:top = podium 0 2 *.95; joy 0 -9 *.5 | arcade -8 2 *.6; arcade 8 2 *.6; arcade 0 4 *.7; crown 0 -12 *.55 | crown 0 -8 *.75; joy 0 5 *.75 | arcade 0 2 *.85; laurel; crown 0 -12 *.5

# ---------------------------------------------------------------- dati
t:copy = doc -5 -3 *.85; doc 5 3 *.85 | folders | cart 0 4; docs 1 -8 *.6 | column -11 0 *.8; column 11 0 *.8; scroll 0 1 *.8
t:decrypt = lock:open; bits | rotor | palace; rotor 0 5 *.55 | crowdp:blue/violet/green 0 -7 *.6; key 0 7 *.95
mg:rotor = dial | safe 3 0 *.95; ear -8 3 *.7 | house:bone 0 -3 *.85; cipher 5 7 *.55 | bust:olive/dwood/skin/tie -3 0; rotor 9 9 *.5
mg:rotorclean = medal:2/silver | target | key -2 -6 *.85; key 3 6 *.85 | robot; gear:gold 9 9 *.5
mg:rotormanual = sheet; pencil 4 3 *.85 | sheet:; lens 4 4 *.8 | door:green; coin:40 0 -6 *.45 | chip; redx *1.05
t:delete = blackb; eraser 6 5 *.65 | sheet; sparks | bin 0 5 *.9; fire 0 -7 *.65 | crt; skull 0 -2 *.5
logs = eraser | broom -2 1; flower 9 -7 *.55 | glove:white -4 1; print 8 7 *.55 | road; cactus 11 4 *.5; cactus -11 6 *.45
forged = bill 0 5 *.95; pen 5 -6 *.75 | mask:paper | sign:fork | bust:slate/brown/skin/halo 0 -1; cuffs 0 11 *.55
a:alter = sheet; comma 0 -3 *.8 | openbook 0 -3; hand:skin/palm 0 9 *.7 | scroll; quill 6 -4 *.8 | tv; eye:violet -2 1 *.5
a:searchRecords = rolodex | cabinet -2 0; lens 6 4 *.75 | shadow 0 -2; folder:x 5 9 *.6 | globe:net; eye:cyan 0 0 *.6
t:upload = truck | horse -2 0; letter 7 9 *.55 | brain 0 -2; plug 6 9 *.55 | bust:white/dark/skin/shades -3 0; socket 10 -6 *.45
a:recoverFile = floppy -2 -1 *.95; arrow 8 7 *.55 | lifeb; doc 0 0 *.55 | openbox 0 5; doc 0 -7 *.65 | tomb; hand:green 0 9 *.6
z:posta = mail 5 5 *.8; nose -5 -6 *.85 | letter 0 5 *.9; glasses 0 -7 *.75 | door:red; letter 6 8 *.6 | doc; scissors 4 3 *.85
z:dossier = laundry | folder; bill 4 5 *.65 | cabinet -2 0; poison 7 6 *.6 | mouth
z:mastro = openbook 0 5; scales 0 -6 *.65 | shadow; glasses 0 -3 *.65 | book:/dred -2 0; key 4 4 *.8 | book:$/green; check 7 7 *.6
pl:odd = puzzle:cyan -2 1; ask 9 -7 *.55 | eye:green 0 -2; plus:red 9 9 *.5 | abacus | doc; xmark 0 2 *.55
pl:read = doc | books 0 -5 *.8; mouse 2 8 *.7 | docs | owl 0 -4 *.9; openbook 0 9 *.7

# ---------------------------------------------------------------- denaro
earned = pig 0 3 *.95; coin:$ 0 -10 *.45 | mail 0 3; bill 0 -8 *.65 | tophat 0 -6 *.8; bills 0 9 *.65 | hand:gold; sparks
a:transfer = swap; coin:$ 0 0 *.5 | hand:skin/palm 0 6; coins 1 -4 *.7 | bank; shadow 7 6 *.6 | loco 0 2 *.95; sack 9 -9 *.5
stolen = cents | sack | safe | mount 0 2; shield:red/+ 0 5 *.65
a:siphon = seltz | pump | wave 0 3; pipe 0 -8 *.7 | cactus 0 1; sun 10 -10 *.5
sys:cash = cashbox | register | register -5 -5 *.7; register 6 6 *.7 | shop 0 -1; tag:%/red 5 9 *.65
spent = purse | card | cart 0 3; gift:violet -2 -8 *.45; gem 7 -8 *.45 | scroll; pie 6 6 *.6
wormcr = cents 0 4 *.9; worm 0 -8 *.6 | tree:dgreen; coin:$ -6 -6 *.4; coin:$ 6 -5 *.4; coin:$ 0 1 *.4 | milk; coin:$ 7 8 *.45 | person:blue/fly 0 -3; cents 5 10 *.5
z:fattura = receipt | box 0 6 *.85; ghost 0 -7 *.65 | palette | openbook -4 -6 *.75; openbook 4 6 *.8
cit:blackmail = eyes | ransom | hood -2 -1; letter 8 9 *.55 | soap 0 0; xmark 8 8 *.55
stock:trade = bell | chart | wolf 0 -2; tie 0 12 *.5 | bust:white/dwood/skin/tie -3 0; cell 10 -3 *.65
stock:profit = plus; coin:$ 8 8 *.5 | pie; arrow 8 -6 *.55 | seat:violet; bills 0 5 *.55 | bars 0 6 *.95; hand:skin/palm 0 -6 *.75
stock:insider = chart 1 0; ear -8 4 *.55 | crystal:cyan; arrow 1 -2 *.5 | hand:glass 0 -2; coins 0 9 *.6 | chart 0 2; crown 0 -11 *.6
front:cr = register -1 1; receipt 9 -7 *.55 | shop | bust:slate/orange/skin2/tie -2 0; briefc 8 10 *.5 | shop:blue 0 -1 *.95; pcap 6 9 *.55
leak:blackmail = mail | mouth:zip | lips; tag:$ 9 8 *.55 | wardr
mw:cr = purse:x -2 -1; cents 7 8 *.55 | tapw:#ffd860 0 -3 *.95; coins 6 10 *.5 | graph:green; coin:$ 0 0 *.45 | bust:dark/dwood/skin/hat 0 -1; bills 0 11 *.6
intel:cr = bub:$ | bulb -2 0; tag:$ 7 7 *.6 | books; bolt 8 -7 *.6 | chip:t:$

# ---------------------------------------------------------------- contratti
a:deliver = doc; pen 5 4 *.75 | briefc | bust:olive/white/skin/beard; medal:V 7 10 *.45 | board; star 0 0 *.75
m:* = octo | swiss | sun -7 -7 *.55; snow 7 -7 *.6; flower -7 7 *.6; leaf:orange 7 7 *.6 | hardhat -7 -7 *.6; cook 7 -7 *.6; pcap -7 7 *.6; fedora 7 7 *.6
m:chain = curtain | typew | chair | colos
m:spree = bolt -9 0 *.75; bolt 0 0 *.9; bolt 9 0 *.75 | rise3 | speed; loco 2 0 *.95 | crt:1507/#ff6a7a
m:stunt = curtain; bang 0 1 *.75 | mirror; bust:red/brown 0 -1 *.55 | fire -11 3 *.75; moto 3 1 *.95 | tight
sc:* = popc | vhs 0 -8 *.8; vhs:cyan 1 0 *.8; vhs:green -1 8 *.8 | film; reel 0 0 *.65 | clap 0 -3 *.9; film 0 10 *.75
elite = vault; tnt 7 7 *.6 | mount 0 2; flag 7 -9 *.45 | rosette | wings 0 -5; pig 0 3 *.9
ghostpay = steps; redx *1.05 | hand 0 -2 *.9; soap 4 8 *.65 | ghost -2 0; coin:$ 8 6 *.55 | medal:10
bounty = poster | sword; sack 7 7 *.65 | aim; crt 0 0 *.45 | hood:dred 0 -1; flames 0 6 *.9
job:post = clip; coin:$ 7 8 *.5 | factory | seat:dred; cat 0 1 *.6 | doc 0 3 *.95; crown 0 -10 *.6
cr:client = shake 0 4; doc 0 -8 *.6 | mouth -5 -6 *.65; mouth 5 6 *.65 | loop:violet *1.1; bub 0 0 *.5 | anvil 0 5 *.95; hammer 2 -7 *.75

# ---------------------------------------------------------------- esplorazione
dawn = rise 0 -6 *.9; coffee 0 7 *.75 | rooster | moon:white 4 -5 *.95; wolf 0 3 *.9 | bed; zzz 5 -9
lunch = plate | kbd 0 8; sandw 0 -5 *.85 | tray | donut
weekend = palm | lap 0 3; clock 7 -7 *.55 | suitc 0 3 *.95; umb 6 -8 *.6 | cal; bomb 6 6 *.65
followsun = person:slate/run -2 2 *.95; moon 10 -10 *.45 | plane 0 -2; clock 7 8 *.55 | loop:violet *1.2; moon 0 0 *.6 | globe:dark
nr:* = moon; star 7 1 *.5 | clock -7 -6 *.55; clock:gold 7 -6 *.55; clock:copper 0 7 *.6 | globe:night; eyes 0 0 *.65 | mount:navy 0 4; moon:white 2 -9 *.55
a:wardial = joy | phone | bust:pink/orange/skin/phones | wopr
mg:tone = whistle | crt:2600/#7ef9ff | pcap 0 -7 *.8; whistle:blue 0 7 *.75 | bust:violet/brown/skin/none; phone 0 -5 *.65
seen = pin | map; pencil 6 4 *.75 | pithh 0 -6 *.8; binoc 0 8 *.65 | map:color 0 3; castle -4 -4 *.5; tree 8 -4 *.45
hidden = map; ask 7 -7 *.65 | folder; lock 3 5 *.6 | pithh 0 -7 *.8; bones 0 8 *.75 | clover
rumor = ear 4 1 *.95; bub:/cyan -9 -8 *.45 ~ | rabbit | lips | crystal
a:registry = openbook:x; pin:orange 0 -5 *.6 | book:/blue -2 0; phone 5 6 *.6 | bust:leather/dark/skin2/hat -2 1; bub 10 -10 *.45 | frame:gold/ask
r:* = car 0 4; tree -9 -7 *.55; tree 8 -8 *.45 | plane | suitc; globe 6 6 *.55 | globe; rosette 9 9 *.5
a:connect = modem | modem 0 6 *.85; heart 0 -8 *.55 | mast | globe:net; person:magenta 0 0 *.75
intel:bought = box:? | card:gold | paper -1 0; loop 8 8 *.55 | brain 0 -2; coin:$ 7 8 *.5
z:lead = sheet 0 2 *.95; pin 2 -7 *.6 | cal; pencil 6 5 *.75 | book:*/dark | links
z:rubrica = openbook 0 -3; phone 4 8 *.6 | bust:cyan/dwood/skin2/phones | graph:magenta; phone 0 0 *.55 | cell
op:yield = bird:slate 0 -2; letter 3 10 *.45 | tapw:#6affa0 0 -2; bits | folder; globe:net 3 4 *.55 | tv -8 -6 *.6; tv:bars 8 -6 *.6; tv:snow 0 7 *.65
bbs:tris = ttt | king -7 0 *.85; king:dark 7 0 *.85 | cup; redx *1.05 | ttt:cyan; ask 0 0 *.95
bbs:gtw = crt:?/#7ef9ff | crt:1/#ff6a7a 0 4 *.95; siren 0 -10 *.6 | globe 0 3 *.95; nuke 0 -4 *.65 | king 0 5 @80
cr:cities = bpack | postcard:city -4 -6 *.75; postcard 4 6 *.8 | globe; heart -6 -5 *.35; heart 6 -6 *.3; heart 4 6 *.35; heart -5 6 *.3 | passport -1 0; stamp 7 7 *.6
pl:dept = curtain; gear 0 3 *.6 | door:steel | map; pin 2 -5 *.75 | toolbox 0 6 *.85; cook 0 -8 *.7
pl:find = needle | yarn:magenta -6 5 *.7; hand:skin/point 4 -6 *.75 ~ | yarn | board:thread; lens 7 7 *.55

# ---------------------------------------------------------------- sistemi
a:sys = crt:>_/#6affa0 | headset 0 -5 *.85; kbd 0 9 *.8 | server 0 2 *.95; crown 0 -11 *.55 | globe 0 3 *.95; crown 0 -10 *.65
sys:blackout = switch:off | bulb:off | city:dark | globe:night
sys:shutdown = plug | gear:iron -4 -4 *.9; bomb 6 6 *.7 | balls | tv:bars
sys:publish = paper | bub -3 -3 *.9; pen 7 6 *.75 | paper -3 -2 *.95; shadow 7 7 *.6 | paper 0 3 *.95; crown 0 -10 *.65
sys:tap = ear | bug:iron | dish | sat 0 -7 *.85; dish 0 8 *.65
sys:reroute = uturn | rail | tlight -4 0 *.95; swap 6 5 *.6 | ghost 0 -6 *.7; phone 0 8 *.7
sys:warrant = bub -2 -3 *.95; siren 6 8 *.6 | scroll; pbadge 6 6 *.6 | gavel | pcap 0 3; crown 0 -11 *.55
t:worm = worm | cage:pink | graph:pink; worm 0 0 *.5 | vitru; virus 9 9 *.45
a:overload = thermo | speed; fan 2 0 *.95 | rad | reactor
mw:build = crt:HI/#6affa0 | pencil 4 0 *.95; virus -5 6 *.6 | cage:bird | hood:violet -2 0; virus 9 9 *.5
mw:plant = bed 0 4; virus 6 -8 *.55 | spray:lime -3 2 *.95; virus 9 -8 *.45 | fire:green; virus:magenta 0 5 *.5 | globe; virus:red -5 -4 *.5; virus:red 6 5 *.45
mw:spread = speed; virus 2 0 *.95 | virus -7 -6 *.65; virus:magenta 6 6 *.7 | chart; virus:orange -4 -5 *.55 | tree -9 -3 *.75; tree 9 -3 *.75; virus:orange 0 6 *.65
mw:victim = trojan | gift:green; skull 0 5 *.5 | horse:slate -7 -3 *.7; horse 4 2 *.85 | mail 0 2; bomb 3 -6 *.55
mw:seed = floppy; skull 0 6 *.4 | cd -1 0; ask 7 6 *.6 | nuke | thumb:down
mw:repack = floppy:V2/dred | virus:orange; tag:B/yellow 7 9 *.55 | dna | mask:red -7 -6 *.6; mask:cyan/sad 7 -6 *.6; mask:gold 0 7 *.65
scar:dark = candle | city:dark 0 2; moon 9 -12 *.4 | spot 1 -1; star 3 10 *.45 | lever
scar:move = door:blue -2 -1; shoe:brown 5 9 *.6 | box -4 -9 *.45; truck 0 3 | house 0 -2 *.95; tag:$/yellow 6 9 *.65 | house:slate; bolt 1 0 *.95
dom:cascade = domino | falling | bfly | hcards

# ---------------------------------------------------------------- giustizia
arrests = kbd 0 3; lock 0 1 *.75 | cuffs | cellb:orange | cellb:cyan; star 0 9 *.6
traced = spot; burglar 4 5 *.65 | loop:red *1.15; cuffs 0 0 *.55 | magnet 0 -5 *.85; crt 0 9 *.6 | person:orange/hands 0 1 *.9; aim 0 -1 *1.05
a:payBail = cellb; sack 6 7 *.65 | briefc 0 5 *.95; scales 0 -8 *.65 | palace 0 -1; ticket 4 9 *.65 | revolv
a:clearCharges = sheet; check 0 1 *.65 | sponge | frame:silver/blank | folder; redx *1.05
a:useItem = hand:skin/palm 0 9; ace 0 -4 *.75 | tophat 0 5 *.85; rabbit 0 -8 *.65 | crate 0 5 *.9; missile 0 -6 *.8 | cal:0/red
heatmax = spot -4 -1; spot 4 -1 ~; person:red/hands 0 5 *.7 | bust:olive/dark/skin/beard 0 1; aim 0 -2 *.85 | paper; bust:dark/dwood/skin/hat 3 4 *.55 | poster:$; siren 7 9 *.5
stock:seized = chart; eye 0 3 *.65 | bills 0 2; ask 7 -7 *.65 | cam -5 -7 *.7; bust:green/brown 7 6 *.65 | folder; chart 2 4 *.55
intel:snitch = bub:... | ear -2 0; pbadge 8 7 *.55 | mouth 0 -3 *.95; mic 6 6 *.75 | mask:white/sad 0 -1; cuffs 0 11 *.6
law:scandal = pipe 0 -3; doc 1 9 *.5 | docs 3 -3 *.9; mega -5 6 *.65 ~ | paper; pbadge 5 5 *.65 | pbadge; eye:red 0 -1 *.55
sur:canary = wire; spark 0 -8 | bird; bandaid 9 -3 *.4 @90 | cage:yellow | phone 0 -1; scissors 7 7 *.6
nem:won = cloud:grey -8 7 *.55; person:green/run 3 0 *.95 | ghost:ice -2 0; lens 8 7 *.55 | cabinet -1 0; lock 6 6 *.6 | cuffs; redx *1.05

# ---------------------------------------------------------------- difesa
den:caught = dog; bang:red 11 -8 *.5 | house -3 -1 *.95; clip 8 7 *.6 | haunt | castle:legs
m:audit = fedora 0 -8 *.8; clip 0 7 *.75 | receipt; glasses 0 0 *.8 | pbadge | scales 0 -2 *.95; coins 0 10 *.55
attrib = dog -2 -1; print 8 8 *.55 | fedora 0 -7 *.85; lens 3 7 *.7 | face:skin/scan | sherl 0 -5; lens 5 8 *.65
countertraces = wall:steel | netf; bug 5 -5 *.45 | mtrap | portc
t:forensics = lens | micros | print; lens 5 5 *.75 | doc 0 -8 *.65; bin 0 5 *.85
t:patch = bandaid | bust:orange/brown/skin/cap -2 0; wrench 9 8 *.6 | castle | shield:green/+
t:honey = honey | hive | pithh 0 -6 *.9; bee 0 8 *.65 | bee 0 3; crown 9 -7 *.5
honeytrip = honey 0 5 *.9; hand 0 -8 *.65 @180 | beart | comb | flower -3 2; bee 7 -7 *.6
a:reverseTransfer = uturn 0 2 *.95; coin:$ 7 -9 *.4 | card:blue -1 -2; shield:green/v 6 7 *.6 | receipt -1 0; pencil 6 5 *.75 | bank; cup 0 5 *.55
a:preside = binoc | bust:navy/brown/skin/cap -2 0; flash 9 9 *.5 | shield; sword 0 1 *.95 | pyramid:eye
a:deploySensor = chip:x -2 1; mic 6 -5 *.65 | radar | globe 0 1 *.85; headset 0 0 *1.1 | beam; tower2
a:counter = shield:red -3 1 *.9; bolt 8 -5 *.75 | letter; uturn 7 6 *.6 | cat 0 -7 *.7; mouse 0 8 *.7 | speed:#7ef9ff; person:blue/run 2 0
a:restart = power | aid | heart; bolt 0 1 *.8 | phoenix
dewormed = spray:green -4 2 *.95; bug:x 9 5 *.45 | gasm | syringe -2 1; virus 7 7 *.55 | sheep 0 -1; shield:green/+ 7 7 *.55
a:hireAnalyst = coffee -2 2; moon 9 -9 *.5 | crowdp:navy/cyan/blue | crt:/#6affa0 -8 -6 *.6; crt:/#7ef9ff 8 -6 *.6; crt:/#ff5ad8 0 7 *.65 | crt; eyes 0 -2 *.6
z:nastri = reel -7 -3 *.7; reel 7 -3 *.7; film 0 9 *.6 | tv 0 -5 *.85; vhs 0 10 *.7 | cam | tape 0 -3; inf 0 9 *.65
z:riregistra = photo | person:red -9 1 *.75; person:blue 0 1 *.75; person:green 9 1 *.75 | clip; bust:violet/orange 0 3 *.5 | bust:slate/brown; mask 3 -3 *.55
z:revoca = turnst -1 0; noentry 7 7 *.55 | bust:dred/white/skin2/cap | bust:dark/bald/skin2/shades | noentry
disinfect = power:cyan; sparks | soap | gasm:white | lap; shield:cyan/v 0 -3 *.55
av:clean = cage:green | graph:green; broom 5 3 *.85 | bed 0 4; aid 0 -8 *.6 | tent:dgreen; plus:red 0 -2 *.55
av:sig = sheet:x; quill 4 1 *.9 | petri; lens 6 5 *.7 | tubes | bust:white/white/skin/beard -2 0; aid 9 10 *.45
cit:warn = bub:!/yellow; heart 8 8 *.5 | wings 0 1 *1.1; bust:white/gold/skin/halo 0 2 *.85 | bust:dark/dwood/skin/shades -7 0 *.7; bust:dark/bald/skin2/shades 7 2 *.7 | campf
intel:disclose = warn | bust:blue/brown -1 0; rosette 7 10 *.45 | bug -1 -1 *.95; lens 5 5 *.75 | bug:green 0 -2 *.95; coins 4 9 *.6
op:cover = glasses:ink 0 -4; stache 0 6 *.9 | badge:white/? | bust:dark/dwood/skin/hat -8 0 *.65; bust:dark/dark/skin2/hat 8 0 *.65; bust:navy/orange/skin/hat 0 3 *.75 | bust:leather/dwood/skin/shades -2 0; pbadge 8 10 *.45
bbs:report = doc -1 0; bang:red 7 5 *.65 | phone 0 3 *.95; siren 5 -9 *.55 | mega:blue; pbadge 8 8 *.5 | house 0 -2 *.95; broom 7 6 *.7

# ---------------------------------------------------------------- mercato
loot = chest | map; coins 5 6 *.65 | viking | chest:open
rare = gem | ringj | cased | shelf
legend = netf; bfly 5 -5 *.6 | grail | laurel; star 0 -1 *.65 | cup 0 2 *.9; star:cyan -10 -9 *.4; star:magenta 10 -9 *.4; star:lime 0 -13 *.35
gadget = cell -2 0; gear 7 7 *.55 | belt | pen; spark 9 -10; bolt 9 -5 *.5 | copter
warez = cd -6 -4 *.75; cd 5 5 *.8 | jolly | shelf:disks | cd; tag:0 5 7 *.6
infected = hand:skin/point; bang 6 -9 *.55 | pills | gpig | colander
bm:raid = stopw:gold -2 0 *.95; coin:$ 8 8 *.55 | crate; gem 0 1 *.65 | suitc:ink; gem:x 0 3 *.55 | crate:$
leak:rival = factory; eye:red 0 6 *.5 | ace:spade -5 -2 *.8; ace 5 2 *.8 | bust:orange/dark/skin/tie -2 0; suitc 9 9 *.5 | rosef -4 0 *.95; letter 5 7 *.6
intel:sold = bub:?/cyan; coin:$ 8 8 *.5 | coat | paper -1 0; globe 7 7 *.55 | bust:violet/dark/skin/tie -2 0; globe:net 9 9 *.5
bbs:up = floppy 0 6 *.8; arrow 0 -7 *.7 | pie:x; plus 7 7 *.6 | moto 0 2; box -8 -7 *.45 | hand:skin -7 3 *.8 @-16; hand:skin2 7 3 *.8 @16 ~; clapl
bbs:down = leech 0 4; tophat 6 -8 *.5 | floppy:0/dred | floppy:/red -7 -7 *.55; floppy:/blue 7 -7 *.55; floppy:/green -7 7 *.55; floppy:/orange 7 7 *.55 | tower -2 0; gauge 6 7 *.6
xdcc = leech:violet | robot; heart 9 9 *.5 | zipf | crt:1:0/#7ef9ff
a:equip = solder 3 -2 *.95; chip -6 6 *.65 | chip; bolt 1 0 *.85 | brain; chip 0 2 *.55 | cyborg
a:fence = bust:dark/dwood/skin/hat -2 0; gem 9 9 *.5 | bill; print:dred 1 0 *.65 | loop:orange *1.2; box 0 0 *.6 | moon 8 -11 *.45; shop:violet 0 2 *.95
sold = tag:$ | stall | shop:teal | house:green 0 8 *.6; tophat 0 -5 *.85
a:buyListing = hand:skin/palm 0 8; bill 0 -5 *.75 | thumb -2 1; coin:$ 9 -7 *.5 | chest:open 0 4 *.95; docs 0 -7 *.55 | briefc; eye 0 3 *.65
a:postBounty = poster; dagger 1 0 *.8 | poster:$; bills 4 9 *.6 | puppet | shadow 3 1; lamp -9 -1 *.9

# ---------------------------------------------------------------- sociale
heist:won = crowdp | mask -6 -4 *.75; mask:white/sad 6 4 *.75 | bills 0 5 *.95; stamp 3 -7 *.65 | ace:spade 0 3 *.95; fedora 0 -9 *.7
heist:team = shake | bust:blue/brown -7 0 *.75; bust:red/orange 7 1 *.75 ~ | bust:dark/white/skin/beard -7 0 *.75; bust:navy/white/skin2/hat 7 2 *.75 | sword 0 2 @-45; swords 0 2
cit:dossier = folder; eye 1 4 *.6 | bust:leather/dwood/skin2/hat -2 0; photo 8 10 *.5 | cabinet | board:thread
life:gift = gift | heart; coin:$ 0 0 *.6 | statue -2 0; coins 8 9 *.55 | plate 0 -1; receipt 5 6 *.6
life:tip = ear -2 1; bolt 9 -8 *.5 | thumb | paper -2 -1 *.95; coffee 8 7 *.6 | speed:#ffe45a; radio 2 0 *.95
fav:done = flower | hand | crowdp 0 2 *.95; heart 0 -11 *.45 | globe:net; gift 3 5 *.6
turf:held = flag | house 0 4 *.9; flag:blue 9 -8 *.55 | city 0 2 *.95; crown 0 -12 *.5 | map:color
leak:press = shadow -1 -1; mic 7 8 *.65 | paper; mouth 4 5 *.65 | folder; lock:open 4 4 *.65 | paper -1 -1; photo 5 7 *.6
sur:bluff = face:steel | coffee -5 4 *.8; badge 8 -3 *.65 | server -4 -1; beer 7 6 *.65 | dash; tie 0 11 *.5
bbs:hosted = plug:red -5 5 *.85; phone 5 -5 *.75 | neon:BBS/cyan | house:sand; crt 0 5 *.6 | crt:BBS/#6affa0 0 4 *.9; bub -10 -9 *.4; bub:/cyan 10 -9 *.4 ~
bbs:tip = letter | heart; lock 0 1 *.65 | confess | funnel 0 4; letter 0 -9 *.55
bbs:days = crt:2400/#ffe45a | cal; modem 1 9 *.65 | lap 0 -3; slipper 0 9 *.65 | phone 0 3 *.95; noentry 8 -8 *.55
bbs:post = bub | pen | column; doc 0 0 *.6 | crt 0 -1; rosette 8 8 *.5
bbs:door = arch | chip; tag:$ 5 8 *.65 | crate; chip 0 1 *.65 | ship 0 3 *.95; crown 0 -12 *.5
ircmsg = eyebush | bubs | stool 0 4 *.9; coffee 0 -9 *.5 | crt; zzz 5 -7
traded = apple -7 -5 *.65; chip 7 -5 *.6; swap 0 7 *.7 | sack 0 4 *.9; scales 0 -8 *.6 | suitc; bills 0 4 *.65 | camel
paid = hand:skin/palm 0 8; coin:$ 0 -5 *.7 | laurel; coin:$ 0 -1 *.6 | bust:green/dark/skin/tie -2 0; coins 8 10 *.55 | hand:skin/palm 0 9; heart 0 -4 *.8
duelwin = sword -2 0; drop:red 8 7 *.55 | swords | cowboy 0 -4 *.95; pbadge 0 10 *.5 | speed; shoe 2 0
duellose = blackb:X-X | boxg -6 -2 *.75; boxg:blue 6 3 *.75 ~ | pbag | shake 0 4; flag:white 6 -8 *.5
cr:met = sun -8 -8 *.6; person:orange/wave 1 1 *.95 | face:skin/smile | openbook; bust:cyan/orange 0 -2 *.55 | globe 0 4 *.9; tophat 0 -9 *.65
cr:talk = bub -5 -6 *.7; coffee 5 6 *.7 | ear:x -2 0; heart 8 7 *.5 | bub:/pink; lock 0 -2 *.5 | shaker
cr:click = face:skin/smile -1 1 *.9; heart 10 -9 *.4 | bub; key 0 -2 *.65 | pencil -7 -7 *.6; wrench 7 -7 *.6; scissors -7 7 *.6; broom 7 7 *.6 | crowdp:green/orange/violet 0 2 *.95; xmark 10 -10 *.4
cr:drink = beer | beers | receipt -3 0; drink 6 5 *.7 | neon:BAR
cr:intro = shake 0 4; bub 0 -8 *.5 | links:green | links:cyan; bust 0 6 *.55 | loop:gold *1.2; crowdp 0 0 *.6
cr:friend = heart 0 -3; shake 0 6 *.75 | lamp -9 -1 *.95; crowdp:violet/orange/cyan 4 5 *.7 | frame:gold/family | house; heart 0 6 *.55
cr:hand = hand:skin/palm | rosef | bucket 0 6 *.85; shake 0 -7 *.8 | cell 5 0; bust:red/brown -6 5 *.6
cr:meet = ticket | stool | seat -9 2 *.65; seat 9 2 *.65; seat 0 4 *.7 | cal; check 1 5 *.65
a:crewDonate = tophat 0 5 *.85 @180; coin:$ 0 -9 *.5 | card:violet; heart 7 7 *.5 | sack; key 5 6 *.65 | chest 0 5 *.85; crowdp:red/blue/green 0 -7 *.6

# ---------------------------------------------------------------- l'etere
rf:rec = tape 0 2; stopw 8 -8 *.5 | nagra | ear -3 1 *.95; wifi:cyan 10 -7 *.45 @60 | cabinet -2 1; wifi:green 7 -9 *.55
rf:sig = cascade; ask 8 6 *.6 | bigknob | book:HZ/dgreen; mouth 7 8 *.5 | mast:gold 0 -2 *.9; globe 0 10 *.6
rf:mist = headset 0 -1; ask 0 2 *.6 | cloud 0 -7 *.8; cascade:#c88aff 0 7 *.65 | book:?/violet; wifi:magenta 7 -8 *.5 | whale 0 4; wifi:ice 0 -10 *.5
rf:clean = tv:snow -1 0 *.95; check 8 8 *.6 | target; wifi:cyan 0 -1 *.55 | crystal; note 9 -8 *.5 | scope; crown 0 -12 *.5
rf:pic = raster | cyclone | frame:gold/ -3 -2 *.85; raster 5 5 *.55 | sat 0 -7 *.8; raster 0 8 *.55
rf:clone = rfid:cyan -5 -5 *.7; rfid:magenta 5 5 *.75 | fob:dark -7 -1 *.8 @-14; fob:dred 7 2 *.8 @14 | factory 0 -2 *.95; rfid:green 7 8 *.5 | keyring -2 2 *.95; ghost 8 -7 *.55
rf:use = cave; fob:navy 9 8 *.55 | rfid:gold -3 -3 *.8; key 5 5 *.7 | door:open -3 0 *.95; lock:open 8 7 *.55 | corridor; fob:gold 0 5 *.6
rf:net = coffee -3 6 *.8; wifi:green 5 -7 *.65 | house:sand -8 6 *.65; house:white 8 6 *.65; wifi:cyan 0 -7 *.65 | router | city:dark 0 6 *.95; wifi:magenta 0 -7 *.85
rf:word = cat -2 3 *.9; bub:***/ice 7 -9 *.55 | tree -3 -1 *.9; bub:123 7 8 *.5 | book:AB/dred; lock:gold 7 7 *.6 | bub:123/yellow 0 -3; lock:open 8 9 *.55
rf:dev = toaster 0 2; ear 9 -9 *.5 | house:white 0 -1; brain 0 6 *.5 | globe:net -2 -2 *.9; toaster:dred 7 8 *.5 | knobs 0 5 *.85; house:sand 0 -8 *.6
rf:pair = buds | chan8 | mask:white -2 2 *.9; wifi:violet 9 -9 *.5 | tooth; wifi:blue 8 -8 *.55
rf:told = door:open -4 0 *.95; bub:!/yellow 8 -8 *.55 | house:sand -8 4 *.65; house:white 8 4 *.65; heart 0 -7 *.6 | wings 0 0 *1.05; wifi:cyan 0 0 *.65; halo 0 -12 *.6 | shield:dgreen; house:white 0 0 *.55
rf:job = scroll -1 0; stamp 7 7 *.55 | docs -2 0; wifi:cyan 7 7 *.55 | bust:navy/brown/skin/tie -3 0 *.95; rig 7 9 *.5 | shake 0 6 *.9; shield:green 0 -7 *.6
rf:perfect = doc -2 0; check 7 7 *.6 | pills -3 -3 *.8; lock:cyan 6 6 *.65 | medal:10/gold | scroll -3 1 *.9; quill 6 -4 *.8
rf:fox = nose; wifi:green 9 -9 *.5 | crossmap | house:dred -5 -4 *.75; fox 5 5 *.7 | fox 0 3 *.95; crown 0 -12 *.6
rf:call = bub:CQ/yellow | morsek 0 1 | moon 9 -8 *.6; mast:gold -3 1 *.9 | ^iono 0 2 *.95
rf:qsl = qslc:AE1 | qslc:F2/dred -5 -8 *.6; qslc:JA/violet 6 0 *.6; qslc:PY/dgreen -4 8 *.6 | globe -2 -3 *.9; qslc:VK/orange 5 8 *.6 | globe:net 0 3 *.9; mast:gold 0 -7 *.65
rf:num = groups | groups -3 -3 *.85; mouth 7 8 *.6 | groups 0 -2 *.9; flames 0 9 *.65 | bust:dark/ink/ink; headset 0 -5 *.7; ask 0 6 *.45
rf:drive = bpack 0 2 *.95; wifi:green 8 -9 *.55 | crossmap 0 -1 *.9; shoe 5 8 *.55 | map; wifi:magenta 0 0 *.7 | compass; wifi:cyan 0 -1 *.55
rf:dossier = folder 0 1; wifi:violet 0 3 *.55 | shadow -2 -1 *.95; folder 7 8 *.55 | paper | cabinet -4 1 *.9; city:dark 7 -7 *.5
rf:kit = solder | rig 0 1 | house:dred 0 5 *.85; mast:gold 5 -9 *.5 | dish -9 -7 *.55; discone 9 -7 *.6; rig 0 7 *.75
rf:van = van 0 2 | radio:navy 0 0 *.95; xmark 7 7 *.6 | fox -7 -5 *.65; dog 6 6 *.7 | ghost -1 1 *.9; wifi:violet 9 -9 *.55

# ---------------------------------------------------------------- carriera
law:rally = shield:blue/+ | shield:red -5 -4 *.75; shield:blue 5 4 *.8 | horse -3 -2 *.95; bugle 6 8 *.65 | flag -2 -1 *.95; uturn:green 7 8 *.6
cr:story = bust:red/brown -9 0 *.6; bust:blue/orange 9 0 *.6 ~; hand 0 3 *.7 | puzzle | book:1/dred -6 -5 *.65; book:2/navy 0 1 *.65; book:3/green 6 7 *.65 | yarn -2 0 *.95; scissors 5 5 *.75
cr:good = rise 0 1; heart 0 3 *.55 | wings 0 0 *1.1; heart 0 0 *.65 | bust:paper/white/skin/beard 0 2 *.95; halo 0 -12 *.8 | cape
$xp = apple | brain; star 9 -9 *.5 | bust:violet/white/skin/beard -2 0; wand 9 4 *.7 | crt:31337/#6affa0
$fame = bub; star 0 -2 *.6 | mouth:x -5 5 *.75; ear 7 -5 *.7 | star | statue
$credits = pig | bills | bars | coins 0 7 *.95; tophat 0 -6 *.75
days = cal:1 | cal:7/blue | cal:30/green | cal:100/violet
a:buyTool = floppy | toolbox | swords; shield 0 2 *.7 | openbox 0 6 *.95; cd -6 -7 *.55; floppy 6 -7 *.55
a:buyHw = ram 0 3; arrow 7 -7 *.6 | driver | chip; thermo 7 -3 *.8 | tower 0 2 *.95; crown 0 -11 *.55
"""

FEATS = """
first = plug -5 5 *.85; socket 6 -6 *.7
planet = globe:net; key 0 0 *.95 @-45
ghost5 = dash; ask 0 -4 *.6
crash = tower -3 -1; tnt 6 6 *.65
duel = fist -7 1 *.75; fist 7 1 *.75 ~; bolt 0 -8 *.6
banker = vault; bills 5 7 *.65
clean = sheet 0 2 *.95; halo 0 -12 *.85; sponge 5 8 *.6
courier = brain 0 -5 *.85; suitc 0 8 *.6
profiler = face:skin2 -7 -6 *.55; face:skin/smile 7 -6 *.55; face:skin/scan -7 7 *.55; face:white 7 7 *.55
dialer = phone 0 2; ask 8 -9 *.6
wopr = wopr 0 -3 *.95; ttt 0 9 *.55
gibson = server -6 -1 *.95; bin 7 6 *.7
jobe = mower
legend = cased:gold; sparks
jail = cellb; kbd 0 7 *.75
hound = dog 0 3 *.95; sherl 0 -9 *.75
wall = wall; shield:blue 0 1 *.8
archivist = books -1 -1; floppy 7 7 *.6
"""
