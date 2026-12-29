/* Cordas 3D — aplicativo completado a partir do modelo HTML de W
   (Cordas_3D_0_og6q.html), mantendo exatamente o visual dela: violino,
   viola e violoncelo 3D com arco animado, arcadas (js/music.js), capa,
   cartão da partitura com claves Sol/Dó/Fá, legenda das cordas e
   enquadramentos. Biblioteca de 480 hinos, um verso com coro, som real,
   gravação e PDF reaproveitam a base provada do Sax 3D CCB. */
'use strict';
const W=720,H=1280;let ACC='#a6f01e',ACCV=[.65,.94,.12],RGB='166,240,30';
const gl3=document.createElement('canvas');gl3.width=W;gl3.height=H;
const gl=gl3.getContext('webgl2',{antialias:false,preserveDrawingBuffer:true,alpha:true,premultipliedAlpha:true});
const out=document.getElementById('c'),x2=out.getContext('2d');
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],nrm=a=>mul(a,1/(Math.hypot(...a)||1));
const lerp=(a,b,u)=>a+(b-a)*u,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function mmul(a,b){const r=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)r[j*4+i]+=a[k*4+i]*b[j*4+k];return r}
function look(e,t,up){const z=nrm(sub(e,t)),x=nrm(cross(up,z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1])}
function persp(f,a,n,fa){const t=1/Math.tan(f/2);return new Float32Array([t/a,0,0,0,0,t,0,0,0,0,(fa+n)/(n-fa),-1,0,0,2*fa*n/(n-fa),0])}
function ortho(s,n,f){return new Float32Array([1/s,0,0,0,0,1/s,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1])}
// ---------- geometry
const meshes=[];
function builder(){const P=[],N=[],U=[];return{P,N,U,tri(a,b,c,na,nb,nc,ua=[0,0],ub=[0,0],uc=[0,0]){P.push(...a,...b,...c);N.push(...na,...nb,...nc);U.push(...ua,...ub,...uc)}}}
function M(B,mat,col,extra={}){const vao=gl.createVertexArray();gl.bindVertexArray(vao);[[B.P,3],[B.N,3],[B.U,2]].forEach(([d,n],i)=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,0,0)});
 const m=Object.assign({vao,n:B.P.length/3,mat,col},extra);meshes.push(m);return m}
// swept tube; R is number or array per point
function tube(B,pts,R,seg=20,caps=true){let a=null,len=0;const rings=pts.map((p,i)=>{const d=nrm(sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]));
  if(!a)a=nrm(cross(d,Math.abs(d[2])>.9?[1,0,0]:[0,0,1]));else a=nrm(sub(a,mul(d,dot(a,d))));const b=cross(d,a);if(i)len+=Math.hypot(...sub(p,pts[i-1]));
  const r=Array.isArray(R)?R[i]:R,r0=Array.isArray(R)?R[Math.max(i-1,0)]:R,r1=Array.isArray(R)?R[Math.min(i+1,R.length-1)]:R,ds=Math.hypot(...sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]))||1,slope=(r1-r0)/ds;
  const ring=[];for(let j=0;j<=seg;j++){const t=j/seg*Math.PI*2,n=add(mul(a,Math.cos(t)),mul(b,Math.sin(t)));ring.push([add(p,mul(n,r)),nrm(sub(n,mul(d,slope))),[len,j/seg]])}return{ring,d,p}});
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<seg;j++){const a=rings[i].ring[j],b=rings[i+1].ring[j],c=rings[i+1].ring[j+1],d=rings[i].ring[j+1];B.tri(a[0],b[0],c[0],a[1],b[1],c[1],a[2],b[2],c[2]);B.tri(a[0],c[0],d[0],a[1],c[1],d[1],a[2],c[2],d[2])}
 if(caps)for(const[k,s]of[[0,-1],[rings.length-1,1]]){const{ring,d,p}=rings[k],n=mul(d,s);for(let j=0;j<seg;j++)B.tri(p,ring[j][0],ring[j+1][0],n,n,n)}}
const bez=(p0,p1,p2,p3,n)=>Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return[0,1,2].map(k=>u*u*u*p0[k]+3*u*u*t*p1[k]+3*u*t*t*p2[k]+t*t*t*p3[k])});
const lathe=(B,o,ax,prof,seg=32)=>tube(B,prof.map(p=>add(o,mul(ax,p[0]))),prof.map(p=>p[1]),seg,false);
const sphere=(B,c,r)=>lathe(B,c,[0,1,0],Array.from({length:11},(_,i)=>{const a=-Math.PI/2+i/10*Math.PI;return[Math.sin(a)*r,Math.max(.001,Math.cos(a)*r)]}),14);
const ringAt=(B,c,axis,R,r,seg=48)=>{const a=nrm(cross(axis,Math.abs(axis[2])>.9?[1,0,0]:[0,0,1])),b=nrm(cross(axis,a));tube(B,Array.from({length:seg+1},(_,i)=>{const t=i/seg*Math.PI*2;return add(c,add(mul(a,Math.cos(t)*R),mul(b,Math.sin(t)*R)))}),r,10,false)};
const GOLD=[.72,.49,.19],SILVER=[.82,.83,.86],DARK=[.015,.012,.012],TAN=[.55,.36,.18];
const INS=CordasMusic.INS;
const SCOL=[[1,.55,.1],[.1,.75,.45],[.15,.55,1],[.95,.25,.45]];
let SAX='violino',ZS=2,LITE=false;const NUT=15.2,BR=4.7;
const OUT=[[0,.05],[.15,1.3],[.6,2.4],[1.4,3.05],[2.4,3.25],[3.3,3.05],[3.9,2.75],[4.15,3.05],[4.35,2.25],[5,1.8],[5.8,1.75],[6.4,1.95],[6.9,2.75],[7.15,2.3],[8,2.45],[9,2.6],[10,2.25],[10.7,1.4],[11,.6]];
const hw=y=>{let i=1;while(i<OUT.length-1&&OUT[i][0]<y)i++;const[a,u]=OUT[i-1],[b,v]=OUT[i],h=b-a,t=clamp((y-a)/h,0,1),sharp=q=>q==4.15||q==6.9;
 const slope=(k,side)=>{const q=OUT[k][0],l=OUT[k-1],r=OUT[k+1];if(!l||!r||sharp(q))return(v-u)/h;return(r[1]-l[1])/(r[0]-l[0])};const m0=slope(i-1),m1=slope(i),t2=t*t,t3=t2*t;
 return Math.max(.05,(2*t3-3*t2+1)*u+(t3-2*t2+t)*h*m0+(-2*t3+3*t2)*v+(t3-t2)*h*m1)*INS[SAX].w};
