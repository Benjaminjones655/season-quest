"""Writes the layout sketches (art/src/*-block.png) and picture recipes (art/recipes/*.json) for the whole journey.
Run from the game folder:  python3 tools/recipes.py [name ...]    (needs pillow and node; with names, writes only those)
Each painting copies a sketch made from src/art.js, so what can be walked on is what the picture shows."""
import json, math, subprocess, sys
import numpy as np
from scipy import ndimage
from pathlib import Path
from PIL import Image, ImageDraw
M=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import * as m from './src/art.js';console.log(JSON.stringify(m))"]))
SRC,REC=Path('art/src'),Path('art/recipes')
STYLE=Path('art/style/style.txt').read_text().strip()
MODEL='OpenAI gpt-image (built-in ImageGen)'
MAPREF,FIGHT='art/style/mocks/map-a.png','art/style/mocks/fight-a.png'
ONLY=set(sys.argv[1:])
def recipe(name,prompt,refs,**more):
    if ONLY and name not in ONLY: return
    (REC/f'{name}.json').write_text(json.dumps({**more,'refs':refs,'prompt':STYLE+' '+prompt,'model':MODEL},indent=1,ensure_ascii=False)+'\n')
LAND=[
 dict(mood='endless spring, fresh greens and pink blossom',ground=('#a9d873','short pale green grass'),slow=('#8a5a34','brown squelchy mud, clearly lumpy and darker'),tree='one round pink blossom or green tree',hill='one mossy rock mound',water='clear blue stream',wall='grey boulders',edge='dense spring forest of green and pink blossom trees'),
 dict(mood='endless summer, gold and turquoise under a noon sun',ground=('#ecd9a0','smooth packed pale sandy path ground'),slow=('#d99a3c','deep rippled orange-gold sand dunes, clearly lumpy and darker'),tree='one palm tree',hill='one tan rocky hill',water='bright turquoise sea water',wall='tall orange sandstone cliff blocks',edge='orange sandstone cliffs, palms and cactus'),
 dict(mood='endless autumn, red, orange and plum in late afternoon light',ground=('#d8b078','plain pale tan bare earth'),slow=('#c4502a','deep heaps of red and orange fallen leaves, clearly lumpy'),tree='one round red-orange autumn tree',hill='one brown rocky hill',water='dark blue pond water',wall='old mossy stone wall blocks',edge='dense autumn forest of red, orange and plum trees'),
 dict(mood='endless winter night, blue and violet with soft starlight',ground=('#b9d4ea','smooth pale blue packed ice and swept snow'),slow=('#f6fbff','deep fluffy white snow drifts with bumps and blue shadows, clearly lumpy'),tree='one snowy fir tree',hill='one icy blue rocky hill',water='dark blue frozen-edged lake water',wall='tall blue ice blocks',edge='snowy violet-blue fir forest and icy cliffs'),
 dict(mood='a crooked wizard tower of plum stone where all four seasons are mixed up',ground=('#a99bc0','smooth pale lilac stone floor tiles with faint seams'),slow=('#7fae5a','raised patches of wild season ground, each patch a jumble of flowers, golden sand, red leaves and snow'),tree='one potted star-shaped tree',hill='one pile of dark plum rubble',water='glowing deep blue moat water',wall='tall dark plum stone wall blocks',edge='dark plum castle walls with brass cogs, coloured windows and ivy of all four seasons'),
]
EDGE=['#2f7d46','#b5672e','#8c3a2c','#3f4a86','#43285c']
WATER='#3f8fdc'; WALL='#6d6675'
def sketch(name,rows,wide,tall,ox,oy,n,boxes=(),trails=()):
    if ONLY and name not in ONLY: return
    if outer_river(rows,n): rows=[r.replace('g','~') for r in rows] # the bridge is a sprite over the river
    return paint(name,rows,wide,tall,ox,oy,n,boxes,trails)
def outer_river(rows,n): return n==2 and len(rows)==32
def paint(name,rows,wide,tall,ox,oy,n,boxes,trails):
    """Soft-edged land: each kind of ground is a blurred mask, so ponds and clearings are round, not boxes."""
    L=LAND[n]; q=32; px=1536/wide; rnd=np.random.default_rng(len(name)*31+n)
    kinds={'edge':EDGE[n],'ground':L['ground'][0],',':L['slow'][0],'~':WATER,'wall':WALL}
    cell=np.full((tall,wide),'edge',dtype=object); outer=ox==0 and wide in (48,21) and len(rows) in (32,14)
    for y,row in enumerate(rows):
        for x,c in enumerate(row):
            cell[y+oy,x+ox]=('edge' if outer else 'wall') if c=='#' else c if c in ',~' else 'ground'
    noise=ndimage.zoom(rnd.normal(0,1,(tall*2,wide*2)),q/2,order=3)*.055
    best=None
    for i,(k,col) in enumerate(kinds.items()):
        m=np.repeat(np.repeat((cell==k).astype(float),q,0),q,1)
        m=ndimage.gaussian_filter(np.pad(m,q,mode='edge'),q*(.12 if k=='wall' else .3))[q:-q,q:-q]+noise*(1 if i%2 else -1)*(k!='wall')
        score=m if best is None else np.maximum(best[0],m)
        pick=np.zeros_like(m,int) if best is None else np.where(m>best[0],i,best[1])
        best=(score,pick)
    pal=np.array([[int(c[j:j+2],16) for j in (1,3,5)] for c in kinds.values()],np.uint8)
    im=Image.fromarray(pal[best[1]]).resize((1536,1024),Image.NEAREST); d=ImageDraw.Draw(im)
    for trail in trails:
        pts=[((x+.5)*px,(y+.5)*px) for x,y in trail]; r=px*.3
        for t in np.linspace(0,len(pts)-1,len(pts)*12):
            i=min(len(pts)-2,int(t)) if len(pts)>1 else 0; f=t-i; a,b=pts[i],pts[min(i+1,len(pts)-1)]
            x,y=a[0]+(b[0]-a[0])*f+math.sin(t*1.7)*px*.07,a[1]+(b[1]-a[1])*f+math.cos(t*1.3)*px*.07
            d.ellipse([x-r,y-r,x+r,y+r],fill=TRAIL[n])
    for y,row in enumerate(rows):
        for x,c in enumerate(row):
            x0,y0=(x+ox)*px,(y+oy)*px
            if c=='T' and len(rows)!=32: d.ellipse([x0+3,y0+3,x0+px-3,y0+px-3],fill='#1f8a3f',outline='black',width=3)
            if c=='^': d.polygon([(x0+4,y0+px-4),(x0+px/2,y0+4),(x0+px-4,y0+px-4)],fill='#8b7a66',outline='black')
    for (x,y,w,h,col) in boxes: d.rectangle([x*px,y*px,(x+w)*px,(y+h)*px],fill=col,outline='black',width=5)
    im.quantize(24).save(SRC/f'{name}-block.png',optimize=True)
