// How surfaces look: textures made once at start-up on the graphics chip (nothing to download), and the materials that use them.
import * as THREE from 'three';

// Each layer: metres covered by one repeat. `far` layers are looked up by number in the shaders below.
export const LAYER = { plaster: 0, concrete: 1, brick: 2, stone: 3, asphalt: 4, soil: 5, grass: 6, paver: 7, slab: 8, metal: 9, macro: 10, bark: 11 };
const COUNT = 12;

const BAKE = `
precision highp float; varying vec2 vUv; uniform int L; uniform int part;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
// noise that repeats after n cells, so the texture tiles
float n1(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 a=mod(i,n),b=mod(i+1.,n);return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y);}
float fbm(vec2 u,float n,float s){float v=0.,a=.5;for(int i=0;i<6;i++){v+=a*n1(u*n+s*float(i+1)*0.,n);a*=.5;n*=2.;}return v/.984;}
float fb(vec2 u,float n,float s){return fbm(fract(u+vec2(s*.371,s*.713)),n,s);}
vec4 cells(vec2 u,float n){vec2 p=u*n,i=floor(p),f=fract(p);float a=9.,b=9.;vec2 id=vec2(0.);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,n),o=h2(c+7.3)*.86+.07;float d=length(g+o-f);if(d<a){b=a;a=d;id=c;}else if(d<b)b=d;}return vec4(a,b-a,h1(id),h1(id+31.7));}
float crack(vec2 u,float n,float w){vec2 q=u+.035*(vec2(fb(u,6.,1.),fb(u,6.,2.))-.5);return smoothstep(0.,w,cells(fract(q),n).y);}
// surface: rgb = colour factor (.5 leaves the wall colour alone), a = roughness; height in h
vec4 surf(vec2 u,out float h){
  vec3 c=vec3(.5);float r=.85;h=0.;
  if(L==0){ // painted plaster: trowel waves, grain, hairline cracks, flaked spots
    float w=fb(u,4.,1.),g=fb(u,64.,2.),f=fb(u,9.,3.),k=crack(u,3.,.012),fl=smoothstep(.73,.76,f+.10*(g-.5));
    h=w*.9+g*.20-fl*.18-(1.-k)*.05;c*=.93+.14*w;c*=.95+.10*g;c=mix(c,vec3(.41,.39,.36),fl*.55);c*=mix(.91,1.,k);r=.80+.12*g+fl*.08;
  }else if(L==1){ // concrete: board lines, pores
    float w=fb(u,3.,4.),g=fb(u,80.,5.);vec4 p=cells(u,70.);float pore=smoothstep(.15*p.z,.02,p.x)*step(.80,p.w),ln=smoothstep(.0,.006,abs(fract(u.y*4.)-.5)*.25);
    h=w*.5+g*.25-pore*.8-(1.-ln)*.25;c*=.80+.36*w;c*=.92+.16*g;c*=1.-.28*pore;c*=mix(.86,1.,ln);r=.88;
  }else if(L==2){ // brick: 4 bricks by 8 courses
    vec2 p=u*vec2(4.,8.);float row=floor(p.y);p.x+=mod(row,2.)*.5;vec2 i=vec2(mod(floor(p.x),4.),mod(row,8.)),f=fract(p);float g=fb(u,48.,6.),e=.012*(fb(u,24.,7.)-.5);vec2 d=min(f,1.-f)*vec2(.34,.11);float m=smoothstep(.004,.010,min(d.x,d.y)+e);
    h=m*1.+g*.25;c=mix(vec3(.46,.44,.41)*.9,vec3(.5)*(.72+.56*h1(i+3.))*mix(vec3(1.),vec3(1.06,.97,.92),h1(i+9.)),m);c*=.86+.28*g;r=.88;
  }else if(L==3){ // rubble stone
    vec2 q=u+.02*(vec2(fb(u,10.,1.),fb(u,10.,2.))-.5);vec4 p=cells(fract(q),6.);float m=smoothstep(.03,.13,p.y),g=fb(u,40.,8.);h=m*(1.+.6*p.z)-p.x*.4+g*.3;c=mix(vec3(.24,.22,.19),vec3(.5,.47,.42)*(.7+.6*p.z),m);c*=.8+.4*g;r=.92;
  }else if(L==4){ // asphalt: small stones, worn patches, cracks
    vec4 p=cells(u,110.);float g=fb(u,30.,9.),w=fb(u,3.,3.),st=smoothstep(.52,.2,p.x),k=crack(u,2.,.010),big=smoothstep(.45,.62,w);k=mix(1.,k,big);
    h=st*.55+g*.35-(1.-k)*.8;c=vec3(.5)*(.70+.46*st*p.z+.22*g);c*=.92+.2*w;c*=mix(.52,1.,k);r=.93-.10*st;
  }else if(L==5){ // dry soil: grit, pebbles, soft hollows
    float w=fb(u,5.,2.),g=fb(u,70.,3.);vec4 p=cells(u,38.);float pb=smoothstep(.34*p.z,.12*p.z,p.x)*step(.70,p.w);h=w*1.1+g*.45+pb*.7;c=vec3(.5)*(.72+.36*w+.22*g);c=mix(c,vec3(.60,.57,.52)*(.7+.6*p.z),pb*.8);r=.97;
  }else if(L==6){ // short dry grass seen from above: many thin strokes
    float b=0.,t=0.;for(int k=0;k<5;k++){float a=float(k)*1.17+.4;float n=34.;vec2 q=u*n;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 i=floor(q)+vec2(x,y),c0=mod(i,n);vec2 o=h2(c0+float(k)*17.)-.5;float th=a+(h1(c0+float(k)*5.)-.5)*2.6;vec2 d=q-i-.5-o*.9,ax=vec2(cos(th),sin(th));float s=dot(d,ax),w=abs(dot(d,vec2(-ax.y,ax.x))+s*s*.25);float l=(1.-smoothstep(.05,.13,w))*(1.-smoothstep(.55,.95,abs(s)));if(l*(float(k)+1.)>b){b=l*(float(k)+1.);t=h1(c0+float(k)*3.);}}}
    b/=5.;float w=fb(u,5.,4.);h=b*1.2;c=mix(vec3(.23,.21,.15),mix(vec3(.46,.50,.27),vec3(.66,.61,.38),t*t),smoothstep(.0,.35,b))*(.72+.5*b)*(.85+.3*w);r=.95;
  }else if(L==7){ // paving stones, 8 by 16
    vec2 p=u*vec2(8.,16.);float row=floor(p.y);p.x+=mod(row,2.)*.5;vec2 i=vec2(mod(floor(p.x),8.),mod(row,16.)),f=fract(p),d=min(f,1.-f)*vec2(.24,.12);float g=fb(u,60.,6.),m=smoothstep(.001,.007,min(d.x,d.y));h=m*.9+g*.2;c=vec3(.5)*mix(.62,.86+.28*h1(i),m)*(.88+.24*g);r=.88;
  }else if(L==8){ // concrete slabs, 4 by 4
    vec2 p=u*4.,i=mod(floor(p),4.),f=fract(p),d=min(f,1.-f)*.4;float g=fb(u,60.,7.),w=fb(u,4.,2.),m=smoothstep(.002,.009,min(d.x,d.y));h=m*.9+g*.2+.3*h1(i+2.);c=vec3(.5)*mix(.55,.88+.2*h1(i),m)*(.86+.28*g*w*2.);r=.88;
  }else if(L==9){ // painted sheet metal: scratches, rust blooms
    float w=fb(u,5.,8.),g=fb(u,60.,9.),s=fb(u*vec2(1.,1.),40.,2.),ru=smoothstep(.60,.72,w+.12*(g-.5));h=g*.10+ru*.25;c*=.94+.12*g;c=mix(c,vec3(.36,.22,.13)*(.7+.7*g),ru*.75);r=.52+.35*ru+.08*s;
  }
  else if(L==11){ // bark: long upright cracks
    float w=fb(u,4.,3.),n=fb(u*vec2(1.,1.),12.,5.);vec2 q=vec2(u.x+.03*(w-.5),u.y);float g=fb(u,48.,7.);vec2 z=vec2(q.x*22.+1.6*fb(u,5.,8.),q.y*4.);float v=abs(fract(z.x)-.5)*2.;float m=smoothstep(.0,.55,v+.35*(n-.5));h=m*.9+g*.35;c=vec3(.5)*(.52+.55*m)*(.8+.4*g)*(.85+.3*w);r=.95;
  }
  return vec4(c,r);
}
void main(){
  if(L==10){gl_FragColor=vec4(fb(vUv,4.,1.),fb(vUv,8.,2.),fb(vUv,16.,3.),h1(floor(vUv*256.)));return;}
  float h;vec4 s=surf(vUv,h);if(part==0){gl_FragColor=s;return;}
  float e=1./1024.,hx,hy;surf(fract(vUv+vec2(e,0.)),hx);surf(fract(vUv+vec2(0.,e)),hy);
  gl_FragColor=vec4(clamp(vec2(h-hx,h-hy)*4.+.5,0.,1.),h*.5,1.);
}`;

