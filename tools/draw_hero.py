# Draws the character. Run from the repo root: python3 tools/draw_hero.py (needs Pillow)
from PIL import Image
import math, json
F=48; GROUND=46
C={'K':'#17131f','h':'#2b2230','H':'#54424f','s':'#e9b189','S':'#c4825f','l':'#f8cfa9','g':'#0f0d16','w':'#e4f1f7','e':'#2a1c20',
'T':'#c98d6b','b':'#6d4538','m':'#8c4038','W':'#f7f4ee','V':'#c9c7d8','B':'#2b5fc4','D':'#1d3f88','p':'#343749','P':'#4e5470','q':'#242635','x':'#fdfdfd','o':'#262330','O':'#4b4759','y':'#f0b429','z':'#8fc7ff','r':'#e2574c'}
C={k:tuple(int(v[i:i+2],16) for i in(1,3,5))+(255,) for k,v in C.items()}
HEAD="""
......KK.KKK.KK...
....KKhhKhhhKhhK..
...KhhhhhHhhhHhhK.
..KhhHhhHhhhHhhhK.
..KhhhhhhhhhhhhhK.
.KhhhhhhhhhhhhhhK.
.KhhhhhhshhsshhsK.
.KhhhhssssslssslK.
.KhhhSssslllllllK.
.KhsSggggggggggggK
.KsSssgwwegswwegK.
.KsSssgwwegswwegK.
..KSsssggggSggggK.
..KSssssssssSsssK.
...KSssssssssssK..
...KSSssssssmmsK..
....KSSsssssssK...
.....KKKKKKKKK....
""".split()
BACK="""
......KK.KKK.KK...
....KKhhKhhhKhhK..
...KhhhhhHhhhHhhK.
..KhhHhhHhhhHhhhK.
..KhhhhhhhhhhhhhK.
.KhhhhhhhhhhhhhhhK
.KhhhhhhhhhhhhhhhK
.KhhhhhhhhhhhhhhhK
.KhhhhhhhhhhhhhhhK
.KhhhhhhhhhhhhhhhK
KsKhhhhhhhhhhhhhKs
KSKhhhhhhhhhhhhhKS
.KKhhhhhhhhhhhhhKK
..KhhhhhhhhhhhhhK.
...KhhhhhhhhhhhK..
...KSShhhhhhhSSK..
....KSSSSSSSSSK...
.....KKKKKKKKK....
""".split()
TORSO="""
....KKSSSSSKK....
..KKWWWSSsWWWKK..
.KVWWWWWSsWWWWWK.
.KVWWWWWWBWWWWWK.
KVVWWWWWWBWWWWWWK
KVBBBBBBBBBBBBBBK
KVDBBBBBBBBBBBBBK
KVVWWWWWWVWWWWWWK
KVVWWWWWWBWWWWWWK
KVVWWWWWWVWWWWWWK
KVVVWWWWWBWWWWWWK
KVVVVWWWWVWWWWWVK
.KVVVVVWWVWWVVVK.
..KKKKKKKKKKKKK..
""".split()
TBACK=[r for r in TORSO]
TBACK[1]="..KKWWWWWWWWWKK.."; TBACK[2]=".KVWWWWWWWWWWWVK."; TBACK[0]="....KKSSSSSKK...."
TBACK=[r.replace('SsW','WWW') for r in TBACK]
for i in (3,7,8,9,10,11,12):
    r=list(TBACK[i]); r[9]='V' if r[8]=='V' else 'W'; TBACK[i]=''.join(r)