TRAIL=['#d9b679','#fff3cf','#a9764a','#8fb3dc','#d9cdea']
TRACK=['a worn sandy dirt track','a pale raked shell track','a worn dark dirt track','a trodden blue ice track','a pale glowing stone track']
def way(rows,a,b):
    from collections import deque
    prev={a:None}; q=deque([a])
    while q:
        p=q.popleft()
        if p==b: break
        for e in ((1,0),(0,1),(-1,0),(0,-1)):
            c=(p[0]+e[0],p[1]+e[1])
            if c in prev or not(0<=c[1]<len(rows) and 0<=c[0]<len(rows[0])) or rows[c[1]][c[0]] in '#~BN': continue
            prev[c]=p; q.append(c)
    out=[]; p=b
    while p is not None: out.append(p); p=prev[p]
    return out
def find(rows,k): return [(x,y) for y,r in enumerate(rows) for x,c in enumerate(r) if c in k]
def fit(rows):
    k=5
    while 3*k<len(rows[0]) or 2*k<len(rows): k+=1
    return 3*k,2*k,(3*k-len(rows[0]))//2,(2*k-len(rows))//2
COPY='The FIRST picture is the exact layout: copy its shapes, edges and boxes in exactly the same places and sizes, edge to edge, landscape 3:2, but give every patch a natural hand-painted shoreline or border instead of a flat edge. Use the second picture only for pixel style. '
def battle(name,rows,n,extra=''):
    w,h,ox,oy=fit(rows); L=LAND[n]; sketch(name,rows,w,h,ox,oy,n); used=set(''.join(rows)); G=L['ground']; key=[f"flat {G[0]} areas are {G[1]}, plain and quiet with only a few tiny details"]
    if ',' in used: key.append(f"{L['slow'][0]} areas are {L['slow'][1]}")
    if 'T' in used: key.append(f"every dark green circle is {L['tree']} filling just that circle")
    if '^' in used: key.append(f"every brown triangle is {L['hill']} filling just that spot")
    if '~' in used: key.append(f"bright blue areas are {L['water']}")
    if '#' in used: key.append(f"grey blocks are {L['wall']}")
    recipe(name,f"{COPY}A battlefield map for a turn-based strategy game seen from high above at a slight angle, in {L['mood']}. "+'; '.join(key)+f". The {EDGE[n]} band around the outside is {L['edge']}, kept inside that band. Do not add any other trees, rocks, paths or water. No grid lines, no characters, no buildings, no text.{extra}",[f'art/src/{name}-block.png',MAPREF],map=[w,h,ox,oy])
for i in range(1,13):
    battle(f'battle-{i}',M['FIELDS'][str(i)]['rows'],[0,0,0,1,1,2,2,2,3,3,4,4][i-1])
for i,w in enumerate(M['WILDS']): battle(f'wild-{i+1}',w['rows'],i)
VILLAGE=['a tiny village of three cottages with blue and red roofs among blossom','a tiny beach village of three white huts with striped awnings','a tiny village of three mushroom-shaped treehouse cottages','a tiny village of three snowy log cabins with lit yellow windows','a tiny camp of three bright striped tents with a brass cog flag']
for i,rows in enumerate(M['WORLDS']):
    L=LAND[i]; (tx,ty),=[(r.index('T'),y) for y,r in enumerate(rows) if 'T' in r]
    sketch(f'world-{i+1}',rows,48,32,0,0,i,[(tx-1.4,ty-2.2,2.8,2.1,'#e8483f')],[way(rows,find(rows,'S')[0],p) for p in find(rows,'TXC')])
    G=L['ground']
    recipe(f'world-{i+1}',f"{COPY}A travel map for a 16-bit role-playing adventure seen from high above at a slight angle, in {L['mood']}. All flat {G[0]} areas are winding open clearings of {G[1]}, with natural soft edges and a few tiny scattered details such as flowers, pebbles or tufts, and the {TRAIL[i]} line is {TRACK[i]} running along them: keep them exactly as wide, open, plain, empty and easy to see. Everything in {EDGE[i]} is {L['edge']}, thick and impossible to walk through. Bright blue areas are {L['water']}. The red box is {VILLAGE[i]}, filling the box. No characters, no other buildings, no signs, no grid lines, no text.",[f'art/src/world-{i+1}-block.png',MAPREF],map=[48,32,0,0])
HOUSE=['cosy timber cottages','white beach huts with straw roofs and striped awnings','round treehouse cottages with leafy roofs','snowy log cabins with warm yellow windows','big striped travelling-fair tents with brass cogs']
for i,rows in enumerate(M['TOWNS']):
    L=LAND[i]; boxes=[]
    for k,col in (('W','#3a6fd8'),('I','#e8483f'),('H','#9a5fe0')):
        (x,y),=[(r.index(k),j) for j,r in enumerate(rows) if k in r]
        boxes+=[(x-2,y-4,5,4,col),(x,y-1.4,1,1.4,'#3b2314')]
    sketch(f'town-{i+1}',rows,21,14,0,0,i,boxes,[way(rows,find(rows,'E')[0],p) for p in find(rows,'WIH')])
    G=L['ground']
    recipe(f'town-{i+1}',f"{COPY}A cosy village for a 16-bit role-playing adventure seen from above at a slight angle, in {L['mood']}. The three big coloured boxes are {HOUSE[i]}, each filling exactly its box, with its closed front door exactly where the dark brown door box is. The blue box is the weapon shop: blue roof and a hanging sign with a picture of a sword. The red box is the item shop: red roof and a hanging sign with a picture of a bottle. The purple box is the shrine: purple roof and a sign with a golden sun. Flat {G[0]} areas are {G[1]}, plain, open and empty, no fences and no objects on them; the {TRAIL[i]} lines are {TRACK[i]} leading to each door. Bright blue is {L['water']}. {EDGE[i]} is {L['edge']}. No people, no animals, no grid lines, no letters.",[f'art/src/town-{i+1}-block.png','art/src/town-style.png'],map=[21,14,0,0])