export const textures = { tA: { value: null }, tN: { value: null } };
export function bake(renderer, size = 1024) {
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { L: { value: 0 }, part: { value: 0 } }, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: BAKE, depthTest: false, depthWrite: false, toneMapped: false }));
  const s = new THREE.Scene(), cam = new THREE.Camera(); quad.frustumCulled = false; s.add(quad);
  const make = format => new THREE.WebGLArrayRenderTarget(size, size, COUNT, { format, type: THREE.UnsignedByteType, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false, anisotropy: Math.min(4, renderer.capabilities.getMaxAnisotropy()) });
  const A = make(THREE.RGBAFormat), N = make(THREE.RGBAFormat), old = renderer.getRenderTarget();
  for (const [rt, part] of [[A, 0], [N, 1]]) for (let i = 0; i < COUNT; i++) { quad.material.uniforms.L.value = i; quad.material.uniforms.part.value = part; rt.texture.generateMipmaps = i === COUNT - 1; renderer.setRenderTarget(rt, i); renderer.render(s, cam); }
  renderer.setRenderTarget(old); quad.geometry.dispose(); quad.material.dispose();
  textures.tA.value = A.texture; textures.tN.value = N.texture;
}

// Shared by all surfaces. vW: place in metres, vNw: direction the face looks, vColor.a: height above the ground / 12.75 m
const HEAD = `
vec3 vW,vNw;uniform highp sampler2DArray tA;uniform highp sampler2DArray tN;
vec3 gT,gB,gN;vec2 gU;vec3 gBump;float gR;
vec4 mac(vec2 p){return texture(tA,vec3(p,10.));}
vec3 S(float r,float g,float b){return pow(vec3(r,g,b)/255.,vec3(2.2));}
float h21(vec2 p){p=mod(p,512.);p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float spread(vec2 p){return vn(p)*.5+vn(p*2.03+7.)*.27+vn(p*4.1+3.)*.15+vn(p*8.3)*.08;} // the same places for grass and bare earth as before
float hs(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void frame(){gN=normalize(vNw);if(abs(gN.y)>.75){gT=vec3(1.,0.,0.);gB=vec3(0.,0.,-1.);gU=vec2(vW.x,-vW.z);}else{gT=normalize(vec3(gN.z,0.,-gN.x));gB=vec3(0.,1.,0.);gU=vec2(dot(vW.xz,gT.xz),vW.y);}}
vec3 tex(float l,float m,float k,vec2 u){vec3 q=vec3(u/m,l);vec4 a=texture(tA,q);vec2 n=texture(tN,q).xy-.5;gBump.xy+=n*k;gR=a.a;return a.rgb*2.;}
// a room behind an opening: floor, ceiling, side walls and a back wall with shelves. Purely invented, as before (it was plain black)
vec3 room(vec2 u,float cell,float deep,float shop){
  vec3 V=normalize(vW-cameraPosition),d=vec3(dot(V,gT),V.y,-abs(dot(V,gN)));float id=floor(u.x/cell);vec3 p=vec3(fract(u.x/cell)*cell,mod(max(vColor.a*12.75-.1,0.),3.1),0.);
  vec3 t=vec3(((d.x>0.?cell:0.)-p.x)/d.x,((d.y>0.?2.9:0.)-p.y)/d.y,-deep/d.z);float m=min(t.x,min(t.y,t.z));vec3 q=p+d*m;float r=hs(vec2(id,7.)),light=.9-.25*(-q.z/deep);vec3 c;
  if(m==t.z){float s=q.y*2.6,i=floor(q.x*4.5);float shelf=smoothstep(.06,.0,abs(fract(s)-.06));vec3 g=.5+.5*cos(6.28*(hs(vec2(i,floor(s))+id)+vec3(0.,.33,.67)));g=mix(vec3(dot(g,vec3(.33))),g,.45)*vec3(1.1,1.,.85);float has=step(.35,hs(vec2(i+3.,floor(s)+id)))*step(fract(s),.35+.5*hs(vec2(i,floor(s)*3.)))*step(.12,q.y)*step(q.y,2.3);c=mix(vec3(.20,.18,.15),g*.30+.05,has*shop*step(.25,r));c=mix(c,vec3(.10,.08,.06),shelf*shop*step(.25,r));}
  else if(m==t.y)c=d.y>0.?vec3(.26,.25,.23):vec3(.15,.12,.10);else c=mix(vec3(.20,.18,.15),vec3(.15,.17,.16),r);
  return c*light*(.22+.62*exp(q.z*.8));}
`;
const wallWear = (k = 1) => `float hg=vColor.a*12.75;vec4 m1=mac(gU*vec2(.31,.021)+hs(floor(gN.xz*7.))),m2=mac(gU*.043+gN.xz*3.1),m3=mac(gU*.19);
 float streak=smoothstep(.53,.74,m1.b*.55+m1.g*.45)*smoothstep(.35,.60,m2.r);c=mix(c,c*vec3(.55,.52,.47),streak*${(.62 * k).toFixed(2)});
 c*=mix(.88,1.05,m2.g);float sp=(1.-smoothstep(.05,.75+.7*m3.r,hg));c=mix(c,S(134.,112.,86.)*.8,sp*${(.55 * k).toFixed(2)}*smoothstep(.25,.6,m3.g+.25*sp));c*=mix(.62,1.,smoothstep(-.05,.42,hg));`;
