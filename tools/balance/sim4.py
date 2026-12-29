import random,heapq,sys,collections,statistics as st,re
from multiprocessing import Pool
import sim3 as o
K=dict(o.K)
for k in K:  # bigger maps: monsters a step quicker
    a=K[k];K[k]=(a[0]+1,)+a[1:]
GIFT=o.GIFT
def M(w,h,*ops):
    g=[['.']*w for _ in range(h)]
    for c,x0,y0,x1,y1 in ops:
        for y in range(y0,y1+1):
            for x in range(x0,x1+1):g[y][x]=c
    return [''.join(r) for r in g]
p=lambda c,*xy:[(c,x,y,x,y) for x,y in xy]
B={
1:dict(name='First Meadow',land=1,before=0,rows=M(10,10,*p('T',(3,1),(4,1),(7,1),(2,7),(8,7),(8,8),(5,8)),('~',0,9,3,9),*p(',',(5,3),(6,3))),mon=[(8,2,'Mudlump',1),(9,1,'Mudlump',2)]),
2:dict(name='Brook',land=1,before=1,rows=M(12,10,('~',5,0,5,9),('.',5,4,5,4),('.',5,7,5,7),*p('T',(2,1),(3,1),(8,1),(9,1),(3,8),(9,8),(10,8)),(',',4,3,4,3),(',',6,6,7,7)),mon=[(7,4,'Mudlump',1.5),(8,6,'Thornling',1.5),(7,2,'Mudlump',1)]),
3:dict(name='Bramble Hollow',land=1,before=1,rows=M(12,12,(',',4,2,6,9),('.',5,5,6,6),('T',3,0,5,1),('T',3,10,6,11),('T',9,1,10,2),('T',9,9,10,10),*p('T',(2,3),(7,3),(7,8))),mon=[(6,4,'Thornling',1.5),(6,7,'Mudlump',1.5),(8,5,'Mudlump',1),(10,6,'BrambleBoar',2.5)]),
4:dict(name='Quarry',land=2,before=1,rows=M(14,12,('#',6,0,6,11),*p('o',(6,3),(6,8)),(',',2,2,4,3),(',',8,4,10,7),('^',9,1,11,2),('^',9,9,11,10),('^',3,9,4,10)),mon=[(8,3,'Snapper',1.5),(8,8,'Snapper',1.5),(9,5,'Sunbug',1),(11,4,'Snapper',1),(11,7,'Sunbug',1)]),
5:dict(name='Sunny Shore',land=2,before=2,rows=M(14,14,('~',4,5,9,8),(',',3,4,10,4),(',',3,9,10,9),(',',10,4,11,9),('^',5,0,6,1),('^',5,12,6,13),('~',12,0,13,1),('~',12,12,13,13)),mon=[(7,3,'Snapper',1.5),(7,10,'Snapper',1.5),(6,6,'Sunbug',1),(10,3,'Snapper',1),(10,10,'Sunbug',1),(12,6,'KingSnapper',2.5)]),
6:dict(name='Red Woods',land=3,before=2,rows=M(16,13,('T',4,0,5,3),('T',4,8,5,12),('T',7,4,8,7),('T',10,0,11,2),('T',10,9,11,12),('T',12,5,13,6),(',',6,1,8,2),(',',6,9,8,10),(',',10,4,11,7)),mon=[(6,4,'Gourdling',1.5),(6,7,'Gourdling',1.5),(9,2,'Leafcrow',1),(9,9,'AcornSlinger',1),(13,3,'Leafcrow',1),(13,8,'Gourdling',1.5),(14,5,'AcornSlinger',1.5)]),
7:dict(name='Windy Ridge',land=3,before=1,rows=M(16,14,('^',4,2,5,4),('^',4,9,5,11),(',',7,5,9,8),('^',10,1,12,2),('^',10,11,12,12),('#',7,0,8,1),('#',7,12,8,13),(',',12,5,13,8)),mon=[(7,3,'Leafcrow',1),(7,10,'Leafcrow',1),(8,6,'Gourdling',1.5),(11,4,'AcornSlinger',1.5),(11,9,'Gourdling',1.5),(14,5,'Gourdling',1),(14,8,'AcornSlinger',1.5)],feature='wind'),
8:dict(name='Harvest Field',land=3,before=1,rows=M(18,14,(',',4,1,6,3),(',',4,10,6,12),(',',8,5,10,8),('#',7,1,7,3),('#',7,10,7,12),(',',12,1,14,3),(',',12,10,14,12),('T',11,0,11,1),('T',11,12,11,13)),mon=[(6,5,'Gourdling',1.5),(6,8,'Gourdling',1.5),(9,3,'Leafcrow',1),(9,10,'AcornSlinger',1),(12,5,'Gourdling',1),(12,8,'AcornSlinger',1.5),(15,4,'Leafcrow',1),(16,7,'Scarecrow',2.5)]),
9:dict(name='Frozen Lake',land=4,before=2,rows=M(18,16,('~',7,3,11,6),('~',7,9,11,12),(',',3,1,5,4),(',',3,11,5,14),(',',8,7,10,8),(',',13,2,15,5),(',',13,10,15,13),('^',8,0,9,1),('^',8,14,9,15)),mon=[(7,2,'Nipper',1.5),(7,13,'Nipper',1.5),(6,7,'Nipper',1),(9,8,'Nipper',1.5),(12,3,'Nipper',1),(12,12,'Nipper',1),(12,7,'SnowLobber',1.5),(15,6,'SnowLobber',1),(16,9,'Nipper',1.5)]),
10:dict(name='Blizzard Pass',land=4,before=2,rows=M(20,16,('^',5,0,8,3),('^',5,12,8,15),(',',4,5,7,10),('.',6,7,7,8),('#',10,0,10,4),('#',10,11,10,15),('^',12,2,14,4),('^',12,11,14,13),(',',11,6,14,9),(',',16,3,17,5),(',',16,10,17,12)),mon=[(7,6,'Nipper',1.5),(7,9,'Nipper',1.5),(9,7,'SnowLobber',1),(12,6,'Nipper',1),(12,9,'Nipper',1),(14,7,'SnowLobber',1.5),(16,6,'Nipper',1.5),(16,9,'Nipper',1),(18,8,'FrostBear',2.5)],feature='blizzard'),
11:dict(name='Tower Stair',land=5,before=3,rows=M(20,16,('#',6,0,6,4),('#',6,11,6,15),(',',3,5,5,7),(',',7,8,9,11),(',',7,2,9,4),('#',12,0,12,2),('#',12,6,12,9),('#',12,13,12,15),(',',10,5,11,10),(',',14,3,16,6),(',',14,9,16,12)),mon=[(7,6,'Clockling',1),(7,10,'Clockling',1),(9,3,'Kite',1),(9,12,'Kite',1),(13,4,'Clockling',1),(13,11,'Clockling',1),(15,7,'Kite',1.5),(17,8,'Clockling',1.5)],feature='season-swap'),
12:dict(name='Top of the Tower',land=5,before=2,rows=M(22,16,(',',4,2,7,5),(',',4,10,7,13),(',',13,2,16,5),(',',13,10,16,13),('#',9,3,10,4),('#',9,11,10,12),('^',11,0,12,1),('~',11,14,12,15)),mon=[(8,6,'Clockling',1),(8,9,'Clockling',1),(11,5,'Kite',1),(11,10,'Kite',1),(14,8,'Clockling',1),(17,6,'Kite',1),(19,8,'Morwick',1.2)],feature='four-bubbles'),
}
R={1:M(10,10,('T',4,1,5,2),(',',4,6,5,7),*p('T',(8,8),(2,8))),2:M(10,10,('^',4,1,5,2),(',',4,6,5,7),('~',8,8,9,9)),3:M(12,10,('T',4,1,5,2),(',',5,5,6,7),('T',9,8,10,9)),
4:M(12,12,('^',4,2,5,3),(',',5,6,6,8),('~',8,9,10,10)),5:M(14,12,('#',6,2,6,4),(',',5,7,7,8),('#',9,8,9,10),(',',9,2,10,4))}
RS={1:[(6,4),(7,6)],2:[(6,4),(7,6)],3:[(7,3),(8,5),(7,7)],4:[(7,4),(8,6),(7,8)],5:[(8,4),(9,6),(8,8)]}
RM={L:v for L,v in o.RM.items()};REF=o.REF;RREF=o.RREF
WAKE=6
C=dict(Rowan=(1,3,7,6,1,('p','m'),{}),Posy=(2,2,5,5,2,('p','r'),{}),Thimble=(3,4,7,5,1,('p','h'),{'^':1}),Bristle=(4,3,6,6,1,('p','m'),{'T':1,',':1}),
 Ember=(5,3,5,7,2,('p','m'),{}),Linnet=(6,3,5,6,3,('r','p'),{'T':1}),Moss=(8,3,8,5,1,('p','m'),{',':1}),Crank=(9,4,9,5,3,('p','h'),{',':1,'T':3,'^':3}))
