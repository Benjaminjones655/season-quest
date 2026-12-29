"""Shrinks the big paintings to game size and lays them out on a few shared pictures, so the handheld installs few files.
Run from the game folder:  python3 tools/pack.py    (needs pillow)
Writes art/maps-1.png and art/maps-2.png, their recipes, and src/places.js (where each one is)."""
import json
from pathlib import Path
from PIL import Image
SRC,ART,REC=Path('art/src'),Path('art'),Path('art/recipes')
CELL=24; places={}
def small(name,w,h): return Image.open(SRC/f'{name}.png').convert('RGB').resize((w,h),Image.BOX)
def group(items,W):
    x=y=row=0; at=[]
    for n,im,more in items:
        if x+im.width>W: x=0; y+=row; row=0
        at.append((n,im,x,y,more)); x+=im.width; row=max(row,im.height)
    return at,W,y+row
def save(name,groups):
    W=max(g[1] for g in groups); H=sum(g[2] for g in groups); sheet=Image.new('RGB',(W,H)); top=0
    for at,_,h in groups:
        for n,im,x,y,more in at: sheet.paste(im,(x,top+y)); places[n]=dict(pic=name,at=[x,top+y,im.width,im.height],**more)
        top+=h
    sheet.save(ART/f'{name}.png',optimize=True)
    every=[n for at,_,_ in groups for n,*_ in at]
    (REC/f'{name}.json').write_text(json.dumps(dict(out=f'art/{name}.png',prompt='Maps and story pictures on one sheet: '+', '.join(every)+'. Each has its own recipe with its prompt.',model='OpenAI gpt-image (built-in ImageGen), packed by tools/pack.py'),indent=1)+'\n')
    print(name,sheet.size,(ART/f'{name}.png').stat().st_size)
lands=[]
battles=[[1,2,3],[4,5],[6,7,8],[9,10],[11,12]]
for i in range(1,6):
    items=[]
    for n in [f'world-{i}',f'town-{i}',f'wild-{i}']+[f'battle-{b}' for b in battles[i-1]]:
        w,h,ox,oy=json.loads((REC/f'{n}.json').read_text())['map']
        items.append((n,small(n,w*CELL,h*CELL),dict(off=[ox,oy])))
    items.sort(key=lambda t:-t[1].height)
    lands.append(group(items,1224))
names=['dance','globes','harbor','meet-alder','ask-alder','boat']+['meet-'+k for k in ('thimble','bristle','ember','linnet','moss','crank')]+['free-'+k for k in ('spring','summer','fall','winter')]+['end-morwick','end-dance','end-home','hillside','duel-2','duel-3','duel-4','duel-5','shop-weapon','shop-item','shrine','victory']
pics=group([(n,small(n,360,240),{}) for n in names],1800)
save('maps-1',lands[:3]); save('maps-2',[*lands[3:],pics])
(ART.parent/'src/places.js').write_text('// Written by tools/pack.py: where each map and picture sits on its shared sheet.\nexport const PLACES = {\n'+',\n'.join(f"  '{k}': {json.dumps(v)}" for k,v in places.items())+'\n}\n')
