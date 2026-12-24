"""Объёмные планировки: python doll.py <type> <frames> <w> <samples>"""
import sys,os
S=os.path.dirname(os.path.abspath(__file__)); src=open(S+"/scene.py",encoding="utf-8").read()
exec(src[:src.index("# ---------- дом")].replace("os.path.abspath(__file__)",repr(S+"/x")))
g=src.index("def soft("); exec(src[g:src.index("art=bpy.data")].split("soft(SF,2.2,2.95")[0]) 
exec(src[src.index("def linent"):src.index("LINT=linent()")]); LINT=linent()
T=int(sys.argv[1]); SOLID=1.45
P={1:(6,7.9,[('h',0,0,3.4,2.2),('b',3.4,0,2.6,2.2),('kl',0,2.2,6,4.2),('o',0,6.4,6,1.5)],[(1.2,2.2,'h'),(3.4,.7,'v'),(2.4,6.4,'w')],1.2),
2:(8.4,9.1,[('k',0,0,3.2,3),('h',3.2,0,3,3),('b',6.2,0,2.2,3),('l',0,3,4.8,4.6),('s',4.8,3,3.6,4.6),('o',0,7.6,8.4,1.5)],[(3.2,1.6,'v'),(6.2,.5,'v'),(3.6,3,'h'),(5.1,3,'h'),(1.6,7.6,'w'),(5.8,7.6,'w')],4.2),
3:(11,9.3,[('k',0,0,3.6,3.2),('h',3.6,0,4,3.2),('w',7.6,0,1.6,3.2),('b',9.2,0,1.8,3.2),('s',0,3.2,3.4,4.6),('l',3.4,3.2,4.4,4.6),('s',7.8,3.2,3.2,4.6),('o',0,7.8,11,1.5)],[(3.6,1.3,'v'),(7.6,.4,'v'),(9.2,.4,'v'),(2.4,3.2,'h'),(5,3.2,'h'),(8,3.2,'h'),(.9,7.8,'w'),(4.6,7.8,'w'),(8.6,7.8,'w')],5.2)}[T]
w,h,rooms,doors,ent=P; ly=[r for r in rooms if r[0]=='o'][0][2]
X=lambda x:x-w/2; Y=lambda y:h/2-y
TILE=brick("tile","#cfd8d4","#c3cfca","#eef1ef",.3,.3,.004,.3,True,.15,.05); WHT=simple("white","#f4f2ec",.25); CAP=simple("cap","#3a2a22",.8); TOPS=simple("top","#e7e2d8",.3,noise=.05,scale=8); GRN=simple("cab","#38504a",.5); BED=simple("bed","#efe8da",1,noise=.04,scale=30,bump=.5); BLK=simple("blanket","#a85c36",1,noise=.12,scale=45,bump=.9); BLU=simple("blanket2","#2a5152",1,noise=.12,scale=45,bump=.9); WALL=PL
def bx(m,x0,y0,z0,x1,y1,z1): box(m,X(min(x0,x1)),Y(max(y0,y1)),z0,X(max(x0,x1)),Y(min(y0,y1)),z1)
def sf(m,x0,y0,z0,x1,y1,z1,r=.05,rot=None): return soft(m,X(min(x0,x1)),Y(max(y0,y1)),z0,X(max(x0,x1)),Y(min(y0,y1)),z1,r,rot)
def pt(a,x,y,z=0,rot=0,s=1): return put(a,X(x),Y(y),z,rot,s)
# стены
H={};V={}
for r in rooms:
    k,x,y,a,b=r
    if k!='o': H.setdefault(round(y,2),[]).append((x,x+a)); 
    if k!='o': H.setdefault(round(y+b,2),[]).append((x,x+a))
    V.setdefault(round(x,2),[]).append((y,y+b)); V.setdefault(round(x+a,2),[]).append((y,y+b))
def union(s):
    s=sorted(s); o=[list(s[0])]
    for a,b in s[1:]:
        if a<=o[-1][1]+1e-6: o[-1][1]=max(o[-1][1],b)
        else: o.append([a,b])
    return o
def cut(seg,holes):
    out=[seg]
    for a,b in holes: out=[q for s,e in out for q in((s,min(e,a)),(max(s,b),e)) if q[1]-q[0]>1e-3]
    return out
for y,s in H.items():
    ho=[(d[0],d[0]+(.9 if d[2]=='h' else 1.9)) for d in doors if d[2] in 'hw' and abs(d[1]-y)<.01]
    if y==0: ho.append((ent,ent+1))
    t=.11 if y in(0,round(ly,2)) else .06
    for a,b in union(s):
        for p,q in cut((a,b),ho): bx(WALL,p-(t if p==a else 0),y-t,0,q+(t if q==b else 0),y+t,SOLID); bx(CAP,p-(t if p==a else 0),y-t,SOLID,q+(t if q==b else 0),y+t,SOLID+.012)
for x,s in V.items():
    ho=[(d[1],d[1]+.9) for d in doors if d[2]=='v' and abs(d[0]-x)<.01]; out_=x in(0,w); t=.11 if out_ else .06
    for a,b in union(s):
        for p,q in cut((a,b),ho): 
            M=WALL; bx(M,x-t,p,0,x+t,q,SOLID-.001); bx(CAP,x-t,p,SOLID,x+t,q,SOLID+.011)
