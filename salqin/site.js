const $=s=>document.querySelector(s), nb='\u00a0', clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), ramp=(t,a,b)=>clamp((t-a)/(b-a)), ease=k=>k*k*(3-2*k), pad=n=>String(n).padStart(2,'0');
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches, portrait=matchMedia('(max-aspect-ratio:1/1)');
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]'); if(!a)return; const id=a.getAttribute('href'), el=$(id); if(!el)return; e.preventDefault(); const y=id==='#top'?0:el.getBoundingClientRect().top+scrollY+(id==='#day'?innerHeight:0);
  scrollTo({top:y,behavior:calm||Math.abs(y-scrollY)>innerHeight*2.5?'instant':'smooth'}); history.replaceState(null,'',id)});

let asleep=true,last=0,awake=0;
/* Кадры: файл читает и распаковывает фоновый поток, страница только рисует готовое */
const W=new Worker('frames.js?v=2'), reels={}; let rid=0;
W.onmessage=({data:m})=>{const r=reels[m.id]; if(!r){m.b&&m.b.close();return} if(m.t==='bmp'){const o=r.bmp.get(m.i);o&&o.close();r.bmp.set(m.i,m.b);r.shown=-1} else if(m.t==='got')r.n=m.n};
class Reel{
  constructor(cv,rad,wrap){this.cv=cv;this.x=cv.getContext('2d',{alpha:!!wrap});this.rad=rad;this.wrap=!!wrap;this.bmp=new Map;this.id=0}
  open(url){ if(this.url===url)return; if(this.id){W.postMessage({t:'on',id:this.id,on:false});delete reels[this.id]} this.old=[...this.bmp.values()]; this.bmp=new Map; this.url=url; this.id=++rid; this.at=-1; this.shown=-1; this.active=true; this.n=0; reels[this.id]=this; W.postMessage({t:'open',id:this.id,url,rad:this.rad,wrap:this.wrap}) }
  live(on){ if(this.id&&on!==this.active){this.active=on;W.postMessage({t:'on',id:this.id,on}); if(on)this.at=-1; else {for(const b of this.bmp.values())b.close(); W.postMessage({t:'want',id:this.id,at:0,drop:[...this.bmp.keys()]}); W.postMessage({t:'on',id:this.id,on}); this.bmp.clear()}} }
  gap(a,b){const d=Math.abs(a-b);return this.wrap&&this.n?Math.min(d,this.n-d):d}
  draw(i){ if(!this.id)return; i=Math.round(i); if(i!==this.at){ const drop=[]; for(const[k,b]of this.bmp)if(this.gap(k,i)>this.rad+4&&this.bmp.size>4&&k!==this.shown){b.close();this.bmp.delete(k);drop.push(k)} this.at=i; W.postMessage({t:'want',id:this.id,at:i,drop}) }
    let best=-1,bd=1e9; for(const k of this.bmp.keys()){const d=this.gap(k,i); if(d<bd){bd=d;best=k}} if(best<0||best===this.shown)return; const b=this.bmp.get(best), c=this.cv;
    if(c.width!==b.width||c.height!==b.height){c.width=b.width;c.height=b.height} else if(this.wrap)this.x.clearRect(0,0,c.width,c.height); this.x.drawImage(b,0,0); this.shown=c.frame=best; if(this.old){this.old.forEach(o=>o.close());this.old=null} if(!this.ready){this.ready=true;c.classList.add('ready')} }
}

/* Размеры меряем только при изменении окна */
const flight=$('.flight'), stage=$('.stage'), day=$('.day'), dayin=$('#dayin'), panoCv=$('#pano'), dollCv=$('#doll'), head=$('#head'), rail=$('#rail'); let vh=1,run=1,G={};
const measure=()=>{ vh=innerHeight; const y=scrollY, m=e=>{const r=e.getBoundingClientRect();return[r.top+y,r.bottom+y]}; G={flight:m(flight),day:m(day),pano:m(panoCv),doll:m(dollCv)}; run=Math.max(1,G.flight[1]-2*vh); kick() };
const near=(g,y,s)=>g[0]<y+vh*(1+s)&&g[1]>y-vh*s;

