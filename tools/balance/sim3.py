import random,heapq,sys,collections,statistics as st
W,H=10,6
SPOTS=[(1,2),(0,1),(0,4),(1,3)]
# kind: steps,reach,bonk,flies,number,dust
K=dict(Mudlump=(3,1,1,0,(0,0,1,3),5),Thornling=(4,1,1,0,(0,0,1,2),5),BrambleBoar=(4,1,2,0,(0,0,-1,-1),10),
 Snapper=(3,1,1,0,(0,0,-4,-2),5),Sunbug=(5,1,1,1,(0,0,-2,-1),5),KingSnapper=(3,1,2,0,(0,0,-5,-5),10),
 Gourdling=(4,1,2,0,(0,0,-8,-5),5),Leafcrow=(5,1,1,1,(0,0,1,3),5),AcornSlinger=(3,2,1,0,(0,0,-5,-3),5),Scarecrow=(4,1,3,0,(0,0,-9,-9),10),
 Nipper=(5,1,2,0,(2,3,0,0),5),SnowLobber=(3,2,2,0,(3,4,0,0),5),FrostBear=(4,1,3,0,(2,2,0,0),10),
 Clockling=(4,1,2,0,(2,3,-6,-3),5),Kite=(5,1,2,1,(3,3,-5,-2),5),Morwick=(4,2,3,0,(2,2,-7,-7),20))
# . easy  , season ground  T woods  ^ hills  ~ water  # wall  o boulder.  monsters: x,y,kind,hits
B={
1:dict(name='First Meadow',land=1,before=0,rows=['..........','...T......','..........','......T...','..........','..........'],mon=[(5,2,'Mudlump',1),(7,3,'Mudlump',2)]),
2:dict(name='Brook',land=1,before=1,rows=['....~.....','....~..T..','..........','....~.....','....~..T..','....~~~...'],mon=[(6,2,'Mudlump',1.5),(7,3,'Thornling',1.5),(6,0,'Mudlump',1)]),
3:dict(name='Bramble Hollow',land=1,before=1,rows=['...,,.....','..T,,.....','....,,....','....,,....','..T.,,.T..','....,.....'],mon=[(6,1,'Thornling',1.5),(6,4,'Mudlump',1.5),(8,2,'BrambleBoar',2.5)]),
4:dict(name='Quarry',land=2,before=1,rows=['....#.....','..,.o..,..','....#.,,..','....#.,,..','..,.o.....','....#.....'],mon=[(6,1,'Snapper',1.5),(6,4,'Snapper',1.5),(8,2,'Sunbug',1)]),
5:dict(name='Sunny Shore',land=2,before=2,rows=['..,,,...~~','...,,....~','..^..,,...','..^..,,...','...,,....~','..,,,...~~'],mon=[(6,0,'Snapper',1.5),(6,5,'Snapper',1.5),(7,2,'Sunbug',1),(8,3,'KingSnapper',2.5)]),
6:dict(name='Red Woods',land=3,before=2,rows=['..TT...T..','...T..TT..','.....T....','..,....T..','..TT..T...','...T......'],mon=[(6,2,'Gourdling',1.5),(6,3,'Gourdling',1.5),(8,0,'Leafcrow',1),(8,4,'AcornSlinger',1.5)]),
7:dict(name='Windy Ridge',land=3,before=1,rows=['..........','..^..,,...','....,,....','....,,....','..^..,,...','..........'],mon=[(7,1,'Leafcrow',1),(6,2,'Gourdling',1.5),(7,4,'AcornSlinger',1.5),(6,5,'Gourdling',1.5)],feature='wind'),
8:dict(name='Harvest Field',land=3,before=1,rows=['..,,......','..,,..#...','.....,,...','.....,,...','..,,..#...','..,,......'],mon=[(6,0,'Gourdling',1.5),(6,5,'Gourdling',1.5),(7,2,'AcornSlinger',1.5),(8,3,'Scarecrow',2.5)]),
9:dict(name='Frozen Lake',land=4,before=2,rows=['..,,......','....~~.,,.','..,....,,.','.......~~.','..,.~~....','..,,......'],mon=[(6,0,'Nipper',1.5),(6,2,'Nipper',1.5),(6,5,'Nipper',1.5),(8,2,'SnowLobber',1.5)]),
10:dict(name='Blizzard Pass',land=4,before=2,rows=['..,,.^....','...,,^.,..','.....,,...','.....,,...','...,,^.,..','..,,.^....'],mon=[(6,1,'Nipper',1.5),(6,4,'Nipper',1.5),(7,2,'SnowLobber',1.5),(8,3,'FrostBear',2.5)],feature='blizzard'),
11:dict(name='Tower Stair',land=5,before=3,rows=['..,,...,,.','...#..#...','....,,....','....,,....','...#..#...','..,,...,,.'],mon=[(6,0,'Clockling',1.5),(6,2,'Clockling',2),(6,5,'Clockling',1.5),(8,2,'Kite',1.5)],feature='season-swap'),
12:dict(name='Top of the Tower',land=5,before=2,rows=['..........','..,,..,,..','..........','..........','..,,..,,..','..........'],mon=[(6,1,'Clockling',1.5),(6,4,'Clockling',1.5),(7,2,'Morwick',1.2)],feature='four-shields'),
}
R={1:['..........','...,......','.....T....','..,.......','......,...','..........'],
2:['..........','...,,.....','.....^....','..,...,...','......,...','..........'],
3:['..........','...T......','.....,,...','..T.......','......T...','..........'],
4:['..........','...,,.....','.....^....','..,...,...','......,...','..........'],
5:['..........','...,......','.....#....','..,...,...','......,...','..........']}
RS=[(6,1),(7,3),(6,4)]
RM={1:[('Mudlump',1.5),('Thornling',1.5)],2:[('Snapper',1.5),('Sunbug',1)],3:[('Gourdling',1.5),('Leafcrow',1),('AcornSlinger',1.5)],4:[('Nipper',1.5),('SnowLobber',1.5)],5:[('Clockling',1.5),('Kite',1.5)]}
RN={1:2,2:2,3:3,4:3,5:3}
REF={1:3,2:3,3:3,4:4,5:4,6:4,7:5,8:5,9:5,10:5,11:6,12:6} # usual power, sets hearts
RREF={1:3,2:4,3:4,4:5,5:6}
GIFT={1:0,2:3,3:10,4:0,5:0}
# joins, power, hearts, steps, reach, promo1, slow-ground costs
C=dict(Rowan=(1,3,6,5,1,('p','m'),{}),Posy=(2,2,5,4,2,('p','r'),{}),Bristle=(3,3,6,5,1,('p','m'),{'T':1,',':1}),
 Hob=(4,4,7,4,1,('p','h'),{'^':1}),Clover=(5,3,8,6,1,('p','h'),{'T':3,'^':3,',':3}),Linnet=(6,3,5,5,3,('r','p'),{'T':1}),
 Moss=(8,3,7,4,1,('p','m'),{',':1}),Barnaby=(9,4,8,4,1,('p','h'),{}))