bx(BR,-.13,-.13,-.32,w+.13,h+.05,-.02)
for d in doors:
    if d[2]=='w':
        a=d[0]; [bx(BZ,q,d[1]-.04,0,q+.05,d[1]+.04,SOLID) for q in(a,a+.92,a+1.85)]; bx(GL,a+.95,d[1]-.004,.04,a+1.87,d[1]+.004,SOLID)
for k,x,y,a,b in rooms: bx(TILE if k=='b' else PAV if k=='o' else FL,x,y,-.02,x+a,y+b,.0 if k!='o' else -.005)
# лоджия
n=round(w/2.1); ls=src[src.index('def leaf_mesh'):src.index('LEAF=leaf_mesh()')].replace('nx,nz=4,6','nx,nz=4,3'); LH=1.43; exec(ls); LEAF=leaf_mesh()
import mathutils
for i in range(n):
    if i%3==1 and n>3: continue
    o=leaf(X((i+.5)*w/n),Y(h-.10),0); o.scale=(w/n/LW*.97,1,1)
bx(BZ,0,h-.13,-.0,w,h-.07,.03)
pt("potted_plant_02",.6,ly+.75,0,1); pt("modern_arm_chair_01",w-1.2,ly+.62,0,.3); pt("potted_plant_01",w-.35,ly+1.0,0,2,.8)
def sofa(x,y,L=2.3,face=1): # вдоль левой стены
    sf(SF,x,y,.08,x+face*1.0,y+L,.30); m=3; q=(L-.44)/m; [sf(SF,x+face*.25,y+.22+k*q,.27,x+face*1.03,y+.21+(k+1)*q,.46,.07) for k in range(m)]; [sf(SF,x+face*.03,y+.22+k*q,.4,x+face*.34,y+.21+(k+1)*q,.84,.11) for k in range(m)]; sf(SF,x,y,.08,x+face*1,y+.23,.6,.08); sf(SF,x,y+L-.23,.08,x+face*1,y+L,.6,.08); sf(CU1,x+face*.34,y+.28,.46,x+face*.5,y+.72,.86,.07); sf(CU2,x+face*.34,y+L-.72,.46,x+face*.5,y+L-.28,.86,.07)
def bed(x,y,W_=1.7,bl=BLK,head=1): # изголовье сверху плана
    bx(WOOD,x-.05,y,.12,x+W_+.05,y+2.1,.28); sf(WOOD if False else SF,x-.1,y,.1,x+W_+.1,y+.12,1.05,.05); sf(BED,x,y+.1,.26,x+W_,y+2.08,.5,.08); sf(BED,x-.03,y+.62,.4,x+W_+.03,y+2.1,.56,.07); sf(bl,x-.05,y+1.3,.42,x+W_+.05,y+1.95,.585,.05)
    for q in(.1,W_/2+.04): sf(LIN,x+q,y+.18,.5,x+q+W_/2-.14,y+.55,.66,.075)
    for q in(x-.55,x+W_+.13): bx(WOOD,q,y+.05,.18,q+.42,y+.42,.46); pt("ceramic_vase_01",q+.2,y+.22,.46,0,.6)
def kitchen(x,y,L,dep=.6):
    bx(GRN,x,y,.08,x+L,y+dep,.86); bx(TOPS,x,y,.86,x+L,y+dep+.02,.90); bx(BZ,x+.3,y+.12,.895,x+.9,y+.5,.905); bx(BZ,x+L-.9,y+.14,.89,x+L-.42,y+.48,.906); [bx(BZ,x+q*.6,y+dep-.002,.1,x+q*.6+.008,y+dep+.003,.85) for q in range(1,int(L/.6)+1) if q*.6<L]; bx(GRN,x+L,y,0,x+L+.6,y+.62,1.44)
def bath(x,y,a,b):
    sf(WHT,x+a-.80,y+b-1.75,0,x+a-.08,y+b-.08,.56,.05); sf(TILE if False else WA,x+a-.72,y+b-1.66,.50,x+a-.17,y+b-.17,.567,.02) if False else sf(KERB,x+a-.72,y+b-1.66,.45,x+a-.17,y+b-.17,.563,.04)
    bx(WOOD,x+.1,y+b-.6,.45,x+.85,y+b-.1,.78); sf(WHT,x+.16,y+b-.56,.77,x+.8,y+b-.14,.86,.03); sf(WHT,x+a-.62,y+.1,0,x+a-.24,y+.68,.4,.1); sf(WHT,x+a-.62,y+.08,.3,x+a-.24,y+.26,.8,.04)