def scene(name,prompt,refs): recipe(name,prompt+' Landscape 3:2, edge to edge, one single full-screen picture with no frame, no panels, no text.',refs)
CAST=['art/src/title.png','art/src/globes.png']
for n,t in ((2,'a sunny beach meadow: turquoise sea, golden dunes, palms at the far edges, blue sky'),(3,'an autumn woodland clearing: orange sky, red and orange trees along the horizon, plain tan ground'),(4,'a moonlit snowfield: violet starry sky, snowy firs along the horizon, plain pale blue snow ground'),(5,'a grand plum stone tower hall: tall coloured windows of four seasons along the back wall, brass cogs, plain lilac stone floor')):
    scene(f'duel-{n}',f'Use the reference only for its exact composition, horizon height and pixel style. An empty battle close-up backdrop, {t}. Horizon in the upper third. The lower two thirds are plain quiet ground. Decorations only at the far left and far right edges. No characters.',['art/src/hillside.png'])
for n,t in (('shop-weapon','inside a cosy village weapon shop. Behind a wide wooden counter across the upper middle stands a jolly round blacksmith woman with rolled sleeves, a leather apron and red bandana. On the wall behind hang wooden swords, wands, a bow and round shields'),('shop-item','inside a cosy village item shop. Behind a wide wooden counter across the upper middle stands a cheerful skinny shopkeeper with a tall green hat and big moustache. On shelves behind are apples, honey cakes, bottles, bells and boots'),('shrine','inside a peaceful village shrine lit by coloured windows. In the upper middle stands a kindly old priestess with silver hair, a white and gold robe and a sun staff, beside a glowing round golden sun circle on the wall')):
    scene(n,f'A shop screen for a 16-bit role-playing adventure: {t}. Characters shown from the waist up within the top half of the picture. The lower half of the picture is only a plain dark warm wooden counter front and floor, empty and quiet.',['art/src/globes.png'])
R='the copper-haired boy Rowan in green tunic and short blue cape with a wooden sword'; P='the young girl mage Posy with dark curls, round glasses, purple robe and floppy purple hat'
STORY=dict(
 thimble='spring brambles: a tiny gnome with a tall red hat and a white beard to his knees proudly chops through thorny vines with an axe twice his size with a big rounded blade, waving hello to Rowan and Posy',
 bristle='a sunny desert quarry: a stout friendly badger with a red scarf and big paws claws at a rockfall blocking his round burrow door, looking up hopefully at Rowan and Posy',
 ember='a turquoise beach at noon: a large warm golden egg bursts open in a blaze of golden sparkles and a small round baby phoenix with orange and gold feathers and a long curling tail hops out, while Rowan and Posy gasp with joy',
 linnet='a red autumn forest: a tall elf with a long silver-blond braid and leaf cloak leans from a tree branch with a curved bow, smiling down at Rowan and Posy',
 moss='a quiet autumn garden with raked gravel and pumpkins: an old tortoise monk in a saffron robe with a mossy shell and a walking staff bows gently to Rowan and Posy',
 crank='a snowy night: a laughing old inventor with wild white hair, a colander helmet and cracked goggles bursts out of a snowdrift in a tank made from a white bathtub on treads with a stovepipe cannon, Rowan and Posy jump in surprise')
FREE=[('spring','pink blossom','a spring meadow'),('summer','golden sunlight','a summer beach'),('fall','orange leaves','an autumn wood'),('winter','sparkling blue snow','a winter night')]
for k,t in STORY.items(): scene('meet-'+k,f'Use the references only for style and for the look of {R} and {P}. A story picture of {t}.',CAST)
for k,m,p in FREE: scene('free-'+k,f'Use the references only for style and for the look of Rowan, Posy and the four small season sprites in globes. A joyful story picture in {p}: a snow globe pops open like a bubble and the small glowing child sprite made of {m} flies free with arms wide, while {R} and {P} cheer below.',CAST)
scene('end-morwick',f'Use the references only for style and for the look of the thin vain wizard Morwick in plum robes with an enormous collar and curled white beard. A funny story picture: tiny Morwick sits inside a snow globe on a table, unhurt, arms folded and sulking with puffed cheeks, while {R} and {P} giggle beside it and four tiny season sprites wave.',CAST)
scene('end-dance','Use the references only for style and the look of the four season sprites. A story picture: the four small season sprites, blossom, sunlight, leaves and snow, dance hand in hand in a ring in the sky over an island divided into four seasons, with rainbow trails.',['art/src/dance.png','art/src/isle.png'])
scene('end-home',f'Use the references only for style, place and characters. A story picture: the little harbour town now in full bright colour, and a rowboat arriving with {R}, {P}, a red-hatted gnome, a badger with red scarf, a small phoenix, a silver-braided elf, a tortoise monk and a wild-haired inventor all waving.',['art/src/harbor.png','art/src/title.png'])
# ---- sprite sheets
SHEET='Use the reference only for pixel style, outline and palette. A clean sprite sheet on a perfectly uniform pure bright magenta #FF00FF background with no ground shadows, no grid lines, no scene and no labels. Exactly {c} columns by {r} rows of equal cells, {n} separate sprites, landscape 3:2. Every sprite is centred in its own cell, fills at most 75 percent of it, never touches or crosses into a neighbour, and its whole silhouette is visible. Chunky crisp pixels. '
def sheet(name,cols,rows,names,height,prompt,refs,tol=92,flat=(),**more):
    recipe(name,SHEET.format(c=cols,r=rows,n=len([n for n in names if n!='-']))+prompt,refs,cols=cols,rows=rows,names=names,height=height,flat=list(flat),colors=36,tol=tol,specks=2,pocket=24,sheet=name+'.png',**more)
