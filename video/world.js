// The world: one loom of records, one gold thread, one camera path.
import * as THREE from 'three';
import {CSS3DRenderer,CSS3DObject} from 'three/addons/renderers/CSS3DRenderer.js';
export {THREE};
export const W=1920,H=1080,FOV=36;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,k)=>a+(b-a)*k;
export const E={lin:x=>x,out:x=>1-Math.pow(1-x,4),io:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,in:x=>x*x*x,
  back:x=>{const c=1.4;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)}};
export const p=(t,a,d=.6,e=E.out)=>e(clamp((t-a)/d));           // progress from a over d seconds
export const rnd=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};

export const LANES=[ // front to back
 ['places','#f2938c','Places'],['codex','#a9b4c8','Codex'],['claude','#e58a5b','Claude Code'],['sleep','#ee7f78','Sleep'],
 ['voice','#62c07f','Voice notes'],['cal','#6ea8f7','Calendar'],['email','#14b8a6','Email'],['signal','#d9ab3e','Messages'],['notes','#cf8fd9','Notes']];
export const laneZ=k=>(4-LANES.findIndex(l=>l[0]===k))*2;
export const X0=-70,X1=270;

const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(W,H);renderer.setClearColor(0x07090c);document.getElementById('gl').append(renderer.domElement);
const css=new CSS3DRenderer();css.setSize(W,H);document.getElementById('css').append(css.domElement);
export const scene=new THREE.Scene(),cssScene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(FOV,W/H,.1,900);

/* ---- loom cells ---- */
const N=LANES.length*(X1-X0),geo=new THREE.InstancedBufferGeometry();
{const b=new THREE.BoxGeometry(.93,.16,1.5);geo.index=b.index;geo.attributes={position:b.attributes.position,normal:b.attributes.normal}}
const aPos=new Float32Array(N*3),aCol=new Float32Array(N*3),aR=new Float32Array(N*4),aLane=new Float32Array(N);
export const GAP=[147.5,152.5];let n=0;
LANES.forEach(([k,c],li)=>{const col=new THREE.Color(c).convertLinearToSRGB();for(let x=X0;x<X1;x++){
  const r=rnd(li*911+x*3.7),sparse={notes:.5,places:.72,voice:.9}[k]??1;
  aPos.set([x+.5,0,laneZ(k)],n*3);aCol.set([col.r,col.g,col.b],n*3);
  const near=Math.abs(x-6)/300;
  aR.set([.42+.58*rnd(n*1.3+5),rnd(n+9),31.7+near*9+rnd(n*2.1)*3.2,r<sparse?1:.0],n*4);aLane[n]=li;n++}});
geo.setAttribute('aPos',new THREE.InstancedBufferAttribute(aPos,3));geo.setAttribute('aCol',new THREE.InstancedBufferAttribute(aCol,3));
geo.setAttribute('aR',new THREE.InstancedBufferAttribute(aR,4));geo.setAttribute('aLane',new THREE.InstancedBufferAttribute(aLane,1));
geo.instanceCount=n;
export const U={t:{value:0},scan:{value:-999},scanW:{value:5},lane:{value:new Float32Array(9).fill(1)},dim:{value:1},gap:{value:0},gapX:{value:new THREE.Vector2(...GAP)},
  pulse:{value:0},hit:{value:new THREE.Vector4(0,0,0,0)}};
