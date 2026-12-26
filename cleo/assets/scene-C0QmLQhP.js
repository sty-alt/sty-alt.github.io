import{a as e,c as t,i as n,n as r,o as i,r as a,s as o,t as s}from"./index-BD-tGM2I.js";var c=`#version 300 es
layout(location = 0) in vec3 aPos;
layout(location = 1) in vec3 aNormal;
layout(location = 2) in vec2 aUv;
layout(location = 3) in float aCurve;
uniform vec3 uView;   // width, height, camera distance
uniform float uShift; // horizontal pan
out vec3 vPos;
out vec3 vNormal;
out vec2 vUv;
out float vCurve;

void main() {
  vec3 p = vec3(aPos.x + uShift, aPos.yz);
  vPos = p;
  vNormal = aNormal;
  vUv = aUv;
  vCurve = aCurve;
  float w = (uView.z - p.z) / uView.z;
  vec2 centre = vec2(uView.x, -uView.y) * 0.5;
  gl_Position = vec4((p.xy - centre) * 2.0 / uView.xy, -p.z / uView.z * 0.9, w);
}
`,l=`#version 300 es
precision highp float;
in vec3 vPos;
in vec3 vNormal;
in vec2 vUv;
in float vCurve;
uniform sampler2D uTexture;
uniform vec3 uView;
uniform vec3 uKey;
uniform vec3 uKeyColor;
uniform vec3 uSun;
uniform vec3 uSunColor;
uniform vec3 uSky;
uniform vec3 uGround;
uniform vec3 uHaze;
uniform float uHazeAmount;
uniform float uThrough;
uniform float uThreads;
uniform int uPart; // 0 everything, 1 solid cloth, 2 only the soft edge
out vec4 fragColor;

void main() {
  vec4 tex = texture(uTexture, vUv);
  if (tex.a < 0.02) discard;
  if (uPart == 1 && tex.a < 0.98) discard;
  // Cloth seen edge-on reads a blurred copy of the picture: specks where there is no fabric.
  vec2 texels = fwidth(vUv) * vec2(textureSize(uTexture, 0));
  if (uPart == 2 && (tex.a >= 0.98 || max(texels.x, texels.y) > 7.0)) discard;
  vec3 base = tex.rgb / tex.a;

  vec3 n = normalize(vNormal);
  vec3 v = normalize(vec3(uView.x * 0.5, -uView.y * 0.5, uView.z) - vPos);
  if (dot(n, v) < 0.0) n = -n;

  // Threads fade out before they can turn into moire.
  vec2 thread = vUv * uThreads;
  float blur = max(fwidth(thread.x), fwidth(thread.y));
  float weave = (sin(thread.x * 6.2832) * sin(thread.y * 6.2832)) * smoothstep(0.6, 0.15, blur) * 0.022;

  float wrap = clamp((dot(n, uKey) + 0.3) / 1.3, 0.0, 1.0);
  wrap *= wrap;
  float valley = clamp(1.0 - vCurve * 1.5, 0.62, 1.1);
  float through = pow(max(dot(-n, uSun), 0.0), 2.2) * uThrough;

  vec3 ambient = mix(uGround, uSky, n.y * 0.5 + 0.5) * valley;
  vec3 light = ambient + uKeyColor * wrap * mix(valley, 1.0, 0.4) + uSunColor * through;
  vec3 color = base * (light + weave);

  float grazing = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  color += uSky * grazing * 0.16;
  color = mix(color, uHaze, uHazeAmount);

  // Whites roll off instead of clipping, so shallow folds stay readable.
  const float knee = 0.8;
  vec3 rolled = knee + (1.0 - knee) * (1.0 - exp((knee - color) / (1.0 - knee)));
  color = mix(color, rolled, step(knee, color));

  fragColor = vec4(color * tex.a, tex.a);
}
`,u=1150,d=.0135,f=5,p=class{options;pos;normal;curve;pins;count;prev;inverse;from;to;rest;stiff;origin=0;held=[];target=[0,0,0];constructor(e){this.options=e;let{cols:t,rows:n}=e;this.count=t*n,this.pos=new Float32Array(this.count*3),this.prev=new Float32Array(this.count*3),this.normal=new Float32Array(this.count*3),this.curve=new Float32Array(this.count),this.inverse=new Float32Array(this.count).fill(1),this.pins=e.pins.map(e=>({index:Math.round(e.u*(t-1)),spec:e})),this.pins.forEach(e=>this.inverse[e.index]=0);let r=m(e);this.from=Uint16Array.from(r,e=>e[0]),this.to=Uint16Array.from(r,e=>e[1]),this.rest=Float32Array.from(r,e=>e[2]),this.stiff=Float32Array.from(r,e=>e[3])}place(e,t,n){let{cols:r,rows:i,width:a,height:o,slack:s}=this.options,c=s*n;this.origin=e;let l=a/(r-1)*Math.sqrt(Math.max(0,1-c*c));for(let n=0;n<i;n+=1)for(let s=0;s<r;s+=1){let u=(n*r+s)*3,d=e+s/(r-1)*a*c,f=t-n/(i-1)*o,p=Math.sin(s/(r-1)*Math.PI*7+n*.05)*l*1.6;this.pos.set([d,f,p],u),this.prev.set([d,f,p],u)}}setPin(e,t,n,r){let i=this.pins[e];i&&(this.pos.set([t,n,r],i.index*3),this.prev.set([t,n,r],i.index*3))}step(e,t,n,r){this.updateNormals(),this.integrate(e,t,n,r),this.pull();for(let e=0;e<f;e+=1)this.solve()}integrate(e,t,n,r){let{pos:i,prev:a,normal:o,inverse:s,count:c,origin:l}=this,{cols:f,width:p,slack:m,hold:h=0}=this.options,g=p*m/(f-1),_=e*e;for(let p=0;p<c;p+=1){if(s[p]===0)continue;let c=p*3,m=i[c],v=i[c+1],y=(m-a[c])/e,b=(v-a[c+1])/e,x=(i[c+2]-a[c+2])/e,S=Math.sin(m*.0062-t*1.15+Math.sin(v*.006+t*.5)*1.3),C=Math.sin(m*.017+v*.011-t*2.9),w=n*(.42+.44*S+.2*C),T=m-r.x,E=v-r.y,D=r.power>.01?r.power*Math.exp(-3*(T*T+E*E)/28900):0,O=150*w+r.vx*D*.55-y,k=24*w+r.vy*D*.4-b,A=250*w-330*D-x,j=o[c],M=o[c+1],N=o[c+2],P=(O*j+k*M+A*N)*d*260,F=P*j-y*.55+(l+p%f*g-m)*h,I=P*M-b*.55-u,L=P*N-x*.55;a[c]=m,a[c+1]=v,a[c+2]=i[c+2],i[c]=m+y*e+F*_,i[c+1]=v+b*e+I*_,i[c+2]=i[c+2]+x*e+L*_}}solve(){let{pos:e,inverse:t,from:n,to:r,rest:i,stiff:a}=this;for(let o=0;o<n.length;o+=1){let s=n[o],c=r[o],l=t[s],u=t[c],d=l+u;if(d===0)continue;let f=s*3,p=c*3,m=e[p]-e[f],h=e[p+1]-e[f+1],g=e[p+2]-e[f+2],_=Math.sqrt(m*m+h*h+g*g)||1e-4,v=(_-i[o])/_*a[o]/d;e[f]=e[f]+m*v*l,e[f+1]=e[f+1]+h*v*l,e[f+2]=e[f+2]+g*v*l,e[p]=e[p]-m*v*u,e[p+1]=e[p+1]-h*v*u,e[p+2]=e[p+2]-g*v*u}}updateNormals(){let{cols:e,rows:t,width:n}=this.options,{pos:r,normal:i,curve:a}=this,o=n/(e-1);for(let n=0;n<t;n+=1)for(let s=0;s<e;s+=1){let c=n*e+s,l=c*3,u=(s>0?c-1:c)*3,d=(s<e-1?c+1:c)*3,f=(n>0?c-e:c)*3,p=(n<t-1?c+e:c)*3,m=r[p]-r[f],h=r[p+1]-r[f+1],g=r[p+2]-r[f+2],_=r[d]-r[u],v=r[d+1]-r[u+1],y=r[d+2]-r[u+2],b=h*y-g*v,x=g*_-m*y,S=m*v-h*_,C=1/(Math.sqrt(b*b+x*x+S*S)||1);i[l]=b*C,i[l+1]=x*C,i[l+2]=S*C;let w=(r[u]+r[d]+r[f]+r[p])/4-r[l],T=(r[u+1]+r[d+1]+r[f+1]+r[p+1])/4-r[l+1],E=(r[u+2]+r[d+2]+r[f+2]+r[p+2])/4-r[l+2];a[c]=s===0||n===0||s===e-1||n===t-1?0:(w*b+T*x+E*S)*C/o}}grab(e,t){let n=e*3,[r,i,a]=[this.pos[n],this.pos[n+1],this.pos[n+2]];this.target=[r,i,a],this.held=Array.from({length:this.count},(e,n)=>{let o=this.pos[n*3]-r,s=this.pos[n*3+1]-i,c=this.pos[n*3+2]-a;return{index:n,weight:this.inverse[n]===0?0:Math.exp(-3.2*(o*o+s*s)/(t*t)),dx:o*.72,dy:s*.86,dz:c}}).filter(e=>e.weight>.04)}drag(e,t,n){this.target=[e,t,n]}release(){this.held=[]}pull(){let[e,t,n]=this.target;for(let r of this.held){let i=r.index*3,a=r.weight*.34;this.pos[i]=this.pos[i]+(e+r.dx-this.pos[i])*a,this.pos[i+1]=this.pos[i+1]+(t+r.dy-this.pos[i+1])*a,this.pos[i+2]=this.pos[i+2]+(n+r.dz-this.pos[i+2])*a}}};function m({cols:e,rows:t,width:n,height:r}){let i=n/(e-1),a=r/(t-1),o=Math.hypot(i,a),s=[],c=(n,r,i,a,o,c)=>{let l=n+i,u=r+a;l<0||l>=e||u>=t||s.push([r*e+n,u*e+l,o,c])};for(let n=0;n<t;n+=1)for(let t=0;t<e;t+=1)c(t,n,1,0,i,.95),c(t,n,0,1,a,.98),c(t,n,1,1,o,.22),c(t,n,-1,1,o,.22),c(t,n,2,0,i*2,.05),c(t,n,0,2,a*2,.07);return s}var h=1/120,g=1.9,_={x:0,y:0,vx:0,vy:0,power:0},v=class{canvas;make;still;gl;program;rope;peg;setup;sheets=[];ropeMesh=null;pegMesh=null;size={w:0,h:0,distance:1};breeze=_;wind=.75;windTarget=.75;shift=0;selected=null;grabbed=null;raf=0;last=0;time=0;debt=0;born=0;slowFrames=0;dpr=Math.min(window.devicePixelRatio||1,1.75);constructor(e,t,s){this.canvas=e,this.make=t,this.still=s,this.gl=n(e),this.program=r(this.gl,c,l),this.rope=a(this.gl,o(),!0),this.peg=a(this.gl,i()),this.setup=t(1,1),this.resize()}resize(){let e=this.canvas.clientWidth,t=this.canvas.clientHeight;!e||!t||Math.abs(e-this.size.w)<2&&Math.abs(t-this.size.h)<2||(this.size={w:e,h:t,distance:Math.max(e,t)*1.35},this.applyDpr(),this.setup=this.make(e,t),this.buildSheets(),this.buildLine(),this.warmUp(),this.draw())}setWind(e){this.windTarget=Math.min(1.7,.55+e*.14)}setShift(e){this.shift=e,this.still&&this.draw()}select(e){let t=this.selected!==null&&e!==this.selected;this.selected=e;let n=this.sheets.find(t=>t.spec.id===e);n&&t&&this.puff(n),this.still&&(this.sheets.forEach(t=>t.lift=+(t.spec.id===e)),this.warmUp(),this.draw())}start(){this.raf||this.still||(this.last=performance.now(),this.raf=requestAnimationFrame(this.frame))}stop(){cancelAnimationFrame(this.raf),this.raf=0}dispose(){this.stop(),this.gl.getExtension(`WEBGL_lose_context`)?.loseContext()}stir(e,t,n,r){let i=Math.min(1,Math.hypot(n,r)/900);this.breeze={x:e-this.shift,y:-t,vx:n,vy:-r,power:Math.max(this.breeze.power,i)}}hit(e,t){return this.nearest(e,t)!==null}grab(e,t){let n=this.nearest(e,t);if(!n)return!1;let{sheet:r,index:i}=n,a=i*3,[o,s,c]=[r.cloth.pos[a],r.cloth.pos[a+1],r.cloth.pos[a+2]];return r.cloth.grab(i,Math.max(70,r.spec.width*.2)),this.grabbed={sheet:r,x:o,y:s,z:c,px:e,py:t},!0}drag(e,n){let r=this.grabbed;if(!r)return;let i=r.sheet.spec.height*.55,a=t(e-r.px,i),o=t(n-r.py,i),s=Math.min(90,Math.hypot(a,o)*.45);r.sheet.cloth.drag(r.x+a,r.y-o,r.z+s)}release(){this.grabbed?.sheet.cloth.release(),this.grabbed=null}puff(e){let{left:t,width:n,height:r}=e.spec,i=-(this.setup.rope.y+r*.6);this.breeze={x:t+n/2,y:i,vx:500,vy:60,power:1}}nearest(e,t){let{w:n,h:r,distance:i}=this.size,a=null;for(let o of this.sheets){let{pos:s,count:c,options:l}=o.cloth,u=l.width/(l.cols-1)*1.4;for(let l=0;l<c;l+=1){let c=i/(i-s[l*3+2]),d=n/2+(s[l*3]+this.shift-n/2)*c,f=r/2-(s[l*3+1]+r/2)*c,p=Math.hypot(d-e,f-t);p<u&&(!a||p<a.d)&&(a={sheet:o,index:l,d:p})}}return a}ropeY(e){let{y:t,sag:n,from:r,to:i}=this.setup.rope,a=(e-r)/(i-r);return-(t+n*4*a*(1-a))+Math.sin(this.time*1.1+a*5)*1.2}buildSheets(){let{gl:e}=this;this.sheets.forEach(t=>{e.deleteTexture(t.texture),e.deleteVertexArray(t.mesh.vao)}),this.sheets=this.setup.sheets.map(t=>{let n=new p(t);return{spec:t,cloth:n,mesh:s(e,{pos:n.pos,normal:n.normal,curve:n.curve,uv:function(e,t){return Float32Array.from(Array.from({length:e*t},(n,r)=>[r%e/(e-1),Math.floor(r/e)/(t-1)]).flat())}(t.cols,t.rows),index:function(e,t){let n=Array.from({length:(e-1)*(t-1)},(t,n)=>{let r=Math.floor(n/(e-1))*e+n%(e-1);return[r,r+e,r+1,r+1,r+e,r+e+1]});return Uint16Array.from(n.flat())}(t.cols,t.rows)}),texture:a(e,t.texture),lift:+(t.id===this.selected)}})}buildLine(){let e=e=>({pos:new Float32Array(e*3),normal:new Float32Array(e*3),curve:new Float32Array(e)}),t=(this.setup.rope.to-this.setup.rope.from)/26,n=Array.from({length:128},(e,n)=>[Math.floor(n/2)/63*t,n%2]).flat();this.ropeMesh=s(this.gl,{...e(128),uv:Float32Array.from(n),index:Uint16Array.from(Array.from({length:63},(e,t)=>[0,1,2,2,1,3].map(e=>e+t*2)).flat())});let r=this.sheets.reduce((e,t)=>e+t.spec.pins.filter(e=>e.peg).length,0),i=Array.from({length:r},()=>[0,0,1,0,0,1,1,1]).flat(),a=Array.from({length:r},(e,t)=>[0,2,1,1,2,3].map(e=>e+t*4)).flat();this.pegMesh=s(this.gl,{...e(r*4),uv:Float32Array.from(i),index:Uint16Array.from(a)})}spread(){return!this.setup.unfurl||this.still?1:.3+.7*(1-(1-Math.min(1,Math.max(0,(this.time-this.born)/g)))**4)}movePins(e,t){let{left:n,width:r,height:i,slack:a}=e.spec,o=n+r*a;e.cloth.pins.forEach((s,c)=>{let l=o-(o-(n+s.spec.u*r*a))*t,u=this.ropeY(l)-(s.spec.drop??0)*i-2-e.lift*6;e.cloth.setPin(c,l,u,e.lift*46)})}warmUp(){this.born=this.time;let e=this.spread();for(let t of this.sheets){let{left:n,width:r,slack:i}=t.spec,a=n+r*i*(1-e);t.cloth.place(a,this.ropeY(n),e);let o=this.still?420:150;for(let n=0;n<o;n+=1)this.movePins(t,e),t.cloth.step(h,this.time+n*h,.5,_);t.cloth.updateNormals()}}frame=e=>{let t=(e-this.last)/1e3;for(this.last=e,this.watchSpeed(t),this.debt=Math.min(this.debt+t,h*5);this.debt>=h;)this.debt-=h,this.advance();this.draw(),this.raf=requestAnimationFrame(this.frame)};advance(){this.time+=h,this.wind+=(this.windTarget-this.wind)*.004;let e=this.spread();for(let t of this.sheets){let n=+(t.spec.id===this.selected);t.lift+=(n-t.lift)*.06,this.movePins(t,e),t.cloth.step(h,this.time,this.wind,this.breeze)}this.breeze={...this.breeze,power:this.breeze.power*.985}}watchSpeed(e){this.slowFrames=e>.026&&e<.2?this.slowFrames+1:Math.max(0,this.slowFrames-.5),this.slowFrames<40||this.dpr<=1||(this.dpr=Math.max(1,this.dpr-.35),this.slowFrames=0,this.applyDpr())}applyDpr(){this.canvas.width=Math.round(this.size.w*this.dpr),this.canvas.height=Math.round(this.size.h*this.dpr)}draw(){let{gl:t,program:n,size:r}=this;t.viewport(0,0,this.canvas.width,this.canvas.height),t.clearColor(0,0,0,0),t.clear(t.COLOR_BUFFER_BIT|t.DEPTH_BUFFER_BIT),t.enable(t.BLEND),t.blendFunc(t.ONE,t.ONE_MINUS_SRC_ALPHA),t.useProgram(n.handle),t.uniform3f(n.uniform(`uView`),r.w,r.h,r.distance),t.uniform1f(n.uniform(`uShift`),this.shift),this.applyLook(this.lookNow()),t.disable(t.DEPTH_TEST),this.updateRope(),this.ropeMesh&&this.drawMesh(this.ropeMesh,this.rope,0,0,0),t.enable(t.DEPTH_TEST);let i=this.selected!==null;for(let n of[...this.sheets].sort((e,t)=>e.lift-t.lift))e(t,n.mesh,n.cloth),this.drawSheet(n,i?(1-n.lift)*.1:0);t.disable(t.DEPTH_TEST),this.updatePegs(),this.pegMesh&&this.drawMesh(this.pegMesh,this.peg,0,0,0)}drawSheet(e,t){let{gl:n,program:r}=this,i=r.uniform(`uPart`),{through:a,threads:o}=e.spec;n.uniform1i(i,1),this.drawMesh(e.mesh,e.texture,a,o,t),n.depthMask(!1),n.uniform1i(i,2),this.drawMesh(e.mesh,e.texture,a,o,t),n.depthMask(!0),n.uniform1i(i,0)}lookNow(){let{look:e,before:t}=this.setup;if(!t||this.still||this.time>=t.seconds)return e;let n=this.time/t.seconds,r=n*n*(3-2*n),i=(e,t)=>[e[0]+(t[0]-e[0])*r,e[1]+(t[1]-e[1])*r,e[2]+(t[2]-e[2])*r],a=t.look;return{key:i(a.key,e.key),keyColor:i(a.keyColor,e.keyColor),sun:i(a.sun,e.sun),sunColor:i(a.sunColor,e.sunColor),sky:i(a.sky,e.sky),ground:i(a.ground,e.ground),haze:i(a.haze,e.haze)}}applyLook(e){let{gl:t,program:n}=this,r=(e,r)=>t.uniform3f(n.uniform(e),...r);r(`uKey`,y(e.key)),r(`uKeyColor`,e.keyColor),r(`uSun`,y(e.sun)),r(`uSunColor`,e.sunColor),r(`uSky`,e.sky),r(`uGround`,e.ground),r(`uHaze`,e.haze)}drawMesh(e,t,n,r,i){let{gl:a,program:o}=this;a.bindTexture(a.TEXTURE_2D,t),a.uniform1f(o.uniform(`uThrough`),n),a.uniform1f(o.uniform(`uThreads`),r),a.uniform1f(o.uniform(`uHazeAmount`),i),a.bindVertexArray(e.vao),a.drawElements(a.TRIANGLES,e.count,a.UNSIGNED_SHORT,0),a.bindVertexArray(null)}updateRope(){if(!this.ropeMesh)return;let{from:t,to:n}=this.setup.rope,r=this.setup.pegSize*.065,i=Array.from({length:128},(e,i)=>{let a=t+(n-t)*Math.floor(i/2)/63,o=i%2==0?1:-1;return{pos:[a,this.ropeY(a)+o*r,0],normal:[0,o*.75,.66]}});e(this.gl,this.ropeMesh,{pos:Float32Array.from(i.flatMap(e=>e.pos)),normal:Float32Array.from(i.flatMap(e=>e.normal)),curve:new Float32Array(128)})}updatePegs(){if(!this.pegMesh)return;let t=this.setup.pegSize,n=t*.32,r=this.sheets.flatMap(e=>e.cloth.pins.filter(e=>e.spec.peg).map(r=>{let i=r.index*3,{pos:a}=e.cloth,o=Math.sin(r.index*12.9)*.1;return function(e,t,n,r,i,a){let[o,s]=[Math.cos(a),Math.sin(a)];return[[-r/2,i/2],[r/2,i/2],[-r/2,-i/2],[r/2,-i/2]].flatMap(([r,i])=>[e+r*o-i*s,t+r*s+i*o,n])}(a[i],a[i+1]+t*.16,a[i+2]+2,n,t,o)})),i=r.length*4;e(this.gl,this.pegMesh,{pos:Float32Array.from(r.flat()),normal:Float32Array.from(Array.from({length:i},()=>[-.15,.2,.97]).flat()),curve:new Float32Array(i)})}};function y([e,t,n]){let r=Math.hypot(e,t,n)||1;return[e/r,t/r,n/r]}export{v as ClothScene};