/* Пролёт */
const fly=new Reel($('#fly'),12); const openFly=()=>fly.open(portrait.matches?'seq/flyp.bin':'seq/fly.bin'); openFly(); portrait.addEventListener('change',openFly);
const caps=[...document.querySelectorAll('.cap')].map(e=>({e,a:+e.dataset.a,b:+e.dataset.b,o:-1})); let pos=0;

/* Солнце по часам */
const sun=new Reel($('#sun'),9), hour=$('#hour'), ball=$('#ball'), timeEl=$('#time'), noteEl=$('#note'); let hv=12,hk=12,hTouched=false,played=0,sunDrag=null;
const NOTES=[[10,'Утреннее солнце идёт сбоку: створки можно раздвинуть.'],[15.5,'Солнце высоко. Перекрытия и решётки держат стекло в тени.'],[18.3,'Лучи становятся косыми, и узор решёток ложится на стены лоджий.'],[20.2,'Закат уходит за чинары, кирпич отдаёт тепло улице.'],[24,'Свет из комнат рисует панджару на фасаде.']];
const setHour=k=>{ hv=clamp(k,0,36); const q=Math.round(hv*24)+420, t=q/60, x=hv/36, s=pad(Math.floor(q/60))+':'+pad(q%60); if(timeEl.textContent!==s){timeEl.textContent=s; const n=NOTES.find(c=>t<c[0])[1]; if(noteEl.textContent!==n)noteEl.textContent=n; ball.style.left=x*100+'%'; ball.style.top=((1-x)*(1-x)*140-220*x*(1-x)+x*x*140)/1.5+'%'; ball.classList.toggle('moon',t>20.5); hour.value=Math.round(hv); hour.setAttribute('aria-valuetext',s)} kick() };
hour.addEventListener('input',()=>{hTouched=true;setHour(+hour.value)}); setHour(12);
/* тянуть можно в любом месте кадра */
const arc=$('.arc'), sunAt=e=>{const r=arc.getBoundingClientRect(); setHour((e.clientX-r.left)/r.width*36)};
dayin.addEventListener('pointerdown',e=>{ if(e.button)return; hTouched=true; sunDrag=e.pointerId; dayin.setPointerCapture(e.pointerId); if(e.pointerType==='mouse'||e.target.closest('.arc'))sunAt(e) });
dayin.addEventListener('pointermove',e=>{if(sunDrag===e.pointerId)sunAt(e)}); for(const n of['pointerup','pointercancel'])dayin.addEventListener(n,()=>sunDrag=null);

/* Переход: восьмиконечная звезда раскрывается в следующий кадр */
const UNIT=Array.from({length:16},(_,i)=>[i%2?.7654:1,i*Math.PI/8]);
const star=k=>{ if(k>=1)return'none'; const w=innerWidth,R=Math.hypot(w,vh)*.78*k*k,a=k*Math.PI/4; return`polygon(${UNIT.map(([q,b])=>`${(w/2+R*q*Math.cos(a+b)).toFixed(0)}px ${(vh*.46+R*q*Math.sin(a+b)).toFixed(0)}px`).join(',')})`};
let clip='',shownDay=null,solid=null;
const tick=dt=>{ const y=scrollY, raw=clamp(y/run); let more=false; const f=1-Math.exp(-dt*14);
  const inFly=y<G.flight[1]; fly.live(near(G.flight,y,1));
  if(inFly){ const d=raw-pos; pos=calm||Math.abs(d)<.0006?raw:pos+d*f; more||=pos!==raw; fly.draw(pos*143); rail.style.transform=`scaleX(${pos.toFixed(4)})`; const off=1-ramp(y,run+vh*.05,run+vh*.3); let top=0;
    for(const c of caps){const i=ramp(pos,c.a,c.a+.03),u=ramp(pos,c.b-.03,c.b),o=+(off*Math.min(i,1-u)).toFixed(3); top=Math.max(top,o); if(o===c.o)continue; c.o=o; c.e.style.opacity=o; c.e.style.visibility=o>.01?'visible':'hidden'; if(!calm)c.e.style.transform=`translateY(${((1-i-u)*34).toFixed(1)}px)`} stage.style.setProperty('--s',top) }
  if(near(G.day,y,1.6))sun.open('seq/day.bin'); sun.live(near(G.day,y,1.6));
  const k=calm?(y>=run?1:0):clamp((y-run-vh*.02)/(vh*.9)), vis=k>0&&y<G.day[1]; if(vis!==shownDay){shownDay=vis;dayin.style.visibility=vis?'visible':'hidden'}
  if(vis){ const c=star(k); if(c!==clip){clip=c;dayin.style.clipPath=c}
    if(k>=1&&!hTouched&&!calm&&sun.n&&played<1){played=Math.min(1,played+dt/6); setHour(12+20*ease(played)); more=true}
    const d=hv-hk; hk=Math.abs(d)<.02?hv:hk+d*(calm?1:f); more||=hk!==hv; sun.draw(hk) }
  const s=y>G.pano[1]-70; if(s!==solid){solid=s;head.classList.toggle('solid',s)}
  return more };