const topZ=(x,y)=>INS[SAX].d+.5*(1-Math.min(1,(x/(hw(y)||1))**2));
// string i, at height y
const sx=(i,y)=>(i-1.5)*lerp(.52,.24,clamp((y-BR)/(NUT-BR),0,1));
const sz=(i,y)=>lerp(ZS+(i==1||i==2?.18:0),INS[SAX].d+.95,clamp((y-BR)/(NUT-BR),0,1));
const spt=(i,semi)=>{const y=BR+(NUT-BR)*Math.pow(2,-semi/12);return[sx(i,y),y,sz(i,y)]};
function quad(B,a,b,c,d){const n=nrm(cross(sub(b,a),sub(d,a)));const m=nrm(cross(sub(c,b),sub(d,b)));const f=Math.hypot(...cross(sub(b,a),sub(d,a)))>1e-6?n:m;B.tri(a,b,c,f,f,f);B.tri(a,c,d,f,f,f)}
function slab(B,y0,y1,w0,w1,z0,z1,t){const a=[-w0,y0,z0],b=[w0,y0,z0],c=[w1,y1,z1],d=[-w1,y1,z1],k=p=>[p[0],p[1],p[2]-t];quad(B,a,b,c,d);quad(B,k(a),a,d,k(d));quad(B,b,k(b),k(c),c);quad(B,k(a),k(b),b,a);quad(B,d,c,k(c),k(d))}
function buildSax(type){SAX=type;const I=INS[type],D=I.d;ZS=D+1.55;for(const m of meshes)gl.deleteVertexArray(m.vao);meshes.length=0;
 let B=builder();const R=150,C=44;
 const arch=(x,y)=>{const u=Math.min(1,Math.abs(x)/(hw(y)||1)),e=Math.min(1,Math.min(y,11-y)/1.3);const t=clamp((1-u)/.75,0,1);return (.62*t*t*(3-2*t)-.07*Math.exp(-(((u-.86)/.09)**2)))*Math.sqrt(Math.max(0,e))};
 const uv=(x,y)=>[x/8+.5,1-y/11];
 paintTop(I);
 for(const k of[1,-1]){const P=(x,y)=>[x,y,k*(D+arch(x,y))],N=(x,y)=>{const e=.03,dx=(arch(x+e,y)-arch(x-e,y))/(2*e),dy=(arch(x,y+e)-arch(x,y-e))/(2*e);return nrm([-dx,-dy,k])};
  B=builder();for(let r=0;r<R;r++)for(let c=0;c<C;c++){const q=[[r,c],[r,c+1],[r+1,c+1],[r+1,c]].map(([i,j])=>{const y=i/R*11;return[(j/C*2-1)*hw(y),y]});
   const v=q.map(p=>P(...p)),n=q.map(p=>N(...p)),t=q.map(p=>uv(...p));B.tri(v[0],v[1],v[2],n[0],n[1],n[2],t[0],t[1],t[2]);B.tri(v[0],v[2],v[3],n[0],n[2],n[3],t[0],t[2],t[3])}
  M(B,k>0?8:7,I.col)}
 B=builder();for(const d of[-1,1])for(let r=0;r<R;r++){const a=r/R*11,b=(r+1)/R*11,x=y=>d*Math.max(0,hw(y)-.14);quad(B,[x(a),a,-D],[x(a),a,D],[x(b),b,D],[x(b),b,-D])}M(B,7,mul(I.col,.8));
 B=builder();for(const d of[-1,1])for(const z of[D,-D])tube(B,Array.from({length:R+1},(_,r)=>[d*hw(r/R*11),r/R*11,z]),.085,12);M(B,7,mul(I.col,.3));
 // neck, pegbox, scroll
 B=builder();tube(B,[[0,10.6,D-.3],[0,12,D+.1],[0,15.3,D+.2]],[.55,.48,.42],20);slab(B,15.2,16.9,.48,.4,D+.55,D+.3,.75);
 tube(B,Array.from({length:60},(_,i)=>{const t=i/59,a=-1.4+t*9,r=.75*(1-t*.8);return[0,17.45+Math.sin(a)*r,D-.1-Math.cos(a)*r]}),Array.from({length:60},(_,i)=>.34-.2*i/59),16);M(B,7,mul(I.col,.8));
 // fingerboard, tailpiece, nut, pegs
 B=builder();slab(B,6.2,NUT,.95,.48,D+1.15,D+.82,.22);slab(B,1,3.5,.4,.95,D+.75,D+1.2,.2);slab(B,NUT,NUT+.18,.48,.48,D+.98,D+.98,.3);
 for(const[y,x]of[[15.6,-1],[16,1],[16.4,-1],[16.8,1]]){tube(B,[[0,y,D],[x*1.15,y,D]],.13,10);lathe(B,[x*1.1,y,D],[x,0,0],[[0,.15],[.15,.34],[.45,.3],[.55,.001]],16)}M(B,4,[.02,.014,.012]);
 // bridge, soundpost end, chinrest or endpin
 B=builder();for(let j=0;j<28;j++){const x=-1.15+2.3*j/28,x1=x+2.3/28,xm=(x+x1)/2,top_=ZS+.2-.22*(xm/1.15)**2,bot=D+.45+(Math.abs(xm)<.55?.3:0);
  const v=(a,z,y)=>[a,y,z];for(const y of[BR-.09,BR+.09])quad(B,v(x,bot,y),v(x1,bot,y),v(x1,top_,y),v(x,top_,y));quad(B,v(x,top_,BR-.09),v(x1,top_,BR-.09),v(x1,top_,BR+.09),v(x,top_,BR+.09))}M(B,5,[.72,.52,.28]);
 B=builder();for(let i=0;i<4;i++){const x=sx(i,3.2);sphere(B,[x,3.2,D+1.34],.15);tube(B,[[x,3.2,D+1.3],[x,2.75,D+1.3]],.06,10)}M(B,0,[.95,.68,.28]);
 B=builder();for(let i=0;i<4;i++){tube(B,[spt(i,0),[sx(i,8),8,sz(i,8)],[sx(i,BR),BR,sz(i,BR)],[sx(i,3.3),3.3,D+1.25]],.052-i*.009+(type=='violoncelo'?.012:0),8);sphere(B,[sx(i,3.2),3.2,D+1.25],.09)}M(B,1,SILVER);
 B=builder();if(type=='violoncelo'){tube(B,[[0,0,0],[0,-1,0]],.09,10);M(B,1,SILVER)}else{tube(B,[[-2.1,1,D+.9],[-1.4,.4,D+.95],[-.55,.3,D+.8]],[.35,.55,.3],16);M(B,4,DARK)}
 // bow (moves and tilts while playing): frog on the high-string side
 // (+x, right in the frame), tip toward the low strings (-x) — mirrored
 // after W's phone test ("ele sobe do lado da corda mais aguda")
 B=builder();tube(B,Array.from({length:25},(_,i)=>{const t=i/24;return[5.5-11*t,5.5,.75-.3*Math.sin(Math.PI*t)]}),.1,10);M(B,7,[.22,.06,.02],{bow:1});
 B=builder();slab(B,5.43,5.57,5.3,5.3,.07,.07,.05);M(B,2,[.88,.84,.72],{bow:1});
 B=builder();tube(B,[[5.1,5.5,.02],[5.1,5.5,.75]],.27,10);tube(B,[[-5.5,5.5,.02],[-5.5,5.5,.75]],.15,10);M(B,4,DARK,{bow:1});
}
// ---------- textures
function makeTex(w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);return t}
let seed=5;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
// red: fine scratches, green: ornamental engraving for the bell
const wearTex=makeTex(1024,1024,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);for(let i=0;i<1500;i++){const x=rnd()*w,y=rnd()*h,a=rnd()<.7?rnd()*.5-.25:rnd()*6.3,l=4+rnd()*rnd()*60;g.strokeStyle=`rgba(255,0,0,${.15+rnd()*.6})`;g.lineWidth=.5+rnd()*.8;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}});
const engTex=makeTex(1024,1024,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineCap='round';
 const curl=(x,y,r,dir,a0)=>{g.beginPath();for(let i=0;i<=50;i++){const t=i/50,a=a0+dir*t*5.6,rr=r*(1-t*.78);const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;i?g.lineTo(px,py):g.moveTo(px,py)}g.stroke()};
 const leaf=(x,y,a,l)=>{g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(l*.5,-l*.3,l,0);g.quadraticCurveTo(l*.5,l*.3,0,0);g.moveTo(0,0);g.lineTo(l*.85,0);g.stroke();g.restore()};
 g.translate(512,512);g.lineWidth=5;for(const s of[1,-1]){g.save();g.scale(1,s);curl(0,120,110,1,-1.57);curl(-150,60,70,-1,0);curl(140,70,80,1,3.14);curl(60,230,60,-1,-1);curl(-90,240,50,1,0);for(let k=0;k<9;k++){const a=k/9*3.14;leaf(Math.cos(a)*190,Math.sin(a)*190+10,a,75)}g.restore()}
 g.lineWidth=4;g.beginPath();g.arc(0,0,48,0,7);g.stroke();for(let k=0;k<8;k++)leaf(0,0,k*.785,42)});
function paintTop(I){const c=document.createElement('canvas');c.width=1024;c.height=1408;const g=c.getContext('2d');g.translate(512,1408);g.scale(128,-128);
 const path=d=>{g.beginPath();for(const s of[1,-1])for(let i=0;i<=200;i++){const y=(s>0?i:200-i)/200*11,x=s*Math.max(0,hw(y)-d);i||s<0?g.lineTo(x,y):g.moveTo(x,y)}g.closePath()};
 const rg=g.createRadialGradient(0,4.7,.3,0,4.9,6);const k=I===INS.violino?['#e09a3c','#b4571c','#5a1c08']:I===INS.viola?['#cf8a35','#99481a','#471808']:['#c97a2e','#8c3612','#3a0f05'];rg.addColorStop(0,k[0]);rg.addColorStop(.45,k[1]);rg.addColorStop(1,k[2]);g.fillStyle=rg;g.fillRect(-4,0,8,11);
 for(let x=-4;x<4;x+=.045+rnd()*.075){g.strokeStyle=`rgba(60,20,4,${.14+rnd()*.3})`;g.lineWidth=.008+rnd()*.025;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x*1.03,3.5,x*.97,7,x,11);g.stroke()}
 for(let i=0;i<2600;i++){g.fillStyle=`rgba(255,214,140,${rnd()*.12})`;g.fillRect(rnd()*8-4,rnd()*11,.1+rnd()*.2,.012)}
 g.lineJoin='round';path(0);g.strokeStyle='rgba(45,12,2,.55)';g.lineWidth=.42;g.stroke();
 for(const[d,w,col]of[[.2,.035,'#160702'],[.25,.018,'#e2b06a'],[.3,.035,'#160702']]){path(d);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 for(const s of[1,-1]){const f=()=>{g.beginPath();g.moveTo(s*.98,5.95);g.bezierCurveTo(s*1.75,6.15,s*.95,4.1,s*1.68,3.75)};g.lineCap='round';f();g.strokeStyle='rgba(255,196,110,.5)';g.lineWidth=.2;g.stroke();f();g.strokeStyle='#100401';g.lineWidth=.13;g.stroke();
  g.fillStyle='#100401';for(const[x,y,r]of[[.98,5.93,.14],[1.66,3.77,.19]]){g.beginPath();g.arc(s*x,y,r,0,7);g.fill()}g.fillRect(s*1.33-.2,4.84,.4,.06)}
 gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,engTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D)}