class Cv:
    def __init__(s): s.im=Image.new('RGBA',(F,F)); s.p=s.im.load()
    def put(s,x,y,c):
        if 0<=x<F and 0<=y<F: s.p[x,y]=C[c]
    def map(s,m,ox,oy,shear=None):
        for j,r in enumerate(m):
            dx=shear(j) if shear else 0
            for i,c in enumerate(r):
                if c!='.': s.put(ox+i+dx,oy+j,c)
    def limb(s,segs):
        """segs: (x0,y0,x1,y1,r0,r1,base,light,dark)"""
        M={}
        for x0,y0,x1,y1,r0,r1,b,l,d in segs:
            L=(x1-x0)**2+(y1-y0)**2 or 1e-6
            for y in range(F):
                for x in range(F):
                    t=max(0,min(1,((x-x0)*(x1-x0)+(y-y0)*(y1-y0))/L))
                    dx=x-(x0+t*(x1-x0)); dy=y-(y0+t*(y1-y0)); r=r0+t*(r1-r0)
                    if dx*dx+dy*dy<=r*r:
                        k=(dx-dy*.6)/r
                        M[x,y]=l if k>.45 else d if k<-.6 else b
        for (x,y) in list(M):
            for a,b in((1,0),(-1,0),(0,1),(0,-1)):
                if (x+a,y+b) not in M: s.put(x+a,y+b,'K')
        for (x,y),c in M.items(): s.put(x,y,c)
def ik(hx,hy,fx,fy,a=5.6,b=5.6,bend=1):
    dx,dy=fx-hx,fy-hy; d=math.hypot(dx,dy) or .01
    if d>a+b-.05: k=(a+b-.05)/d; dx*=k;dy*=k;d=a+b-.05; fx,fy=hx+dx,hy+dy
    A=math.acos(max(-1,min(1,(a*a+d*d-b*b)/(2*a*d)))); th=math.atan2(dy,dx)-bend*A
    return hx+a*math.cos(th),hy+a*math.sin(th),fx,fy
def leg(c,hx,hy,fx,fy,ang=0,far=False,bend=1):
    kx,ky,fx,fy=ik(hx,hy,fx,fy,bend=bend)
    B,L,D=('q','p','q') if far else('p','P','q')
    a=math.radians(ang); ux,uy=math.cos(a),math.sin(a)
    # shoe
    c.limb([(fx-1.6*ux-.6*uy*-1,fy+.9-1.6*uy,fx+3.6*ux,fy+.9+3.6*uy,1.9,1.6,'o','O' if not far else 'o','o')])
    if abs(ang)<15 and fy>=GROUND-3.5:
        for i in range(-3,6): c.put(round(fx)+i,round(fy+.9)+2,'V' if far else 'x')
    if not far: c.put(round(fx+1.5*ux),round(fy+.9+1.5*uy),'y')
    c.limb([(hx,hy,kx,ky,3.5,3.0,B,L,D),(kx,ky,fx+(kx-fx)*.28,fy+(ky-fy)*.28,3.0,2.6,B,L,D)])
    d=math.hypot(kx-fx,ky-fy) or 1; vx,vy=(kx-fx)/d,(ky-fy)/d
    sx,sy=fx+vx*.6,fy+vy*.6
    for t in(-1.4,-.5,.5,1.4): c.put(round(sx-vy*t),round(sy+vx*t),'V' if far else 'x')
def arm(c,sx,sy,a1,a2,far=False):
    A=math.radians(a1); ex,ey=sx+5*math.sin(A),sy+5*math.cos(A)
    Bq=math.radians(a1+a2); hx,hy=ex+5.4*math.sin(Bq),ey+5.4*math.cos(Bq)
    s=('S','s','S') if far else('s','l','S'); w=('V','W','V') if far else('W','W','V')
    c.limb([(ex,ey,hx,hy,2.0,1.7,*s),(hx,hy,hx+.4*math.sin(Bq),hy+.4*math.cos(Bq),2.2,2.2,*s)])
    q=.72
    c.limb([(sx,sy,sx+(ex-sx)*q,sy+(ey-sy)*q,2.9,3.0,*w),(sx+(ex-sx)*.95,sy+(ey-sy)*.95,ex,ey,2.7,2.6,'B','B','D')])