TEAM=dict(
 rowan=('a boy with messy copper hair, green tunic and short blue cape',['a stubby wooden sword','Dawn Knight: a golden half helmet, round sun shield, bronze sword and white cape','Star Ranger: a long starry blue hooded cape, leaf green armour and slim silver sword','Storm Captain: gold trimmed blue armour, a big cloud-white cape, lightning symbol and glowing blue sword','Thunder King: a golden crown, gold trimmed red armour, thunderbolt symbol and glowing yellow sword']),
 posy=('a small girl with dark curls, round glasses, purple robe and a floppy purple hat too big for her',['a star wand','Fire Mage: orange hat and robe with flame trim and a flame-topped wand','Wind Mage: sky blue hat and robe with swirling scarf and feather wand','Comet Wizard: gold trimmed midnight blue robe, very tall hat with a glowing comet and comet staff','Moon Wizard: gold trimmed silver and violet robe, wide hat with a glowing crescent moon and moon staff']),
 thimble=('a tiny gnome with a tall red hat, white beard to his knees and an axe twice his size with a big rounded blade',['a simple brown tunic','Axe Master: steel shoulder plates and a double-bladed rounded axe','Ironboots: huge iron boots and an iron-banded hat','Oak Lord: gold trimmed bark armour, oak leaf crown on his red hat and a glowing green axe','Mountain King: gold trimmed grey stone armour, crystal crown on his red hat and a glowing blue axe']),
 bristle=('a stout badger standing upright with a red scarf and big paws with short round claws',['only the red scarf','Brawler: brown boxing wraps and a red headband','Burrower: a miner helmet with a lamp and leather harness','Thunder Badger: gold trimmed yellow armour with a lightning symbol and glowing yellow gloves','Shadow Badger: gold trimmed dark violet ninja suit with a moon symbol and glowing violet gloves']),
 ember=('a small round baby phoenix with gold and orange feathers and a long curling tail of soft flame',['plain feathers','Blaze Phoenix: bigger red flame crest and a ruby collar','Sky Phoenix: sky-blue wing tips and a white scarf','Sun Phoenix: gold armour collar and a glowing sun disc behind the head','Rainbow Phoenix: long rainbow tail, gold collar and glowing star on the chest']),
 linnet=('a tall slim elf with a long silver-blond braid, green leaf cloak and a curved bow with round-tipped arrows',['a simple green tunic','Longbow: a very tall bow and a feathered green hat','Quickbow: a short red bow, red scarf and light leather armour','Storm Archer: gold trimmed blue armour, storm-cloud cloak and a glowing blue bow','Moon Archer: gold trimmed white armour, night sky cloak and a glowing crescent moon bow']),
 moss=('an old tortoise monk standing upright with a mossy shell, saffron robe and a walking staff',['a plain staff','Staff Master: a red sash and a long iron-ringed staff','Cloud Walker: white cloud-soft robe and a staff with a curl of cloud','Grand Sage: gold trimmed emerald robe, wide straw hat and a staff with a glowing green gem','Mountain Monk: gold trimmed stone-grey robe, prayer beads and a glowing stone hammer staff']),
 crank=('a cackling old inventor with wild white hair, colander helmet and cracked goggles, riding in a tank made from a white bathtub on treads with a stovepipe cannon',['a plain white bathtub','Cannoneer: a bigger brass cannon and red painted tub','Iron Tub: riveted iron armour plates around the tub','Boom Baron: gold trimmed purple tub, top hat over his colander and a huge glowing cannon','Rocket Rider: gold trimmed silver tub with red rocket boosters, fins and glowing blue nozzle']))
ATK=dict(rowan='swinging the sword forward in a big slash',posy='thrusting the wand forward casting',thimble='swinging the axe forward',bristle='lunging forward with a claw swipe',ember='diving forward with wings spread',linnet='with the bow fully drawn',moss='striking forward with the staff',crank='with the cannon firing a puff')
for k,(who,looks) in TEAM.items():
    ref=['art/src/'+('brave.png' if k=='rowan' else 'friends.png' if k=='posy' else 'title.png')]
    if k in ('rowan','posy'): ref.append('art/src/title.png')
    if k not in ('rowan','posy'): ref=['art/src/meet-'+k+'.png','art/src/friends.png']
    each=' '.join(f"Row {i+1}: {l}." for i,l in enumerate(looks))
    tall=30 if k=='linnet' else 23 if k in('ember',) else 24 if k=='thimble' else 27
    sheet('walk-'+k,5,5,[f'{k}-{i}-{p}' for i in range(5) for p in ('front','step','back','side','stride')],{f'{k}-{i}':tall for i in range(5)},
     f"Tiny full-length big-headed map sprites of one character, {who}, the same size in every cell. Each row is the same character in a different costume. {each} Columns in every row: 1 facing the viewer standing, 2 facing the viewer mid-step with one foot up, 3 seen from behind standing, 4 side view facing RIGHT standing, 5 side view facing RIGHT mid-stride.",ref)
    sheet('fight-'+k,5,3,[f'{k}-{i}-{p}' for p in ('ready','attack','cheer') for i in range(5)],{f'{k}-{i}':(96 if k in('ember','thimble') else 104) for i in range(5)},
     f"Large detailed battle sprites of one character, {who}, facing RIGHT, the same scale in every cell. Each column is the same character in a different costume. {each.replace('Row','Column')} Row 1: ready stance facing right. Row 2: {ATK[k]}, facing right. Row 3: cheering happily.",ref)
