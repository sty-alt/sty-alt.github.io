"""Салкин: дом, двор и квартира. python scene.py <mode> ... """
import bpy,sys,os,math,random
from mathutils import Vector,Matrix
S=os.path.dirname(os.path.abspath(__file__)); PH=S+"/ph"
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene; col=sc.collection
pi=math.pi
# ---------- материалы
def mat(name): 
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; return m,n,n.nodes["Principled BSDF"] if "Principled BSDF" in n.nodes else next(x for x in n.nodes if x.type=="BSDF_PRINCIPLED")
def lin(h):
    h=h.lstrip("#"); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]; return tuple(((x/12.92) if x<=.04045 else ((x+.055)/1.055)**2.4) for x in c)+(1,)
def simple(name,colr,rough=.6,metal=0,noise=.0,scale=6,bump=0):
    m,n,b=mat(name); b.inputs["Roughness"].default_value=rough; b.inputs["Metallic"].default_value=metal; b.inputs["Base Color"].default_value=lin(colr)
    if noise or bump:
        g=n.nodes.new("ShaderNodeNewGeometry"); t=n.nodes.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=scale; t.inputs["Detail"].default_value=6; n.links.new(g.outputs["Position"],t.inputs["Vector"])
        if noise:
            r=n.nodes.new("ShaderNodeMapRange"); r.inputs["To Min"].default_value=1-noise; r.inputs["To Max"].default_value=1+noise; n.links.new(t.outputs[0],r.inputs[0])
            h=n.nodes.new("ShaderNodeHueSaturation"); h.inputs["Color"].default_value=lin(colr); n.links.new(r.outputs[0],h.inputs["Value"]); n.links.new(h.outputs[0],b.inputs["Base Color"])
        if bump:
            u=n.nodes.new("ShaderNodeBump"); u.inputs["Strength"].default_value=bump; u.inputs["Distance"].default_value=.01; n.links.new(t.outputs[0],u.inputs["Height"]); n.links.new(u.outputs[0],b.inputs["Normal"])
    return m
def brick(name,c1,c2,mortar,bw=.25,rh=.071,ms=.009,rough=.85,flat=False,bump=.6,var=.16):
    m,n,b=mat(name); N=n.nodes.new; L=n.links.new; g=N("ShaderNodeNewGeometry"); s=N("ShaderNodeSeparateXYZ"); L(g.outputs["Position"],s.inputs[0]); c=N("ShaderNodeCombineXYZ")
    if flat: L(s.outputs[0],c.inputs[0]); L(s.outputs[1],c.inputs[1])
    else:
        a=N("ShaderNodeMath"); L(s.outputs[0],a.inputs[0]); L(s.outputs[1],a.inputs[1]); L(a.outputs[0],c.inputs[0]); L(s.outputs[2],c.inputs[1])
    t=N("ShaderNodeTexBrick"); L(c.outputs[0],t.inputs["Vector"]); t.inputs["Scale"].default_value=1; t.inputs["Brick Width"].default_value=bw; t.inputs["Row Height"].default_value=rh; t.inputs["Mortar Size"].default_value=ms; t.inputs["Mortar Smooth"].default_value=.3; t.inputs["Color1"].default_value=lin(c1); t.inputs["Color2"].default_value=lin(c2); t.inputs["Mortar"].default_value=lin(mortar)
    z=N("ShaderNodeTexNoise"); z.inputs["Scale"].default_value=.7; z.inputs["Detail"].default_value=8; L(g.outputs["Position"],z.inputs["Vector"]); r=N("ShaderNodeMapRange"); r.inputs["From Min"].default_value=.3; r.inputs["From Max"].default_value=.7; r.inputs["To Min"].default_value=1-var; r.inputs["To Max"].default_value=1+var; L(z.outputs[0],r.inputs[0]); h=N("ShaderNodeHueSaturation"); L(t.outputs["Color"],h.inputs["Color"]); L(r.outputs[0],h.inputs["Value"]); L(h.outputs[0],b.inputs["Base Color"])
    z2=N("ShaderNodeTexNoise"); z2.inputs["Scale"].default_value=60; L(g.outputs["Position"],z2.inputs["Vector"]); k=N("ShaderNodeMath"); k.operation="MULTIPLY_ADD"; k.inputs[1].default_value=-1; L(t.outputs["Fac"],k.inputs[0]); L(z2.outputs[0],k.inputs[2]); u=N("ShaderNodeBump"); u.inputs["Strength"].default_value=bump; u.inputs["Distance"].default_value=.006; L(k.outputs[0],u.inputs["Height"]); L(u.outputs[0],b.inputs["Normal"]); b.inputs["Roughness"].default_value=rough; return m
def tex(name,f,scale=1.0,axis="xy",hue=(.5,1,1)):
    m,n,b=mat(name); N=n.nodes.new; L=n.links.new; g=N("ShaderNodeNewGeometry"); mp=N("ShaderNodeMapping"); mp.inputs["Scale"].default_value=(scale,)*3
    if axis=="yx": mp.inputs["Rotation"].default_value=(0,0,pi/2)
    if axis=="xz": mp.inputs["Rotation"].default_value=(pi/2,0,0)
    L(g.outputs["Position"],mp.inputs["Vector"])
    def im(k,cs):
        i=N("ShaderNodeTexImage"); i.image=bpy.data.images.load(f"{PH}/tex/{f}_{k}.jpg"); i.image.colorspace_settings.name=cs; L(mp.outputs[0],i.inputs[0]); return i
    h=N("ShaderNodeHueSaturation"); h.inputs["Hue"].default_value,h.inputs["Saturation"].default_value,h.inputs["Value"].default_value=hue; L(im("Diffuse","sRGB").outputs[0],h.inputs["Color"]); L(h.outputs[0],b.inputs["Base Color"]); L(im("Rough","Non-Color").outputs[0],b.inputs["Roughness"])
    u=N("ShaderNodeBump"); u.inputs["Strength"].default_value=.25; u.inputs["Distance"].default_value=.004; L(im("Rough","Non-Color").outputs[0],u.inputs["Height"]); L(u.outputs[0],b.inputs["Normal"]); return m