def face(mode):
    h=[list(r) for r in HEAD]
    def eye(r10,r11):
        for off in(7,12):
            for k in range(3): h[10][off+k]=r10[k]; h[11][off+k]=r11[k]
    if mode=='blink': eye('sss','eee')
    if mode=='happy': eye('ses','ese'); h[15][10:15]=list('mxxxm')
    if mode=='hurt': eye('ese','ses'); h[15][10:15]=list('mxxxm')
    if mode=='down': eye('sss','wwe')
    if mode=='up': eye('wwe','www')
    if mode=='open': h[15][10:14]=list('bmmb'); h[16][10:14]=list('bmmb')
    return [''.join(r) for r in h]
def pose(hx=23,hy=33,lean=0,head=(0,0),f='open0',near=(0,0,0),far=(0,0,0),an=(8,12),af=(-8,12),front_arm=True,squash=0,back=False,arms_top=False,fx=None):
    """near/far: ankle dx from hip, lift, foot angle; lean px at shoulders"""
    c=Cv(); G=GROUND-3.4
    tx,ty=hx-8,hy-11+squash
    n=len(TORSO); sh=lambda j: round(lean*(1-j/(n-1)))
    shx,shy=hx+lean,ty+4
    top=[]
    if back:
        leg(c,hx-3.5,hy,hx-3.5+far[0],G-far[1],0,False); leg(c,hx+3.5,hy,hx+3.5+near[0],G-near[1],0,False)
        arm(c,shx+7,shy,an[0],an[1]); arm(c,shx-7,shy,af[0],af[1])
        c.map(TBACK,tx,ty,sh); c.map(BACK,hx-9+lean+head[0],ty-15+head[1]); 
        return c.im
    if not arms_top: arm(c,shx+5,shy,*af,far=True)
    leg(c,hx+2,hy,hx+2+far[0],G-far[1],far[2],True)
    leg(c,hx-2,hy,hx-2+near[0],G-near[1],near[2])
    c.map(TORSO,tx,ty,sh)
    if arms_top: arm(c,shx+6,shy,*af,far=True)
    if front_arm=='behind': arm(c,shx-6,shy,*an)
    c.map(face(f),hx-8+lean+head[0],ty-15+head[1])
    if front_arm is True: arm(c,shx-5,shy,*an)
    if fx: fx(c)
    return c.im
def Z(c,x,y,n):
    for i in range(n):
        c.put(x+i,y,'z');c.put(x+i,y+n-1,'z');c.put(x+n-1-i,y+i,'z')
A={}
S=dict(near=(-2,0,0),far=(3,0,0),hy=32)
A['idle']=(6,True,[pose(**S,f='o'),pose(**S,f='o',squash=0,head=(0,1),an=(9,14)),pose(**S,f='o',squash=1,an=(10,16),af=(-6,14)),pose(**S,f='blink',squash=1,an=(10,16),af=(-6,14)),pose(**S,f='o',head=(0,1),an=(9,14)),pose(**S,f='o')])
def cyc(P,bob,lean,arms,el,hy):
    out=[]
    for i in range(8):
        a=arms*math.cos(i/8*2*math.pi)
        out.append(pose(hy=hy+bob[i],lean=lean,near=P[i],far=P[(i+4)%8],an=(-a,el),af=(a,el),f='o',head=(1 if lean>2 else 0,0)))
    return out
W=[(5,0,-18),(3,0,0),(0,0,0),(-3,0,0),(-5,1,30),(-4,3,35),(0,3,10),(4,2,-12)]
A['walk']=(10,True,cyc(W,[1,1,0,0]*2,1,28,18,32))
R=[(7,0,-18),(4,0,0),(-1,0,0),(-6,1,35),(-9,5,70),(-7,8,65),(1,7,20),(7,4,-15)]
A['run']=(14,True,cyc(R,[1,1,0,-1]*2,3,55,80,32))
A['jump']=(12,False,[pose(hy=37,near=(-1,0,0),far=(2,0,0),lean=2,an=(-45,20),af=(-35,20),f='o'),
 pose(hy=31,near=(-4,2,50),far=(3,7,20),an=(-30,30),af=(120,25),lean=1,f='up',arms_top=True),
 pose(hy=31,near=(-4,4,45),far=(4,8,10),an=(-40,40),af=(130,20),lean=1,f='up',arms_top=True)])