MON=[
 [('mudlump','a friendly sleepy round brown mud blob with a pink flower on its head',20,72),('thornling','a round hedgehog made of green twigs with tiny blossoms and a cheeky smile',20,74),('boar','a large round boar made of leaves and bramble with stubby wooden tusks and a grumpy pout',34,100)],
 [('snapper','a round red-orange sand crab with big silly claws',20,72),('sunbug','a fat shiny golden beetle hovering on tiny wings',21,74),('king','a very large crab wearing a sandcastle as a crown',36,104)],
 [('gourdling','a pumpkin with little legs and a friendly carved grin',23,82),('leafcrow','a plump bird made of red and orange leaves, flapping',21,74),('slinger','a round squirrel-shaped acorn creature holding a wooden spoon catapult',23,80),('scarecrow','a large floppy patched scarecrow with a straw hat and button smile',38,110)],
 [('nipper','a small icicle imp with a frosty blue tuft and mischievous grin',21,76),('lobber','a chubby snowman holding a wooden scoop with a snowball',25,86),('bear','a very large round blue frost bear yawning',38,110)],
 [('clockling','a round brass wind-up toy guard with a key in its back and a cog hat',23,84),('kite','a striped flying kite with a cheerful face and long ribbon tail',25,84),('morwick','a tall thin vain wizard in plum robes with an enormous collar, purple hat, curled white beard and small snow globes on his belt, fussy and silly, not frightening',36,112)],
]
for i,ms in enumerate(MON):
    names=[f'{m[0]}-{p}' for m in ms for p in ('map','hop','ready','bonk')]; heights={}
    for m,_,a,b in ms: heights.update({f'{m}-map':a,f'{m}-hop':a,f'{m}-ready':b,f'{m}-bonk':b})
    each=' '.join(f"Row {j+1}: {m[1]}." for j,m in enumerate(ms))
    sheet(f'monsters-{i+1}',4,len(ms),names,heights,f"Cute storybook monsters, one kind per row, nothing scary. {each} Columns in every row: 1 a simple small chibi map version facing the viewer, 2 the same small version hopping, 3 a large detailed battle version facing LEFT ready, 4 the large battle version facing LEFT lunging playfully to bonk.",['art/src/mudlumps.png'])
FACES=['rowan','posy','thimble','bristle','ember','linnet','moss','crank','morwick','smith','grocer','priest','elder','fisher','woodcutter','innkeeper','tinker','girl','boy','grandma']
sheet('faces',5,4,['face-'+f for f in FACES],46,'Twenty head-and-shoulders character portraits for conversation boxes, facing slightly right, all the same scale. In reading order: copper-haired boy in green with blue cape; girl mage with dark curls, round glasses and floppy purple hat; tiny gnome with tall red hat and white beard; badger with red scarf; baby orange phoenix; silver-braided elf in leaf cloak; old tortoise monk in saffron; wild white-haired inventor with colander helmet and goggles; vain thin wizard with purple hat, huge collar and curled white beard; jolly woman blacksmith with red bandana; skinny shopkeeper with tall green hat and moustache; kindly old priestess with silver hair and sun headdress; spring village elder with flower crown and long beard; sunburnt fisherman with straw hat; autumn woodcutter woman with orange headscarf; winter innkeeper with woolly hat and mittens; brass-goggled tinker girl; little village girl with pigtails; little village boy with cap; smiling grandmother with shawl.',CAST)
FOLK=['elder','fisher','woodcutter','innkeeper','tinker','girl','boy','grandma']
sheet('folk',4,2,['folk-'+f for f in FOLK],26,'Eight tiny full-length big-headed village people, map sprites facing the viewer, same scale. In reading order: spring elder with flower crown and long beard; sunburnt fisherman with straw hat; autumn woodcutter woman with orange headscarf; winter innkeeper with woolly hat and mittens; tinker girl with brass goggles; little girl with pigtails; little boy with cap; grandmother with shawl.',['art/src/friends.png'])
TYPES=['sword','wand','axe','glove','charm','bow','staff','cannon']
sheet('weapons',8,4,[f'{t}-{n}' for n in range(1,5) for t in TYPES],24,'Thirty-two bold simple weapon icons, friendly toy-like shapes with rounded ends. Columns left to right: sword, magic wand, axe, paw glove, feather charm necklace, bow, monk staff, stubby cannon. Rows: 1 bronze with a pink blossom; 2 bright steel with a golden sun; 3 deep red with an orange leaf; 4 icy blue crystal with a snowflake.',['art/src/icons.png'])
UI=['go','rest','bag','magic','strike','coin','chest','chest-open','apple','cake','bell','candy','boots','ring','berry','xp','flag','sparkle','moon','bubble','eyes','rock','splash','boom']
sheet('things',6,4,['ui-'+u for u in UI],{'default':22,'ui-chest':20,'ui-chest-open':22,'ui-coin':13,'ui-moon':11,'ui-rock':24,'ui-eyes':12,'ui-bubble':60,'ui-boom':46,'ui-xp':13,'ui-flag':28},'Twenty-four bold simple game icons. In reading order: a pair of winged walking boots with motion lines; a little campfire; an open brown travel bag; a sparkling purple spell book; crossed wooden swords; a gold coin with a star; a closed wooden treasure chest; the same chest open and glowing; a red apple; a round honey cake; a golden bell; a star-shaped wrapped candy; red running boots; a silver ring with a shield gem; a glowing pink heart-shaped berry; a small blue diamond gem; a red battle pennant on a pole; a golden sparkle burst; a small yellow crescent moon; a big round shimmering soap bubble; a pair of round glowing white eyes; one round grey boulder; a blue water splash; a cartoon orange and yellow puff burst.',['art/src/icons.png'])
POWERS=['starburst','chop','dig','rekindle','arrows','shell','boom','heal','bolt','shield','crack','minus','lock','map','team','bubblebox']
sheet('powers',4,4,['-' if u in('minus','lock','map') else 'pw-'+u for u in POWERS],{'default':22,'pw-shield':29,'pw-crack':29},'Sixteen bold simple game icons. In reading order: a bursting star; an axe splitting a rock; a badger paw digging dirt; a golden phoenix feather glowing; two crossing arrows; a green tortoise shell; a cabbage cannonball with puff; a pink heart with a plus-shaped sparkle; a yellow lightning bolt; a sturdy round grey metal shield; a blue ice crystal with glowing cracks; one plain thick dark navy horizontal minus bar; a golden padlock; a small rolled treasure map; three little friends side by side as simple busts; a plain white rounded speech bubble with a small tail at bottom left.',['art/src/icons.png'])
# ---- 0.4.0: walking away from the viewer, special attacks, quest things and the sea
SIZES=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {SHEET} from './art/atlas.js';console.log(JSON.stringify(Object.fromEntries(Object.entries(SHEET.sprites).map(([k,v])=>[k,v.at[3]]))))"]))
CLOTH=dict(rowan='cape',posy='robe hem and long hair',thimble='tunic hem and hat tip',bristle='scarf tails and stubby tail',ember='long tail feathers',linnet='leaf cloak and long braid',moss='robe hem',crank='')
for k,(who,looks) in TEAM.items():
    each=' '.join(f"Column {i+1}: {l}." for i,l in enumerate(looks)); cloth=CLOTH[k]
    move=(f"Row 1: LEFT foot lifted high behind showing its sole, right foot planted, body leaning slightly left, the {cloth} swishing clearly out to the LEFT. Row 2: the opposite step, RIGHT foot lifted high behind showing its sole, left foot planted, body leaning slightly right, the {cloth} swishing clearly out to the RIGHT." if k!='crank'
          else "Row 1: the bathtub tank tilting slightly left with its left tread rolling forward and a small puff of dust at the left, the old man's wild hair blowing left. Row 2: tilting slightly right with its right tread rolling forward and a small puff of dust at the right, his hair blowing right.")
    hold={'rowan':' The sword stays in his RIGHT hand, at the RIGHT side of the picture, in BOTH rows; it never changes hands.','posy':' The wand stays in her RIGHT hand, at the RIGHT side of the picture, in BOTH rows; it never changes hands.','crank':' The cannon stays at the RIGHT side of the tub in BOTH rows; it never changes sides.'}.get(k,'')
    sheet('back-'+k,5,2,[f'{k}-{i}-{p}' for p in ('up1','up2') for i in range(5)],{f'{k}-{i}':SIZES.get(f'{k}-{i}-back',27) for i in range(5)},
      f"The reference sheet shows this exact character: its third column is the character seen from BEHIND in five costumes, top to bottom. Draw those same five back views again, same proportions, colors and level of detail, now walking AWAY from the viewer.{hold} Tiny full-length big-headed map sprites, seen from directly behind, no face visible, the same size in every cell. {who}. {each} {move}",[f'art/src/walk-{k}.png'],tol=48 if k in('posy','bristle') else 92,flat=['thimble-4-up2'] if k=='thimble' else [])