def emit(name,c,s):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); e=n.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value=lin(c); e.inputs[1].default_value=s; o=n.nodes.new("ShaderNodeOutputMaterial"); n.links.new(e.outputs[0],o.inputs[0]); return m
BR=brick("brick","#c79a6c","#b1804f","#cdb99b"); BR2=brick("brick_in","#c39365","#ab7a4c","#c4ae90")
ST=simple("stone","#cfc6b6",.75,noise=.10,scale=3,bump=.25); PL=simple("plaster","#ece5da",.9,noise=.02,scale=2,bump=.05); PLD=simple("clay","#b98f6d",.95,noise=.10,scale=2.2,bump=.35)
TC=simple("terracotta","#9c4f2b",.5,noise=.16,scale=5,bump=.12); BZ=simple("bronze","#3a2e25",.35,.85); WOOD=tex("oak","oak_veneer_01",.6,"yx",(.5,1.05,.85)); FL=tex("floor","wood_floor",.55,"yx",(.5,.95,1.25)); 
PAV=brick("pavers","#cdbb9f","#bfa988","#8d7f6a",.62,.31,.006,.88,True,.35,.13); SOIL=tex("soil","forrest_ground_01",.35,"xy",(.5,.95,.62)); KERB=simple("kerb","#d6cfc2",.6,noise=.1,scale=2.5,bump=.2)
RUG=simple("rug","#d9cdb9",1,noise=.09,scale=40,bump=1); LIN=simple("linen","#e9e0d0",1,noise=.03,scale=30,bump=.3)
def glass():
    m=bpy.data.materials.new("glass"); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); N=n.nodes.new; t=N("ShaderNodeBsdfTransparent"); t.inputs[0].default_value=(.93,.96,.95,1); g=N("ShaderNodeBsdfGlossy"); g.inputs["Roughness"].default_value=.01; lw=N("ShaderNodeLayerWeight"); pw=N("ShaderNodeMath"); pw.operation="POWER"; pw.inputs[1].default_value=5; n.links.new(lw.outputs["Facing"],pw.inputs[0]); f=N("ShaderNodeMath"); f.operation="MULTIPLY_ADD"; f.inputs[1].default_value=.8; f.inputs[2].default_value=.05; n.links.new(pw.outputs[0],f.inputs[0]); x=N("ShaderNodeMixShader"); o=N("ShaderNodeOutputMaterial"); n.links.new(f.outputs[0],x.inputs[0]); n.links.new(t.outputs[0],x.inputs[1]); n.links.new(g.outputs[0],x.inputs[2]); n.links.new(x.outputs[0],o.inputs[0]); return m
GL=glass()
def water():
    m,n,b=mat("water"); N=n.nodes.new; L=n.links.new; b.inputs["Base Color"].default_value=lin("#1b4a4c"); b.inputs["Roughness"].default_value=.03; b.inputs["IOR"].default_value=1.33
    g=N("ShaderNodeNewGeometry"); mp=N("ShaderNodeMapping"); mp.name="flow"; mp.inputs["Scale"].default_value=(3.2,1.1,1); L(g.outputs["Position"],mp.inputs["Vector"]); t=N("ShaderNodeTexNoise"); t.inputs["Scale"].default_value=1.5; t.inputs["Detail"].default_value=3; L(mp.outputs[0],t.inputs["Vector"]); u=N("ShaderNodeBump"); u.inputs["Strength"].default_value=.28; u.inputs["Distance"].default_value=.05; L(t.outputs[0],u.inputs["Height"]); L(u.outputs[0],b.inputs["Normal"]); return m,mp
WA,FLOW=water()
# ---------- меш-помощники: копим коробки по материалам
BOX={}
def box(m,x0,y0,z0,x1,y1,z1): BOX.setdefault(m.name,[]).append((x0,y0,z0,x1,y1,z1))
F=((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7))
def flush(bev=.006):
    for k,bs in BOX.items():
        v=[];f=[]
        for a in bs:
            o=len(v); x0,y0,z0,x1,y1,z1=a; v+=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]; f+=[tuple(o+i for i in q) for q in F]
        me=bpy.data.meshes.new(k); me.from_pydata(v,[],f); me.materials.append(bpy.data.materials[k]); ob=bpy.data.objects.new(k,me); col.objects.link(ob)
        if k in("stone","kerb","terracotta","bronze"): b=ob.modifiers.new("b","BEVEL"); b.width=bev; b.segments=2; b.limit_method="ANGLE"
    BOX.clear()
# ---------- решётка: восьмиконечные звёзды
CELL=.425; LW,LH=1.7,2.72
def leaf_mesh():
    v=[];f=[]
    def bar(a,b,w,d):
        a=Vector(a);b=Vector(b);t=(b-a).normalized();n=Vector((-t.y,t.x))*w/2; a=a-t*w*.35;b=b+t*w*.35;o=len(v)
        for y in(-d/2,d/2):
            for p in(a-n,b-n,b+n,a+n): v.append((p.x,y,p.y))
        f.extend([(o,o+1,o+2,o+3),(o+7,o+6,o+5,o+4),(o,o+4,o+5,o+1),(o+1,o+5,o+6,o+2),(o+2,o+6,o+7,o+3),(o+3,o+7,o+4,o)])
    R=CELL/2; r=R*math.cos(pi/4)/math.cos(pi/8); nx,nz=4,6; ox=-LW/2; oz=(LH-nz*CELL)/2
    for i in range(nx):
        for j in range(nz):
            cx=ox+(i+.5)*CELL; cz=oz+(j+.5)*CELL
            P=[(cx+(R if k%2==0 else r)*math.cos(k*pi/8),cz+(R if k%2==0 else r)*math.sin(k*pi/8)) for k in range(16)]
            for k in range(16): bar(P[k],P[(k+1)%16],.021,.042)
    w=.075
    for a,b in(((-LW/2,w/2),(LW/2,w/2)),((-LW/2,LH-w/2),(LW/2,LH-w/2)),((-LW/2+w/2,0),(-LW/2+w/2,LH)),((LW/2-w/2,0),(LW/2-w/2,LH))): bar(a,b,w,.06)
    me=bpy.data.meshes.new("leaf"); me.from_pydata(v,[],f); me.materials.append(TC); return me