def rug(x,y,a,b,m=RUG): bx(m,x,y,0,x+a,y+b,.02)
for k,x,y,a,b in rooms:
    if k=='b': bath(x+.06,y+.06,a-.12,b-.12)
    if k=='h': bx(WOOD,x+a-.5 if T!=2 else x+.1,y+.12,0,x+a-.08 if T!=2 else x+.5,y+(1.0 if T==2 else .62),1.42) if T!=1 else bx(WOOD,x+2.35,y+.1,0,x+3.3,y+.55,1.42); rug(ent-.1,.35,1.2,.8,RUG)
    if k=='w': bx(WOOD,x+.1,y+1.5,0,x+.6,y+b-.1,1.4); bx(WOOD,x+a-.56,y+1.5,0,x+a-.1,y+b-.1,1.4)
    if k=='k': kitchen(x+.12,y+.12,a-.12-.75); pt("coffee_table_round_01",x+a/2-.2,y+2.0,0,0,.8).scale=(.72,.72,1.5); pt("dining_chair_02",x+a/2-.95,y+2.0,0,pi/2+pi,1); pt("dining_chair_02",x+a/2+.1,y+2.55,0,0,1)
    if k=='kl': rug(x+.55,y+1.35,2.6,2.4); sofa(x+.14,y+1.35,2.3); pt("coffee_table_round_01",x+2.0,y+2.5,.02,0,.8); kitchen(x+a-3.0+.0,y+.10,2.2); pt("modern_arm_chair_01",x+3.0,y+1.5,.02,pi-.8+pi/2-pi/2); pt("dining_table",x+4.7,y+2.55,-.015,pi/2,.75); pt("dining_chair_02",x+4.0,y+2.3,0,-pi/2+0,1); pt("dining_chair_02",x+5.45,y+2.75,0,pi/2,1); pt("potted_plant_01",x+.5,y+.6,0,1,1)
    if k=='l': rug(x+.6,y+1.0,2.9,2.7); sofa(x+.14,y+1.15,2.5); pt("coffee_table_round_01",x+2.1,y+2.4,.02,0,.85); pt("ceramic_vase_03",x+2.1,y+2.4,.44); pt("modern_arm_chair_01",x+3.3,y+1.6,.02,-pi/2-.4); pt("modern_arm_chair_01",x+3.2,y+3.2,.02,-pi/2+.5); bx(WOOD,x+a-.46,y+1.2,.0,x+a-.1,y+3.2,.5); pt("potted_plant_01",x+.5,y+.55,0,1,1); pt("potted_plant_02",x+a-.4,y+b-.55,0,2,1)
    if k=='s': m=BLK if x<4.9 else BLU; rug(x+.35,y+1.5,a-.7,2.0); bed(x+a/2-.8+(.25 if a<3.5 else 0),y+(.75+.55 if True else 0),1.6,m); bx(WOOD,x+(.1 if x+a<w-.1 or T==2 else .1),y+b-1.9,0,x+.6,y+b-.25,1.42) if False else pt("potted_plant_02",x+.4,y+b-.5,0,1,1)
flush(.004)
exec(src[src.index("def mix("):src.index("def day(")])
sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"; sc.view_settings.exposure=.55
W=bpy.data.worlds.new("w"); sc.world=W; W.use_nodes=True; b=next(x for x in W.node_tree.nodes if x.type=="BACKGROUND"); b.inputs[0].default_value=(.80,.88,1,1); b.inputs[1].default_value=.75
sun=bpy.data.objects.new("sun",bpy.data.lights.new("sun","SUN")); col.objects.link(sun); sun.data.angle=.012; sun.data.energy=4.6; sun.data.color=(1,.86,.68); sun.rotation_euler=Vector((-.62,-.80,1.45)).to_track_quat("Z","Y").to_euler()
sh=bpy.data.meshes.new("catch"); sh.from_pydata([(-40,-40,-.32),(40,-40,-.32),(40,40,-.32),(-40,40,-.32)],[],[(0,1,2,3)]); so=bpy.data.objects.new("catch",sh); col.objects.link(so); so.is_shadow_catcher=True
cam=bpy.data.objects.new("cam",bpy.data.cameras.new("cam")); col.objects.link(cam); sc.camera=cam; cam.data.lens=60; cam.data.clip_end=300
q=src.index("pr=bpy.context.preferences"); exec(src[q:src.index("# ---------- полёт")]); sc.render.film_transparent=True; sc.render.image_settings.file_format="PNG"; sc.render.image_settings.color_mode="RGBA"; sc.render.image_settings.compression=15
N=48; fr=range(N) if sys.argv[2]=="all" else [int(x) for x in sys.argv[2].split(",")]; W_=int(sys.argv[3]); c.samples=int(sys.argv[4]); sc.render.resolution_x=W_; sc.render.resolution_y=W_*4//5; os.makedirs(f"{S}/r/doll{T}",exist_ok=True)
D={1:22.5,2:27,3:32}[T]
for k in fr:
    a=-pi/2-.45+k/N*2*pi; e=math.radians(47); p=Vector((D*math.cos(a)*math.cos(e),D*math.sin(a)*math.cos(e),D*math.sin(e))); cam.location=p; cam.rotation_euler=(Vector((0,0,.1))-p).to_track_quat("-Z","Y").to_euler(); sc.render.filepath=f"{S}/r/doll{T}/{k:02}.png"; bpy.ops.render.render(write_still=True); print("DOLL",T,k,flush=True)