MOVES=dict(
 thimble=('smash',('leap','slam'),'leaping high in the air, knees tucked, the huge axe raised far back over his head with both hands, beard and hat flying up','landing in a deep crouch, body bent forward, the huge axe swung all the way down with its blade buried in the ground in front of him at the right',(124,74)),
 bristle=('dig',('dive','burst'),'diving head first straight down into a mound of brown earth: only his back half, hind legs and stubby tail stick up out of the flying dirt','bursting up out of a mound of brown earth with both paws punching high over his head, grinning, clods of dirt flying',(84,124)),
 posy=('cast',('cast','bonk'),'casting a mighty spell: standing on tiptoe, her wand held straight up overhead glowing with a bright gold halo, robe and hair billowing upward','a plain close-up swing: hopping forward and bopping with her wand like a little club, wand arm stretched down to the right',(122,98)))
for k,(name,poses,one,two,(h1,h2)) in MOVES.items():
    who,looks=TEAM[k]; each=' '.join(f"Column {i+1}: {l}." for i,l in enumerate(looks))
    sheet(f'{name}-{k}',5,2,[f'{k}-{i}-{p}' for p in poses for i in range(5)],{f'{k}-{i}-{p}':h for p,h in zip(poses,(h1,h2)) for i in range(5)},
      f"The reference sheet shows this exact character in five costumes, left to right. Draw the same five costumes in two new action poses, large detailed battle sprites, facing RIGHT, the same body scale in every cell. {who}. {each} Row 1: {one}. Row 2: {two}.",[f'art/src/fight-{k}.png'],tol=92 if k=='thimble' else 48)
FX=['dart','charge','star','burst','comet','blast','crack','wave','chunk','hole','mound','fountain','lightning','arrow','cabbage','leafboom']
sheet('effects',4,4,['fx-'+f for f in FX],{'fx-dart':30,'fx-charge':60,'fx-star':26,'fx-burst':86,'fx-comet':84,'fx-blast':104,'fx-crack':22,'fx-wave':40,'fx-chunk':17,'fx-hole':20,'fx-mound':26,'fx-fountain':92,'fx-lightning':120,'fx-arrow':26,'fx-cabbage':26,'fx-leafboom':92},
  'Sixteen bold bright attack effects for a side-view battle. No purple, pink or magenta anywhere. In reading order: a small golden star flying to the RIGHT with a sparkling yellow and pale blue tail behind it; a round glowing gold and pale blue magic circle of tiny swirling stars; one plump golden five-pointed star with a shine; a wide ring of golden and white stars exploding outward; a big blazing blue and gold comet falling diagonally down to the RIGHT with a long fiery tail at upper left; a huge round golden-white magical explosion with blue sparks; a long wide flat jagged dark crack in the ground with small stones along it; a wide low dome-shaped shock wave of tan dust and small rocks; one angular grey rock chunk; a dark round burrow hole in the ground with a rim of brown dirt, seen at a low angle; a rounded brown moving mound of dirt with little clods; a tall fountain of brown dirt and pebbles shooting straight up; one very tall jagged bright yellow and white lightning bolt; one glowing green arrow with a round tip pointing diagonally down to the RIGHT; a round green cabbage; a big puffy explosion of green cabbage leaves and white smoke.',['art/src/powers.png'])