// ---------- shaders
const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 u;uniform mat4 VP,SV;uniform vec3 move;uniform float mirror,tilt,tx;out vec3 P,N,R;out vec2 U;out vec4 S;
void main(){vec3 w=p+move;w.z+=(w.x-tx)*tilt;P=w;N=n;U=u;S=SV*vec4(w,1);vec3 q=w;if(mirror>.5)q.y=-.6-q.y;R=q;gl_Position=VP*vec4(q,1);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 P,N,R;in vec2 U;in vec4 S;uniform vec3 eye,col,acc;uniform int mat,engrave;uniform float glow,mirror,blen,gamt;uniform vec3 gpos,tint;uniform sampler2DShadow sm;uniform sampler2D wear,eng;out vec4 o;
float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float nz(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float box(vec3 r,vec3 d,vec2 s,float soft){d=normalize(d);vec3 a=normalize(cross(vec3(0,1,0),d)),b=cross(d,a);float z=dot(r,d);if(z<=0.)return 0.;vec2 q=abs(vec2(dot(r,a),dot(r,b))/z)-s;return 1.-smoothstep(-soft,soft,max(q.x,q.y));}
vec3 env(vec3 r,float rough){float k=.04+rough*.9;vec3 c=mix(vec3(.028,.022,.022),vec3(.20,.22,.27),smoothstep(-.5,.8,r.y));
 c+=vec3(3.4,3.1,2.7)*box(r,vec3(-.6,.35,.7),vec2(.16,.8),k);c+=vec3(1.3,1.7,2.4)*box(r,vec3(.9,.15,.25),vec2(.07,1.1),k);
 c+=vec3(2.6,2.4,2.2)*box(r,vec3(.1,1.,.3),vec2(.55,.35),k);c+=vec3(1.7,1.1,.6)*box(r,vec3(-1.,-.05,-.3),vec2(.25,.5),k);c+=vec3(.7,.75,.85)*box(r,vec3(.35,.05,1.),vec2(.05,.9),k);
 c+=vec3(.35,.22,.12)*smoothstep(.1,-.7,r.y);return c;}
const vec2 PD[12]=vec2[](vec2(-.94,-.4),vec2(.95,-.77),vec2(-.09,-.93),vec2(.34,.29),vec2(-.92,.46),vec2(-.38,.28),vec2(.97,.76),vec2(.54,-.47),vec2(-.26,-.42),vec2(.79,.19),vec2(-.24,.99),vec2(.2,.79));
void main(){vec3 n=normalize(N),v=normalize(eye-R);vec3 nn=n;if(mirror>.5)nn.y=-nn.y;if(dot(nn,v)<0.){n=-n;nn=-nn;}
 vec3 base=col;float rough=.12,metal=1.,ao=1.,cut=0.;
 if(mat==0||mat==1||mat==6){float sc=texture(wear,vec2(P.y*.23+P.z*.07,(P.x+P.z)*.31)).r;float pat=nz(P*1.7)*.6+nz(P*5.)*.4;
  rough=(mat==1?.16:.10)+sc*.35+smoothstep(.5,.85,pat)*.10;base*=(.86+.2*pat)*(1.+sc*.35);
  vec3 j=vec3(nz(P*9.),nz(P*9.+7.),nz(P*9.+13.))-.5;n=normalize(n+j*.018+sc*vec3(.04,.02,0.));
  if(mat==6){rough=.34;ao*=.35+.5*nz(P*.8);}
  if(engrave==1){vec2 q=vec2((fract(U.y+.5)-.5)*9.5,U.x-blen*.55);
   // position on the front of the bell
   float a=atan(P.z-.2,-(P.x-4.6));q=vec2((a-1.25)*1.55,P.y-5.6)/3.3+.5;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float e=texture(eng,q).g,ex=texture(eng,q+vec2(.003,0)).g,ey=texture(eng,q+vec2(0,.003)).g;cut=e;n=normalize(n+vec3(e-ex,e-ey,0.)*1.4);rough=mix(rough,.38,e);base*=mix(1.,.62,e);}}}
 if(mat==7){metal=0.;rough=.09;float fl=sin(P.y*11.+nz(P*2.)*5.+abs(P.x)*2.);float gr=nz(vec3(P.x*16.,P.y*.7,P.z*3.));base*=.9+.22*fl*nz(P*1.3)+.25*(gr-.5);base*=1.+.5*(1.-smoothstep(.3,3.,abs(P.x)));base*=1.+.35*sin(P.y*8.+nz(P*1.5)*6.+P.x*1.5)*nz(P*.9);}
 if(mat==8){metal=0.;rough=.08;base=pow(texture(eng,U).rgb,vec3(2.2));}
 if(mat==2){metal=0.;rough=.08;float f=pow(1.-abs(dot(n,v)),2.);base=col*(.86+.2*nz(P*7.))+.09*vec3(sin(P.x*9.+P.y*4.),sin(P.y*8.+2.),sin(P.x*7.+4.))+f*vec3(.1,.0,.12);}
 if(mat==4){metal=0.;rough=.09;}
 if(mat==5){metal=0.;rough=.55;float g=nz(vec3(P.x*3.,P.y*40.,P.z*40.));base*=.75+.45*g;}
 // soft occlusion where keys sit close to the tube
 if(mat==0&&engrave==0)ao*=.72+.28*smoothstep(.2,.75,nz(P*2.3)+.25*n.y+.2);
 vec3 sc=S.xyz/S.w*.5+.5;float sh=0.,rot=h(vec3(gl_FragCoord.xy,1.))*6.283;mat2 M2=mat2(cos(rot),sin(rot),-sin(rot),cos(rot));
 for(int i=0;i<12;i++)sh+=texture(sm,vec3(sc.xy+M2*PD[i]*.0022,sc.z-.0016));sh/=12.;
 float nv=max(dot(n,v),.001);vec3 F0=metal>0.?base:vec3(.045),F=F0+(1.-F0)*pow(1.-nv,5.);
 vec3 c=vec3(0);vec3 LD[2]=vec3[](normalize(vec3(-.5,.6,.65)),normalize(vec3(.8,.3,-.4)));vec3 LC[2]=vec3[](vec3(2.3,2.05,1.75),vec3(.7,1.0,1.6));
 for(int i=0;i<2;i++){float nl=max(dot(n,LD[i]),0.);vec3 hv=normalize(LD[i]+v);float a=max(rough*rough,.02),d=max(dot(n,hv),0.),den=d*d*(a*a-1.)+1.,D=min(a*a/(3.1416*den*den),14.);float s_=i==0?mix(.25,1.,sh):1.;
  c+=(base*(1.-metal)*.85+F*D*(metal>0.?.22:.3))*LC[i]*nl*s_*ao;}
 c+=base*(1.-metal)*mix(vec3(.12,.09,.08),vec3(.36,.40,.50),n.y*.5+.5)*ao;
 vec3 rf=reflect(-v,n);c+=F*env(rf,rough)*(metal>0.?1.:.8)*ao*mix(.62,1.,sh);
 if(mat==7||mat==8){float fr=.035+.965*pow(1.-nv,5.);c+=env(rf,.03)*fr*.45*mix(.55,1.,sh);vec3 hh=normalize(normalize(vec3(.25,.45,.85))+v);c+=vec3(1.,.86,.65)*(pow(max(dot(n,hh),0.),90.)*.3+pow(max(dot(n,hh),0.),12.)*.03);}
 vec3 tl=gpos-P;float dl=length(tl);c+=acc*gamt*(base*1.6+.15)*max(dot(n,tl/dl),.0)/(1.+dl*dl*.8);
 if(mat==2)c*=.55;
 c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(1./2.2));
 if(glow>0.&&mat!=5){vec3 flatc=tint*(.72+.28*max(dot(n,normalize(vec3(-.4,.5,.8))),0.));c=mix(c,flatc,glow);}
 float al=1.;if(mirror>.5)al=.30*clamp(1.-(P.y+.3)/5.5,0.,1.);o=vec4(c*al,al);}`;
const PVS=`#version 300 es
out vec2 uv;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const PFS=`#version 300 es
precision highp float;in vec2 uv;uniform sampler2D ct,dt;uniform float fd;out vec4 o;
float lin(float d){return 400./(202.-(d*2.-1.)*198.);}
float coc(vec2 p){float d=texture(dt,p).r;if(d>.99999)return smoothstep(.2,0.,p.y)*5.+1.;return clamp((abs(lin(d)-fd)-4.)*.35,0.,2.5);}
void main(){float r=coc(uv);vec4 s=texture(ct,uv);float w=1.;for(int i=1;i<24;i++){float a=float(i)*2.39996,k=sqrt(float(i)/24.);vec2 q=uv+vec2(cos(a),sin(a))*k*r/vec2(720,1280);s+=texture(ct,q);w+=1.;}o=s/w;}`;
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));gl.attachShader(p,o)}gl.linkProgram(p);return p}
const main=prog(VS,FS),depth=prog(VS,`#version 300 es
precision highp float;void main(){}`),post=prog(PVS,PFS);
const SM=2048,smT=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,smT);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SM,SM);
for(const[k,v]of[['MIN_FILTER',gl.LINEAR],['MAG_FILTER',gl.LINEAR],['COMPARE_MODE',gl.COMPARE_REF_TO_TEXTURE],['WRAP_S',gl.CLAMP_TO_EDGE],['WRAP_T',gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],v);
const fb=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,smT,0);
const msF=gl.createFramebuffer(),rsF=gl.createFramebuffer();
function rb(fmt,att){const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,4,fmt,W,H);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,att,gl.RENDERBUFFER,r)}
gl.bindFramebuffer(gl.FRAMEBUFFER,msF);rb(gl.RGBA8,gl.COLOR_ATTACHMENT0);rb(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT);
function rt(int,att,f){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,int,W,H);for(const[k,v]of[['MIN_FILTER',f],['MAG_FILTER',f],['WRAP_S',gl.CLAMP_TO_EDGE],['WRAP_T',gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,gl['TEXTURE_'+k],v);gl.framebufferTexture2D(gl.FRAMEBUFFER,att,gl.TEXTURE_2D,t,0);return t}
gl.bindFramebuffer(gl.FRAMEBUFFER,rsF);const colT=rt(gl.RGBA8,gl.COLOR_ATTACHMENT0,gl.LINEAR),depT=rt(gl.DEPTH_COMPONENT24,gl.DEPTH_ATTACHMENT,gl.NEAREST);
const U=(p,n)=>gl.getUniformLocation(p,n);
let VP,EYE,FDIST,VIEW='full',viewMix=0; // viewMix: 0 distant (bow), 1 zoom (fingering)
const css=c=>`rgb(${c.map(v=>Math.round(v*255))})`;
function camera(u,T){// u: 0 cover pose, 1 playing pose
 // Playing pose is half-diagonal (camera roll): scroll leaning up-right,
 // body down-left, so the nut / start of the fingerboard (open strings)
 // stays visible below the score panel and the bow's high-string side
 // sits lower in the frame, as W asked after her phone test.
 // Two user framings, blended smoothly by viewMix: distant shows the whole
 // instrument and bow; zoom moves in close on the fingerboard so the note
 // being fingered stands out (the bow may leave the frame, as W allowed).
 const sway=Math.sin(T*.35)*3,az=lerp(-105+T*9,5+sway*.6,u)*Math.PI/180,m=viewMix,
  poseTgt=[lerp(-.35,0,m),lerp(10.3,12.9,m),.8],
  tgt=[lerp(0,poseTgt[0],u),lerp(9,poseTgt[1],u),.8],
  d=lerp(40,lerp(68,34,m),u),az2=az+.06*u,el2=lerp(3,lerp(-3,-5,m),u)*Math.PI/180,
  roll=lerp(0,lerp(27,24,m),u)*Math.PI/180;
 EYE=add(tgt,mul([Math.sin(az2)*Math.cos(el2),Math.sin(el2),Math.cos(az2)*Math.cos(el2)],d));FDIST=d-1.5;
 VP=mmul(persp(30*Math.PI/180,W/H,2,200),look(EYE,tgt,[-Math.sin(roll),Math.cos(roll),0]))}
function project(p){const v=[0,1,2,3].map(i=>VP[i]*p[0]+VP[4+i]*p[1]+VP[8+i]*p[2]+VP[12+i]);return[(v[0]/v[3]*.5+.5)*W,(.5-v[1]/v[3]*.5)*H]}
function render3d(u,T,press,gp,gamt){camera(u,T);
 const c=[0,9,0],SV=mmul(ortho(13,1,70),look(add(c,mul(nrm([-.5,.6,.65]),35)),c,[0,1,0]));
 gl.enable(gl.DEPTH_TEST);
 const draw=(p,mirror)=>{for(const m of meshes){gl.uniform3fv(U(p,'move'),m.bow?press.mv:[0,0,0]);gl.uniform1f(U(p,'tilt'),m.bow?press.tilt:0);gl.uniform1f(U(p,'tx'),press.tx);if(p==main){gl.uniform3fv(U(p,'col'),m.col);gl.uniform1i(U(p,'mat'),m.mat);gl.uniform1i(U(p,'engrave'),0);gl.uniform1f(U(p,'glow'),0)}gl.bindVertexArray(m.vao);gl.drawArrays(gl.TRIANGLES,0,m.n)}};
 if(!LITE){gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(0,0,SM,SM);gl.useProgram(depth);gl.clear(gl.DEPTH_BUFFER_BIT);gl.uniformMatrix4fv(U(depth,'VP'),false,SV);gl.uniform1f(U(depth,'mirror'),0);
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,null);draw(depth);}
 gl.bindFramebuffer(gl.FRAMEBUFFER,msF);gl.viewport(0,0,W,H);gl.useProgram(main);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 gl.uniformMatrix4fv(U(main,'VP'),false,VP);gl.uniformMatrix4fv(U(main,'SV'),false,SV);[smT,wearTex,engTex].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(U(main,['sm','wear','eng'][i]),i)});
 gl.uniform3fv(U(main,'eye'),EYE);gl.uniform3fv(U(main,'acc'),ACCV);gl.uniform3fv(U(main,'gpos'),gp);gl.uniform1f(U(main,'gamt'),gamt);gl.uniform1f(U(main,'blen'),8);
 if(!LITE){gl.uniform1f(U(main,'mirror'),1);draw(main);gl.clear(gl.DEPTH_BUFFER_BIT)}gl.uniform1f(U(main,'mirror'),0);draw(main);
 gl.bindFramebuffer(gl.READ_FRAMEBUFFER,msF);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,rsF);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.disable(gl.DEPTH_TEST);gl.useProgram(post);gl.bindVertexArray(null);
 [colT,depT,null].forEach((t,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t)});gl.uniform1i(U(post,'ct'),0);gl.uniform1i(U(post,'dt'),1);gl.uniform1f(U(post,'fd'),LITE?-99:FDIST);gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,null)}
