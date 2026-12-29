"""Carves the five travel maps and five towns into rows of characters and checks that they can be walked.
Run from the game folder:  python3 tools/worlds.py    Writes src/art.js.

Travel maps are 48 x 32 squares, towns 21 x 14, every square 24 pixels.
  .  open ground   #  scenery   ~  water   S  arrive   X  way on   T  town gate (the village is painted above it)
  2-9, a, b, c  story battles 2 to 12   r  a monster in the way   o  a monster guarding a side path   C  chest
  k  the monster carrying this land's quest item   g  what the item opens: gate, boulder, bridge, ice, clockwork door
Towns:  W I H  doors of the weapon shop, item shop and shrine   N  a villager   E  the way out   B  building
"""
import json, re
from collections import deque
W, H = 48, 32
# rooms: name -> centre and radius; links: from, to, what stands in the middle
LANDS = [
 dict(rooms=dict(A=(8,24,6,4),B=(21,26,4,3),C=(19,15,4,3),D=(8,9,5,4),E=(31,20,4,4),F=(29,7,5,3),G=(41,8,4,4),H=(42,20,3,4),I=(18,4,3,2)),
      links=['ABr','BCr','CDk','CIo','BE2','EFr','EHg','HG3'], S=(3,25), T=(8,23), X=(45,8), C=[(6,7),(17,4),(27,6)], water=[(0,29,26,3),(26,27,22,5),(46,3,2,10)]),
 dict(rooms=dict(A=(8,8,6,4),B=(8,22,4,4),C=(20,26,4,3),D=(22,11,4,4),E=(22,3,4,2),F=(35,9,4,4),G=(42,16,4,3),H=(38,26,6,3),I=(29,20,3,2)),
      links=['ABr','BCo','AD4','DEk','DFg','IDr','FGr','GH5'], S=(3,9), T=(8,7), X=(38,29), C=[(22,27),(21,3),(30,20)], water=[(0,13,2,19),(0,29,48,3),(25,24,6,8),(0,0,2,14)]),
 dict(rooms=dict(A=(8,24,6,4),B=(7,10,4,4),C=(19,5,4,2),D=(21,18,4,4),E=(32,26,4,3),F=(34,16,4,4),I=(30,5,3,2),G=(43,20,2,4),J=(42,6,4,4)),
      links=['ABr','BCo','AD6','EDk','DFg','FIr','FG7','GJ8'], S=(3,25), T=(9,23), X=(46,6), C=[(19,4),(33,27),(30,4)], water=[(0,29,48,3),(26,9,3,16),(46,0,2,10)]),
 dict(rooms=dict(A=(8,8,6,4),B=(8,22,4,4),C=(20,26,4,3),D=(22,12,4,4),E=(33,4,4,2),F=(35,14,4,4),G=(31,26,4,3),I=(43,8,3,4),J=(42,24,4,4)),
      links=['ABr','BCk','AD9','EDo','DFg','FGr','FIa','IJr'], S=(3,9), T=(8,7), X=(46,24), C=[(22,27),(34,4),(30,27),(43,5)], water=[(0,13,2,19),(0,29,48,3),(26,18,4,4),(46,14,2,18)]),
 dict(rooms=dict(A=(8,24,6,4),B=(8,10,4,4),C=(20,7,4,3),D=(22,21,5,4),E=(33,27,4,2),F=(36,18,4,4),G=(43,4,3,2),H=(44,23,2,4),I=(30,5,3,2)),
      links=['ABr','BCk','ADr','EDr','DFg','FIo','FHb','HGc'], S=(3,25), T=(9,23), X=(43,3), C=[(20,6),(34,28),(30,4),(6,9)], water=[(0,29,14,3)]),
]
def carve(L):
    g=[['#']*W for _ in range(H)]
    for x,y,w,h in L['water']:
        for j in range(y,min(H,y+h)):
            for i in range(x,min(W,x+w)): g[j][i]='~'
    room={}
    for k,(cx,cy,rx,ry) in L['rooms'].items():
        for j in range(cy-ry,cy+ry+1):
            for i in range(cx-rx,cx+rx+1):
                corner=abs(i-cx)==rx and abs(j-cy)==ry and rx>1 and ry>1
                if 0<i<W-1 and 0<j<H-1 and not corner: g[j][i]='.'; room[i,j]=k
    marks={}
    for a,b,m in L['links']:
        (x0,y0),(x1,y1)=L['rooms'][a][:2],L['rooms'][b][:2]
        path=[(x,y0) for x in range(x0,x1,1 if x1>x0 else -1)]+[(x1,y) for y in range(y0,y1,1 if y1>y0 else -1)]+[(x1,y1)]
        out=[p for p in path if p not in room]
        for x,y in out: g[y][x]='.'
        if m=='g': out=[p for p in out if p[1]==y0 and (p[0]+1,p[1]) in out and (p[0]-1,p[1]) in out] # on a level stretch
        if m!='.': marks[out[len(out)//2]]=m
    for (x,y),m in marks.items(): g[y][x]=m
    tx,ty=L['T']
    for j in (ty-2,ty-1):
        for i in (tx-1,tx,tx+1): g[j][i]='#'
    g[ty][tx]='T'
    for k in 'SX': x,y=L[k]; g[y][x]=k
    for x,y in L['C']: g[y][x]='C'
    return [''.join(r) for r in g],marks
def flood(rows,start,block):
    seen={start}; q=deque([start])
    while q:
        x,y=q.popleft()
        for d in ((1,0),(-1,0),(0,1),(0,-1)):
            p=(x+d[0],y+d[1])
            if p in seen or not(0<=p[1]<len(rows) and 0<=p[0]<len(rows[0])): continue
            if rows[p[1]][p[0]] in '#~BN' or p in block: continue
            seen.add(p); q.append(p)
    return seen
worlds=[]
for n,L in enumerate(LANDS,1):
    rows,marks=carve(L); all_=flood(rows,L['S'],[])
    where={m:p for p,m in marks.items()}
    for p in [L['T'],L['X'],*L['C'],*marks]: assert p in all_,(n,p)
    story=sorted((m,p) for p,m in marks.items() if m not in 'rokg')
    for i,(m,p) in enumerate(story):
        cut=flood(rows,L['S'],[p]); assert L['X'] not in cut,(n,m,'can be walked round')
        assert all(q not in cut for _,q in story[i+1:]),(n,m,'order')
        assert L['T'] in cut
    shut=flood(rows,L['S'],[where['g']]); assert where['k'] in shut and L['X'] not in shut and L['T'] in shut,(n,'quest')
    assert story[-1][1] not in shut,(n,'the last battle waits behind what the item opens')
    x,y=where['g']; assert rows[y-1][x] in '#~' and rows[y+1][x] in '#~' and rows[y][x-1]=='.'==rows[y][x+1],(n,'the way through runs left to right')
    x,y=L['X']; assert n==5 or any(rows[b][a]=='~' for a,b in ((x+1,y),(x,y+1),(x+1,y+1),(x+2,y))),(n,'the boat needs water')
    worlds.append(rows); print(n); print('\n'.join(rows))
# Buildings are 5 wide, 4 tall, with the door square just below the middle of the wall.
def town(b,npc,ex,extra=(),pond=None):
    g=[['.']*21 for _ in range(14)]
    for x in range(21): g[0][x]='#'; g[13][x]='#'
    for y in range(14): g[y][0]='#'; g[y][20]='#'
    for k,(x,y) in b.items():
        for j in range(y,y+4):
            for i in range(x,x+5): g[j][i]='B'
        g[y+4][x+2]=k
    if pond:
        x,y,w,h=pond
        for j in range(y,y+h):
            for i in range(x,x+w): g[j][i]='~'
    for x,y in extra: g[y][x]='#'
    for x,y in npc: g[y][x]='N'
    g[ex[1]][ex[0]]='E'
    rows=[''.join(r) for r in g]; seen=flood(rows,ex,[])
    for y,r in enumerate(rows):
        for x,c in enumerate(r):
            if c in 'WIH': assert (x,y) in seen
            if c=='N': assert any((x+a,y+d) in seen for a,d in((1,0),(-1,0),(0,1),(0,-1)))
    return rows
towns=[
 town(dict(W=(2,1),I=(8,1),H=(14,1)),[(6,7),(13,8),(17,10)],(10,13),[(1,12),(2,12),(19,12),(18,12),(1,11)],(3,9,4,3)),
 town(dict(I=(1,2),H=(8,1),W=(15,3)),[(5,9),(12,7),(9,11)],(3,13),[(19,12),(1,8),(13,1),(14,1)],(13,10,5,3)),
 town(dict(H=(3,1),W=(10,2),I=(15,5)),[(4,8),(9,9),(13,11)],(7,13),[(1,1),(2,1),(1,12),(19,1),(18,1),(19,12)],(2,10,3,2)),
 town(dict(W=(1,1),H=(8,2),I=(15,1)),[(4,7),(13,9),(17,8)],(17,13),[(1,12),(2,12),(7,1),(13,1),(19,12)],(5,9,5,3)),
 town(dict(I=(2,2),W=(8,1),H=(14,2)),[(6,9),(14,9),(10,8)],(10,13),[(1,1),(19,1),(1,12),(19,12),(2,12),(18,12)],None),
]
for t in towns: print('\n'.join(t)); print()
# The twelve story battles and five wayside battles come straight from the numbers in PITCH.md.
src=open('PITCH.md').read(); story,wild=[json.loads(b) for b in re.findall(r'```json\n(.*?)\n```',src,re.S)]
story[0]['monsters']=[[8,2,'Mudlump',1],[9,1,'Mudlump',2]]
rows=lambda r:'[\n'+',\n'.join("    '"+x+"'" for x in r)+'\n  ]'
head="// Written by tools/worlds.py. '.' is open ground; the letters are explained there.\n"; out=head
out+='export const WORLDS = ['+', '.join(rows(w) for w in worlds)+']\n'
out+='export const TOWNS = ['+', '.join(rows(w) for w in towns)+']\n'
out+='export const FIELDS = '+json.dumps({s['id']:dict(rows=s['rows'],friends=s['friends'],monsters=s['monsters'],feature=s['feature']) for s in story})+'\n'
out+='export const WILDS = '+json.dumps([dict(rows=w['rows'],friends=w['friends'],squares=w['monster_squares'],monsters=w['monsters']) for w in wild])+'\n'
art=open('src/art.js').read(); tail='// Written by tools/pack.py:'; a,b=art.split(tail) # between the pictures and where they sit on their sheets
open('src/art.js','w').write(a.split(head)[0]+out+tail+b)