QUEST=['key','hammer','planks','lantern','cog']
sheet('quest',5,4,['q-'+q for q in QUEST]+[f'q-{q}-shut' for q in QUEST]+[f'q-{q}-open' for q in QUEST]+['ui-dart','ui-comet','ui-shield','ui-feet','ui-anchor'],
  {'default':22,**{f'q-{q}':24 for q in QUEST},'q-planks':18,**{f'q-{q}-shut':40 for q in QUEST},'q-planks-shut':28,**{f'q-{q}-open':40 for q in QUEST},'q-hammer-open':16,'q-planks-open':28,'q-lantern-open':14,'ui-shield':18,'ui-feet':18},
  'Twenty bold clear game objects. No purple, pink or magenta anywhere. Row 1, five items: a big golden key with a flower-shaped handle; a mighty sledge hammer with a glowing blue steel head and wooden handle; a neat bundle of wooden planks tied with rope; a glowing golden lantern with a warm flame; a big shiny brass cog wheel. Row 2, five things that block a path, each seen from the front, chunky and as wide as it is tall: a closed wooden garden gate between two stone posts with a big golden padlock; one enormous round grey boulder with a faint crack; a broken wooden footbridge running left to right with its middle planks missing, seen from above at a slight angle; a tall wall of thick pale blue ice; a closed round-topped brass clockwork door between two dark stone posts with an empty cog-shaped hole in the middle. Row 3, the same five things opened, same size and view: the same gate standing wide open between its posts; a low flat scatter of small grey rubble; the same footbridge whole and mended; a flat shallow pale blue puddle of melted ice; the same clockwork door standing wide open between its posts, a cog fixed on it. Row 4, five icons: a small golden star with a speed trail; a blue and gold comet; a sturdy blue shield with a gold rim; a pair of brown walking boots seen from the side; a wooden signpost with a white anchor.',['art/src/things.png'],flat=['q-planks-open'])
sheet('voyage',3,2,['ship','ship-moored','sprite-1','sprite-2','sprite-3','sprite-4'],{'ship':104,'ship-moored':44,'sprite-1':38,'sprite-2':38,'sprite-3':38,'sprite-4':38},
  'Use the references for the characters. Six sprites. In reading order: a cheerful little wooden sailing boat seen from the side sailing to the RIGHT, one big cream sail with a painted golden star, carrying the copper-haired boy Rowan in green tunic and blue cape at the front pointing ahead and the small girl mage Posy with dark curls, round glasses and purple hat behind him; the same little sailing boat empty, moored, sail rolled up, smaller; then the four small season sprites, happy little flying children each flying to the RIGHT with arms out and a sparkling trail behind: spring made of green leaves and pink blossom; summer made of golden sunlight; fall made of orange and red leaves; winter made of pale blue snow.',['art/src/title.png','art/src/dance.png'],tol=48)
SEA=[('a green spring meadow coast with pink blossom trees','a golden summer beach with palms and orange cliffs','a bright morning sky warming to noon blue'),
     ('a golden summer beach with palms and orange cliffs','an autumn coast of red and orange maple woods','a noon blue sky turning into a golden orange sunset'),
     ('an autumn coast of red and orange maple woods','a snowy winter coast with white firs and ice cliffs','an orange sunset turning into a violet starry night with gentle northern lights'),
     ('a snowy winter coast with white firs and ice cliffs','a crooked tall plum-stone wizard tower on a rock, with flowers, sand, red leaves and snow all mixed around it','a violet starry night turning into a mysterious pink and gold dawn')]
for n,(left,right,sky) in enumerate(SEA,1):
    im=Image.new('RGB',(1536,1024),'black'); d=ImageDraw.Draw(im); d.rectangle([0,256,1535,480],fill='#8fc4ee'); d.rectangle([0,480,1535,767],fill='#2f7fd0'); d.ellipse([-260,360,300,600],fill=EDGE[n-1]); d.ellipse([1180,330,1800,600],fill=EDGE[n])
    if not ONLY or f'sail-{n}' in ONLY: im.save(SRC/f'sail-{n}-block.png',optimize=True)
    recipe(f'sail-{n}',f"The FIRST picture is the exact layout: a wide panorama between two solid black bars. Keep both black bars exactly where they are, pure flat black, and paint only the band between them, edge to edge. Use the second picture only for pixel style. A very wide sea voyage panorama for a storybook adventure, seen from the side. At the far left end: {left}. At the far right end: {right}. Between them a wide open sparkling sea with soft waves filling the lower half of the band, completely empty: no boats, no characters. The sky changes smoothly from left to right: {sky}. No text.",[f'art/src/sail-{n}-block.png','art/src/isle.png'],band=[256,512])
# The three number levels a new game can have, and the sign for sharing out.
sheet('levels',3,2,['lv-1','lv-2','lv-3','divide','pw-split','-'],{'lv-1':46,'lv-2':56,'lv-3':64,'divide':18,'pw-split':28},
  'Five bold clear game objects and one empty cell. No purple, pink or magenta anywhere. In reading order: a tiny cheerful green sprout with two round leaves growing from a small mound of brown earth, short; a young round-topped green tree with a few red apples on a small mound of brown earth, medium height; a mighty old oak tree with a thick trunk, a huge full green crown and golden acorns on a mound of brown earth, tall and wide; a plain division sign made of one thick horizontal bar with one round dot above it and one round dot below it, solid dark navy blue; a round blue and silver shield divided into two halves by a wide golden zigzag line down its middle. The last cell is empty.',['art/src/things.png'],flat=['divide'])
# ---- 0.5.0: things standing on the battlefields, a column for each land. tall: one square. wide: two side by side. pool: three by two. snag: can be stepped through, not stopped on.
KINDS=('tall','wide','pool','snag')
sheet('ground',5,4,[f'g{i}-{k}' for k in KINDS for i in range(1,6)],{**{f'g{i}-{k}':h for i in range(1,6) for k,h in zip(KINDS,(37,22,42,12))}},
  'Twenty bold clear landscape objects for a battlefield map seen from high above at a slight angle, each one compact and chunky. No purple, pink or magenta anywhere. Each COLUMN is one land. Columns left to right: spring meadow, summer beach, autumn woods, snowy winter, wizard tower. '
  'Row 1, one tall thing each, upright, clearly taller than wide: a round leafy green tree with small white blossoms; a short leafy palm tree with a thick trunk; a round orange maple tree; a dark green fir tree heavy with snow; a grey stone pillar with a gold band and a broken top. '
  'Row 2, one long low thing each, exactly twice as wide as it is tall: a mossy fallen log with a mushroom; a long smooth sandstone boulder with a starfish; a neat stack of cut brown logs; a long block of pale blue ice; a tumbled low wall of grey stone bricks. '
  'Row 3, one pool each, a flat rounded shape lying on the ground, slightly wider than tall and filling its cell, with a thin rim: a clear blue pond with two lily pads and a grassy rim; a turquoise tide pool with a sandy rim; a blue pond with floating orange leaves and a brown earth rim; a dark blue hole of open water with a cracked white ice rim; a deep starry midnight-blue magic pool with a gold rim. '
  'Row 4, one low prickly patch each, flat and wide, half as tall as it is wide: a low tangle of green brambles with small thorns; a cluster of little spiky dark sea urchins; a low tangle of brown bramble with red berries; a cluster of short pale blue ice spikes; a cluster of small brass gears lying on the ground with their teeth up.',['art/src/quest.png'],flat=[f'g{i}-{k}' for i in range(1,6) for k in ('wide','pool')])