// ---------- overlay
let SONG;
const FONT='"DM Sans",sans-serif';
const txt=(s,x,y,size,color,weight=600,align='center')=>{x2.font=`${weight} ${size}px ${FONT}`;x2.fillStyle=color;x2.textAlign=align;x2.textBaseline='middle';x2.fillText(s,x,y)};
const bloom=document.createElement('canvas');bloom.width=90;bloom.height=160;const bx=bloom.getContext('2d');
const INTRO=4.4,LEADIN=.8;
const place=(w,flat)=>CordasMusic.place(w,SAX,flat);
const noteName=CordasMusic.noteName;
function clef(x,y,s){x2.save();x2.translate(x,y);x2.scale(s/16,s/16);x2.strokeStyle='#dfe3ec';x2.lineWidth=2.6;x2.lineCap='round';x2.beginPath();
 x2.moveTo(1,17);x2.bezierCurveTo(-9,17,-13,8,-11,1);x2.bezierCurveTo(-8,-10,9,-11,12,0);x2.bezierCurveTo(14,10,0,13,-4,6);x2.bezierCurveTo(-7,0,-2,-5,3,-4);
 x2.moveTo(1,17);x2.bezierCurveTo(14,17,22,2,10,-8);x2.moveTo(10,-8);x2.bezierCurveTo(-18,-30,-6,-34,2,-56);x2.bezierCurveTo(9,-74,-8,-70,-4,-48);x2.lineTo(8,28);x2.bezierCurveTo(10,44,-10,44,-9,32);x2.stroke();x2.beginPath();x2.arc(-5,32,5,0,7);x2.fillStyle='#dfe3ec';x2.fill();x2.restore()}
function clefC(x){const g=17,y=Y0;x2.fillStyle=x2.strokeStyle='#dfe3ec';x2.fillRect(x-13,y-4*g,5,4*g);x2.fillRect(x-4,y-4*g,2,4*g);x2.lineWidth=3.5;for(const d of[-1,1]){x2.beginPath();x2.moveTo(x-2,y-2*g);x2.bezierCurveTo(x+6,y-2*g+d*14,x+5,y-2*g+d*4,x+8,y-2*g+d*10);x2.bezierCurveTo(x+22,y-2*g+d*6,x+22,y-2*g+d*36,x+3,y-2*g+d*31);x2.stroke()}}
function clefF(x){const g=17,y=Y0-3*g;x2.fillStyle=x2.strokeStyle='#dfe3ec';x2.lineWidth=4;x2.beginPath();x2.arc(x-7,y,5,0,7);x2.fill();x2.beginPath();x2.moveTo(x-10,y);x2.bezierCurveTo(x-6,y-24,x+20,y-20,x+16,y+6);x2.bezierCurveTo(x+13,y+28,x-4,y+40,x-14,y+46);x2.stroke();for(const d of[-8,8]){x2.beginPath();x2.arc(x+27,y+d,3.5,0,7);x2.fill()}}
let Y0=0;
const STEPS=[0,0,1,2,2,3,3,4,4,5,6,6],STEPS_F=[0,1,1,2,2,3,4,4,5,5,6,6];
function panel(t,k,i){if(k<=0)return;const X=40,Y=44,w=640,h=342;x2.save();x2.globalAlpha=k;x2.translate(0,-(1-k)*60);
 x2.save();x2.shadowColor='rgba(0,0,0,.55)';x2.shadowBlur=30;x2.shadowOffsetY=12;x2.beginPath();x2.roundRect(X,Y,w,h,22);x2.fillStyle='rgba(18,21,29,.95)';x2.fill();x2.restore();
 x2.strokeStyle=ACC+'88';x2.lineWidth=1.5;x2.beginPath();x2.roundRect(X,Y,w,h,22);x2.stroke();x2.beginPath();x2.moveTo(X,Y+52);x2.lineTo(X+w,Y+52);x2.stroke();
 x2.letterSpacing='3px';txt(INS[SAX].n,X+24,Y+27,15,ACC,700,'left');txt(SONG.voice.toUpperCase(),X+w-20,Y+27,15,ACC,700,'right');x2.letterSpacing='0px';txt(SONG.handle||SONG.credit,X+w/2,Y+27,17,'#c9ced8',400);
 let ts=34;x2.font=`600 ${ts}px ${FONT}`;while(x2.measureText(SONG.title).width>w-190&&ts>18){ts--;x2.font=`600 ${ts}px ${FONT}`}txt(SONG.title,X+22,Y+86,ts,'#fff',600,'left');
 const n=SONG.notes[i];if(n&&t<n.e+.3)txt(noteName(n.w,SONG.fifths<0),X+w-24,Y+86,40,ACC,700,'right');
 // staff: E4 is the bottom line
 const gap=17,bottom=Y+228,stepY=s=>bottom-(s-30)*gap/2,PH=X+190,SPS=108,tx=s=>PH+(s-t)*SPS;
 x2.strokeStyle='rgba(255,255,255,.3)';x2.lineWidth=1.3;for(let l=0;l<5;l++){x2.beginPath();x2.moveTo(X+16,bottom-l*gap);x2.lineTo(X+w-16,bottom-l*gap);x2.stroke()}
 Y0=bottom;if(SAX=='violino')clef(X+42,bottom-gap,gap);else if(SAX=='viola')clefC(X+40);else clefF(X+36);const OFF={violino:0,viola:6,violoncelo:12}[SAX],KS={violino:0,viola:-1,violoncelo:-2}[SAX];
 const flat=SONG.fifths<0,sig=Math.abs(SONG.fifths),order=flat?[34,37,33,36,32,35,31]:[38,35,39,36,33,37,34],altered=(flat?[6,2,5,1,4,0,3]:[3,0,4,1,5,2,6]).slice(0,sig);
 for(let s=0;s<sig;s++)txt(flat?'♭':'♯',X+70+s*11,stepY(order[s]+KS)-(flat?4:0),22,'#dfe3ec',600);
 x2.save();x2.beginPath();x2.rect(X+78+sig*11,Y+108,w-92-sig*11,h-112);x2.clip();
 x2.strokeStyle='rgba(255,255,255,.35)';for(const[bi,b]of SONG.bars.entries()){if(SONG.hidden.includes(bi))continue;const px=tx(b)-24;x2.beginPath();x2.moveTo(px,bottom);x2.lineTo(px,bottom-4*gap);x2.stroke()}
 SONG.notes.forEach((n,ix)=>{const px=tx(n.t);if(px<X-20||px>X+w+20)return;const table=flat?STEPS_F:STEPS,letter=table[n.w%12],step=Math.floor(n.w/12-1)*7+letter+OFF,py=stepY(step),cur=ix==i&&t<n.e+.1;
  const natural=[0,2,4,5,7,9,11][letter],alt=((n.w%12)-natural+18)%12-6,keyAlt=altered.includes(letter)?(flat?-1:1):0;
  const color=cur?ACC:'#fff';x2.globalAlpha=k*clamp((X+w-12-px)/70,0,1)*(ix<i?.38:1);x2.fillStyle=x2.strokeStyle=color;x2.lineWidth=1.6;
  for(let s=28;s>=step;s-=2){x2.beginPath();x2.moveTo(px-14,stepY(s));x2.lineTo(px+14,stepY(s));x2.stroke()}for(let s=40;s<=step;s+=2){x2.beginPath();x2.moveTo(px-14,stepY(s));x2.lineTo(px+14,stepY(s));x2.stroke()}
  if(cur){x2.save();x2.shadowColor=ACC;x2.shadowBlur=18}
  x2.beginPath();x2.ellipse(px,py,10,7.6,-.35,0,7);if(n.beats>=1.9){x2.lineWidth=3;x2.stroke()}else x2.fill();
  const up=step<34,sx=up?px+9:px-9,ey=py+(up?-52:52);x2.lineWidth=2.2;x2.beginPath();x2.moveTo(sx,py);x2.lineTo(sx,ey);x2.stroke();
  for(let f=0;f<(n.beats<.3?2:n.beats<.8?1:0);f++){x2.beginPath();x2.moveTo(sx,ey+(up?f*9:-f*9));x2.quadraticCurveTo(sx+14,ey+(up?12+f*9:-12-f*9),sx+9,ey+(up?28+f*9:-28-f*9));x2.stroke()}
  if([.75,1.5,3].some(d=>Math.abs(n.beats-d)<.05)){x2.beginPath();x2.arc(px+17,py-4,2.8,0,7);x2.fill()}
  if(alt!=keyAlt)txt(alt>0?'♯':alt<0?'♭':'♮',px-21,py-(alt<0?4:0),22,color);
  if(!n.slurred){const by=Y+124;x2.strokeStyle=color;x2.lineWidth=2.4;x2.beginPath();if(n.dir>0){x2.moveTo(px-7,by+7);x2.lineTo(px-7,by-6);x2.lineTo(px+7,by-6);x2.lineTo(px+7,by+7)}else{x2.moveTo(px-7,by-7);x2.lineTo(px,by+7);x2.lineTo(px+7,by-7)}x2.stroke()}
  if(cur)x2.restore();txt(noteName(n.w,flat),px,Y+280,17,color,700);
  if(n.lyr){let ls=19;x2.font=`600 ${ls}px ${FONT}`;const wd=x2.measureText(n.lyr).width;if(wd>68){ls=Math.max(11,Math.floor(ls*68/wd));x2.font=`600 ${ls}px ${FONT}`}txt(n.lyr,px,Y+312,ls,cur?'#fff':'rgba(255,255,255,.85)',600)}
  x2.globalAlpha=k});
 x2.restore();x2.save();x2.shadowColor=ACC;x2.shadowBlur=14;x2.strokeStyle=ACC;x2.lineWidth=2.5;x2.beginPath();x2.moveTo(PH,Y+114);x2.lineTo(PH,Y+296);x2.stroke();x2.restore();x2.restore()}