const cells=new THREE.Mesh(geo,new THREE.ShaderMaterial({uniforms:U,transparent:true,
vertexShader:`attribute vec3 aPos,aCol;attribute vec4 aR;attribute float aLane;uniform float t,scan,scanW,gap,pulse;uniform float lane[9];uniform vec2 gapX;uniform vec4 hit;
varying vec3 vC;varying float vA,vD;varying vec3 vN;
mat3 rot(vec3 a){vec3 c=cos(a),s=sin(a);return mat3(c.y*c.z,c.y*s.z,-s.y,s.x*s.y*c.z-c.x*s.z,s.x*s.y*s.z+c.x*c.z,s.x*c.y,c.x*s.y*c.z+s.x*s.z,c.x*s.y*s.z-s.x*c.z,c.x*c.y);}
void main(){float rem=max(0.,aR.z-t);float k=smoothstep(0.,1.6,rem);
 vec3 q=position*mix(1.,1.15,k);q=rot(vec3(aR.y*9.+t*1.7,aR.x*7.+t*1.1,aR.y*5.)*k)*q;
 float L=lane[int(aLane+.5)];
 vec3 w=aPos+vec3((aR.x-.7)*26.*k*min(1.,rem*.25),rem*9.5,((aR.y-.5)*34.-6.)*k*min(1.,rem*.25));
 float land=exp(-max(0.,t-aR.z)*3.)*step(aR.z,t);
 float s=exp(-pow((aPos.x-scan)/scanW,2.));
 float g=(aLane>5.5&&aLane<6.5&&aPos.x>gapX.x&&aPos.x<gapX.y)?gap:0.;
 float h=(abs(aPos.x-hit.x)<hit.w&&abs(aPos.z-hit.y)<.6)?hit.z:0.;
 float wave=pulse*(.5+.5*sin(aPos.x*.35-t*3.+aPos.z*.3));
 w.y+=s*.55*aR.x+land*.25+h*.9;q.y*=1.+s*3.*aR.x+h*4.;
 vC=aCol*(aR.x*.62+.05+land*.9+s*.9+wave*.35)+h*vec3(.75,.6,.3);
 vA=aR.w*L*(1.-g);if(k>.0)vA=mix(vA,step(.02,aR.w)*.95,k);
 vN=normal;vec4 mv=viewMatrix*vec4(w+q,1.);vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
fragmentShader:`varying vec3 vC;varying float vA,vD;varying vec3 vN;uniform float dim;
void main(){if(vA<.01)discard;float sh=vN.y>.5?1.:(vN.z>.5?.55:.36);float f=exp(-max(0.,vD-26.)*.017);
 vec3 bg=vec3(.027,.035,.047);gl_FragColor=vec4(mix(bg,vC*sh,f*vA*dim),1.);}`}));
cells.frustumCulled=false;cells.renderOrder=1;scene.add(cells);

/* ---- floor hairlines: sockets the records land in ---- */
{const v=[];for(let i=0;i<=9;i++){const z=9-i*2;v.push(X0,-.12,z,X1,-.12,z)}
 for(let x=X0;x<=X1;x+=13)v.push(x,-.12,9,x,-.12,-9);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
 const m=new THREE.ShaderMaterial({transparent:true,uniforms:{a:{value:1}},vertexShader:'varying float d;void main(){vec4 m=modelViewMatrix*vec4(position,1.);d=-m.z;gl_Position=projectionMatrix*m;}',
  fragmentShader:'varying float d;uniform float a;void main(){gl_FragColor=vec4(.17,.2,.26,a*exp(-max(0.,d-20.)*.018));}'});
 const l=new THREE.LineSegments(g,m);l.frustumCulled=false;scene.add(l);U.grid=m.uniforms.a}

/* ---- dust ---- */
{const c=2600,v=new Float32Array(c*3);for(let i=0;i<c;i++){v[i*3]=X0+rnd(i)*(X1-X0+60);v[i*3+1]=rnd(i+.3)*110;v[i*3+2]=(rnd(i+.7)-.5)*110}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(v,3));
 const m=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`uniform float t;varying float a;void main(){vec3 q=position;q.y+=sin(t*.25+q.x)*.8;q.x+=sin(t*.2+q.z)*.8;vec4 m=viewMatrix*vec4(q,1.);float d=-m.z;a=.5*smoothstep(1.,8.,d)*exp(-d*.018);gl_PointSize=clamp(90./d,1.2,9.);gl_Position=projectionMatrix*m;}`,
 fragmentShader:`varying float a;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.85,.72,.5)*a*smoothstep(.5,.1,r)*.6,1.);}`});
 const o=new THREE.Points(g,m);o.frustumCulled=false;scene.add(o)}

/* ---- ribbons: glowing threads ---- */
export class Ribbon{constructor(pts,{seg=600,w=.09,color='#d9a64a',glow=9,curve}={}){
  this.curve=curve||new THREE.CatmullRomCurve3(pts,false,'centripetal');const P=[],Q=[],S=[],u=[],ix=[];
  for(let i=0;i<=seg;i++){const a=this.curve.getPoint(i/seg),b=this.curve.getPoint(Math.min(1,i/seg+.0005)),c=this.curve.getPoint(Math.max(0,i/seg-.0005));const d=b.sub(c).normalize();
   for(const s of[-1,1]){P.push(a.x,a.y,a.z);Q.push(d.x,d.y,d.z);S.push(s);u.push(i/seg)}if(i<seg){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('d',new THREE.Float32BufferAttribute(Q,3));
  g.setAttribute('s',new THREE.Float32BufferAttribute(S,1));g.setAttribute('u',new THREE.Float32BufferAttribute(u,1));g.setIndex(ix);
  const c=new THREE.Color(color).convertLinearToSRGB();
  this.u={w:{value:w},glow:{value:glow},c:{value:new THREE.Vector3(c.r,c.g,c.b)},head:{value:0},tail:{value:0},a:{value:1},t:U.t,cp:{value:cam.position},hot:{value:.02}};
  const m=new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
  vertexShader:`attribute vec3 d;attribute float s,u;uniform float w,glow;uniform vec3 cp;varying float v,k,px;void main(){vec3 e=cp-position;float D=length(e);
   vec3 n=normalize(cross(d,e/D));float ww=max(w,D*.0011);px=ww/w;v=s;k=u;gl_Position=projectionMatrix*viewMatrix*vec4(position+n*s*ww*glow,1.);}`,
  fragmentShader:`varying float v,k,px;uniform float head,tail,a,glow,t,hot;uniform vec3 c;void main(){if(k>head||k<tail)discard;float r=abs(v)*glow;
   float core=smoothstep(1.25,.65,r);float g=pow(max(0.,1.-abs(v)),3.)*.34;float h=exp(-(head-k)/hot);
   vec3 o=c*(core*.95+g)+vec3(1.,.9,.7)*core*h*.8+c*g*h*2.2;gl_FragColor=vec4(o*a*smoothstep(tail,tail+.0012,k),1.);}`});
  this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=5;scene.add(this.mesh)}
 set(head,a=1,tail=0){this.u.head.value=head;this.u.tail.value=tail;this.u.a.value=a;this.mesh.visible=a>.003&&head>tail}}
const sp=document.createElement('canvas');sp.width=sp.height=128;{const g=sp.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
 r.addColorStop(0,'rgba(255,240,205,1)');r.addColorStop(.09,'rgba(255,215,140,.95)');r.addColorStop(.22,'rgba(217,166,74,.34)');r.addColorStop(1,'rgba(217,166,74,0)');g.fillStyle=r;g.fillRect(0,0,128,128)}
const spT=new THREE.CanvasTexture(sp);
export const spark=(s=3)=>{const o=new THREE.Sprite(new THREE.SpriteMaterial({map:spT,blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true}));o.scale.setScalar(s);o.renderOrder=6;scene.add(o);return o};

/* ---- camera: monotone cubic through keyed poses ---- */
export const pose=(px,py,pz,lx,ly,lz,ux=0,uy=1,uz=0)=>[px,py,pz,lx,ly,lz,ux,uy,uz];
let CK=[],CT=[];
export function setCamera(keys){CK=keys;CT=keys[0][1].map((_,j)=>{const n=keys.length,d=[],m=[];
  for(let i=0;i<n-1;i++)d.push((keys[i+1][1][j]-keys[i][1][j])/(keys[i+1][0]-keys[i][0]));
  for(let i=0;i<n;i++)m.push(i===0||i===n-1?0:(d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i])));return m})}
export function camAt(t){let i=0;while(i<CK.length-2&&t>CK[i+1][0])i++;const[a,P]=CK[i],[b,Q]=CK[i+1],h=b-a,s=clamp((t-a)/h),s2=s*s,s3=s2*s;
 return P.map((v,j)=>(2*s3-3*s2+1)*v+(s3-2*s2+s)*h*CT[j][i]+(-2*s3+3*s2)*Q[j]+(s3-s2)*h*CT[j][i+1])}
export function applyCam(c,o){c.position.set(o[0],o[1],o[2]);c.up.set(o[6],o[7],o[8]).normalize();c.lookAt(o[3],o[4],o[5]);c.updateMatrixWorld()}

/* ---- panels: HTML laid out in screen pixels at a pose, living in 3D ---- */
const tc=new THREE.PerspectiveCamera(FOV,W/H,.1,900),T=Math.tan(FOV*Math.PI/360);
export const screenPoint=(ps,sx,sy,d)=>{applyCam(tc,ps);const k=2*d*T/H;return new THREE.Vector3((sx-W/2)*k,-(sy-H/2)*k,-d).applyMatrix4(tc.matrixWorld)};
export const panels=[];
export function panel(ps,{x,y,w,h,d=20,s=1,rx=0,ry=0,rz=0,cls='',html=''}){ // x,y = centre on screen
 const el=document.createElement('div');el.className='p '+cls;el.style.width=w+'px';if(h)el.style.height=h+'px';el.innerHTML=html;
 const o=new CSS3DObject(el);applyCam(tc,ps);const k=2*d*T/H*s;o.scale.setScalar(k);o.position.copy(screenPoint(ps,x,y,d));
 o.quaternion.copy(tc.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)));
 const base={p:o.position.clone(),q:o.quaternion.clone(),k};cssScene.add(o);
 const P={el,o,base,$:s=>el.querySelector(s),$$:s=>[...el.querySelectorAll(s)],
  set(a,{x=0,y=0,z=0,s=1,rx=0,ry=0,rz=0}={}){o.visible=a>.004;if(!o.visible)return;el.style.opacity=a>.996?1:a;
   o.position.copy(new THREE.Vector3(x,-y,z).multiplyScalar(k).applyQuaternion(base.q)).add(base.p);o.scale.setScalar(k*s);
   o.quaternion.copy(base.q);if(rx||ry||rz)o.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)))}};
 panels.push(P);return P}
export const io=(t,a,b,din=.55,dout=.4)=>Math.min(p(t,a,din),1-p(t,b-dout,dout,E.in));
export function draw(t){U.t.value=t;const c=camAt(t);c[0]+=Math.sin(t*.31)*.12;c[1]+=Math.sin(t*.43+1)*.1;applyCam(cam,c);renderer.render(scene,cam);css.render(cssScene,cam)}
export const type=(s,t,a,d)=>s.slice(0,Math.round(s.length*clamp((t-a)/d)));