# ---- 0.6.0: the phoenix flaps up a tornado, a stronger kind with each promotion
TW=[('gust','wind: pale blue-white swirling air with little leaves and feathers'),('blaze','fire: swirling orange, red and yellow flames with glowing sparks'),('frost','ice: swirling pale blue frost full of snowflakes and rounded ice crystals'),('rocks','rocks: swirling sandy brown dust full of flying grey and brown boulders'),('storm','thunder: a swirling dark blue storm cloud with bright yellow lightning bolts and bands of rainbow light')]
sheet('twisters',5,3,['tw-'+n for n,_ in TW]+[f'tw-{n}-b' for n,_ in TW]+['ui-'+n for n,_ in TW],{**{f'tw-{n}{b}':104 for n,_ in TW for b in ('','-b')},**{f'ui-{n}':26 for n,_ in TW}},
  'Fifteen bold tornadoes for a side-view fantasy battle, each a complete funnel, wide at the top and narrow at the bottom, taller than it is wide, solid and chunky with dark outlines, friendly and not scary, no faces. No purple, pink or magenta anywhere. Five columns: '+'; '.join(f'column {i+1} is made of {d}' for i,(_,d) in enumerate(TW))+'. Row 1: the big detailed tornado leaning slightly left. Row 2: the same big tornado a moment later, its bands turned and leaning slightly right, same size. Row 3: a very simple chunky icon of the same tornado with only three or four thick bands.',['art/src/effects.png'],tol=48)
who,looks=TEAM['ember']; each=' '.join(f"Column {i+1}: {l}." for i,l in enumerate(looks))
sheet('flap-ember',5,2,[f'ember-{i}-{p}' for p in ('lift','flap') for i in range(5)],{f'ember-{i}-{p}':h for p,h in (('lift',112),('flap',92)) for i in range(5)},
  f"The reference sheet shows this exact character in five costumes, left to right. Draw the same five costumes in two new action poses, large detailed battle sprites, facing RIGHT, the same body scale in every cell. No motion lines, no loose marks. {who}. {each} Row 1: hovering in the air with both wings raised high and spread wide above its head, about to flap. Row 2: hovering in the air having just swept both big wings hard forward and down to the RIGHT, wing feathers spread like fans, tail streaming behind to the left.",['art/src/fight-ember.png'],tol=48)
# ---- 0.7.0: two players together. Whoever's battle it is wears blue, the friend who joins wears orange
sheet('together',4,4,['pal-0','pal-1','ring-0','ring-1','corner-0','corner-1','ui-friends','ui-duo','ui-give','ui-type','ui-yes','ui-no','ui-offline','ui-wait','ui-mine','ui-part'],
  {'default':28,'pal-0':20,'pal-1':20,'ring-0':13,'ring-1':13,'corner-0':34,'corner-1':34,'ui-duo':84,'ui-friends':30,'ui-give':44,'ui-type':44,'ui-offline':26,'ui-wait':22,'ui-mine':24,'ui-part':30},
  'Sixteen bold clear game objects. No purple, pink or magenta anywhere. In reading order: a round royal blue badge with a white star; the same round badge in bright orange with a white star; a flat thin royal blue ring lying on the ground seen at a low angle, a wide ellipse with an empty middle, like a hoop; the same flat ring in bright orange; an L-shaped picture-frame corner ornament for the TOP LEFT corner, royal blue with gold trim and a small star, one arm going right and one arm going down; the same TOP LEFT corner ornament in bright orange with gold trim; two hands giving a high five with a small spark; two small heroes standing back to back ready for adventure, on the left a copper-haired boy with a blue cape, on the right a copper-haired boy with an orange cape, wooden swords crossed above their heads; a golden ticket with a star and sound waves coming out of it, being held up; a golden ticket with a blank line and a blue pencil writing on it; a round green sign with a thick white check mark; a round red sign with a thick white cross; a small grey rain cloud with a broken link of chain; a small wooden hourglass with blue sand; a pointing hand in a white glove pressing a round red button; a wooden door standing open with an arrow going out.',['art/src/things.png','art/src/walk-rowan.png'],tol=48,flat=['corner-0','corner-1','ring-0','ring-1','ui-part','ui-wait'])
# ---- 0.7.1: blocks to count with, at four sizes from one sheet, and the picture for reaching farther
COUNT="Eight very simple, bold, clean game objects with thick dark outlines and flat bright colors. No text, no numbers, no letters anywhere. No purple, pink or magenta. In reading order: a perfectly square bright blue toy counting block seen straight from the front, with rounded corners and one small highlight; the very same square block in bright orange; the very same square block in pale grey with a big thick red X across the whole of it; a blank wide rectangular plate, twice as wide as tall, pale yellow with a gold rim, completely empty; the same blank wide rectangular plate, pale green with a dark green rim, completely empty; the same blank wide rectangular plate, pale sky blue with a blue rim, completely empty; a red and white round archery target with an arrow stuck in its middle; one long thick horizontal golden arrow with a point at both ends."
for tag,px in [('',17),('-m',14),('-s',11),('-xs',9)]:
    names=[n+tag for n in ['cube-a','cube-b','cube-x']]+(['plate-10','plate-100','plate-n','ui-target','-'] if not tag else ['-']*5)
    sheet('count'+tag,4,2,names,{'default':px,'plate-10':17,'plate-100':17,'plate-n':17,'ui-target':24},COUNT,['art/src/things.png'],tol=48,flat=[n for n in names if n[0] in 'cp'])
    if tag and (not ONLY or 'count'+tag in ONLY): p=REC/f'count{tag}.json'; p.write_text(json.dumps({**json.loads(p.read_text()),'sheet':'count.png'},indent=1,ensure_ascii=False)+'\n')