function legend(k){if(k<=0)return;x2.save();x2.globalAlpha=k;const X=330,Y=1210;x2.beginPath();x2.roundRect(X,Y,368,44,22);x2.fillStyle='rgba(10,12,18,.82)';x2.fill();
 INS[SAX].names.forEach((l,i)=>{x2.beginPath();x2.arc(X+24+i*90,Y+22,9,0,7);x2.fillStyle=css(SCOL[i]);x2.fill();txt(l,X+40+i*90,Y+23,19,'#fff',700,'left')});x2.restore()}
function cover(T,a){if(a<=0)return;x2.save();x2.globalAlpha=a;const g=x2.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba(6,8,14,.35)');g.addColorStop(.5,'rgba(6,8,14,.68)');g.addColorStop(1,'rgba(6,8,14,.3)');x2.fillStyle=g;x2.fillRect(0,0,W,H);
 let size=112,lines;const words=SONG.title.split(/\s+/);for(;size>40;size-=4){x2.font=`800 ${size}px ${FONT}`;lines=[''];for(const w of words){const c=(lines.at(-1)+' '+w).trim();if(x2.measureText(c).width<=620||!lines.at(-1))lines[lines.length-1]=c;else lines.push(w)}if(lines.length<=4&&lines.every(l=>x2.measureText(l).width<=620))break}
 const lh=size*1.08,y0=590-(lines.length-1)*lh/2;x2.shadowColor='rgba(0,0,0,.75)';x2.shadowBlur=26;lines.forEach((l,i)=>txt(l,W/2,y0+i*lh,size,'#fff',800));
 x2.shadowColor=ACC;x2.shadowBlur=18;x2.fillStyle=ACC;x2.fillRect(W/2-70,y0+(lines.length-1)*lh+lh*.72,140,6);x2.shadowBlur=10;x2.shadowColor='#000';
 x2.letterSpacing='6px';txt('SOLO DE '+INS[SAX].n,W/2,y0-lh*.95,22,ACC,700);txt('VOZ: '+(SONG.voice.toUpperCase()),W/2,y0-lh*.95+34,17,'#dde1ea',600);x2.letterSpacing='0px';const yb=y0+(lines.length-1)*lh+lh*.72+56;if(SONG.credit)txt(SONG.credit,W/2,yb,28,'#dde1ea',500);if(SONG.handle)txt(SONG.handle,W/2,yb+46,24,ACC,600);x2.restore()}
const curIdx=t=>{let i=-1;while(i+1<SONG.notes.length&&SONG.notes[i+1].t<=t)i++;return i};
function frame(T){const t=T-INTRO-LEADIN,m=clamp((T-2.3)/(INTRO-2.3),0,1),u=m<.5?4*m*m*m:1-Math.pow(-2*m+2,3)/2,i=curIdx(t),n=SONG.notes[i];
 const sounding=n&&t<n.e+.25,env=sounding?clamp((t-n.t)/.08,0,1):0,cur=n?place(n.m,SONG.fifths<0):{i:1.5,s:0},nx=SONG.notes[i+1];
 const prevS=SONG.notes[i-1]?place(SONG.notes[i-1].m,0).i:cur.i,si=lerp(prevS,cur.i,n?clamp((t-n.t)/.1,0,1):1);
 const bp=n?lerp(n.p0,n.p1,clamp((t-n.t)/Math.max(.05,n.e-n.t),0,1)):0,bx0=(si-1.5)*.46,z=sz(si,5.5)+(si>.5&&si<2.5?.1:0);
 // Down-bow (bp 0->1) travels frog->tip: with the frog anchored on the
 // high-string side the bow body shifts toward that side; up-bow returns.
 // Travel is shortened so neither end leaves the diagonal frame.
 const press={mv:[bx0-2.8+5.6*bp,0,z],tilt:-(si-1.5)*.17,tx:bx0};
 render3d(u,T,press,[0,10,3],0);
 const bg=x2.createRadialGradient(430,700,30,360,700,850);bg.addColorStop(0,'#4a4f61');bg.addColorStop(.45,'#232631');bg.addColorStop(1,'#0c0d12');x2.fillStyle=bg;x2.fillRect(0,0,W,H);
 let q=11;const r=()=>(q=(q*16807)%2147483647)/2147483647;for(let k=0;k<18;k++){const x=r()*W,y=300+r()*900,s=14+r()*50,g=x2.createRadialGradient(x+Math.sin(T*.2+k)*8,y,s*.6,x+Math.sin(T*.2+k)*8,y,s),cl=k%3?RGB:'255,190,120';g.addColorStop(0,`rgba(${cl},${.03+r()*.05})`);g.addColorStop(1,`rgba(${cl},0)`);x2.fillStyle=g;x2.fillRect(x-s-9,y-s,s*2+18,s*2)}
 // spotlight cone and floor
 x2.save();x2.globalCompositeOperation='lighter';const cone=x2.createLinearGradient(0,0,0,1150);cone.addColorStop(0,'rgba(255,225,180,.13)');cone.addColorStop(1,'rgba(255,225,180,0)');x2.fillStyle=cone;x2.beginPath();x2.moveTo(120,0);x2.lineTo(260,0);x2.lineTo(720,1150);x2.lineTo(200,1150);x2.fill();x2.restore();
 const fy=project([0,-.3,0])[1],fl=x2.createLinearGradient(0,fy-60,0,H);fl.addColorStop(0,'rgba(0,0,0,0)');fl.addColorStop(.25,'rgba(30,33,44,.55)');fl.addColorStop(1,'rgba(3,3,5,.9)');x2.fillStyle=fl;x2.fillRect(0,fy-60,W,H-fy+60);
 const fp=project([0,-.3,0]),sg=x2.createRadialGradient(0,0,10,0,0,190);sg.addColorStop(0,'rgba(0,0,0,.7)');sg.addColorStop(1,'rgba(0,0,0,0)');x2.save();x2.translate(fp[0],fp[1]);x2.scale(1,.22);x2.fillStyle=sg;x2.fillRect(-200,-200,400,400);x2.restore();
 x2.drawImage(gl3,0,0);
 if(!LITE){bx.clearRect(0,0,90,160);bx.drawImage(gl3,0,0,90,160);bx.globalCompositeOperation='multiply';bx.drawImage(bloom,0,0);bx.drawImage(bloom,0,0);bx.globalCompositeOperation='source-over';x2.save();x2.globalCompositeOperation='lighter';x2.globalAlpha=.07;x2.drawImage(bloom,0,0,W,H)}
 // strings in colour, finger on the fingerboard, next note as a ring
 if(u>.98){x2.globalCompositeOperation='source-over';x2.globalAlpha=1;x2.lineCap='round';
  const line=(a,b,c,w,al)=>{const p=project(a),q=project(b);x2.globalAlpha=al;x2.strokeStyle=c;x2.lineWidth=w;x2.beginPath();x2.moveTo(...p);x2.lineTo(...q);x2.stroke();x2.globalAlpha=1};
  if(sounding){const a=spt(cur.i,cur.s),b=spt(cur.i,0);b[1]=BR;b[0]=sx(cur.i,BR);b[2]=sz(cur.i,BR);x2.shadowColor=css(SCOL[cur.i]);x2.shadowBlur=18+14*viewMix;line(a,b,css(SCOL[cur.i]),5+3.5*viewMix,env);x2.shadowBlur=0}
  const dot=(c,r,solid)=>{const p=project(add(spt(c.i,c.s),[0,0,.12]));x2.beginPath();x2.arc(p[0],p[1],r,0,7);if(solid){x2.shadowColor=css(SCOL[c.i]);x2.shadowBlur=16*viewMix;x2.fillStyle=css(SCOL[c.i]);x2.fill();x2.shadowBlur=0;x2.lineWidth=3+1.5*viewMix;x2.strokeStyle='#fff';x2.stroke();txt(String(c.f),p[0],p[1]+1,r*1.25,'#fff',800)}else{x2.globalAlpha=.55;x2.lineWidth=3;x2.strokeStyle=css(SCOL[c.i]);x2.stroke();x2.globalAlpha=1}};
  if(nx)dot(place(nx.m,SONG.fifths<0),14+5*viewMix,false);if(sounding)dot(cur,21+8*viewMix,true)}
 x2.restore();
 const v=x2.createRadialGradient(360,640,400,360,640,880);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.62)');x2.fillStyle=v;x2.fillRect(0,0,W,H);
 panel(t,clamp((T-INTRO+.7)/.7,0,1),i);
 if(SONG.handle){x2.save();x2.globalAlpha=.65;x2.shadowColor='#000';x2.shadowBlur=8;x2.fillStyle=ACC;x2.beginPath();x2.arc(40,1232,6,0,7);x2.fill();txt(SONG.handle,56,1233,28,'#fff',700,'left');x2.restore()}
 legend(clamp((T-INTRO+.3)/.6,0,1));
 cover(T,clamp((3.1-T)/.7,0,1))}

// ---------- reading MXL / MusicXML

// ---------- arranjo (biblioteca de 480 hinos, base do Sax 3D) ----------
const $ = id => document.getElementById(id);
const store = { get() { try { return JSON.parse(localStorage.getItem('cordas3d') || '{}') } catch { return {} } },
  set(o) { try { localStorage.setItem('cordas3d', JSON.stringify({ ...store.get(), ...o })) } catch {} } };
