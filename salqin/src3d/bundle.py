"""Кадры каждой сцены -> один файл .bin: счётчик, таблица (номер, длина), затем webp. Сначала каждый восьмой кадр."""
import sys,os,io,struct
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import numpy as np
R,D=sys.argv[1:3]; os.makedirs(D+"/seq",exist_ok=True)
def enc(p,size,q,alpha):
    im=Image.open(p)
    if alpha:
        a=np.array(im.convert("RGBA")).astype(float); m=(a[...,:3].max(-1)<60)&(a[...,3]<255); a[...,3]=np.where(m,a[...,3]*.55,a[...,3]); im=Image.fromarray(a.astype("uint8"))
    else: im=im.convert("RGB")
    b=io.BytesIO(); im.resize(size,Image.LANCZOS).save(b,"WEBP",quality=q,method=5); return b.getvalue()
def pack(name,files,size,q,alpha=False):
    n=len(files); order=[]
    for s in(8,4,2,1): order+=[i for i in range(0,n,s) if i not in order]
    with ThreadPoolExecutor(8) as e: B=list(e.map(lambda i:enc(files[i],size,q,alpha),order))
    with open(f"{D}/seq/{name}.bin","wb") as f: f.write(struct.pack("<I",n)); [f.write(struct.pack("<II",i,len(b))) for i,b in zip(order,B)]; [f.write(b) for b in B]
    print(name,n,round(os.path.getsize(f"{D}/seq/{name}.bin")/1e6,2),"MB")
odd=[f"{i:03}.jpg" for i in range(1,288,2)]
pack("fly",[f"{R}/fly/{x}" for x in odd],(1280,720),48); pack("flyp",[f"{R}/flyp/{x}" for x in odd],(608,1080),54); pack("day",[f"{R}/day/{i:02}.jpg" for i in range(37)],(1280,720),60)
for t in "123": pack("flat"+t,[f"{R}/doll{t}/{i:02}.png" for i in range(48)],(880,704),66,True)
for a,b,s in(("fly","fly",(1600,900)),("flyp","flyp",(760,1351))): Image.open(f"{R}/{a}/001.jpg").convert("RGB").resize(s).save(f"{D}/img/{b}.webp",quality=70,method=6)
Image.open(f"{R}/day/12.jpg").convert("RGB").resize((1280,720)).save(f"{D}/img/day.webp",quality=66,method=6)