def dmg(p,q):return (p*q[0] if q[0] else p)+q[1]
def pick(k,low):
    a,b,c,d=K[k][4];t=random.randint(a,b);z=random.randint(c,d)
    return t,max(z,1-(low*t if t else low))
def hearts(ref,q,hits):return max(1,round(dmg(ref,q)*hits))
def stats(n,t,pick):
    _,p,h,m,r,pr,_c=C[n];tier=min(2,t//19)
    p+=sum(t>=19*q+7 for q in range(3));h+=sum(t>=19*q+z for q in range(3) for z in(7,15))
    if tier:
        p+=pr[pick]=='p';m+=pr[pick]=='m';r+=pr[pick]=='r';h+=2*(pr[pick]=='h')
    return p,min(h,15),m,r
class U:pass
def sees(a,x,y,b):return abs(x-b.x)+abs(y-b.y)<=a.r
def walk(u,g,un):
    foe={(v.x,v.y) for v in un if v.hp>0 and v.side!=u.side};D={(u.x,u.y):0};P={};q=[(0,u.x,u.y)]
    while q:
        d,x,y=heapq.heappop(q)
        if d>D[x,y]:continue
        for n in((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
            if not(0<=n[0]<W and 0<=n[1]<H) or n in foe:continue
            t=g[n[1]][n[0]]
            if t in'#o' or(t=='~' and not u.fly):continue
            c=1 if u.fly or t in'.~' else u.cost.get(t,2)
            if d+c<D.get(n,999):D[n]=d+c;P[n]=(x,y);heapq.heappush(q,(d+c,*n))
    return D,P
OPN=None
def fight(rows,mon,team,land,skill,wander,feature='',seen=None):
    g=[list(r) for r in rows];rock={(x,y):2 for y in range(H) for x in range(W) if g[y][x]=='o'};un=[]
    for (n,t,pk),s in zip(team,SPOTS):
        u=U();u.side=0;u.n=n;u.p,u.mx,u.m,u.r=stats(n,t,pk);u.p+=GIFT[land];u.hp=u.mx;u.x,u.y=u.home=s;u.fly=0;u.cost=C[n][6];un.append(u)
    low=min(u.p for u in un)
    for x,y,k,(ref,hits) in mon:
        u=U();u.side=1;u.k=k;u.m,u.r,u.b,u.fly,nr,_=K[k];u.num=pick(k,low);hp=hearts(ref+GIFT[land],u.num,hits);u.hp=u.mx=hp;u.x,u.y=x,y;u.cost={};u.ph=4 if feature=='four-shields' and k=='Morwick' else 1;un.append(u)
    al=lambda s:[u for u in un if u.side==s and u.hp>0]
    goes=naps=asked=missed=rnd=bonk=0
    while al(1):
        rnd+=1
        if rnd>400:return None
        a=[u for u in un if u.side==0];b=al(1);order=[]
        for i in range(max(len(a),len(b))):order+=a[i:i+1]+b[i:i+1]
        for u in order:
            if u.hp<=0:continue
            foes=al(1-u.side)
            if not foes:break
            D,P=walk(u,g,un);occ={(v.x,v.y) for v in un if v.hp>0 and v is not u}
            ok=[c for c in D if D[c]<=u.m and c not in occ];t=None
            if u.side==0:goes+=1
            if u.side==0 and random.random()<wander:
                u.x,u.y=random.choice(ok);f=[f for f in foes if sees(u,u.x,u.y,f)];t=random.choice(f) if f else None
            else:
                far=[c for c in D if c not in occ and any(sees(u,*c,f) for f in foes)] or [c for c in D if any(sees(u,*c,f) for f in foes)]
                if far:
                    c=min(far,key=lambda c:(D[c],c))
                    while D[c]>u.m or c in occ and c!=(u.x,u.y):c=P[c]
                    u.x,u.y=c
                    f=[f for f in foes if sees(u,*c,f)]
                    if f:t=min(f,key=lambda f:(abs(f.x-u.x)+abs(f.y-u.y),f.hp))
                elif rock and u.side==0:
                    c=min(ok,key=lambda c:min(abs(c[0]-q[0])+abs(c[1]-q[1]) for q in rock));u.x,u.y=c
            if t is None and u.side==0:
                q=[q for q in rock if abs(u.x-q[0])+abs(u.y-q[1])<=u.r]
                if q:
                    rock[q[0]]-=1
                    if rock[q[0]]<=0:g[q[0][1]][q[0][0]]='.';del rock[q[0]]
            if t:
                if u.side==1:
                    if feature!='sleepy':z=1 if naps else u.b;t.hp-=z;bonk+=z
                else:
                    asked+=1;dm=dmg(u.p,t.num);assert dm>=1,(u.n,u.p,t.k)
                    if seen is not None:seen.append((u.p,t.num,dm))
                    easy=naps>0
                    A,Bk=skill[land-1];steps=2 if t.num[0] and t.num[1] else 1
                    good=easy or all(random.random()<A or random.random()<Bk for _ in range(steps))
                    if not good:missed+=1
                    else:
                        t.hp-=dm
                        if t.hp<=0 and t.ph>1:t.ph-=1;t.hp=t.mx
            if not al(0):
                naps+=1;occ={(v.x,v.y) for v in al(1)}
                for v in un:
                    if v.side==0:
                        v.hp=v.mx;v.x,v.y=min(((x,y) for y in range(H) for x in range(W) if g[y][x] not in'#o~' and (x,y) not in occ),key=lambda c:abs(c[0]-v.home[0])+abs(c[1]-v.home[1]));occ.add((v.x,v.y))
                break
        if feature=='wind' and rnd%2==0:
            s=1 if rnd%4==2 else -1
            for u in sorted(al(0)+al(1),key=lambda u:-s*u.x):
                if 0<=u.x+s<W and g[u.y][u.x+s] not in'#o~' and (u.x+s,u.y) not in{(v.x,v.y) for v in al(0)+al(1)}:u.x+=s
        if feature=='season-swap' and rnd%2==0:g=[[{'.':',',',':'.'}.get(c,c) for c in r] for r in g]
    return dict(goes=goes,naps=naps,asked=asked,missed=missed,rnd=rnd,bonk=bonk)
C1,C2=10,10
def game(skill,wander,log):
    T={};pk={n:random.randrange(2) for n in C};dust=collections.Counter();order=[]
    def give(d):
        for n in order:
            dust[n]+=d*(2 if T[n]<T['Rowan'] else 1)
            while dust[n]>=(C1 if T[n]<19 else C2) and T[n]<57:dust[n]-=C1 if T[n]<19 else C2;T[n]+=1
    def team(b,new):
        if len(order)<=4:s=order
        else:
            s=[n for n in order if n!='Rowan' and n not in new and not(b==5 and n=='Hob')];random.shuffle(s);s=(['Rowan']+new+s)[:4]
        return [(n,T[n],pk[n]) for n in s]
    for b,d in B.items():
        new=[n for n in C if C[n][0]==b]
        e0=T.get('Rowan',0)
        def join():
            for n in new:T[n]=min(14,T.get('Rowan',0));order.append(n)
        if b<3:join()
        for _ in range(d['before']):
            L=d['land'];mon=[(*RS[i],*random.choice(RM[L])) for i in range(RN[L])]
            r=fight(R[L],[(x,y,k,(RREF[L],h)) for x,y,k,h in mon],team(b,[]),L,skill,wander,seen=log['q%d'%L])
            if r is None:log['stuck'].append(('r',L));return
            log['r%d'%L].append(r);give(sum(K[k][5] for _,_,k,_ in mon))
        if b>=3:join()
        r=fight(d['rows'],[(x,y,k,(REF[b],h)) for x,y,k,h in d['mon']],team(b,new),d['land'],skill,wander,'sleepy' if b==1 else d.get('feature',''),log['q%d'%d['land']])
        if r is None:log['stuck'].append(b);return
        r['pw']=st.mean(stats(*z)[0] for z in team(b,new));r['lv']=T['Rowan'];r['low']=min(T.values());log[b].append(r);e=T['Rowan'];give(sum(K[k][5] for _,_,k,_ in d['mon']));[log['promo%d'%z].append(b) for z in(19,38) if e0<z<=T['Rowan']]
SK={'knows':([(1,1)]*5,0),'learning':([(.8,.9),(.7,.8),(.6,.7),(.5,.6),(.4,.5)],0),'masher':([(1/3,.5)]*5,0),'random':([(1/3,.5)]*5,1)}
def check():
    for b,d in B.items():
        assert len(d['rows'])==H and all(len(r)==W for r in d['rows']),b
        for s in SPOTS:assert d['rows'][s[1]][s[0]] not in'#o~',(b,s)
        occ=[(m[0],m[1]) for m in d['mon']];assert len(set(occ))==len(occ)
        for x,y,k,h in d['mon']:assert d['rows'][y][x] not in'#o' and(d['rows'][y][x]!='~'or K[k][3]),(b,x,y,k)
    for L,r in R.items():
        assert len(r)==H and all(len(q)==W for q in r)
        for x,y in SPOTS+RS:assert r[y][x] not in'#o~',(L,x,y)
if __name__=='__main__':
    check();who,N,off=sys.argv[1],int(sys.argv[2]),0;log=collections.defaultdict(list)
    for i in range(N):random.seed(i);game(*SK[who],log)
    m=lambda r,k:st.mean(x[k] for x in r)
    print('==',who,'stuck',collections.Counter(log['stuck']))
    ks=[k for k in [*range(1,13)]+['r%d'%i for i in range(1,6)] if log[k]]
    A=[x for k in ks for x in log[k]]
    print('PER GAME',{k:round(sum(x[k] for x in A)/N,1) for k in('goes','rnd','asked','missed','bonk','naps')},'battles',len(A)/N)
    print('Rowan promotions',{z:collections.Counter(log['promo%d'%z]) for z in(19,38)})
    if who in('knows','masher') :
        for k in ks:
            r=log[k];print(k,'goes %d p95 %d'%(st.median(x['goes'] for x in r),sorted(x['goes'] for x in r)[int(.95*len(r))]),'naps %.2f max %d'%(m(r,'naps'),max(x['naps'] for x in r)),('ref %d power %.1f ups %d low %d'%(REF[k],m(r,'pw'),m(r,'lv'),min(x['low'] for x in r)) if 'lv' in r[0] else ''))
    if who=='knows':
        for L in range(1,6):
            q=log['q%d'%L];print('land',L,'power %d-%d'%(min(x[0] for x in q),max(x[0] for x in q)),'damage %d-%d'%(min(x[2] for x in q),max(x[2] for x in q)),'median',st.median(x[2] for x in q),'biggest product',max(x[0]*x[1][0] for x in q),'different',len({x[:2] for x in q}))