LEAF=leaf_mesh()
def leaf(x,y,z): o=bpy.data.objects.new("leaf",LEAF); o.location=(x,y,z); col.objects.link(o); return o
# ---------- импорт моделей
SRC={}
def load(a,names=None):
    k=(a,names)
    if k in SRC: return SRC[k]
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f"{PH}/{a}/{a}.gltf"); new=[o for o in bpy.data.objects if o not in before]
    c=bpy.data.collections.new(a+str(names or "")); 
    if a in("jacaranda_tree","tree_small_02","island_tree_01","shrub_02","grass_medium_01","periwinkle_plant"):
        for m in {q.material for o in new if o.type=="MESH" for q in o.material_slots if q.material}:
            if any(w in m.name for w in("branch","trunk","bark","_stem")): continue
            nt=m.node_tree; b=next(q for q in nt.nodes if q.type=="BSDF_PRINCIPLED"); lk=b.inputs["Base Color"].links
            if not lk: continue
            src=lk[0].from_socket; h=nt.nodes.new("ShaderNodeHueSaturation"); h.inputs["Hue"].default_value=.485; h.inputs["Saturation"].default_value=1.12; h.inputs["Value"].default_value=3.4 if "jaca" in a else 2.6 if "tree" in a else 1.9; nt.links.new(src,h.inputs["Color"]); nt.links.new(h.outputs[0],b.inputs["Base Color"])
            o_=next(q for q in nt.nodes if q.type=="OUTPUT_MATERIAL"); prev=o_.inputs[0].links[0].from_socket; add=nt.nodes.new("ShaderNodeAddShader"); tr=nt.nodes.new("ShaderNodeBsdfTranslucent"); al=b.inputs["Alpha"].links
            mx=nt.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value=1; tp=nt.nodes.new("ShaderNodeBsdfTransparent"); hh=nt.nodes.new("ShaderNodeHueSaturation"); hh.inputs["Value"].default_value=.55; hh.inputs["Hue"].default_value=.47; nt.links.new(h.outputs[0],hh.inputs["Color"]); nt.links.new(hh.outputs[0],tr.inputs[0])
            m2=nt.nodes.new("ShaderNodeMixShader"); m2.inputs[0].default_value=.4; b.inputs["Alpha"].default_value=1
            for q in list(al): asrc=q.from_socket; nt.links.remove(q); nt.links.new(asrc,mx.inputs[0])
            nt.links.new(b.outputs[0],m2.inputs[1]); nt.links.new(tr.outputs[0],m2.inputs[2]); nt.links.new(tp.outputs[0],mx.inputs[1]); nt.links.new(m2.outputs[0],mx.inputs[2]); nt.links.new(mx.outputs[0],o_.inputs[0]); nt.nodes.remove(add)
    for o in new:
        for u in list(o.users_collection): u.objects.unlink(o)
        if names and o.type=="MESH" and not any(s in o.name for s in names): bpy.data.objects.remove(o); continue
        c.objects.link(o)
    if names:
        ms=[o for o in c.objects if o.type=="MESH"]; bpy.context.view_layer.update(); o=ms[0]; b=[o.matrix_world@Vector(q) for q in o.bound_box]; c.instance_offset=(sum(p.x for p in b)/8,sum(p.y for p in b)/8,max(0,min(p.z for p in b)))
    SRC[k]=c; return c
def put(a,x,y,z=0,rot=0,s=1,names=None):
    o=bpy.data.objects.new(a,None); o.instance_type="COLLECTION"; o.instance_collection=load(a,names); o.location=(x,y,z); o.rotation_euler=(0,0,rot); o.scale=(s,)*3; col.objects.link(o); return o
# ---------- дом
B=4.2; NB=11; X0=-23.1; FH=3.4; NF=5; PIER=.7; SL=.42; LOG=1.6; DEP=12; TOP=NF*FH
def bay(i): return X0+B*i, X0+B*(i+1)
box(BR,X0-.35,LOG,0,X0,DEP,TOP+.9); box(BR,-X0,LOG,0,-X0+.35,DEP,TOP+.9); box(BR,X0-.35,DEP,0,-X0+.35,DEP+.35,TOP+.9)
box(BR,X0-.35,.0,TOP,-X0+.35,.35,TOP+.9); box(ST,X0-.45,-.10,TOP+.9,-X0+.45,.45,TOP+1.02); box(ST,X0-.35,.0,TOP-.0,-X0+.35,DEP,TOP+.05)
for i in range(NB+1):
    x=X0+B*i; w=PIER/2 if 0<i<NB else PIER/2
    box(BR,x-w,-.0,0,x+w,LOG,TOP); box(ST,x-w-.04,-.04,0,x+w+.04,LOG,.5)
for f in range(1,NF+1):
    z=f*FH; box(ST,X0-.35,-.06,z-SL,-X0+.35,LOG,z); 
    if f<NF: box(PAV,X0,-.0,z,-X0,LOG,z+.012)
    box(PL,X0,LOG,z-SL,-X0,DEP,z)
    for i in range(NB): a,b=bay(i); box(WOOD,a+PIER/2,.05,z-SL-.02,b-PIER/2,LOG,z-SL)