const SURF = {
  wall: `c*=.90;c*=tex(0.,3.1,1.3,gU+.06*mac(gU*.07).rg);${wallWear()}`,
  paint: `c*=mix(1.,dot(tex(0.,3.1,1.3,gU+.06*mac(gU*.07).rg),vec3(.30,.59,.11)),.85);${wallWear(.5)}`, // a painted wall whose colour stays the colour seen (hand-measured houses)
  // old plaster that has gone black in long runs from the top and in patches
  damp: `c*=mix(1.,dot(tex(0.,3.1,1.3,gU+.06*mac(gU*.07).rg),vec3(.30,.59,.11)),.85);{vec4 q1=mac(gU*vec2(.37,.03)+hs(floor(gN.xz*7.))),q2=mac(gU*.11+.4),q3=mac(gU*.6);float k=smoothstep(.42,.66,q1.b*.45+q2.r*.4+q3.g*.15);c=mix(c,c*vec3(.30,.29,.27),k*.85);}${wallWear(.8)}`,
  // rolling shutter: level ribs, clean apart from dust at its foot
  shutter: `{float s1=vW.y*11.*6.2832,k=1.-smoothstep(.15,.6,fwidth(s1)/6.28);gBump.y+=cos(s1)*.55*k;c*=.86+.14*sin(s1)*k;float v=mac(gU*.13).g;c*=mix(.88,1.08,v);c=mix(c,S(134.,112.,86.)*.8,.35*(1.-smoothstep(.0,.5+.5*v,vColor.a*12.75)));gR=.6;}`,
  concrete: `c*=1.18*tex(1.,2.4,1.2,gU);${wallWear(.8)}`,
  plain: `{c*=mix(vec3(1.),tex(0.,1.1,.45,gU),.6);gR=.62;c*=mix(.75,1.,smoothstep(-.05,.35,vColor.a*12.75));}`,
  // rolling shutters have level ribs; on sheet roofs the waves run down the slope
  rib: `bool ro=abs(gN.y)>.25;vec2 sl=length(gN.xz)>.02?normalize(vec2(gN.z,-gN.x)):vec2(1.,0.);float s1=(ro?dot(vW.xz,sl)*9.:vW.y*11.)*6.2832,k=1.-smoothstep(.15,.6,fwidth(s1)/6.28),w1=cos(s1)*.55*k;c*=mix(vec3(1.),tex(9.,1.7,.5,gU),.85);if(ro)gBump.xy+=vec2(dot(sl,gT.xz),dot(sl,gB.xz))*w1;else gBump.y+=w1;c*=.84+.16*sin(s1)*k;c*=mix(.7,1.,smoothstep(0.,.4,vColor.a*12.75));`,
  glass: `vec2 w=gU/vec2(.62,3.05);float r=hs(floor(w)+gN.xz);c=room(gU,1.55,2.2,0.)*.8;float cur=step(.55,r);vec3 cl=mix(vec3(.40,.33,.24),.33+.22*cos(6.28*(r*3.+vec3(0.,.33,.67))),.22);c=mix(c,cl*(.20+.06*sin(gU.x*55.)+.04*sin(gU.x*23.)),cur*.85);gR=.07;`,
  ground: `vec4 m1=mac(vW.xz*.011),m2=mac(vW.xz*.067+.3),m3=mac(vW.xz*.31);vec3 so=tex(5.,2.7,1.2,gU)*mix(S(172.,140.,104.),S(140.,112.,82.),m2.r),b0=gBump;gBump=vec3(0.);vec3 gr=tex(6.,1.7,1.3,gU)*mix(S(158.,147.,102.),S(126.,130.,80.),m2.g)*1.2;float a=smoothstep(.42,.62,spread(vW.xz*.09)+.30*(m3.g-.5));c=mix(so,gr,a);gBump=mix(b0,gBump,a);gR=.96;c*=.86+.28*m1.g;`,
  dust: `vec4 m1=mac(vW.xz*.021),m2=mac(vW.xz*.13+.3);c=tex(5.,2.3,1.1,gU)*mix(S(168.,148.,121.),S(139.,120.,98.),m1.r*.5+m2.r*.5);c=mix(c,c*S(222.,190.,170.)*1.5,smoothstep(1080.,1200.,vW.x)*.7);gR=.97;`,
  asphalt: `vec4 m1=mac(vW.xz*.017),m2=mac(vW.xz*.11),m3=mac(vW.xz*.45);c=tex(4.,1.5,1.0,gU)*mix(S(126.,122.,116.),S(96.,95.,93.),m1.r);c=mix(c,S(160.,143.,118.)*(.8+.4*m3.g),smoothstep(.54,.74,m2.r*.6+m1.g*.4+.10*(m3.r-.5))*.55);float pt=smoothstep(.70,.705,m1.b);c*=mix(1.,.80,pt);gR=.92-.05*pt;`,
  paving: `c=tex(7.,1.92,1.1,gU)*mix(S(148.,145.,138.),S(124.,119.,110.),mac(vW.xz*.05).r);c*=mix(.86,1.08,mac(vW.xz*.23).g);`,          // the same grey stones without the yellow lines: Seminary Hills Road
  paver: `c=tex(7.,1.92,1.1,gU)*mix(S(150.,146.,137.),S(128.,122.,111.),mac(vW.xz*.05).r);{vec2 g=vec2(vW.x+vW.z,vW.x-vW.z)/7.,d=abs(fract(g)-.5);float w=length(fwidth(vW.xz))/7.;c=mix(c,S(176.,142.,86.),(1.-smoothstep(.03,.03+w,min(d.x,d.y)))*.75);}`,
  footpath: `c=tex(8.,1.6,1.1,gU)*mix(S(172.,165.,152.),S(132.,122.,107.),mac(vW.xz*.06).r);`,
  plaza: `vec2 p=vW.xz/7.;p.x+=mod(floor(p.y),2.)*.5;vec2 q=vec2(fract(p.x)-.5,fract(p.y));float a=abs(fract(length(q*vec2(1.,.8))*7.)-.5);c=mix(S(186.,173.,148.),S(158.,145.,122.),mac(vW.xz*.025).r);c*=mix(.8,1.,smoothstep(.02,.08+length(fwidth(vW.xz))*1.3,a));c*=tex(1.,2.4,.6,gU)*1.05;`,
  pavers: `c=mix(vec3(dot(c,vec3(.30,.59,.11))),c,.66);c*=tex(7.,1.92,1.1,gU);c*=mix(.82,1.02,mac(vW.xz*.23).g);`,          // interlocking pavers in the colour given: Futala Road
  clad: `c*=tex(2.,1.36,1.2,gU*vec2(1.,1.5454));${wallWear(.8)}`,
  // worn concrete of a lane in the colour given, dry and wet: the photographed lane in Surendragarh
  lane: `{float a=dot(tex(4.,1.5,.8,gU),vec3(.30,.59,.11));vec4 m1=mac(vW.xz*.05),m2=mac(vW.xz*.31);c*=(.30+.72*a)*mix(.80,1.12,m1.r)*mix(.90,1.08,m2.g);gR=.95;}`,
  wet: `{float a=dot(tex(4.,1.5,.4,gU),vec3(.30,.59,.11));vec4 m2=mac(vW.xz*.55);c*=(.45+.5*a)*mix(.8,1.1,m2.g);gR=mix(.2,.5,smoothstep(.42,.62,m2.r));gBump*=.4;}`,
  oldbrick: `c*=tex(2.,.7,1.2,gU*vec2(1.,1.5454));${wallWear(.8)}`, // bricks at their real size, courses of 8 cm: the same lane
  room: `if(abs(gN.y)<.5){c=room(gU,3.1,3.4,1.);gR=.9;}`, // the inside of an open shop
  bark: `vec3 an=abs(gN);gU=vec2(an.x>an.z?vW.z:vW.x,vW.y);c*=tex(11.,1.1,1.5,gU);c*=mix(.7,1.,smoothstep(0.,.5,vColor.a*12.75));c*=mix(.85,1.15,mac(vW.xz*.05).r);`,
  stone: `c=tex(3.,2.3,1.6,gU)*S(214.,202.,182.);c*=mix(.8,1.1,mac(gU*.06).r);c*=mix(.65,1.,smoothstep(0.,.4,vColor.a*12.75));`,
};
export function surface(kind, opt = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, ...opt });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, textures);
    const own = SURF[kind];
    s.fragmentShader = s.fragmentShader.replace('#include <color_pars_fragment>', `#include <color_pars_fragment>${HEAD}`)
      .replace('#include <color_fragment>', `vW=cameraPosition-vViewPosition*mat3(viewMatrix);vNw=vNormal*mat3(viewMatrix);frame();gBump=vec3(0.);gR=roughness;vec3 c=vColor.rgb*vColor.rgb;${own || ''}diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>', own ? 'float roughnessFactor=gR;' : 'float roughnessFactor=roughness;')
      .replace('#include <normal_fragment_maps>', own ? `{float fd=gl_FrontFacing?1.:-1.;vec3 nn=normalize(gN*fd+gT*gBump.x+gB*gBump.y);normal=normalize((viewMatrix*vec4(nn,0.)).xyz);}` : '');
  };
  m.customProgramCacheKey = () => 'look-' + kind; return m;
}

// ------------------------------------------------------------- light
// Three shadow pictures: [0] the sun close by, [1] the sun farther out (redrawn only now and then), [2] straight down from the sky:
// how much sky a spot sees, which darkens the space under awnings and trees and beside walls.
const chunk = THREE.ShaderChunk, plainLights = chunk.lights_fragment_begin, at = plainLights.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'), stop = plainLights.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
chunk.lights_fragment_begin = `float skyVis=1.;\n${plainLights.slice(0, at)}
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3 && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  vec3 sW = cameraPosition - vViewPosition * mat3( viewMatrix ), sN = normalize( vNormal ) * mat3( viewMatrix );
  #define SUNAT(i) ( directionalShadowMatrix[ i ] * vec4( sW + sN * directionalLightShadows[ i ].shadowNormalBias, 1. ) )
  vec4 vSC[ 3 ]; vSC[ 0 ] = SUNAT( 0 ); vSC[ 1 ] = SUNAT( 1 ); vSC[ 2 ] = SUNAT( 2 );
  if ( receiveShadow ) {
    #define SUNSHADOW(i) getShadow( directionalShadowMap[ i ], directionalLightShadows[ i ].shadowMapSize, directionalLightShadows[ i ].shadowIntensity, directionalLightShadows[ i ].shadowBias, directionalLightShadows[ i ].shadowRadius, vSC[ i ] )
    vec2 e0 = abs( vSC[ 0 ].xy - .5 ), e1 = abs( vSC[ 1 ].xy - .5 ), e2 = abs( vSC[ 2 ].xy - .5 );
    float k0 = smoothstep( .44, .495, max( e0.x, e0.y ) ), k1 = smoothstep( .42, .495, max( e1.x, e1.y ) ), k2 = smoothstep( .36, .49, max( e2.x, e2.y ) ), sh = 1.;
    if ( k0 < 1. ) sh = SUNSHADOW( 0 );
    if ( k0 > 0. ) sh = mix( sh, mix( SUNSHADOW( 1 ), 1., k1 ), k0 );
    directLight.color *= sh;
    #ifdef LEAF
    skyVis = 1.3;
    #else
    if ( k2 < 1. ) { float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2, s = 0.; vec3 q = vSC[ 2 ].xyz; q.z += directionalLightShadows[ 2 ].shadowBias; vec2 rr = directionalLightShadows[ 2 ].shadowRadius / directionalLightShadows[ 2 ].shadowMapSize;
      for ( int i = 0; i < 6; i ++ ) s += texture( directionalShadowMap[ 2 ], vec3( q.xy + vogelDiskSample( i, 6, phi ) * rr, q.z ) );
      skyVis = mix( mix( .46, 1., s / 6. ), 1., k2 ); }
    #endif
  }
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#else
${plainLights.slice(at, stop)}
#endif
${plainLights.slice(stop)}`;
// These places in the shadow pictures are worked out per pixel: carrying them on every corner of three million triangles costs far more
const one = '#if NUM_DIR_LIGHT_SHADOWS != 3\n', sm = chunk.shadowmap_pars_fragment, vary = /varying vec4 vDirectionalShadowCoord\[ NUM_DIR_LIGHT_SHADOWS \];/;
if (!vary.test(sm)) throw new Error('three.js changed: look.js needs a look');
chunk.shadowmap_pars_vertex = one + chunk.shadowmap_pars_vertex + '\n#endif'; chunk.shadowmap_vertex = one + chunk.shadowmap_vertex + '\n#endif';
chunk.shadowmap_pars_fragment = sm.replace(vary, m => `${one}${m}\n#else\nuniform mat4 directionalShadowMatrix[ 3 ];\n#endif`);
chunk.aomap_fragment += '\nreflectedLight.indirectDiffuse *= skyVis; reflectedLight.indirectSpecular *= mix( .35, 1., skyVis );';