const status = t => $('status').textContent = t;
let score = null, catalog = [], curHymn = null;
const VOICE_LABEL = { soprano: 'Soprano', contralto: 'Contralto', tenor: 'Tenor', baixo: 'Baixo' };
const INS_LABEL = { violino: 'Violino', viola: 'Viola', violoncelo: 'Violoncelo' };

function arrange(sc, opt) {
  const lines = DH.mxl.extractVoices(sc);
  const line = lines[CordasMusic.VOICES[opt.voice]] || [];
  if (!line.length) throw Error('Esta partitura não tem a voz de ' + opt.voice + ' separada.');
  const order = DH.mxl.unroll(sc, { verseMode: opt.verse === 'full' ? 'full' : 'one' });
  const offsets = []; let totalBeats = 0;
  for (const e of order) { offsets.push(totalBeats); totalBeats += sc.measures[e.mi].len; }
  const lyrByKey = new Map();
  for (const ly of DH.mxl.lyricEvents(sc)) {
    const k = ly.m + '|' + ly.t.toFixed(3);
    if (!lyrByKey.has(k)) lyrByKey.set(k, []);
    lyrByKey.get(k).push(ly);
  }
  const lyricFor = (n, verse) => {
    const list = lyrByKey.get(n.m + '|' + n.t.toFixed(3)) || [];
    const ly = list.find(x => x.verse === verse) || (verse !== 1 ? list.find(x => x.verse === 1) : null);
    return ly ? ly.text + ((ly.syl === 'begin' || ly.syl === 'middle') ? '-' : '') : '';
  };
  const expand = (notes, withLyric) => {
    const byMeasure = new Map();
    for (const n of notes) { if (!byMeasure.has(n.m)) byMeasure.set(n.m, []); byMeasure.get(n.m).push(n); }
    const out = [];
    order.forEach((e, k) => {
      for (const n of byMeasure.get(e.mi) || [])
        out.push({ tl: offsets[k] + (n.t - sc.measures[e.mi].start), d: n.d, p: n.p, fm: n.fm,
          s0: n.s0, s1: n.s1, lyr: withLyric ? lyricFor(n, e.verse) : '' });
    });
    return out.sort((a, b) => a.tl - b.tl);
  };
  const mel = expand(line, true);
  const bpm = opt.bpm || sc.tempo || 72;
  const ch = CordasMusic.chooseOctave(mel.map(n => n.p), opt.ins, opt.transpose, opt.voice);
  const shift = opt.transpose + ch.shift;
  const fifths = CordasMusic.fifthsFor(sc.fifths, opt.transpose);
  const flat = fifths < 0;
  const holds = [...new Map(mel.filter(n => n.fm).map(n => [n.tl.toFixed(3), n])).values()];
  const sec = q => q * 60 / bpm + holds.reduce((sum, h) =>
    sum + (q > h.tl ? Math.min(1, (q - h.tl) / (h.d || 1)) * Math.min(h.d, 1.5) * 60 / bpm : 0), 0);
  let folded = 0;
  const notes = mel.map(n => {
    const wRaw = n.p + shift;
    const w = CordasMusic.foldNote(wRaw, opt.ins);
    if (w !== wRaw) folded++;
    const pl = CordasMusic.place(w, opt.ins, flat);
    return { t: sec(n.tl), e: sec(n.tl + n.d), q: n.tl, beats: n.d, w, m: w,
      s0: !!n.s0, s1: !!n.s1, fm: !!n.fm, lyr: n.lyr, str: pl.i, finger: pl.f, off: pl.s, folded: w !== wRaw };
  });
  const bars = [...offsets.map(sec), sec(totalBeats)];
  const pickup = sc.measures.length > 1 && sc.measures[0].len < sc.measures[1].len;
  CordasMusic.bowing(notes, bars, pickup);
  const acc = [];
  if (opt.backing) {
    const seen = new Set();
    for (const v of ['S', 'A', 'T', 'B']) {
      if (v === CordasMusic.VOICES[opt.voice]) continue;
      for (const n of expand(lines[v] || [], false)) {
        const w = n.p + opt.transpose, k = n.tl.toFixed(3) + '|' + w;
        if (seen.has(k)) continue; seen.add(k);
        acc.push({ t: sec(n.tl), e: sec(n.tl + n.d), w });
      }
    }
  }
  const end = sec(totalBeats);
  const verses = Math.max(1, ...DH.mxl.lyricEvents(sc).map(l => l.verse));
  return { notes, bars, barBeats: [...offsets, totalBeats], hidden: [], acc,
    dur: INTRO + LEADIN + end + 1.8, end, handle: opt.handle || '', sax: opt.ins,
    beats: sc.beats, pickup, fifths, flat, verses, bpm,
    octaveAdj: ch.shift !== CordasMusic.BASE[opt.ins][opt.voice] || folded > 0,
    folded, shift, title: opt.title, credit: opt.credit, ins: opt.ins, voice: opt.voice };
}
const opts = () => ({ ins: $('ins').value, voice: $('voice').value, verse: $('verse').value,
  transpose: +$('transpose').value || 0, bpm: +$('bpm').value || 0, backing: $('backing').checked,
  title: curHymn ? `Hino ${String(curHymn.n).padStart(3, '0')} — ${curHymn.title}` : (score.title || 'Solo'),
  credit: curHymn ? (curHymn.author || '') : (score.composer || ''), handle: $('handle').value.trim() });
function build() {
  if (!score) return;
  SAX = $('ins').value;
  try { SONG = arrange(score, opts()) } catch (e) { status('Não consegui montar este hino: ' + e.message); return }
  buildSax(SAX); pos = 0; stop(); synthBuf = null; renderBuf();
  const o = opts();
  status(`${INS_LABEL[o.ins]} · voz ${VOICE_LABEL[o.voice].toLowerCase()} · ${SONG.notes.length} notas · ` +
    `${o.verse === 'full' ? 'hino inteiro' : 'um verso com coro'}` +
    (SONG.verses > 1 && o.verse !== 'full' ? ` (de ${SONG.verses} versos)` : '') +
    (SONG.octaveAdj ? ' · oitava ajustada para caber nas cordas em posição confortável' : '') + '.');
  draw();
}
async function openHymn(n) {
  const item = catalog.find(c => c.n === n) || { n, file: String(n).padStart(3, '0') + '.mxl', title: 'Hino ' + n, author: '' };
  try {
    const buf = await (await fetch('hinos/' + item.file)).arrayBuffer();
    score = DH.mxl.parseScore(DH.xml.loadMusicXML(buf)); curHymn = item;
    $('curHymn').textContent = `Hino ${String(item.n).padStart(3, '0')} — ${item.title}`;
    store.set({ hino: n }); build();
  } catch (e) { status('Não consegui abrir o Hino ' + n + ' (' + e.message + ').') }
}
const norm = s => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function renderCatalog(q) {
  const list = $('hymnList'); list.innerHTML = '';
  const qq = norm(q), frag = document.createDocumentFragment();
  let shown = 0;
  for (const c of catalog) {
    if (qq && !(String(c.n).includes(qq) || norm(c.title).includes(qq) || norm(c.author).includes(qq))) continue;
    const b = document.createElement('button'); b.className = 'hymn';
    b.innerHTML = `<b>${String(c.n).padStart(3, '0')}</b><span>${c.title}<small>${c.author || ''}</small></span>`;
    b.onclick = () => { $('hymns').hidden = true; openHymn(c.n) };
    frag.appendChild(b); if (++shown >= 480) break;
  }
  if (!shown) list.innerHTML = '<p class="none">Nenhum hino encontrado.</p>';
  else list.appendChild(frag);
}
$('openHymns').onclick = () => { $('hymns').hidden = false; renderCatalog($('hymnSearch').value); $('hymnSearch').focus() };
$('closeHymns').onclick = () => $('hymns').hidden = true;
$('hymnSearch').oninput = e => renderCatalog(e.target.value);
$('score').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { score = DH.mxl.parseScore(DH.xml.loadMusicXML(await f.arrayBuffer())); curHymn = null;
    $('curHymn').textContent = score.title || f.name; build() }
  catch { status('Este arquivo não abriu. Envie um MXL ou MusicXML.') }
};
$('dlHymns').onclick = async () => {
  const btn = $('dlHymns'); btn.disabled = true;
  try {
    const cache = await caches.open('cordas-3d-ccb-hinos');
    const urls = ['hinos/index.json', ...catalog.map(c => 'hinos/' + c.file)];
    let done = 0;
    for (const u of urls) {
      if (!(await cache.match(u))) await cache.add(u);
      if (++done % 40 === 0) btn.textContent = `Baixando hinos… ${done}/${urls.length}`;
    }
    btn.textContent = 'Hinos baixados ✓ (offline)';
    status('Os 480 hinos estão salvos neste aparelho e abrem sem internet.');
  } catch { btn.textContent = 'Baixar os 480 hinos (offline)'; status('Não consegui baixar todos os hinos agora. Confira a internet e tente de novo.') }
  btn.disabled = false;
};

// ---------- som real (violino/violoncelo tonejs CC-BY; viola VSCO 2 CE CC0) ----------
const SAMPLES = { byIns: {}, state: {} };
async function loadSamples(ins) {
  if (SAMPLES.byIns[ins]) return SAMPLES.byIns[ins];
  SAMPLES.state[ins] = 'carregando';
  const idx = await (await fetch(`samples/${ins}/index.json`)).json();
  const ctx = audioCtx(), list = [], queue = [...idx.notas];
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length) {
      const n = queue.shift();
      const ab = await (await fetch(`samples/${ins}/${n.file}`)).arrayBuffer();
      list.push({ m: n.midi, buf: await ctx.decodeAudioData(ab) });
    }
  }));
  SAMPLES.byIns[ins] = list; SAMPLES.state[ins] = 'pronto';
  return list;
}
$('dlSounds').onclick = async () => {
  const btn = $('dlSounds'); btn.disabled = true;
  try {
    const cache = await caches.open('cordas-3d-ccb-sons');
    let done = 0, total = 0; const urls = [];
    for (const ins of ['violino', 'viola', 'violoncelo']) {
      const idx = await (await fetch(`samples/${ins}/index.json`)).json();
      urls.push(`samples/${ins}/index.json`, ...idx.notas.map(n => `samples/${ins}/${n.file}`));
    }
    total = urls.length;
    for (const u of urls) {
      if (!(await cache.match(u))) await cache.add(u);
      btn.textContent = `Baixando sons… ${++done}/${total}`;
    }
    btn.textContent = 'Sons baixados ✓ (offline)';
    status('Os sons reais dos 3 instrumentos estão salvos neste aparelho.');
  } catch { btn.textContent = 'Baixar sons reais (offline)'; status('Não consegui baixar os sons agora. Confira a internet e tente de novo.') }
  btn.disabled = false;
};