FLY={'Ember'}
def spots(h,n):
    m=h//2;a=[(1,m),(1,m-1),(2,m+1),(2,m-2),(0,m+1),(0,m-2),(1,m+2),(1,m-3)]
    return a[:n]
def stats(n,t,pick):
    _,p,h,m,r,pr,_c=C[n];tier=min(2,t//19)
    p+=sum(t>=19*q+7 for q in range(3));h+=sum(t>=19*q+z for q in range(3) for z in(7,15))
    if tier:p+=pr[pick]=='p';m+=pr[pick]=='m';r+=pr[pick]=='r';h+=2*(pr[pick]=='h')
    return p,min(h,16),m,r
class U:pass
dist=lambda a,b:abs(a[0]-b[0])+abs(a[1]-b[1])
def walk(u,g,un,lim=999):
    W,H=len(g[0]),len(g)
    foe={(v.x,v.y) for v in un if v.hp>0 and v.side!=u.side};D={(u.x,u.y):0};P={};q=[(0,u.x,u.y)]
    while q:
        d,x,y=heapq.heappop(q)
        if d>D[x,y]:continue
        for n in((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
            if not(0<=n[0]<W and 0<=n[1]<H) or n in foe:continue
            t=g[n[1]][n[0]]
            if t in'#o' or(t=='~' and not u.fly):continue
            c=1 if u.fly or t in'.~' else u.cost.get(t,2)
            if d+c<D.get(n,999) and d+c<=lim:D[n]=d+c;P[n]=(x,y);heapq.heappush(q,(d+c,*n))
    return D,P
def fight(rows,mon,team,land,skill,wander,feature='',seen=None):
    W,H=len(rows[0]),len(rows);g=[list(r) for r in rows];rock={(x,y):2 for y in range(H) for x in range(W) if g[y][x]=='o'};un=[]
    for (n,t,pk),s in zip(team,spots(H,len(team))):
        u=U();u.side=0;u.n=n;u.p,u.mx,u.m,u.r=stats(n,t,pk);u.p+=GIFT[land];u.hp=u.mx;u.x,u.y=s;u.fly=n in FLY;u.cost=C[n][6];un.append(u)
    if feature=='sleepy': un[0].m=3
    low=min(u.p for u in un)
    for x,y,k,(ref,hits) in mon:
        u=U();u.side=1;u.k=k;u.m,u.r,u.b,u.fly,nr,_=K[k]
        if feature=='sleepy': u.m=2
        a,b,c,d=nr;t=random.randint(a,b);z=random.randint(c,d);u.num=(t,max(z,1-(low*t if t else low)))
        u.hp=u.mx=max(1,round(o.dmg(ref+GIFT[land],u.num)*hits));u.x,u.y=x,y;u.cost={};u.awake=False;u.ph=4 if k=='Morwick' else 1;un.append(u)
    al=lambda s:[u for u in un if u.side==s and u.hp>0]
    goes=naps=asked=missed=rnd=bonk=walkonly=0;quiet=0
    while al(1):
        rnd+=1
        if rnd>600:return None
        a=[u for u in un if u.side==0];b=al(1);order=[];att0=asked
        aw=[u for u in b if u.awake]
        for i in range(max(len(a),len(b))):order+=a[i:i+1]+b[i:i+1]
        for u in order:
            if u.hp<=0:continue
            foes=al(1-u.side)
            if not foes:break
            if u.side==1 and not u.awake:
                if any(dist((u.x,u.y),(f.x,f.y))<=WAKE for f in foes):u.awake=True
                else:continue
            if u.side==0:goes+=1
            wd=u.side==0 and random.random()<wander
            D,P=walk(u,g,un,u.m if wd else 999);occ={(v.x,v.y) for v in un if v.hp>0 and v is not u};t=None
            fp=[(f.x,f.y) for f in foes];near=lambda c:any(abs(c[0]-q[0])+abs(c[1]-q[1])<=u.r for q in fp)
            if wd:
                u.x,u.y=random.choice([c for c in D if c not in occ]);f=[f for f in foes if dist((u.x,u.y),(f.x,f.y))<=u.r];t=random.choice(f) if f else None
            else:
                sq=[c for c in D if near(c)];far=[c for c in sq if c not in occ] or sq
                if far:
                    c=min(far,key=lambda c:(D[c],c))
                    while D[c]>u.m or c in occ and c!=(u.x,u.y):c=P[c]
                    u.x,u.y=c
                    f=[f for f in foes if dist(c,(f.x,f.y))<=u.r]
                    if f:t=min(f,key=lambda f:(dist((f.x,f.y),c),f.hp))
                elif rock and u.side==0:
                    ok=[c for c in D if D[c]<=u.m and c not in occ];u.x,u.y=min(ok,key=lambda c:min(dist(c,q) for q in rock))
            if t is None and u.side==0:
                q=[q for q in rock if dist((u.x,u.y),q)<=u.r]
                if q:
                    rock[q[0]]-=1
                    if rock[q[0]]<=0:g[q[0][1]][q[0][0]]='.';del rock[q[0]]
                else:walkonly+=1
            if t:
                if u.side==1:
                    if feature!='sleepy':z=1 if naps else u.b;t.hp-=z;bonk+=z
                else:
                    asked+=1;t.awake=True;dm=o.dmg(u.p,t.num);assert dm>=1
                    if seen is not None:seen.append((u.p,t.num,dm))
                    A,Bk=skill[land-1];steps=2 if t.num[0] and t.num[1] else 1
                    if not(naps or all(random.random()<A or random.random()<Bk for _ in range(steps))):missed+=1
                    else:
                        t.hp-=dm
                        if t.hp<=0 and t.ph>1:t.ph-=1;t.hp=t.mx
            if not al(0):
                naps+=1;occ={(v.x,v.y) for v in al(1)}
                for v in un:
                    if v.side==0:
                        v.hp=v.mx;v.x,v.y=min(((x,y) for y in range(H) for x in range(W) if g[y][x] not in'#o~' and (x,y) not in occ),key=lambda c:dist(c,(v.x,v.y)));occ.add((v.x,v.y))
                break
        quiet=0 if asked>att0 else quiet+1
        if quiet>=2 and al(1) and al(0):   # nobody attacked for two rounds: nearest sleeper comes over
            z=[u for u in al(1) if not u.awake]
            if z:min(z,key=lambda u:min(dist((u.x,u.y),(f.x,f.y)) for f in al(0))).awake=True
        if feature=='wind' and rnd%2==0:
            s=1 if rnd%4==2 else -1
            for u in sorted(al(0)+al(1),key=lambda u:-s*u.x):
                if 0<=u.x+s<W and g[u.y][u.x+s] not in'#o~' and (u.x+s,u.y) not in{(v.x,v.y) for v in al(0)+al(1)}:u.x+=s
        if feature=='season-swap' and rnd%2==0:g=[[{'.':',',',':'.'}.get(c,c) for c in r] for r in g]
    return dict(goes=goes,naps=naps,asked=asked,missed=missed,rnd=rnd,bonk=bonk,walk=walkonly)
def cost(T):return 10 if T<19 else 12 if T<38 else 12
def game(skill,wander,log):
    T={};pk={n:random.randrange(2) for n in C};dust=collections.Counter();order=[];turn=0
    def give(d):
        for n in order:
            dust[n]+=d*(2 if T[n]<T['Rowan'] else 1)
            while dust[n]>=cost(T[n]) and T[n]<57:dust[n]-=cost(T[n]);T[n]+=1
    for b,d in B.items():
        new=[n for n in C if C[n][0]==b];e0=T.get('Rowan',0);L=d['land']
        def join():
            for n in new:T[n]=min(14,T.get('Rowan',0));order.append(n)
        if b<3:join()
        for _ in range(d['before']):
            mates=order[1:];s=['Rowan']+[mates[(turn+i)%len(mates)] for i in range(min(3,len(mates)))];turn+=3
            mon=[(*xy,*random.choice(RM[L])) for xy in RS[L]]
            r=fight(R[L],[(x,y,k,(RREF[L],h)) for x,y,k,h in mon],[(n,T[n],pk[n]) for n in s],L,skill,wander,seen=log['q%d'%L])
            if r is None:log['stuck'].append('r%d'%L);return
            log['r%d'%L].append(r);give(K[mon[0][2]][5]*2)
        if b>=3:join()
        tm=[(n,T[n],pk[n]) for n in order]
        r=fight(d['rows'],[(x,y,k,(REF[b],h)) for x,y,k,h in d['mon']],tm,L,skill,wander,'sleepy' if b==1 else d.get('feature',''),log['q%d'%L])
        if r is None:log['stuck'].append(b);return
        r['pw']=st.mean(stats(*z)[0] for z in tm);r['lv']=T['Rowan'];r['low']=min(T.values());log[b].append(r);give(DUST[b]);[log['promo%d'%z].append(b) for z in(19,38) if e0<z<=T['Rowan']]
DUST={1:10,2:15,3:20,4:20,5:25,6:25,7:25,8:30,9:30,10:35,11:35,12:40}
def check():
    for k,d in [*B.items(),*[('r%d'%L,dict(rows=R[L],mon=[(*xy,'Mudlump',1) for xy in RS[L]])) for L in R]]:
        r=d['rows'];h=len(r);w=len(r[0]);assert all(len(q)==w for q in r)
        n=sum(c[0]<=k for c in C.values()) if isinstance(k,int) else 4
        for x,y in spots(h,n):assert r[y][x] not in'#o~',(k,x,y)
        occ=[(m[0],m[1]) for m in d['mon']]+spots(h,n);assert len(set(occ))==len(occ),k
        u=U();u.x,u.y=spots(h,1)[0];u.side=0;u.fly=0;u.cost={}
        D,_=walk(u,[list(q.replace('o','.')) for q in r],[])
        for x,y,kk,_h in d['mon']:assert (x,y) in D or K[kk][3],(k,x,y,kk)
def one(a):
    who,seeds=a;log=collections.defaultdict(list)
    for i in seeds:random.seed(i);game(*o.SK[who],log)
    for L in range(1,6):log['q%d'%L]=list(set(log['q%d'%L]))
    return dict(log)
if __name__=='__main__':
    check()
    with Pool(6) as pool:
        for who,N in [('knows',120),('masher',120),('learning',120),('random',int(sys.argv[1]) if len(sys.argv)>1 else 36)]:
            log=collections.defaultdict(list)
            for r in pool.map(one,[(who,range(i,N,12)) for i in range(12)],chunksize=1):
                for k,v in r.items():log[k]+=v
            ks=[k for k in [*range(1,13)]+['r%d'%i for i in range(1,6)] if log[k]];A=[x for k in ks for x in log[k]]
            print('==',who,N,'stuck',collections.Counter(log['stuck']));print('PER GAME',{k:round(sum(x[k] for x in A)/N,1) for k in('goes','walk','asked','missed','bonk','naps')},'battles',len(A)/N)
            print('promotions',{z:dict(collections.Counter(log['promo%d'%z])) for z in(19,38)},flush=True)
            if who!='learning':
                for k in ks:
                    r=log[k];g=sorted(x['goes'] for x in r);print(k,'goes',st.median(g),'p95',g[int(.95*len(g))],'naps %.2f max %d'%(st.mean(x['naps'] for x in r),max(x['naps'] for x in r)),'rounds',st.median(x['rnd'] for x in r),'power %.1f ref %d ups %d low %d'%(st.mean(x['pw'] for x in r),REF[k],st.mean(x['lv'] for x in r),min(x['low'] for x in r)) if 'lv' in r[0] else '')
            if who=='knows':
                for L in range(1,6):q=log['q%d'%L];print('land',L,'power',min(x[0] for x in q),max(x[0] for x in q),'damage',min(x[2] for x in q),max(x[2] for x in q),'product',max(x[0]*x[1][0] for x in q))