A['fall']=(8,True,[pose(hy=31,near=(-4,4,10),far=(5,4,-10),an=(-105,-20),af=(105,20),f='down'),pose(hy=31,near=(-5,5,15),far=(5,3,-10),an=(-120,-15),af=(118,15),f='down')])
A['land']=(12,False,[pose(hy=38,near=(-3,0,0),far=(5,0,0),an=(-50,10),af=(50,10),f='blink',squash=1),pose(hy=35,near=(-2,0,0),far=(3,0,0),an=(-20,15),af=(20,15),f='o')])
A['crouch']=(8,False,[pose(hy=36,near=(-2,0,0),far=(4,0,0),an=(15,45),af=(15,45),f='o'),pose(hy=39,near=(-2,0,0),far=(5,0,0),an=(20,70),af=(20,70),f='down',lean=1)])
A['skid']=(8,True,[pose(hy=35,near=(3,0,0),far=(9,0,-22),lean=-3,an=(-60,20),af=(75,20),f='hurt'),pose(hy=35,near=(3,0,0),far=(9,0,-22),lean=-3,an=(-70,20),af=(85,20),f='hurt')])
A['interact']=(8,False,[pose(**S,f='o',af=(35,30)),pose(**S,f='o',af=(70,15),lean=1),pose(**S,f='o',af=(88,0),lean=1),pose(**S,f='o',af=(88,0),lean=1,head=(0,1))])
A['wave']=(8,True,[pose(**S,f='happy',an=(-145,e),front_arm='behind') for e in(-25,0,25,0)])
A['celebrate']=(8,True,[pose(hy=36,near=(-2,0,0),far=(4,0,0),an=(-40,-30),af=(40,30),f='happy',squash=1),pose(hy=32,near=(-1,1,30),far=(2,1,30),an=(-140,-10),af=(140,10),f='happy',front_arm='behind',arms_top=True),pose(hy=30,near=(-4,5,45),far=(4,6,20),an=(-155,-5),af=(155,5),f='happy',front_arm='behind',arms_top=True),pose(hy=32,near=(-1,1,20),far=(2,1,20),an=(-140,-10),af=(140,10),f='happy',front_arm='behind',arms_top=True)])
A['hurt']=(8,False,[pose(hy=33,near=(3,2,-20),far=(7,4,-25),lean=-3,an=(-80,-20),af=(95,20),f='hurt'),pose(hy=34,near=(1,0,0),far=(5,0,-15),lean=-2,an=(-50,0),af=(60,20),f='hurt')])
A['enter']=(8,True,[pose(back=True,near=(0,l,0),far=(0,r,0),hy=32+b,an=(a,0),af=(-a,0)) for l,r,b,a in((0,0,0,12),(4,0,0,16),(0,0,0,12),(0,4,0,16))])
def sit(d,z):
    def fx(c):
        for q in z: Z(c,*q)
    return pose(hx=19,hy=41,near=(13,0,-40),far=(14,0,-40),an=(25,62),af=(10,50),f='blink',head=(2,1+d),fx=fx)
A['sleep']=(3,True,[sit(0,[]),sit(0,[(33,20,3)]),sit(1,[(34,17,3),(39,11,4)]),sit(1,[(39,9,4)])])
if __name__=='__main__':
    cols=8; rows=len(A); sh=Image.new('RGBA',(cols*F,rows*F)); meta={}
    for r,(k,(fps,loop,fr)) in enumerate(A.items()):
        meta[k]=dict(row=r,frames=len(fr),fps=fps,loop=loop)
        for i,im in enumerate(fr): sh.paste(im,(i*F,r*F))
    sh.save('assets/hero.png')
    open('js/hero-data.js','w').write('// Made by tools/draw_hero.py. Which row of assets/hero.png holds each animation.\nconst HERO = '+json.dumps(meta,indent=1)+';\n')