WARM=[emit(f"w{k}",c,s) for k,(c,s) in enumerate((("#ffb46b",5.5),("#ffc78a",4),("#ffa655",3)))]
INT=[simple("int0","#d8c6ad",.95),simple("int1","#c7ab88",.95),simple("int2","#b9bdb0",.95)]
HERO=[(6,2),(7,2)]
LEAVES={}; POLY=[]
for f in range(NF):
    z=f*FH; ch=z+FH-SL
    for i in range(NB):
        a,b=bay(i); x0,x1=a+PIER/2,b-PIER/2; cx=(a+b)/2; hero=(i,f) in HERO
        # окно в глубине лоджии
        zb=z+.05
        for q0,q1 in((x0,x0+.06),(x1-.06,x1),(cx-.04,cx+.04)):
            if hero and i==6 and abs((q0+q1)/2-cx)<.1: continue
            box(BZ,q0,LOG-.04,zb,q1,LOG+.04,ch)
        box(BZ,x0,LOG-.04,ch-.07,x1,LOG+.04,ch); box(BZ,x0,LOG-.05,z,x1,LOG+.05,zb)
        if hero and i==6: box(GL,x0,LOG+.05,zb,x0+.75,LOG+.058,ch)
        else: box(GL,x0,LOG,zb,x1,LOG+.008,ch)
        if hero: continue
        # комната за стеклом
        m=INT[random.randrange(3)]; box(m,a,LOG+3.6,z,b,LOG+3.7,ch); box(m,a-.05,LOG+.05,z,a+.05,LOG+3.6,ch); box(m,b-.05,LOG+.05,z,b+.05,LOG+3.6,ch); box(FL,a,LOG+.05,z,b,LOG+3.6,z+.01)
        if random.random()<.62 or f==0: w=WARM[random.randrange(3)]; r=random.uniform(.35,.8); xx=random.uniform(x0+.6,x1-1.2); box(w,xx,LOG+1.5,ch-.10,xx+r,LOG+1.5+r,ch-.06)
        if f and random.random()<.75: # шторы
            s=random.choice((x0+.05,x1-.75)); n=9
            for k in range(n): box(LIN,s+k*.08,LOG+.12+.05*(k%2),z+.03,s+k*.08+.085,LOG+.17+.05*(k%2),ch-.03)
        if random.random()<.5: q=random.uniform(x0+.5,x1-.9); box(TC if random.random()<.4 else BZ,q,LOG+3.5,z+1.1,q+.7,LOG+3.6,z+2)
        if f: 
            t=random.random()
            if t<.35: put("potted_plant_02",random.choice((x0+.45,x1-.45)),.95,z,random.random()*6,1.0)
            elif t<.6: put("potted_plant_01",random.choice((x0+.4,x1-.4)),.95,z,random.random()*6,.95)
            if random.random()<.3: put("modern_arm_chair_01",cx+random.uniform(-.6,.6),.95,z,random.uniform(-.6,.6))
    if f==0: continue
    for i in range(NB):
        a,b=bay(i); x0,x1=a+PIER/2,b-PIER/2; l=x0+LW/2+.02; r=x1-LW/2-.02
        for y in(.10,.28): box(BZ,x0,y-.02,z+.012,x1,y+.02,z+.03)
        # ограждение
        box(BZ,x0,.40,z+1.06,x1,.45,z+1.10); box(GL,x0+.02,.42,z+.06,x1-.02,.43,z+1.06)
        st=random.choice(("both","left","right","both","left","right","open","both")); 
        if (i,f)==(6,2): st="hero"
        if (i,f)==(7,2): st="both"
        if (i,f) in((5,2),): st="left"
        if st=="hero": LEAVES["L"]=leaf(l,.10,z+.03); LEAVES["R"]=leaf(r,.10,z+.03)
        elif st=="both": leaf(l,.10,z+.03); leaf(r,.10,z+.03)
        elif st=="left": leaf(l,.10,z+.03); leaf(l+random.uniform(0,.5),.28,z+.03)
        elif st=="right": leaf(r,.10,z+.03); leaf(r-random.uniform(0,.5),.28,z+.03)
        else: k=random.uniform(.2,.7); leaf(l+k,.10,z+.03); leaf(l+k+.25,.28,z+.03)
        POLY.append((f"{i}-{f}",[(x0,-.02,z),(x1,-.02,z),(x1,-.02,z+FH-SL),(x0,-.02,z+FH-SL)]))
# ---------- квартира на третьем этаже
Z=2*FH; ch=Z+FH-SL; RX0,RX1,RY0,RY1=2.1,10.5,LOG+.05,7.1
box(FL,RX0,RY0-.02,Z,RX1,RY1,Z+.015); box(PLD,RX0-.1,RY0,Z,RX0+.056,RY1,ch); box(PL,RX1-.056,RY0,Z,RX1+.1,RY1,ch); box(PL,RX0,RY1,Z,RX1,RY1+.1,ch)
box(simple("ceil","#f8f5ee",.95),RX0,LOG+.05,ch-.012,RX1,RY1,ch+.02)
box(PL,6.3-.35,LOG-.01,Z,6.3+.35,LOG+.12,ch); box(RUG,3.1,2.7,Z+.015,6.3,5.9,Z+.034)
def curtain(x,n,y=RY0+.16):
    me=bpy.data.meshes.new("cur"); v=[];fa=[]; N=n*8
    for k in range(N+1):
        t=k/N; yy=y+.055*math.sin(t*n*2*pi)+.012*math.sin(t*n*5.1); 
        v+=[(x+t*n*.11,yy,Z+.03),(x+t*n*.11,yy*1.0+.0,ch-.02)]
        if k: o=2*k; fa.append((o-2,o,o+1,o-1))
    me.from_pydata(v,[],fa); me.materials.append(LINT); [setattr(p,"use_smooth",True) for p in me.polygons]; o=bpy.data.objects.new("cur",me); col.objects.link(o)
def linent():
    m=bpy.data.materials.new("sheer"); m.use_nodes=True; n=m.node_tree; n.nodes.clear(); N=n.nodes.new; d=N("ShaderNodeBsdfDiffuse"); d.inputs[0].default_value=lin("#efe6d6"); t=N("ShaderNodeBsdfTranslucent"); t.inputs[0].default_value=lin("#efe2cc"); x=N("ShaderNodeMixShader"); x.inputs[0].default_value=.5; o=N("ShaderNodeOutputMaterial"); n.links.new(d.outputs[0],x.inputs[1]); n.links.new(t.outputs[0],x.inputs[2]); n.links.new(x.outputs[0],o.inputs[0]); return m
LINT=linent(); curtain(RX0+.08,6); curtain(RX1-.85,7); curtain(6.3-.55,4) 
fz=Z+.03