/* Круговой обзор комнаты: сфера на шейдере, без библиотек */
const WINDOW=.33;
const pano=(()=>{ const cv=panoCv,gl=cv.getContext('webgl',{antialias:false,powerPreference:'high-performance'}); let yaw=WINDOW+.25,pitch=-.12,vy=0,vp=0,drag=null,goal=null,cur='closed',prev='closed',mixv=1,dirty=true; const T={}, big=innerWidth>=800;
  if(!gl){const st=s=>cv.style.background=`url(pano/${s}-m.webp) 55% 50%/auto 190%`;st('closed');return{frame:()=>false,set:st}}
  const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}, P=gl.createProgram();
  gl.attachShader(P,sh(gl.VERTEX_SHADER,'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(P,sh(gl.FRAGMENT_SHADER,`precision highp float;varying vec2 v;uniform sampler2D a,b;uniform vec2 f,r;uniform float m;
   void main(){vec3 d=normalize(vec3(v.x*f.x,v.y*f.y,-1.));float cp=cos(r.y),sp=sin(r.y);d=vec3(d.x,d.y*cp-d.z*sp,d.y*sp+d.z*cp);float cy=cos(r.x),sy=sin(r.x);d=vec3(d.x*cy-d.z*sy,d.y,d.x*sy+d.z*cy);
   vec2 u=vec2(atan(d.x,-d.z)/6.2831853+.5,acos(clamp(d.y,-1.,1.))/3.14159265);
   vec2 g=fract(u*vec2(28.,14.))-.5;float s=min(max(abs(g.x),abs(g.y)),(abs(g.x)+abs(g.y))*.7071)*1.7;float k=smoothstep(s-.08,s+.08,m*1.16-.08);
   gl_FragColor=vec4(mix(texture2D(a,u).rgb,texture2D(b,u).rgb,k),1.);}`)); gl.linkProgram(P); gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW); const L=gl.getAttribLocation(P,'p'); gl.enableVertexAttribArray(L); gl.vertexAttribPointer(L,2,gl.FLOAT,false,0,0);
  const U=n=>gl.getUniformLocation(P,n), uf=U('f'),ur=U('r'),um=U('m'); gl.uniform1i(U('a'),0); gl.uniform1i(U('b'),1);
  /* картинка уходит в видеокарту полосами, по одной за кадр: без рывка */
  let line=Promise.resolve();
  const load=(s,q)=>line=line.catch(()=>{}).then(async()=>{const r=await fetch(`pano/${s}${q}.webp`); if(!r.ok)throw 0; const im=await createImageBitmap(await r.blob()), t=gl.createTexture(), o=T[s], w=im.width,h=im.height,H=128;
    const bind=()=>{gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,t)}; bind(); gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null); for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.REPEAT],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);
    for(let y=0;y<h;y+=H){const p=await createImageBitmap(im,0,y,w,H); bind(); gl.texSubImage2D(gl.TEXTURE_2D,0,0,y,gl.RGBA,gl.UNSIGNED_BYTE,p); p.close(); await new Promise(f=>setTimeout(f,12))}
    im.close(); const old=o.t; o.t=t; o.ok=1; old&&gl.deleteTexture(old); dirty=true; kick()});
  const tex=s=>{ if(!T[s]){T[s]={ok:0,t:null}; load(s,'-m').then(()=>big&&load(s,'')).catch(()=>setTimeout(()=>{if(!T[s].ok)delete T[s];kick()},1500))} return T[s] };
  cv.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];goal=null;vy=vp=0;cv.setPointerCapture(e.pointerId)});
  cv.addEventListener('pointermove',e=>{if(!drag)return; const k=1.6/cv.clientHeight; vy=-(e.clientX-drag[0])*k; vp=(e.clientY-drag[1])*k; yaw+=vy; pitch=clamp(pitch+vp,-.7,.7); drag=[e.clientX,e.clientY]; dirty=true; kick()});
  for(const n of['pointerup','pointercancel'])cv.addEventListener(n,()=>{drag=null;kick()});
  cv.addEventListener('keydown',e=>{const d={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.08],ArrowDown:[0,-.08]}[e.key]; if(!d)return; e.preventDefault(); goal=null; yaw+=d[0]; pitch=clamp(pitch+d[1],-.7,.7); dirty=true; kick()});
  return{ look(){return yaw}, set(s){ if(s!==cur){prev=cur;cur=s;mixv=0;tex(s)} const w=s==='night'?1.45:WINDOW, n=Math.round((yaw-w)/6.2831853); goal=[w+n*6.2831853,-.12]; dirty=true; kick() },
   frame(y,dt){ if(!near(G.pano,y,1.5))return false; tex('closed'); if(T.closed.ok&&near(G.pano,y,.6)){tex('open');tex('night')} if(!near(G.pano,y,0))return false;
    const d=Math.min(devicePixelRatio||1,1.25),w=Math.round(cv.clientWidth*d),h=Math.round(cv.clientHeight*d); if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;gl.viewport(0,0,w,h);dirty=true}
    let more=false; if(goal){const f=1-Math.exp(-dt*5);yaw+=(goal[0]-yaw)*f;pitch+=(goal[1]-pitch)*f;dirty=more=true; if(Math.abs(goal[0]-yaw)<.002)goal=null}
    else if(!drag&&Math.abs(vy)+Math.abs(vp)>.0002){const q=Math.exp(-dt*5);vy*=q;vp*=q;yaw+=vy;pitch=clamp(pitch+vp,-.7,.7);dirty=more=true}
    const B=tex(cur), A=T[prev]&&T[prev].ok?T[prev]:B; if(B.ok&&mixv<1){mixv=calm?1:Math.min(1,mixv+dt/.9);dirty=more=true} if(!dirty||(!B.ok&&!A.ok))return more;
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A.t);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,(B.ok?B:A).t);
    const fy=w>h?.66:.95; gl.uniform2f(uf,fy*w/h,fy); gl.uniform2f(ur,yaw,pitch); gl.uniform1f(um,B.ok?ease(mixv):0); gl.drawArrays(gl.TRIANGLES,0,3); dirty=false; return more} } })();
$('#states').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; pano.set(b.dataset.s); document.querySelectorAll('#states button').forEach(x=>x.setAttribute('aria-pressed',x===b))});

/* Один цикл: работает, только пока на экране что-то меняется */
function loop(t){ const dt=Math.min(.1,Math.max(.001,(t-last)/1000)); last=t; const y=scrollY; const a=tick(dt),b=pano.frame(y,dt),c=turn(y,dt); if(a||b||c||performance.now()<awake)requestAnimationFrame(loop); else asleep=true }
function kick(){ awake=performance.now()+250; if(asleep){asleep=false;last=performance.now()-16;requestAnimationFrame(loop)} }

/* Квартиры */
const POLY=/*POLY*/{"0-1":[[13.6,728.8],[164.2,727.0],[162.3,604.8],[11.4,605.7]],"1-1":[[194.0,726.6],[341.8,724.8],[340.3,603.7],[192.2,604.6]],"2-1":[[371.1,724.4],[516.1,722.6],[515.1,602.7],[369.7,603.5]],"3-1":[[544.9,722.3],[687.4,720.5],[686.7,601.6],[543.9,602.5]],"4-1":[[715.6,720.2],[855.5,718.5],[855.3,600.6],[715.0,601.5]],"5-1":[[883.2,718.1],[1020.7,716.4],[1020.8,599.6],[883.1,600.5]],"6-1":[[1047.9,716.1],[1183.0,714.4],[1183.5,598.7],[1048.1,599.5]],"7-1":[[1209.7,714.1],[1342.4,712.5],[1343.3,597.7],[1210.3,598.5]],"8-1":[[1368.7,712.1],[1499.1,710.5],[1500.3,596.8],[1369.6,597.5]],"9-1":[[1525.0,710.2],[1653.1,708.6],[1654.6,595.8],[1526.2,596.6]],"10-1":[[1678.5,708.3],[1804.5,706.8],[1806.4,594.9],[1680.1,595.7]],"0-2":[[11.1,588.3],[162.0,587.5],[160.1,464.7],[8.8,464.5]],"1-2":[[191.9,587.4],[340.1,586.6],[338.6,464.9],[190.1,464.7]],"2-2":[[369.5,586.5],[515.0,585.7],[513.9,465.1],[368.1,464.9]],"3-2":[[543.8,585.6],[686.6,584.8],[686.0,465.3],[542.8,465.1]],"4-2":[[714.9,584.7],[855.2,584.0],[855.0,465.5],[714.4,465.3]],"5-2":[[883.0,583.8],[1020.8,583.1],[1021.0,465.7],[882.9,465.6]],"6-2":[[1048.2,583.0],[1183.5,582.3],[1184.0,465.9],[1048.4,465.8]],"7-2":[[1210.4,582.2],[1343.4,581.5],[1344.2,466.1],[1210.9,466.0]],"8-2":[[1369.8,581.3],[1500.5,580.7],[1501.7,466.3],[1370.7,466.2]],"9-2":[[1526.4,580.5],[1654.9,579.9],[1656.4,466.5],[1527.6,466.4]],"10-2":[[1680.3,579.8],[1806.6,579.1],[1808.5,466.7],[1681.9,466.5]],"0-3":[[8.4,447.0],[159.8,447.3],[157.9,323.8],[6.2,322.5]],"1-3":[[189.8,447.4],[338.4,447.7],[337.0,325.3],[188.0,324.0]],"2-3":[[367.9,447.7],[513.8,448.1],[512.7,326.8],[366.5,325.5]],"3-3":[[542.7,448.1],[685.9,448.4],[685.3,328.3],[541.7,327.0]],"4-3":[[714.3,448.5],[855.0,448.8],[854.7,329.7],[713.7,328.5]],"5-3":[[882.8,448.8],[1021.0,449.1],[1021.1,331.1],[882.7,329.9]],"6-3":[[1048.4,449.2],[1184.1,449.5],[1184.6,332.5],[1048.6,331.4]],"7-3":[[1211.0,449.5],[1344.4,449.8],[1345.2,333.9],[1211.6,332.7]],"8-3":[[1370.8,449.9],[1501.8,450.2],[1503.0,335.2],[1371.7,334.1]],"9-3":[[1527.8,450.2],[1656.6,450.5],[1658.1,336.6],[1529.1,335.5]],"10-3":[[1682.1,450.6],[1808.7,450.8],[1810.6,337.9],[1683.7,336.8]],"0-4":[[5.8,304.9],[157.7,306.3],[155.7,182.1],[3.5,179.7]],"1-4":[[187.7,306.6],[336.8,308.0],[335.3,184.9],[185.9,182.6]],"2-4":[[366.3,308.3],[512.6,309.7],[511.5,187.7],[364.9,185.4]],"3-4":[[541.6,309.9],[685.2,311.3],[684.5,190.5],[540.6,188.2]],"4-4":[[713.6,311.5],[854.7,312.9],[854.4,193.2],[713.1,190.9]],"5-4":[[882.6,313.1],[1021.2,314.4],[1021.3,195.8],[882.5,193.6]],"6-4":[[1048.6,314.7],[1184.7,316.0],[1185.2,198.4],[1048.8,196.3]],"7-4":[[1211.7,316.2],[1345.3,317.5],[1346.2,201.0],[1212.2,198.8]],"8-4":[[1371.9,317.8],[1503.2,319.0],[1504.4,203.5],[1372.8,201.4]],"9-4":[[1529.3,319.2],[1658.4,320.5],[1659.9,205.9],[1530.5,203.9]],"10-4":[[1684.0,320.7],[1810.8,321.9],[1812.7,208.4],[1685.6,206.3]]}/*END*/;
const ROOMS={1:[['Кухня-гостиная',25.2],['Холл',7.5],['Санузел',5.7],['Лоджия',9]],2:[['Гостиная',22.1],['Спальня',16.6],['Кухня',9.6],['Холл',9],['Санузел',6.6],['Лоджия',12.6]],3:[['Гостиная',20.2],['Спальня',15.6],['Спальня',14.7],['Кухня',11.5],['Холл',12.8],['Гардероб',5.1],['Санузел',5.8],['Лоджия',16.5]]};
const COLS=[[0,2,3],[3,4,2],[5,5,1],[6,7,2],[8,10,3]], SOLD=['0-4','4-3','1-1','2-2'];
const f1=n=>n.toFixed(1).replace('.',','), mln=v=>v>=1000?(v/1000).toFixed(2).replace('.',',')+nb+'млрд сум':Math.round(v)+nb+'млн сум', rooms=w=>w===1?'1 комната':w+' комнаты';
const FL=[]; for(let f=1;f<5;f++)COLS.forEach(([a,b,t],c)=>{const A=POLY[a+'-'+f],B=POLY[b+'-'+f],S=ROOMS[t].reduce((s,r)=>s+r[1],0); FL.push({id:c+'-'+f,t,fl:f+1,a:S,n:(f-1)*5+c+1,price:Math.round(S*(14.2+(f-1)*.55)),sold:SOLD.includes(c+'-'+f),q:[A[0],B[1],B[2],A[3]]})});
const face=$('#face'), tip=$('#tip'); let cur=FL.find(f=>f.id==='3-2'), room=0;
FL.forEach(f=>{const g=document.createElementNS('http://www.w3.org/2000/svg','polygon'); g.setAttribute('points',f.q.map(p=>p.join()).join(' ')); g.setAttribute('class','f'); g.setAttribute('role','button'); g.setAttribute('aria-label',f.sold?`Квартира ${f.n}, продана`:`Квартира ${f.n}, ${rooms(f.t)}, ${f.fl} этаж, ${mln(f.price)}`); f.el=g; face.append(g);
  const go=()=>{ if(f.sold||f.el.classList.contains('off'))return; cur=f; draw(true); }; g.addEventListener('click',go); g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}})});
/* Поворот объёмной квартиры */
const doll=new Reel(dollCv,7,true); let dt_=0,ang=0,dv=0,dd=null,dTouched=false;
const setDoll=t=>{ dt_=t; if(doll.id){doll.open(`seq/flat${t}.bin`);doll.active=true} dollCv.setAttribute('aria-label',`Объёмная планировка: ${rooms(t)}. Поворачивается стрелками.`); kick()};
dollCv.addEventListener('pointerdown',e=>{dd=e.clientX;dv=0;dTouched=true;dollCv.setPointerCapture(e.pointerId)}); dollCv.addEventListener('pointermove',e=>{if(dd===null)return; dv=-(e.clientX-dd)/dollCv.clientWidth*44; ang+=dv; dd=e.clientX; kick()}); for(const n of['pointerup','pointercancel'])dollCv.addEventListener(n,()=>{dd=null;kick()});
dollCv.addEventListener('keydown',e=>{const d={ArrowLeft:-2,ArrowRight:2}[e.key]; if(d){e.preventDefault();dTouched=true;ang+=d;kick()}});
const turn=(y,dt)=>{ const on=near(G.doll,y,1.2); if(on&&!doll.id)doll.open(`seq/flat${dt_}.bin`); doll.live(on); if(!near(G.doll,y,0))return false; let more=false; if(dd===null){ if(Math.abs(dv)>.02){ang+=dv;dv*=Math.exp(-dt*5);more=true} if(!dTouched&&!calm){ang+=dt*3;more=true} } doll.draw(((Math.round(ang)%48)+48)%48); return more };
const draw=show=>{ const max=+$('#max').value; $('#maxv').textContent=mln(max); const ok=FL.filter(f=>!f.sold&&(!room||f.t===room)&&f.price<=max);
  FL.forEach(f=>{const y=ok.includes(f); f.el.classList.toggle('off',!y); f.el.setAttribute('tabindex',y?0:-1)}); if(!ok.includes(cur)&&ok.length)cur=ok[0]; FL.forEach(f=>f.el.classList.toggle('on',ok.length>0&&f===cur));
  $('#count').textContent=ok.length?`Подходит квартир: ${ok.length}. Затемнённые проданы или не подходят.`:'Под такие условия квартир нет. Поднимите цену или выберите другое число комнат.';
  $('#flat').innerHTML=`<h3>Квартира ${cur.n}</h3><p class="meta">${rooms(cur.t)}, ${f1(cur.a)} м², ${cur.fl} этаж из 5</p><ul>${ROOMS[cur.t].map(r=>`<li><span>${r[0]}</span><span>${f1(r[1])} м²</span></li>`).join('')}</ul><p class="price">${mln(cur.price)}</p><a class="btn" href="#pay">Посчитать рассрочку</a>`; setDoll(cur.t); pay();
  tip.hidden=!ok.length; tip.innerHTML=`<b>Квартира ${cur.n}</b><span>${rooms(cur.t)}, ${f1(cur.a)} м², ${cur.fl} этаж</span><strong>${mln(cur.price)}</strong><a class="btn" href="#model">Покрутить в 3D</a>`; if(show){tip.classList.remove('pop');void tip.offsetWidth;tip.classList.add('pop')} };
const pay=()=>{const p=+$('#p').value,m=+$('#m').value,first=cur.price*p/100,rest=cur.price-first; $('#payfor').textContent=`Квартира ${cur.n}: ${rooms(cur.t)}, ${f1(cur.a)} м², ${cur.fl} этаж.`; $('#pv').textContent=p+' %'; $('#mv').textContent=m+' мес.'; $('#month').textContent=(rest/m).toFixed(1).replace('.',',')+nb+'млн сум'; $('#first').textContent=mln(first); $('#rest').textContent=mln(rest); $('#price').textContent=mln(cur.price)};
$('#rooms').addEventListener('click',e=>{const b=e.target.closest('button'); if(!b)return; room=+b.dataset.r; document.querySelectorAll('#rooms button').forEach(x=>x.setAttribute('aria-pressed',x===b)); draw()});
$('#max').addEventListener('input',()=>draw()); $('#p').addEventListener('input',pay); $('#m').addEventListener('input',pay); draw();
{const b=$('#facebox'); b.scrollLeft=(b.scrollWidth-b.clientWidth)*.55}
$('#form').addEventListener('submit',e=>{e.preventDefault(); const d=new FormData(e.target),n=d.get('name').trim(),t=d.get('phone').replace(/\D/g,''); $('#done').textContent=''; $('#err').textContent=!n?'Напишите имя.':t.length<9?'Проверьте телефон: нужно не меньше 9 цифр.':''; if($('#err').textContent)return;
  $('#done').textContent=`Так заявка выглядит в Telegram отдела продаж:\n${n}, +${t.length===9?'998'+t:t}\n${d.get('when')}\nКвартира ${cur.n}, ${rooms(cur.t)}, ${mln(cur.price)}\nЭто концепция, поэтому заявка не отправлена.`});
addEventListener('scroll',kick,{passive:true}); addEventListener('resize',measure); addEventListener('load',measure); new ResizeObserver(measure).observe(document.body); W.addEventListener('message',kick); measure();