// ---------- áudio: solo no buffer único (sincronia arco/dedo/som) ----------
let AC = null, dest = null, synthBuf = null, userBuf = null, src = null, playing = false, t0 = 0, pos = 0, rec = null, recorded = null;
function setColor(hex) { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); ACC = hex; ACCV = c.map(v => v / 255); RGB = c.join(',') }
function audioCtx() {
  if (!AC) { AC = new (window.AudioContext || window.webkitAudioContext)(); dest = AC.createMediaStreamDestination() }
  if (AC.state === 'suspended') AC.resume();
  return AC;
}
const total = () => SONG ? SONG.dur : 0;
const freq = w => 440 * Math.pow(2, (w - 69) / 12);
function renderSynth(ctx, sr, len) {
  // fallback sintetizado do modelo (sem samples): corda com vibrato suave
  const buf = ctx.createBuffer(2, len, sr), L = buf.getChannelData(0), R = buf.getChannelData(1);
  const add = (t, e, w, gain) => {
    // mesmo relógio do vídeo e do solo com samples: a música só começa
    // depois da capa (INTRO) e da contagem (LEADIN) — o acompanhamento
    // não pode soar antes da primeira nota da voz solo (correção de W)
    const f = freq(w), a = Math.floor((t + INTRO + LEADIN) * sr),
      b = Math.min(len, Math.ceil((e + INTRO + LEADIN + .25) * sr));
    let ph = 0;
    for (let i = a; i < b; i++) {
      const x = (i - a) / sr, d = e - t;
      const env = Math.min(1, x / .09) * (x > d ? Math.exp(-(x - d) * 9) : 1);
      const vib = 1 + .004 * Math.sin(2 * Math.PI * 5.2 * x) * Math.min(1, x / .3);
      ph += 2 * Math.PI * f * vib / sr;
      const s = (Math.sin(ph) + .45 * Math.sin(2 * ph) + .18 * Math.sin(3 * ph) + .07 * Math.sin(4 * ph)) * env * gain;
      L[i] += s; R[i] += s;
    }
  };
  for (const n of SONG.notes) add(n.t, n.e, n.w, .30);
  for (const n of SONG.acc) add(n.t, n.e, n.w, .07);
  return buf;
}
async function renderBuf() {
  if (!SONG) return;
  const song = SONG, sr = 44100, len = Math.ceil(song.dur * sr);
  let list = null;
  try { list = await loadSamples(song.ins) } catch { SAMPLES.state[song.ins] = 'sem samples' }
  if (song !== SONG) return;
  const ctx = audioCtx();
  if (!list || !list.length) { synthBuf = renderSynth(ctx, sr, len); return }
  const buf = ctx.createBuffer(2, len, sr), L = buf.getChannelData(0), R = buf.getChannelData(1);
  const nearest = w => list.reduce((b, s) => Math.abs(s.m - w) < Math.abs(b.m - w) ? s : b);
  const addSample = (t, e, w, gain) => {
    const s = nearest(w), rate = Math.pow(2, (w - s.m) / 12);
    const data = s.buf.getChannelData(0), sSr = s.buf.sampleRate;
    const a = Math.floor((t + INTRO + LEADIN) * sr), hold = Math.max(.05, e - t);
    const b = Math.min(len, Math.ceil((t + INTRO + LEADIN + hold + .3) * sr));
    // sustentação: repete o trecho do meio com crossfade (sem clique/falha)
    const loopA = Math.floor(data.length * .30), loopB = Math.floor(data.length * .80), loopLen = loopB - loopA;
    const fade = Math.min(2205, Math.floor(loopLen / 3));
    const sampleAt = pos => {
      if (pos < loopB) return data[Math.min(data.length - 1, Math.floor(pos))];
      const q = loopA + ((pos - loopB) % loopLen);
      const into = (pos - loopB) % loopLen;
      if (into < fade) { const k = into / fade; return data[Math.floor(loopB - fade + into)] * (1 - k) + data[Math.floor(q)] * k }
      return data[Math.floor(q)];
    };
    let peak = 0; for (let i = 0; i < data.length; i += 97) peak = Math.max(peak, Math.abs(data[i]));
    const g = gain / Math.max(.2, peak);
    for (let i = a; i < b; i++) {
      const x = (i - a) / sr;
      const env = Math.min(1, x / .05) * (x > hold ? Math.exp(-(x - hold) * 8) : 1);
      const v = sampleAt(x * rate * sSr) * env * g;
      L[i] += v; R[i] += v;
    }
  };
  for (const n of song.notes) addSample(n.t, n.e, n.w, .42);
  // acompanhamento suave mais baixo, sintetizado
  const accOnly = (() => {
    const keep = song.notes; song.notes = [];
    const b2 = renderSynth(ctx, sr, len); song.notes = keep; return b2.getChannelData(0);
  })();
  for (let i = 0; i < len; i++) { L[i] += accOnly[i]; R[i] += accOnly[i] }
  // normaliza sem estourar
  let peak = 0; for (let i = 0; i < len; i += 7) peak = Math.max(peak, Math.abs(L[i]));
  if (peak > .92) { const k = .92 / peak; for (let i = 0; i < len; i++) { L[i] *= k; R[i] *= k } }
  if (song === SONG) synthBuf = buf;
}
const curBuf = () => ($('useUser').checked && userBuf) ? userBuf : synthBuf;
const offset = () => +$('offset').value || 0;
function play() {
  const buf = curBuf(); if (!buf || !SONG) return Promise.resolve();
  audioCtx(); stop();
  src = AC.createBufferSource(); src.buffer = buf;
  const g = AC.createGain(); g.gain.value = .95;
  src.connect(g); g.connect(AC.destination); g.connect(dest);
  const user = $('useUser').checked && userBuf;
  const when = user ? INTRO + LEADIN - offset() : 0;
  const startAt = Math.max(0, pos - when);
  t0 = AC.currentTime + .06 - pos; playing = true;
  $('play').textContent = 'Pausar';
  return new Promise(res => {
    src.onended = () => { if (playing) { playing = false; pos = total(); $('play').textContent = 'Tocar'; if (rec?.state === 'recording') setTimeout(() => rec.stop(), 350) } res() };
    src.start(AC.currentTime + .06 + Math.max(0, when - pos), startAt);
  });
}
function stop() {
  if (src) { try { src.onended = null; src.stop() } catch {} src = null }
  if (playing) pos = Math.min(total(), AC.currentTime - t0);
  playing = false; $('play').textContent = 'Tocar';
}
$('play').onclick = () => playing ? stop() : play();
$('restart').onclick = () => { pos = 0; if (playing) play(); draw() };
$('seek').oninput = e => { pos = total() * e.target.value / 1000; if (playing) play(); draw() };
for (const id of ['ins', 'voice', 'verse']) $(id).onchange = () => { store.set({ [id]: $(id).value }); build() };
$('view').onchange = () => { VIEW = $('view').value; store.set({ view: VIEW }); draw() };
$('color').oninput = () => { setColor($('color').value); store.set({ color: $('color').value }); draw() };
for (const b of document.querySelectorAll('[data-color]')) b.onclick = () => { $('color').value = b.dataset.color; $('color').oninput() };
$('handle').oninput = () => { if (SONG) SONG.handle = $('handle').value.trim(); store.set({ handle: $('handle').value }); draw() };
$('transpose').onchange = () => score && build();
$('bpm').onchange = () => score && build();
$('backing').onchange = () => score && build();
$('lite').onchange = () => { LITE = $('lite').checked; store.set({ lite: LITE }); draw() };
$('audio').onchange = async e => { const f = e.target.files[0]; if (!f) return;
  try { userBuf = await audioCtx().decodeAudioData(await f.arrayBuffer()); $('useUser').checked = true;
    status('Áudio carregado. Ajuste o início da música se precisar.') }
  catch { status('Este áudio não abriu. Tente um MP3 ou WAV.') } };

// ---------- desenho ----------
function draw() {
  if (!SONG) return;
  const T = playing ? Math.min(total(), AC.currentTime - t0) : pos;
  frame(T);
  $('seek').value = total() ? Math.round(1000 * T / total()) : 0;
  $('time').textContent = `${Math.floor(T / 60)}:${String(Math.floor(T % 60)).padStart(2, '0')} / ${Math.floor(total() / 60)}:${String(Math.floor(total() % 60)).padStart(2, '0')}`;
}
let lastDraw = 0, lastMix = 0;
function loop(now) {
  requestAnimationFrame(loop);
  // troca de enquadramento suave, sem tranco (vale também na gravação)
  const target = VIEW === 'keys' ? 1 : 0;
  if (viewMix !== target) {
    const dt = lastMix ? Math.min(100, now - lastMix) : 16;
    viewMix += Math.sign(target - viewMix) * Math.min(Math.abs(target - viewMix), dt / 650);
  }
  lastMix = now;
  if (LITE && !playing && now - lastDraw < 100) return;
  if (LITE && playing && now - lastDraw < 33) return;
  lastDraw = now; draw();
}

// ---------- gravação automática do início, duração real nos metadados ----------
/* Duração real nos metadados do vídeo gravado: o MediaRecorder do Chrome
   escreve a duração do mdhd em milissegundos ignorando o timescale da
   faixa, e galeria/TikTok leem o vídeo como se tivesse poucos segundos —
   mesmo defeito do Hinário Fingerstyle, corrigido no Sax 3D. Ao terminar,
   reescrevemos a duração medida nas caixas mvhd/tkhd/mdhd do MP4 (cada uma
   no seu timescale) e no elemento Duration do WebM. */