def soft(m,x0,y0,z0,x1,y1,z1,r=.07,rot=None):
    me=bpy.data.meshes.new("soft"); v=[(x,y,z) for z in(z0,z1) for y in(y0,y1) for x in(x0,x1)]; me.from_pydata(v,[],[(0,2,3,1),(4,5,7,6),(0,1,5,4),(1,3,7,5),(3,2,6,7),(2,0,4,6)]); me.materials.append(m); o=bpy.data.objects.new("soft",me); col.objects.link(o)
    b=o.modifiers.new("b","BEVEL"); b.width=r; b.segments=6; [setattr(p,"use_smooth",True) for p in me.polygons]
    if rot: c_=Vector(((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)); o.data.transform(Matrix.Translation(-c_)); o.location=c_; o.rotation_euler=rot
    return o
SF=simple("boucle","#d9cbb4",1,noise=.10,scale=55,bump=1.0); CU1=simple("cush1","#9c4f2b",1,noise=.08,scale=40,bump=.8); CU2=simple("cush2","#24494a",1,noise=.08,scale=40,bump=.8); CU3=simple("cush3","#c99b62",1,noise=.08,scale=40,bump=.8)
soft(SF,2.2,2.95,fz+.08,3.25,5.75,fz+.30,.05); [soft(SF,2.45,2.98+k*.925,fz+.27,3.28,2.98+k*.925+.915,fz+.46,.075) for k in range(3)]; [soft(SF,2.22,2.98+k*.925,fz+.40,2.55,2.98+k*.925+.91,fz+.86,.12,(0,-.14,0)) for k in range(3)]
soft(SF,2.2,2.74,fz+.08,3.25,2.98,fz+.62,.09); soft(SF,2.2,5.73,fz+.08,3.25,5.97,fz+.62,.09); box(BZ,2.35,2.9,Z+.02,3.1,5.8,fz+.09)
soft(CU1,2.62,3.1,fz+.46,2.78,3.58,fz+.92,.075,(.1,-.32,.25)); soft(CU3,2.74,3.35,fz+.45,2.88,3.77,fz+.85,.065,(-.1,-.4,-.1)); soft(CU2,2.62,5.1,fz+.46,2.78,5.6,fz+.92,.075,(-.1,-.3,-.25))
art=bpy.data.materials.new("art"); art.use_nodes=True; an=art.node_tree; ai=an.nodes.new("ShaderNodeTexImage"); ai.image=bpy.data.images.load(PH+"/art.jpg"); ab=next(q for q in an.nodes if q.type=="BSDF_PRINCIPLED"); an.links.new(ai.outputs[0],ab.inputs["Base Color"]); ab.inputs["Roughness"].default_value=.9
am=bpy.data.meshes.new("art"); am.from_pydata([(RX0+.105,3.45,Z+1.28),(RX0+.105,5.25,Z+1.28),(RX0+.105,5.25,Z+2.48),(RX0+.105,3.45,Z+2.48)],[],[(0,1,2,3)]); uv=am.uv_layers.new(); [setattr(uv.data[k],"uv",q) for k,q in enumerate(((0,0),(1,0),(1,1),(0,1)))]; am.materials.append(art); col.objects.link(bpy.data.objects.new("art",am))
box(WOOD,RX0+.05,3.42,Z+1.25,RX0+.10,5.28,Z+2.51); box(WOOD,RX0+.05,3.42,Z+1.25,RX0+.13,3.45,Z+2.51); box(WOOD,RX0+.05,5.25,Z+1.25,RX0+.10,5.28,Z+2.51); box(WOOD,RX0+.05,3.42,Z+2.48,RX0+.13,5.28,Z+2.51); box(WOOD,RX0+.05,3.42,Z+1.25,RX0+.13,5.28,Z+1.28)
put("coffee_table_round_01",4.55,4.25,fz); put("ceramic_vase_03",4.65,4.4,fz+.49); put("ceramic_vase_01",4.35,4.15,fz+.49,0,.55)
put("modern_arm_chair_01",5.35,2.75,fz,pi+.5); put("modern_arm_chair_01",5.2,5.95,fz,-.35); put("potted_plant_01",2.75,2.35,fz,1,1.25); put("potted_plant_02",7.05,2.3,fz,2,1.3)
put("dining_table",8.5,3.55,fz-.01,pi/2,.95,("dining_table",)) if False else None
put("modern_ceiling_lamp_01",4.55,4.25,ch-1.17,0,1.0)
put("brass_vase_01",2.6,6.6,fz,0,1.1); box(WOOD,3.35,RY1-.42,Z+.42,5.75,RY1-.02,Z+.80); [box(BZ,x,RY1-.38,Z+.015,x+.04,RY1-.06,Z+.42) for x in(3.45,5.61)]; put("ceramic_vase_03",3.7,RY1-.22,Z+.80,0,1.25); put("ceramic_vase_01",3.95,RY1-.2,Z+.80,0,.8); put("hanging_picture_frame_01",0,0,-50) if False else None; soft(TC,5.0,RY1-.3,Z+.80,5.35,RY1-.1,Z+.84,.01)
put("dining_table",9.72,3.0,fz-.015,pi/2,.88); put("dining_chair_02",8.95,2.6,fz-.015,-pi/2-.1); put("dining_chair_02",8.95,3.4,fz-.015,-pi/2+.15); put("ceramic_vase_01",9.75,3.05,fz+.75,0,.9); put("modern_ceiling_lamp_01",9.72,3.0,ch-1.17,0,1.0)
# стеллаж у задней стены
for k in range(5): box(WOOD,6.4,RY1-.36,Z+.35+k*.52,8.8,RY1,Z+.385+k*.52)
for x in(6.4,7.6,8.77): box(WOOD,x,RY1-.36,Z,x+.03,RY1,Z+2.47)
for k in range(5):
    x=6.55
    while x<8.55:
        h=random.uniform(.2,.33); w=random.uniform(.025,.055)
        if random.random()<.72 and not 7.55<x<7.66: box(random.choice((TC,LIN,INT[2],BZ,INT[1],KERB)),x,RY1-.26,Z+.386+k*.52,x+w,RY1-.05,Z+.386+k*.52+h) if k<4 else None; x+=w+.003
        else: x+=.22
# ---------- двор
CX0,CX1=-9.8,-7.6
box(PAV,-90,-3.2,-.3,90,30,0); box(PAV,-6.9,-60,-.3,90,-13.25,0); box(PAV,-6.9,-5.25,-.3,90,-3.2,0); box(PAV,8.75,-13.25,-.3,90,-5.25,0); box(simple("bed2","#2c3f3d",.9),-7.6,-13,-.6,8.5,-5.5,-.5); box(WA,-7.6,-13,-.4,8.5,-5.5,-.14); box(KERB,-7.35,-13.25,-.5,8.75,-13,.10); box(KERB,-7.35,-5.5,-.5,8.75,-5.25,.10); box(KERB,8.5,-13,-.5,8.75,-5.5,.10)
box(KERB,CX0-.25,-60,-.5,CX0,-5,.10); box(KERB,CX1,-60,-.5,CX1+.25,-13,.10); box(KERB,CX1,-5.5,-.5,CX1+.25,-5,.10); box(KERB,CX0-.25,-5,-.5,CX1+.25,-4.7,.10); box(simple("bed","#3b4a40",.9),CX0,-60,-.6,CX1,-5,-.5); box(WA,CX0,-60,-.4,CX1,-5,-.14)
box(PAV,CX1+.25,-60,-.3,-6.9,-13.25,0); box(PAV,CX1+.25,-5.25,-.3,-6.9,-3.2,0); box(PAV,-13.4,-60,-.3,CX0-.25,-3.2,0); box(PAV,CX0-.25,-4.7,-.3,CX1+.25,-3.2,0)
box(SOIL,-90,-60,-.3,-13.4,-3.2,.02); box(KERB,-13.55,-60,-.2,-13.4,-3.2,.10)
BEDS=[(11.5,-34,21,-20),(11.5,-16.5,21,-6.5),(-4.6,-40,1.5,-27),(26,-34,42,-6)]
for a in BEDS: box(SOIL,a[0],a[1],0,a[2],a[3],.16); [box(KERB,*q) for q in((a[0]-.18,a[1]-.18,0,a[2]+.18,a[1],.22),(a[0]-.18,a[3],0,a[2]+.18,a[3]+.18,.22),(a[0]-.18,a[1],0,a[0],a[3],.22),(a[2],a[1],0,a[2]+.18,a[3],.22))]
box(SOIL,-300,-300,-.4,300,-60,-.02); box(SOIL,-300,30,-.4,300,300,-.02); box(SOIL,-300,-60,-.4,-90,30,-.02); box(SOIL,90,-60,-.4,300,30,-.02)
# скамьи
for y in(-17.5,-23): box(KERB,-5.9,y,0,-5.35,y+.35,.42); box(KERB,-5.9,y+1.9,0,-5.35,y+2.25,.42); [box(WOOD,-5.92+k*.12,y-.1,.42,-5.83+k*.12,y+2.35,.47) for k in range(5)]
LOW="--low" in sys.argv
for x,y,r in((3.2,-14.9,2.7),(5.0,-14.8,3.5),(-3.6,-14.8,2.9)): put("modern_arm_chair_01",x,y,0,r+0*pi)
put("coffee_table_round_01",4.1,-15.3,0,0,.7)
for x in(-6.3,1.0,7.4): put("potted_plant_01",x,-4.2,0,x,1.7)
if not LOW:
    J="jacaranda_tree"; T2="tree_small_02"; IS="island_tree_01"
    for x,y,s,r in((-21,-10,.72,.4),(-21.5,-24,.8,2.2),(-23,-37,.8,4),(16,-12,.52,1.2),(16.3,-25,.60,3.3),(33,-14,.75,5),(34,-28,.7,.9)): put(J,x,y,0,r,s)
    for k in range(9): put(J,-48+k*12+random.uniform(-3,3),24+random.uniform(0,8),0,random.random()*6,random.uniform(.75,1.0))
    for k in range(16): put(J,-100+k*14+random.uniform(-3,3),44+random.uniform(0,10),0,random.random()*6,random.uniform(.9,1.2))
    for k in range(7): put(J,64+random.uniform(0,16),-60+k*14,0,random.random()*6,random.uniform(.9,1.2)); put(J,-72-random.uniform(0,16),-60+k*14,0,random.random()*6,random.uniform(.9,1.2))
    for k in range(5): put(J,-34-random.uniform(0,18),-38+k*13,0,random.random()*6,random.uniform(.7,.95)); put(J,46+random.uniform(0,14),-36+k*14,0,random.random()*6,random.uniform(.7,.95))
    for x,y,s,r in((-11.6,-7.0,.9,1),(-11.6,-13,1.0,3),(-11.7,-19,.95,5),(-1.5,-33,1.05,2)): put(T2,x,y,0,r,s)
    for n in range(230): x=-13.9-abs(random.gauss(0,5)); y=random.uniform(-45,-4); put("shrub_02",x,y,0,random.random()*6,random.uniform(.35,.75),("shrub_02_"+random.choice("abcd"),))
    G=["large_a","large_b","large_c","mid_a","mid_b","tall_a","tall_b","tall_c"]
    def grass(x0,y0,x1,y1,z,dens):
        for n in range(int((x1-x0)*(y1-y0)*dens)): put("grass_medium_01",random.uniform(x0,x1),random.uniform(y0,y1),z,random.random()*6,random.uniform(.8,1.5),("grass_medium_01_"+random.choice(G)+"_",))
    grass(-17,-42,-13.6,-4,.02,16); grass(-24,-42,-17,-4,.02,5)
    for a in BEDS[:3]: grass(*a,.16,14)
    for a in BEDS[:3]:
        for n in range(34): e=random.random(); x=random.uniform(a[0]+.5,a[2]-.5); y=random.uniform(a[1]+.4,a[3]-.4); put("periwinkle_plant",x,y,.16,random.random()*6,random.uniform(1,1.6),("periwinkle_plant_0"+random.choice("123"),)) if e<.6 else put("shrub_02",x,y,.16,random.random()*6,random.uniform(.3,.55),("shrub_02_"+random.choice("abcd"),))
    for y in range(-44,-6,2):
        for sx in(CX0-.45,CX1+.42):
            if random.random()<.45 and not(sx>CX1 and y>-15): put("periwinkle_plant",sx,y+random.uniform(-.8,.8),.0,random.random()*6,random.uniform(1,1.5),("periwinkle_plant_0"+random.choice("1234"),))
flush()
from mathutils import noise as _n
mv=[];mf=[]
for k in range(261):
    a=-pi*.15+k/260*pi*1.3; R=780; h=26+95*abs(_n.noise(Vector((k*.045,1.3,0))))+34*_n.noise(Vector((k*.17,5,0)))+10*_n.noise(Vector((k*.6,9,0))); mv+=[(R*math.cos(a),R*math.sin(a),-5),(R*math.cos(a),R*math.sin(a),max(8,h))]
    if k: o=2*k; mf.append((o-2,o,o+1,o-1))
mm=bpy.data.meshes.new("mount"); mm.from_pydata(mv,[],mf); MT=emit("mount","#8ea3b5",.55); mm.materials.append(MT); col.objects.link(bpy.data.objects.new("mount",mm))
fill=bpy.data.objects.new("fill",bpy.data.lights.new("fill","AREA")); col.objects.link(fill); fill.data.shape="RECTANGLE"; fill.data.size=5; fill.data.size_y=3; fill.location=(6.6,4.6,ch-.06); fill.data.color=(1,.86,.70); fill.visible_camera=False; fill.visible_glossy=False
# ---------- свет
W=bpy.data.worlds.new("w"); sc.world=W; W.use_nodes=True; n=W.node_tree; bg=next(x for x in n.nodes if x.type=="BACKGROUND"); sky=n.nodes.new("ShaderNodeTexSky")
try: sky.sky_type="MULTIPLE_SCATTERING"
except Exception: sky.sky_type="NISHITA"
sky.sun_disc=False; sky.altitude=450; 
N=n.nodes.new; L=n.links.new; g=N("ShaderNodeTexCoord"); sp=N("ShaderNodeSeparateXYZ"); L(g.outputs["Generated"],sp.inputs[0]); zz=N("ShaderNodeMath"); zz.operation="MAXIMUM"; zz.inputs[1].default_value=.04; L(sp.outputs[2],zz.inputs[0]); dv=N("ShaderNodeVectorMath"); dv.operation="DIVIDE"; cz=N("ShaderNodeCombineXYZ"); [L(zz.outputs[0],cz.inputs[k]) for k in range(3)]; L(g.outputs["Generated"],dv.inputs[0]); L(cz.outputs[0],dv.inputs[1])
mpc=N("ShaderNodeMapping"); mpc.name="cloud"; mpc.inputs["Scale"].default_value=(.55,1.25,1); mpc.inputs["Rotation"].default_value=(0,0,.5); L(dv.outputs[0],mpc.inputs["Vector"]); cn=N("ShaderNodeTexNoise"); cn.inputs["Scale"].default_value=.9; cn.inputs["Detail"].default_value=9; cn.inputs["Roughness"].default_value=.62; cn.inputs["Distortion"].default_value=.5; L(mpc.outputs[0],cn.inputs["Vector"])
rr=N("ShaderNodeMapRange"); rr.interpolation_type="SMOOTHSTEP"; rr.inputs["From Min"].default_value=.47; rr.inputs["From Max"].default_value=.78; rr.inputs["To Max"].default_value=.75; L(cn.outputs[0],rr.inputs[0]); hz=N("ShaderNodeMapRange"); hz.inputs["From Min"].default_value=.03; hz.inputs["From Max"].default_value=.25; L(sp.outputs[2],hz.inputs[0]); mu=N("ShaderNodeMath"); mu.operation="MULTIPLY"; L(rr.outputs[0],mu.inputs[0]); L(hz.outputs[0],mu.inputs[1])
CL=N("ShaderNodeMix"); CL.data_type="RGBA"; L(mu.outputs[0],CL.inputs[0]); L(sky.outputs[0],CL.inputs[6]); CL.inputs[7].default_value=(5.6,5.3,5.0,1); L(CL.outputs[2],bg.inputs[0]); bg.inputs[1].default_value=.135
sun=bpy.data.objects.new("sun",bpy.data.lights.new("sun","SUN")); col.objects.link(sun); sun.data.angle=.0095
def mix(a,b,t): return a+(b-a)*t
def day(el,az,exp=None):
    """el,az в градусах; az: 0 юг, + к западу (−x)"""
    e=math.radians(el); a=math.radians(az); d=Vector((-math.sin(a)*math.cos(e),-math.cos(a)*math.cos(e),math.sin(e))); sun.rotation_euler=d.to_track_quat("Z","Y").to_euler()
    sky.sun_elevation=max(e,math.radians(-3)); sky.sun_rotation=math.atan2(d.x,d.y)
    k=max(0,min(1,(el+.5)/35))**.55; sun.data.energy=6.0*k; sun.data.color=(1,mix(.52,.93,k),mix(.24,.82,k)); CL.inputs[7].default_value=tuple(q*mix(.02,1,k) for q in(6.2,mix(3.2,5.8,k),mix(2.0,5.3,k)))+(1,); next(x for x in MT.node_tree.nodes if x.type=="EMISSION").inputs[1].default_value=.55*k
    if exp is not None: sc.view_settings.exposure=exp
def lights(k):
    for m,b in zip(WARM,(5.5,4,3)): next(x for x in m.node_tree.nodes if x.type=="EMISSION").inputs[1].default_value=b*k
sc.view_settings.view_transform="AgX"; sc.view_settings.look="AgX - Medium High Contrast"
cam=bpy.data.objects.new("cam",bpy.data.cameras.new("cam")); col.objects.link(cam); sc.camera=cam; cam.data.clip_start=.03; cam.data.clip_end=900
def aim(p,t,lens=26): cam.location=p; cam.rotation_euler=(Vector(t)-Vector(p)).to_track_quat("-Z","Y").to_euler(); cam.data.lens=lens
# ---------- рендер
pr=bpy.context.preferences.addons["cycles"].preferences if "cycles" in bpy.context.preferences.addons else None
if pr is None: bpy.ops.preferences.addon_enable(module="cycles"); pr=bpy.context.preferences.addons["cycles"].preferences
pr.compute_device_type="OPTIX"; pr.get_devices()
for d in pr.devices: d.use=d.type=="OPTIX"
sc.render.engine="CYCLES"; c=sc.cycles; c.device="GPU"; c.use_denoising=True; c.denoiser="OPTIX"; c.denoising_input_passes="RGB_ALBEDO_NORMAL"; c.max_bounces=7; c.diffuse_bounces=4; c.glossy_bounces=3; c.transparent_max_bounces=14; c.transmission_bounces=3; c.sample_clamp_indirect=4; c.caustics_reflective=c.caustics_refractive=False; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
sc.render.use_persistent_data=True; sc.render.image_settings.file_format="JPEG"; sc.render.image_settings.quality=95
# ---------- полёт
KP=[(1,(-13,-38,1.75),(1,0,7.6)),(70,(-6.6,-25,2.3),(3,0,7.6)),(130,(2.2,-12.5,7.3),(4.4,0,8.3)),(165,(4.2,-4.6,8.45),(4.35,3,8.3)),(195,(4.25,.9,8.45),(4.6,6,8.1)),(215,(6.6,3.3,8.4),(3.6,5.2,7.7)),(240,(9.5,6.35,8.3),(3.9,2.5,7.75)),(288,(9.15,6.0,8.25),(4.1,2.5,7.6))]
def cr(a,b,c_,d,t): return [.5*((2*q)+(-p+r)*t+(2*p-5*q+4*r-s)*t*t+(-p+3*q-3*r+s)*t**3) for p,q,r,s in zip(a,b,c_,d)]
def keyed(f,ks):
    for i in range(len(ks)-1):
        if f<=ks[i+1][0]: a,b=ks[i],ks[i+1]; t=(f-a[0])/(b[0]-a[0]); t=t*t*(3-2*t); return mix(a[1],b[1],t)
    return ks[-1][1]
def spline(f,j):
    for i in range(len(KP)-1):
        if f<=KP[i+1][0]:
            t=(f-KP[i][0])/(KP[i+1][0]-KP[i][0]); g=lambda k:KP[max(0,min(len(KP)-1,k))]
            # неравномерный Эрмит, чтобы скорость не прыгала на ключах
            p0,p1,p2,p3=g(i-1),g(i),g(i+1),g(i+2); h=p2[0]-p1[0]; out=[]
            for q in range(3):
                m1=(p2[j][q]-p0[j][q])/max(1,p2[0]-p0[0])*h; m2=(p3[j][q]-p1[j][q])/max(1,p3[0]-p1[0])*h
                out.append((2*t**3-3*t*t+1)*p1[j][q]+(t**3-2*t*t+t)*m1+(-2*t**3+3*t*t)*p2[j][q]+(t**3-t*t)*m2)
            return out
def fly(f):
    aim(spline(f,1),spline(f,2),keyed(f,((1,25),(130,25),(195,22),(240,22))))
    day(keyed(f,((1,40),(130,33),(195,27),(240,24),(288,23))),keyed(f,((1,58),(130,48),(240,26),(288,24))),keyed(f,((1,.15),(150,.15),(188,.9),(205,1.75),(240,1.7),(288,2.0))))
    a=keyed(f,((1,0),(112,0),(158,1),(244,1),(284,0))); 
    for k,s in(("L",-1),("R",1)):
        o=LEAVES[k]; th=math.radians(112)*a; hx=(4.2-1.75+.02) if s<0 else (4.2+1.75-.02); o.rotation_euler=(0,0,s*-1*-th if False else (-th if s<0 else th)); w=LW/2
        o.location=(hx+(-s)*w*math.cos(th),.10-w*math.sin(th),Z+.03)
    FLOW.inputs["Location"].default_value=(0,f*.03,f*.006); lights(1); fill.data.energy=keyed(f,((1,0),(165,0),(205,34),(288,30)))
def out(p,w,h,s): sc.render.resolution_x,sc.render.resolution_y,sc.render.resolution_percentage=w,h,100; c.samples=s; sc.render.filepath=p; bpy.ops.render.render(write_still=True)

def camlens(portrait,f):
    if portrait: cam.data.lens=keyed(f,((1,24),(130,26),(195,22),(240,19),(288,19)))
def facade_cam(): aim((-3.4,-41,9.2),(.2,0,7.9),30.5)
HRS=[7+k*.4 for k in range(37)]
def hour(h):
    t=(h-6)/14.6; el=62*math.sin(pi*max(0,min(1,t)))-0; el=el if h<20.6 else -(h-20.6)*8; az=-88+176*t; day(max(el,-2.5),az)
    k=max(0,min(1,(el+.5)/35)); nightk=max(0,min(1,(h-19.3)/2)); sc.view_settings.exposure=mix(.05,1.3,max(0,1-k*3)) if h<20 else mix(1.0,3.9,min(1,(h-20)/1.4)); bg.inputs[1].default_value=.135 if h<20.6 else mix(.135,.085,min(1,(h-20.6)/.8)); lights(mix(.6,1.0,1-k) if h<19.5 else mix(1.0,.5,min(1,(h-19.5)/1.9))); LEAVES["L"].rotation_euler=(0,0,0)
def rest():
    for k,x in(("L",4.2-1.75+.02+LW/2),("R",4.2+1.75-.02-LW/2)): LEAVES[k].location=(x,.10,Z+.03); LEAVES[k].rotation_euler=(0,0,0)
def pano(state):
    fly(240 if state=="open" else 288)
    cam.data.type="PANO"; cam.data.panorama_type="EQUIRECTANGULAR"; cam.location=(6.15,4.05,8.4); cam.rotation_euler=(pi/2,0,pi)
    if state=="night":
        rest(); day(-2.5,80); bg.inputs[1].default_value=.05; sc.view_settings.exposure=1.0; fill.data.energy=9; b=bpy.data.objects.new("bulb",bpy.data.lights.new("bulb","POINT")); col.objects.link(b); b.location=(4.55,4.25,ch-1.05); b.data.energy=70; b.data.color=(1,.66,.36); b.data.shadow_soft_size=.08; lights(.5)
def poly(w,h):
    import json; from bpy_extras.object_utils import world_to_camera_view as wc; sc.render.resolution_x,sc.render.resolution_y=w,h; bpy.context.view_layer.update()
    json.dump({k:[[round(q.x*w,1),round((1-q.y)*h,1)] for q in(wc(sc,cam,Vector(p)) for p in P)] for k,P in POLY},open(S+"/r/poly.json","w"))
if __name__=="__main__":
    import time; a=[x for x in sys.argv[1:] if not x.startswith("--")]; m=a[0]
    if m in("t","fly","flyp"):
        P=m=="flyp"; W_=int(a[2]); H_=W_*16//9 if P else W_*9//16; fr=[int(x) for x in a[1].split(",")] if "," in a[1] or "-" not in a[1] else range(int(a[1].split("-")[0]),int(a[1].split("-")[1])+1,int(a[4]) if len(a)>4 else 1)
        os.makedirs(f"{S}/r/{m}",exist_ok=True)
        for f in fr:
            p=f"{S}/r/{m}/{f:03}.jpg"
            if m!="t" and os.path.exists(p): continue
            t=time.time(); fly(f); camlens(P,f); out(p,W_,H_,int(a[3])); print("FRAME",f,round(time.time()-t,1),flush=True)
    if m=="day":
        if "--night" in sys.argv: rest(); hour(20.9); aim((-13,-33,2.0),(1,0,7.2),26); out(S+"/r/night.jpg",int(a[2]),int(a[2])*9//16,int(a[3])); cam.data.lens=22; aim((-9,-30,2),(1,0,8.6),20); out(S+"/r/night-m.jpg",900,1600,int(a[3])); hour(12.2); facade_cam(); poly(int(a[2]),int(a[2])*9//16); out(S+"/r/facade.jpg",int(a[2]),int(a[2])*9//16,int(a[3])); sys.exit()
        os.makedirs(S+"/r/day",exist_ok=True); rest(); aim((-9.5,-21.5,6.2),(3.2,0,8.0),30); W_=int(a[2])
        for k in ([int(x) for x in a[1].split(",")] if a[1]!="all" else range(len(HRS))): hour(HRS[k]); out(f"{S}/r/day/{k:02}.jpg",W_,W_*9//16,int(a[3])); print("DAY",k,flush=True)
    if m=="pano":
        for st in a[1].split(","): pano(st); out(f"{S}/r/pano-{st}.jpg",int(a[2]),int(a[2])//2,int(a[3])); print("PANO",st,flush=True)
