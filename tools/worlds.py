"""Carves the five travel maps and five towns into rows of characters and checks that they can be walked.
Run from the game folder:  python3 tools/worlds.py    Writes src/maps.js.

Travel maps are 30 x 20 squares, towns 21 x 14, every square 24 pixels.
  .  open ground   #  scenery   ~  water   S  arrive   X  way on   T  town gate (the village is painted above it)
  2-9, a, b, c  story battles 2 to 12   r  a monster in the way   o  a monster guarding a side path   C  chest
Towns:  W I H  doors of the weapon shop, item shop and shrine   N  a villager   E  the way out   B  building
"""
import json, re
from collections import deque
W, H = 30, 20
# rooms: name -> centre and radius; links: from, to, what stands in the middle
LANDS = [
 dict(rooms=dict(A=(5,14,3,3),B=(14,15,2,2),C=(13,7,2,2),D=(21,13,2,2),E=(21,5,2,2),F=(27,8,1,2)),
      links=['ABr','BCo','BD2','DEr','EF3'], S=(3,15), T=(5,13), X=(27,7), C=[(13,6)], water=[(0,17,12,3),(17,16,13,4)]),
 dict(rooms=dict(A=(4,4,3,3),B=(5,14,2,3),C=(12,16,2,2),D=(14,9,2,2),E=(14,3,2,1),F=(22,7,2,3),G=(26,15,2,2)),
      links=['ABr','BCo','BD4','DEo','DFr','FG5'], S=(2,5), T=(4,4), X=(27,16), C=[(12,17),(14,2)], water=[(17,14,6,6),(24,0,6,4),(0,18,9,2)]),
 dict(rooms=dict(A=(4,15,3,3),B=(4,6,2,2),C=(11,3,2,1),D=(12,11,2,2),E=(19,16,2,2),F=(20,8,2,2),G=(26,8,2,2),I=(24,2,2,1)),
      links=['ABr','BCo','BD6','EDo','DFr','FG7','GI8'], S=(2,16), T=(6,15), X=(25,1), C=[(11,2),(19,17)], water=[(7,18,6,2),(23,13,7,7)]),
 dict(rooms=dict(A=(25,15,3,3),B=(16,15,2,2),C=(16,7,2,2),D=(24,6,2,2),E=(7,14,2,2),F=(6,6,2,2),G=(10,2,2,1)),
      links=['ABr','BCo','ADo','BE9','EFr','FGa'], S=(27,16), T=(26,15), X=(11,1), C=[(16,6),(24,5)], water=[(18,18,6,2),(10,9,3,3)]),
 dict(rooms=dict(A=(14,16,4,2),B=(4,15,2,2),C=(5,8,2,2),D=(24,15,2,2),E=(14,9,3,1),F=(24,9,2,2),G=(14,3,3,1)),
      links=['ADo','ABr','BC.','CEb','EFr','GFc'], S=(11,17), T=(14,16), X=(14,2), C=[(25,16),(4,7)], water=[]),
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
    for p in [L['T'],L['X'],*L['C'],*marks]: assert p in all_,(n,p)
    story=sorted((m,p) for p,m in marks.items() if m not in 'ro')
    for i,(m,p) in enumerate(story):
        cut=flood(rows,L['S'],[p]); assert L['X'] not in cut,(n,m,'can be walked round')
        assert all(q not in cut for _,q in story[i+1:]),(n,m,'order')
        assert L['T'] in cut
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
out="// Written by tools/worlds.py. '.' is open ground; the letters are explained there.\n"
out+='export const WORLDS = ['+', '.join(rows(w) for w in worlds)+']\n'
out+='export const TOWNS = ['+', '.join(rows(w) for w in towns)+']\n'
out+='export const FIELDS = '+json.dumps({s['id']:dict(rows=s['rows'],friends=s['friends'],monsters=s['monsters'],feature=s['feature']) for s in story})+'\n'
out+='export const WILDS = '+json.dumps([dict(rows=w['rows'],friends=w['friends'],squares=w['monster_squares'],monsters=w['monsters']) for w in wild])+'\n'
open('src/maps.js','w').write(out)