async function fixMp4Duration(blob, sec) {
  try {
    const buf = new Uint8Array(await blob.arrayBuffer());
    const dv = new DataView(buf.buffer);
    const typeAt = o => String.fromCharCode(buf[o], buf[o + 1], buf[o + 2], buf[o + 3]);
    let movieTs = 1000;
    for (let i = 0; i + 24 < buf.length; i++)
      if (typeAt(i + 4) === 'mvhd') { movieTs = buf[i + 8] === 0 ? dv.getUint32(i + 20) : dv.getUint32(i + 28); break }
    (function walk(start, end) {
      let o = start;
      while (o + 8 <= end) {
        let size = dv.getUint32(o); const type = typeAt(o + 4);
        if (size === 1) size = Number(dv.getBigUint64(o + 8)); else if (size === 0) size = end - o;
        if (size < 8 || o + size > end + 8) break;
        if (type === 'mvhd' || type === 'mdhd') {
          const v = buf[o + 8];
          if (v === 0) { const ts = dv.getUint32(o + 20); if (ts) dv.setUint32(o + 24, Math.round(sec * ts)) }
          else { const ts = dv.getUint32(o + 28); if (ts) dv.setBigUint64(o + 32, BigInt(Math.round(sec * ts))) }
        } else if (type === 'tkhd') {
          const v = buf[o + 8];
          if (v === 0) dv.setUint32(o + 28, Math.round(sec * movieTs));
          else dv.setBigUint64(o + 36, BigInt(Math.round(sec * movieTs)));
        } else if (['moov', 'trak', 'mdia'].includes(type)) walk(o + 8, o + size);
        o += size;
      }
    })(0, buf.length);
    return new Blob([buf], { type: blob.type });
  } catch { return blob }
}
async function fixWebmDuration(blob, sec) {
  try {
    const buf = new Uint8Array(await blob.arrayBuffer());
    const dv = new DataView(buf.buffer);
    /* lê um elemento EBML: id (com os bits de marca) + tamanho (vint) */
    const readEl = o => {
      if (o >= buf.length) return null;
      let len = 1; while (len <= 4 && !(buf[o] & (0x80 >> (len - 1)))) len++;
      if (len > 4 || o + len > buf.length) return null;
      let id = 0; for (let i = 0; i < len; i++) id = id * 256 + buf[o + i];
      const so = o + len; let slen = 1; while (slen <= 8 && !(buf[so] & (0x80 >> (slen - 1)))) slen++;
      if (slen > 8 || so + slen > buf.length) return null;
      let size = buf[so] & (0xFF >> slen), unknown = size === (0xFF >> slen);
      for (let i = 1; i < slen; i++) { size = size * 256 + buf[so + i]; unknown = unknown && buf[so + i] === 0xFF }
      return { id, size: unknown ? -1 : size, head: len + slen, sizeOff: so, sizeLen: slen, data: so + slen };
    };
    const SEGMENT = 0x18538067, INFO = 0x1549A966, DURATION = 0x4489, TSSCALE = 0x2AD7B1;
    let seg = null, info = null, durEl = null, scale = 1e6;   // TimestampScale padrão: 1ms
    for (let o = 0, el; (el = readEl(o)) && o < buf.length;) {
      if (el.id === SEGMENT) { seg = el; o = el.data; continue }
      if (seg && el.id === INFO) {
        info = el;
        for (let p = el.data, ch; p < el.data + el.size && (ch = readEl(p));) {
          if (ch.id === DURATION) durEl = ch;
          if (ch.id === TSSCALE) { scale = 0; for (let i = 0; i < ch.size; i++) scale = scale * 256 + buf[ch.data + i] }
          p = ch.data + Math.max(0, ch.size);
        }
        break;
      }
      if (el.size < 0) break;
      o = el.data + el.size;
    }
    if (!info) return blob;
    const value = sec * 1e9 / scale;                    // Duration é em unidades de TimestampScale
    if (durEl) {                                        // já existe: reescreve no lugar
      if (durEl.size === 8) dv.setFloat64(durEl.data, value);
      else if (durEl.size === 4) dv.setFloat32(durEl.data, value);
      else return blob;
      return new Blob([buf], { type: blob.type });
    }
    /* não existe (caso do MediaRecorder): insere Duration float64 no fim do
       Info e ajusta os tamanhos de Info e Segment (se não forem "unknown") */
    const ins = new Uint8Array(11);
    ins[0] = 0x44; ins[1] = 0x89; ins[2] = 0x88;
    new DataView(ins.buffer).setFloat64(3, value);
    const at = info.data + info.size;
    const out = new Uint8Array(buf.length + ins.length);
    out.set(buf.subarray(0, at)); out.set(ins, at); out.set(buf.subarray(at), at + ins.length);
    const odv = new DataView(out.buffer);
    const bump = el => {                                // soma 11 ao tamanho, se couber no vint
      if (!el || el.size < 0) return true;
      const max = Math.pow(2, 7 * el.sizeLen) - 2;
      if (el.size + ins.length > max) return false;
      let v = el.size + ins.length;
      for (let i = el.sizeLen - 1; i >= 0; i--) { out[el.sizeOff + i] = v & 0xFF; v = Math.floor(v / 256) }
      out[el.sizeOff] |= 0x80 >> (el.sizeLen - 1);
      return true;
    };
    if (!bump(info) || !bump(seg)) return blob;
    return new Blob([out], { type: blob.type });
  } catch { return blob }
}
$('record').onclick = async () => {
  if (rec?.state == 'recording') { rec.onstop = null; rec.stop(); stop(); $('record').textContent = 'Gravar vídeo'; status('Gravação cancelada.'); return }
  if (!SONG || (!synthBuf && !userBuf)) { status('Espere o som ficar pronto para gravar.'); return }
  if (!window.MediaRecorder || !out.captureStream) { status('Este navegador não grava o vídeo. Use o Chrome.'); return }
  stop(); pos = 0; draw(); audioCtx();
  const tracks = [...out.captureStream(30).getVideoTracks(), ...(dest ? dest.stream.getAudioTracks() : [])];
  const type = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']
    .find(t => MediaRecorder.isTypeSupported(t));
  const chunks = []; rec = new MediaRecorder(new MediaStream(tracks), { mimeType: type, videoBitsPerSecond: 8e6 });
  let recT0 = 0;
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  rec.onstop = async () => {
    const sec = Math.max(.1, (performance.now() - recT0) / 1000);
    let blob = new Blob(chunks, { type });
    blob = type.startsWith('video/mp4') ? await fixMp4Duration(blob, sec) : await fixWebmDuration(blob, sec);
    recorded = { blob, ext: type.startsWith('video/mp4') ? 'mp4' : 'webm' };
    $('save').hidden = false; $('share').hidden = !navigator.canShare;
    $('record').textContent = 'Gravar vídeo';
    status(`Vídeo gravado (${(recorded.blob.size / 1e6).toFixed(1)} MB). Salve ou compartilhe.`) };
  recT0 = performance.now(); rec.start(1000); $('record').textContent = 'Cancelar gravação'; $('save').hidden = true; $('share').hidden = true;
  status('Gravando em tempo real, do início. Deixe esta aba aberta e visível.');
  await play();
};
const videoName = () => (SONG.title.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'solo') + '.' + recorded.ext;
$('save').onclick = () => { if (!recorded) return;
  const a = document.createElement('a'); a.href = URL.createObjectURL(recorded.blob);
  a.download = videoName(); a.click(); status('Vídeo salvo.') };
$('share').onclick = async () => { if (!recorded) return;
  const file = new File([recorded.blob], videoName(), { type: recorded.blob.type });
  try { await navigator.share({ files: [file], title: SONG.title }) }
  catch (e) { if (e.name !== 'AbortError') status('Não foi possível compartilhar. Use Salvar vídeo.') } };
/* PDF da partitura com corda+dedo sob cada nota. Sem trava por enquanto:
   o Pro/preço deste aplicativo ainda não foi aprovado por W; a estrutura
   (CordasPdf.generate) permite travar depois igual ao Sax. */
$('pdfBtn').onclick = () => {
  if (!SONG) return;
  try {
    const blob = CordasPdf.generate(SONG, { title: SONG.title, credit: SONG.credit });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = (SONG.title.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'partitura') +
      ' - ' + SONG.ins + ' ' + SONG.voice + '.pdf';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    status('PDF da partitura gerado (' + Math.round(blob.size / 1024) + ' KB).');
  } catch (e) { status('Não foi possível gerar o PDF: ' + e.message) }
};
window.CordasDebug = { buffer: () => synthBuf, song: () => SONG, samples: () => SAMPLES.state,
  seek: t => { pos = t; draw() }, hymn: n => openHymn(n) };
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; $('install').hidden = false });
$('install').onclick = async () => { if (installPrompt) { installPrompt.prompt(); installPrompt = null; $('install').hidden = true } };
(async () => {
  const q = new URLSearchParams(location.search), s = store.get();
  if (s.handle) $('handle').value = s.handle;
  if (s.color) $('color').value = s.color;
  for (const id of ['ins', 'voice', 'view', 'verse']) if (s[id]) $(id).value = s[id];
  const weak = (navigator.hardwareConcurrency || 8) <= 4 && matchMedia('(pointer:coarse)').matches
    || (navigator.deviceMemory && navigator.deviceMemory <= 2);
  $('lite').checked = s.lite !== undefined ? s.lite : !!weak;
  LITE = $('lite').checked; VIEW = $('view').value;
  if (q.get('ins')) $('ins').value = q.get('ins');
  if (q.get('voice')) $('voice').value = q.get('voice');
  if (q.get('view')) { $('view').value = q.get('view'); VIEW = q.get('view') }
  viewMix = VIEW === 'keys' ? 1 : 0;
  if (q.get('verse')) $('verse').value = q.get('verse');
  if (q.get('lite')) { $('lite').checked = q.get('lite') === '1'; LITE = $('lite').checked }
  buildSax($('ins').value); setColor($('color').value);
  try { await document.fonts.load('800 40px "DM Sans"') } catch {}
  try { catalog = await (await fetch('hinos/index.json')).json() } catch {}
  if (!Array.isArray(catalog) || !catalog.length)
    catalog = Array.from({ length: 480 }, (_, i) => ({ n: i + 1, file: String(i + 1).padStart(3, '0') + '.mxl', title: 'Hino ' + (i + 1), author: '' }));
  await openHymn(Math.min(480, Math.max(1, +q.get('hino') || 1)));
  if (q.get('t')) { pos = Math.min(total(), +q.get('t') || 0); draw() }
  if (q.get('hinos')) $('openHymns').onclick();
  requestAnimationFrame(loop);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http'))
    navigator.serviceWorker.register('sw.js').catch(() => {});
})();
