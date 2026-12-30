// Moteur de rendu (WebGL) : sol, ciel, ombres et particules. Deux calques entourent le calque des personnages :
//   derrière = paysage + traces au sol ; devant = particules, rayons de lumière, brume.
// Tout ce qui change d'un monde à l'autre vient de mondes.js : ici, rien n'est propre à un monde sauf les motifs de sol (`ground`).
const NOISE = `
float h1(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}`;
const QUAD = `#version 300 es
layout(location=0) in vec2 q;void main(){gl_Position=vec4(q,0,1);}`;
// Ce qui ne bouge pas dans le sol, calculé une seule fois par salle dans deux images (repère de l'arène : `BOX`), puis relu à chaque affichage.
//   a : r = teinte du sol, g et b = où passent les parties animées (selon le monde), a = irrégularité du bord ; b : r = ombre portée des pierres, g = pénombre à leur pied.
const BOX = [-24, -90, 368, 1336];
const STILL = `#version 300 es
precision highp float;layout(location=0) out vec4 oa;layout(location=1) out vec4 ob;
uniform vec2 R;uniform float seed,Y;uniform vec4 bx;uniform int K,nw;uniform vec4 wa[16];
${NOISE}
float box(vec2 p,vec2 c,vec2 b){vec2 d=abs(p-c)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
vec2 w0(vec2 p){vec2 e=p/vec2(58.,58.);e.x+=.5*mod(floor(e.y),2.);return e;}
vec3 still(vec2 p){
  vec2 s=mat2(.8,.6,-.6,.8)*p+seed*91.;float big=fbm(s*.009),v,m=0.,n=0.;
  if(K==0){float w=fbm(s*.018)*34.,r=sin((p.y+w+p.x*.22)*.62);v=.5+(big-.5)*1.5+r*.075*smoothstep(.25,.7,vn(s*.013+4.));} // sable : longues ondulations, rides fines
  else if(K==1){vec2 q=p+seed*91.,e=q/46.+vec2(.5*mod(floor(q.y/46.),2.),0.),g=abs(fract(e)-.5);float j=smoothstep(.475,.5,max(g.x,g.y));v=.5+(big-.5)*.9+(h1(floor(e))-.5)*.22-j*.28*vn(s*.05);} // dalles sous l'eau
  else if(K==2)v=.62+(fbm(s*.011+vec2(0,big))-.5)*1.5; // neige
  else if(K==4){ // dalles usées, ensablées
    vec2 e=w0(p),f=abs(fract(e)-.5);float j=smoothstep(.46,.5,max(f.x,f.y)),h=h1(floor(e));
    v=.5+(big-.5)*.8+(h-.5)*.3-j*.42;float r=length(fract(e)-.5);v-=step(.86,h)*(smoothstep(.03,.0,abs(r-.3))+smoothstep(.03,.0,abs(r-.17)))*.3; // cercles gravés
    v=mix(v,.86+.1*sin(p.y*.5+fbm(s*.03)*20.),smoothstep(.56,.74,fbm(s*.014+3.))*.85);
  }else if(K==5){float d=fbm(s*.012)*5.+p.y*.012;v=.42+(big-.5)*1.3+.13*sin(d*22.)*smoothstep(.3,.7,vn(s*.02));m=smoothstep(.022,.0,abs(fbm(s*.021+9.)-.5));} // terre creusée par le ver : anneaux, veines d'ambre
  else if(K==6){float b=vn(vec2(s.x*.5+sin(s.y*.1)*2.,s.y*.13)),e=fbm(s*.016+5.);m=smoothstep(.52,.6,e);v=.5+(big-.5)*1.2+(b-.5)*.3;n=smoothstep(.03,.0,abs(e-.51));} // tourbe : mousse, et où sont les mares
  else if(K==7){ // basalte en dalles, et les joints où coule la lave
    vec2 q=s*.03,i=floor(q),f=fract(q);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 n=vec2(x,y);float d=length(n+vec2(h1(i+n),h1(i+n+7.))*.8+.1-f);if(d<a){b=a;a=d;}else b=min(b,d);}
    v=.42+(big-.5)*.9+(h1(i)-.5)*.1-.3*smoothstep(.16,.05,b-a);m=smoothstep(.11,.0,b-a);n=big;
  }else if(K==8){ // coton : bosses rondes éclairées par le dessus
    vec2 q=p*.02+seed*9.;q+=1.1*vec2(vn(p*.017),vn(p*.017+7.));float a=0.;for(int n=0;n<3;n++){vec2 u=q*(1.+float(n)*.7)+float(n)*3.7,i=floor(u),f=fract(u)-.5;a=max(a,(.5-length((f-.25*(vec2(h1(i),h1(i+5.))-.5))/vec2(1.,.75)))*1.7+f.y*-.35);}
    v=.45+a*.75+(big-.5)*.7;
  }else if(K==9){ // eau noire : étoiles, constellations
    v=.35+(big-.5)*1.1;vec2 c=floor(p/64.),o=fract(p/64.);vec2 a=vec2(h1(c+seed),h1(c+9.+seed))*.7+.15,b=vec2(h1(c+vec2(1,0)+seed),h1(c+vec2(1,0)+9.+seed))*.7+.15+vec2(1,0),z=b-a,w=o-a;float k=clamp(dot(w,z)/dot(z,z),0.,1.),d=length(w-z*k);
    v+=.35*smoothstep(.014,.0,d)*step(.4,h1(c+2.));m=smoothstep(.05,.0,length(w));
  }else{float b=vn(vec2(s.x*.55+sin(s.y*.1)*2.,s.y*.11));v=.42+(big-.5)*1.3+(b-.5)*.26;} // herbe
  return vec3(v,m,n);
}
void main(){
  vec2 p=bx.xy+gl_FragCoord.xy/R*bx.zw,w=p+vec2(0,Y);vec3 g=still(w);oa=vec4((g.x+.5)*.4,g.yz,vn(w*.06+seed));
  float sh=0.,ao=0.; // longues ombres du soleil bas, et pénombre au pied des pierres
  for(int i=0;i<nw;i++){vec2 d=vec2(.86,-.52),m=(wa[i].xy-p)/d,n=(wa[i].xy+wa[i].zw-p)/d,lo=min(m,n),hi=max(m,n);float u=max(max(lo.x,lo.y),0.),v=min(min(hi.x,hi.y),52.);sh=max(sh,smoothstep(0.,9.,v-u)*(1.-u/52.*.6));if(wa[i].z>0.)ao=max(ao,smoothstep(17.,-3.,box(p,wa[i].xy+wa[i].zw*.5,wa[i].zw*.5-3.)+(vn(w*.11)-.5)*11.));}
  ob=vec4(sh*.5*(.85+.3*vn(w*.07)),ao*.42,0.,1.);
}`;
// Le bruit, dessiné une fois dans une image qui se répète : tout ce qui bouge (vent, brume, rayons) le relit au lieu de le recalculer.
const CLOUD = `#version 300 es
precision highp float;out vec4 o;
float h1(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float tn(vec2 p,float n){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(mod(i,n)),h1(mod(i+vec2(1,0),n)),f.x),mix(h1(mod(i+vec2(0,1),n)),h1(mod(i+vec2(1,1),n)),f.x),f.y);}
void main(){vec2 p=gl_FragCoord.xy/16.;o=vec4(tn(p,32.)*.55+tn(p*2.+7.,64.)*.28+tn(p*4.+3.,128.)*.17,tn(p,32.),0,1);}`;
const READ = "uniform sampler2D N;float fb(vec2 p){return texture(N,p/32.).r;}float vt(vec2 p){return texture(N,p/32.).g;}";
const BACK = `#version 300 es
precision highp float;out vec4 o;
uniform vec2 R;uniform vec3 V;uniform float t,on,seed,cam,Y,up,dn,old;uniform int K,Z,nz;uniform vec3 C[8];uniform vec4 bx;uniform vec3 zo[8];uniform sampler2D S0,S1;
${NOISE}
${READ}
const vec2 A=vec2(320,576);
float box(vec2 p,vec2 c,vec2 b){vec2 d=abs(p-c)-b;return length(max(d,0.))+min(max(d.x,d.y),0.);}
// le plateau, le pont vers la salle suivante (up), celui d'où l'on vient (dn) et la salle quittée (old)
float plate(vec2 p){float d=box(p,A*.5,A*.5+7.);if(up>.01)d=min(d,box(p,vec2(160,-40.*up),vec2(30,40.*up+4.)));if(dn>.01)d=min(d,box(p,vec2(160,576.+40.*dn),vec2(30,40.*dn+4.)));if(old>.01)d=min(d,box(p,A*.5+vec2(0,656),A*.5+7.));return d;}
float caustic(vec2 p){p=mod(p,6.2831853)-250.;vec2 i=p;float c=1.;for(int n=0;n<3;n++){float a=t*.45*(1.-.28*float(n));i=p+vec2(cos(a-i.x)+sin(a+i.y),sin(a-i.y)+cos(a+i.x));c+=1./length(vec2(p.x/(sin(i.x+a)/.012),p.y/(cos(i.y+a)/.012)));}c/=3.;c=1.17-pow(c,1.4);return pow(abs(c),7.);}
vec3 ground(vec2 p,vec4 k){ // k : ce qui ne bouge pas (voir STILL) ; ici, seulement ce qui vit
  vec2 s=mat2(.8,.6,-.6,.8)*p+seed*91.;float v=k.r*2.5-.5,m=k.g,n=k.b;
  if(K==0)v+=.5*smoothstep(.62,.95,fb(vec2(p.x*.008-t*.32,p.y*.034))); // voiles de sable poussés par le vent
  else if(K==1)v+=min(caustic(p*.05),1.2)*.55;
  else if(K==2)v+=.35*smoothstep(.6,.95,fb(vec2(p.x*.01-t*.2,p.y*.03+t*.05)));
  else if(K==5)v+=m*(.55+.25*sin(t*1.6+p.x*.03)); // l'ambre palpite
  else if(K==6){if(m>0.){vec2 c=floor(p/54.),o=fract(p/54.)-.5;float d=length(o/vec2(1.,.6)),r=fract(t*.35+h1(c));v=mix(v,.02+.1*fb(p*.04+t*.1)+.5*smoothstep(.03,.0,abs(d-r*.45))*(1.-r)*step(.45,h1(c+3.)),m);}v+=.5*n;} // ronds dans l'eau
  else if(K==7){float l=m*smoothstep(.42,.62,fb(s*.013+vec2(t*.02,3.)));return mix(mix(C[4],C[3],clamp(v,0.,1.35)),mix(vec3(1.,.32,.08),C[2],.35+.35*sin(t*1.4+n*20.)),l);} // la lave coule
  else if(K==8)v+=.3*(fb(vec2(p.x*.012-t*.05,p.y*.02))-.5);
  else if(K==9)v+=.16*sin(p.y*.09+fb(s*.02+t*.05)*9.)+1.6*m*(.6+.4*sin(t*2.+h1(floor(p/64.))*20.));
  else if(K==3)v+=.24*smoothstep(.5,.9,fb(p*.012+vec2(t*.16,-t*.05))); // le vent couche l'herbe
  vec3 c=mix(C[4],C[3],clamp(v,0.,1.35));
  if(K!=1){vec2 g=floor(p*.75);float h=h1(g+seed);if(h>.9962)c+=(K==3?.25:.7)*C[2]*smoothstep(.55,.15,length(fract(p*.75)-.5))*pow(.5+.5*sin(t*2.6+h*900.),6.);}
  return c;
}
float ridge(float x,float n){ // silhouettes au loin
  if(K==0)return vn(vec2(x*.011+n*9.,n))*34.+vn(vec2(x*.004+n,3.))*26.;
  if(K==1){float a=floor(x/(17.+n*6.)+n*3.);return 12.+h1(vec2(a,n))*46.*step(.3,h1(vec2(a,n+5.)));}
  if(K==2){float z=x*.017+n*5.;return (1.-abs(fract(z)*2.-1.))*46.*(.4+.8*h1(vec2(floor(z),n)))+vn(vec2(x*.07,n))*7.;}
  if(K==4){float z=x/(30.+n*9.)+n*.37,f=abs(fract(z)-.5);return f<.17?74.-n*8.:f<.21?66.-n*8.:16.+vn(vec2(x*.05,n))*8.;} // colonnade
  if(K==6){float z=x/(26.+n*8.)+n*.4,f=abs(fract(z)-.5),h=h1(vec2(floor(z),n))*26.;return f<.07?20.+h:12.+sqrt(max(0.,.16-f*f))*52.*step(.35,h1(vec2(floor(z),n+4.)))+h*.8*step(f,.38);} // chapeaux de champignons
  if(K==7){float z=x*.011+n*3.;return max(12.,(1.-abs(fract(z)*2.-1.)*1.25)*70.*(.5+.6*h1(vec2(floor(z),n))))+vn(vec2(x*.09,n))*6.;} // volcans
  if(K==8){float a=0.;for(int i=0;i<2;i++){float z=x*(.022+float(i)*.017)+n*4.+float(i);a=max(a,sqrt(max(0.,.25-pow(fract(z)-.5,2.)))*70.*(.4+.7*h1(vec2(floor(z),n))));}return 10.+a;}
  if(K==9){float z=x*.02+n*2.;return 8.+pow(abs(sin(z*2.)),22.)*58.*(.5+h1(vec2(floor(z*.6366),n)))+vn(vec2(x*.02,n))*12.;}
  if(K==5){float z=x*.02+n*3.;return 26.+vn(vec2(x*.03,n))*30.+pow(abs(sin(z*3.)),14.)*46.;} // aiguilles
  float z=x*.03+n*4.;return 14.+sqrt(max(0.,.25-pow(fract(z)-.5,2.)))*46.*(.5+h1(vec2(floor(z),n)))+vn(vec2(x*.12,n))*5.;
}
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),p0=(f-V.xy)/V.z,p=p0-vec2(0,cam),w=p0+vec2(0,Y);
  // plateau : bord irrégulier, falaise en dessous
  vec2 at=(p0-bx.xy)/bx.zw;vec4 k=texture(S0,at);float e=(k.a-.5)*9.,sd=plate(p0)+e;
  vec3 c=vec3(0);
  if(sd>-.9){ // ciel, soleil, reliefs, mer de brume : seulement là où le plateau ne les cache pas
  c=mix(C[0],C[1],smoothstep(-210.,-10.,p.y));
  float ds=length(p-vec2(236,-78));c=mix(c,C[2],smoothstep(24.,22.5,ds)*.95);c+=C[2]*.33*exp(-ds*.017);
  for(int i=0;i<3;i++){float n=float(i),y=-34.+n*17.-ridge(p.x+n*70.+t*(.25+n*.2),n+1.);c=mix(c,mix(C[1],C[7],.3+n*.3),smoothstep(-1.,1.2,p.y-y)*.95);}
  float m=fb(vec2(p.x*.008-t*.03,p.y*.013+t*.012));c=mix(c,mix(C[1],C[7],.15+m*.75),smoothstep(-24.,30.,p.y));
  p=p0;
  float cl=plate(p-vec2(0,30))+(vn(vec2(p.x*.06+seed,3.))-.5)*9.;
  if(cl<0.&&sd>0.){float d=clamp(sd/32.,0.,1.);vec3 q=C[6]*(.86+.22*vn(vec2(p.x*.16,p.y*.03)));c=mix(q,c,pow(d,1.5));}
  }
  p=p0;
  float a=smoothstep(.9,-.9,sd);
  if(a>0.){
    vec3 g=ground(w,k);
    float br=max(step(p.y,-8.),step(584.,p.y)*step(p.y,648.));g=mix(g,C[5],br*.45*smoothstep(.36,.5,abs(fract(w.y/16.)-.5)));g=mix(g,C[2],br*.18); // dalles du pont
    for(int i=0;i<nz;i++){ // terrains spéciaux
      vec2 q=(p-zo[i].xy)/vec2(1.,.6); /* sol vu de biais : FLAT dans sim.js */ float d=length(q)/zo[i].z,an=atan(q.y,q.x),k=smoothstep(1.06,.86,d+(vn(q*.12+seed)-.5)*.14);
      if(Z==0){float s=sin(d*17.+an*2.+t*2.2);g=mix(g,mix(C[5],C[4],.45+.3*s),k*.72);g*=1.+k*(.22*clamp(q.y/zo[i].z,-1.,1.)-.3*smoothstep(.45,.0,d));}
      else if(Z==1){float r=smoothstep(.12,.0,abs(d-fract(t*.6)))*.5;g=mix(g,mix(C[5],C[2],on*.85),k*(.4+.35*on));g+=C[2]*k*r*(.3+on*.5);}
      else if(Z==2){float s=smoothstep(.55,.6,fract((q.x+q.y*.6)*.035+vn(q*.05)*.4));g=mix(g,mix(C[7],vec3(1),.35+.3*s),k*.85);}
      else g=mix(g,C[2],k*(.42+.08*sin(t*2.))*(1.15-d*.6));
    }
    vec2 sh=texture(S1,at).rg;g=mix(g,C[5],sh.r);g=mix(g,C[5]*.75,sh.g);
    g=mix(g,C[5],smoothstep(-26.,0.,sd)*.16);g=mix(g,C[2],smoothstep(-5.,-.5,sd)*.5); // bord éclairé
    c=mix(c,g,a);
  }
  float lu=dot(c,vec3(.3,.59,.11));c=mix(c,c*C[5]*1.75,.3+.22*(1.-smoothstep(.0,.75,lu)))*1.04; // tout baisse d'un ton : les masques clairs ressortent
  c+=(h1(gl_FragCoord.xy+fract(t))-.5)*.012;
  o=vec4(c,1);
}`;
const FRONT = `#version 300 es
precision highp float;out vec4 o;
uniform vec2 R;uniform vec3 V;uniform float t,rays,mist,hurt,veil;uniform vec3 C[8];
${NOISE}
${READ}
void main(){
  vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y),p=(f-V.xy)/V.z,u=f/R;
  vec2 d=p-vec2(300,-190);float an=atan(d.x,d.y);
  float r=smoothstep(.45,.95,vt(vec2(an*11.+t*.05,t*.07))*.65+vt(vec2(an*27.-t*.04,2.))*.35)*rays*smoothstep(900.,60.,length(d));
  float m=mist*smoothstep(.45,.95,fb(vec2(p.x*.006-t*.05,p.y*.012+t*.01)));
  vec4 c=vec4(C[2]*r*.42,r*.10);
  c=c*(1.-m)+vec4(C[1]*m,m);
  // le bord de l'écran s'assombrit, et des herbes floues passent tout devant
  vec3 ink=C[5]*C[5]*.32;float vg=smoothstep(.42,1.02,length((u-vec2(.5,.47))*vec2(1.,1.12))*1.42)*.78;
  float si=abs(u.x-.5)*2.,X=u.x*R.x/R.y*46.,gr=0.;
  for(int i=0;i<2;i++){float n=float(i),z=X*(1.+n*.6)+n*5.3,b=floor(z),q=fract(z)-.5,hh=h1(vec2(b,n+2.)),hi=(.012+.10*pow(si,2.6))*(.45+hh),y=(1.-u.y)/hi,le=(hh-.5)*.9+sin(t*.8+b)*.07;gr=max(gr,smoothstep(.2,-.06,abs(q-le*y*y)-.3*(1.-y))*step(y,1.));}
  float tp=u.y/((.02+.075*pow(si,3.))*(.6+.8*vt(vec2(X*.8,9.))));gr=max(gr,smoothstep(1.05,.6,tp));
  vg=max(vg,gr*.93);c=c*(1.-vg)+vec4(ink*vg,vg);
  float g=hurt*smoothstep(.55,1.05,length((u-.5)*vec2(1.25,1.15))*1.5);c=c*(1.-g*.6)+vec4(.78,.22,.17,1)*g*.6;
  c=c*(1.-veil)+vec4(C[5]*.22,1)*veil;
  o=c;
}`;
const PV = `#version 300 es
in vec4 a;in vec4 col;in vec2 k;uniform vec2 R;uniform vec3 V;out vec4 vc;flat out vec2 vk;flat out vec2 rt;
void main(){vec2 p=(a.xy*V.z+V.xy)/R*2.-1.;gl_Position=vec4(p.x,-p.y,0,1);gl_PointSize=max(1.,a.z*V.z*2.);vc=col;vk=k;rt=vec2(cos(a.w),sin(a.w));}`;
const PF = `#version 300 es
precision mediump float;in vec4 vc;flat in vec2 vk;flat in vec2 rt;out vec4 o;
void main(){
  vec2 q=gl_PointCoord*2.-1.;q=vec2(q.x*rt.x+q.y*rt.y,-q.x*rt.y+q.y*rt.x);float d=length(q),a;int s=int(vk.x+.5);
  if(s==0)a=pow(max(0.,1.-d),1.6);
  else if(s==1)a=smoothstep(1.,.2,abs(q.x))*smoothstep(.13,.0,abs(q.y));
  else if(s==2)a=smoothstep(.06,-.04,length(vec2(q.x,q.y*2.3+q.x*q.x*.7-.2))-.82);
  else if(s==3)a=smoothstep(1.,.55,d);
  else if(s==4)a=smoothstep(.16,.02,abs(d-.78))*.8+smoothstep(.28,.0,length(q-vec2(-.32,-.32)))*.8;
  else if(s==6)a=smoothstep(.12,.0,abs(length((gl_PointCoord*2.-1.)/vec2(1.,.6))-.86));
  else a=smoothstep(.5,0.,sqrt(abs(q.x))*sqrt(abs(q.y))*2.2+d*.5)*smoothstep(1.,.3,d);
  a*=vc.a;if(a<.004)discard;o=vec4(vc.rgb*a,a*(1.-vk.y));
}`;
export const SHAPE = { soft: 0, streak: 1, petal: 2, dot: 3, bubble: 4, spark: 5, ring: 6 };
const rgb = {}; export const hex = (c) => (rgb[c] ??= [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));

function layer(canvas, fs, opaque) {
  const gl = canvas.getContext("webgl2", { alpha: !opaque, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
  if (!gl) return null;
  const prog = (v, f) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace("[0]", "")] = gl.getUniformLocation(p, n); }
    return { p, u };
  };
  const cloud = prog(QUAD, CLOUD), still = opaque && prog(QUAD, STILL), full = prog(QUAD, fs), dots = prog(PV, PF), qv = gl.createVertexArray(), pv = gl.createVertexArray(), qb = gl.createBuffer(), pb = gl.createBuffer();
  gl.bindVertexArray(qv); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  let l = 0; gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(pv); gl.bindBuffer(gl.ARRAY_BUFFER, pb); gl.bufferData(gl.ARRAY_BUFFER, MAX * 40, gl.DYNAMIC_DRAW);
  [["a", 4, 0], ["col", 4, 16], ["k", 2, 32]].forEach(([n, s, o]) => { l = gl.getAttribLocation(dots.p, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 40, o); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const image = (n, w, h, wrap) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
  /** Dessine une fois le programme P dans les images l, de w × h points. */
  const once = (P, l, w, h, set) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); l.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x, 0)); gl.drawBuffers(l.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); gl.viewport(0, 0, w, h); gl.disable(gl.BLEND); gl.useProgram(P.p); set?.(P.u); gl.bindVertexArray(qv); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); };
  once(cloud, [image(0, 512, 512, gl.REPEAT)], 512, 512); gl.useProgram(full.p); gl.uniform1i(full.u.N, 0); if (still) { gl.uniform1i(full.u.S0, 1); gl.uniform1i(full.u.S1, 2); gl.uniform4fv(full.u.bx, BOX); }
  return { gl, full, still, dots, qv, pv, pb, image, once, kept: null, key: "" };
}

const MAX = 1400, buf = new Float32Array(MAX * 10);
export function createDecor(back, front) {
  let B, F, scale = 1;
  const init = (c) => { if (c === back) B = layer(back, BACK, true); else F = layer(front, FRONT, false); }; // chaque couche se refait seule : l'autre peut être encore coupée
  init(back); init(front);
  for (const c of [back, front]) { c.addEventListener("webglcontextlost", (e) => e.preventDefault()); c.addEventListener("webglcontextrestored", () => init(c)); } // téléphone revenu de veille
  const parts = [];
  return {
    parts, ok: !!B,
    resize(w, h, s) { scale = s; for (const c of [back, front]) { c.width = Math.round(w * s); c.height = Math.round(h * s); } },
    /** Une particule : { x, y, vx, vy, life, size, end, color, alpha, shape, rot, spin, drag, g (gravité), sway, glow (0 à 1), under (sous les personnages) } */
    emit(o) { if (parts.length < MAX) parts.push({ t: 0, vx: 0, vy: 0, life: 1, size: 3, end: undefined, alpha: 1, shape: 0, rot: 0, spin: 0, drag: 0, g: 0, sway: 0, glow: 0, under: false, ...o, c: hex(o.color ?? "#ffffff") }); },
    step(dt) {
      let n = 0;
      for (const p of parts) {
        if ((p.t += dt) >= p.life) continue;
        const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.g * dt; p.x += (p.vx + (p.sway ? Math.sin(p.t * 2.3 + p.rot) * p.sway : 0)) * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
        parts[n++] = p;
      }
      parts.length = n;
    },
    /** o : { view: [ox, oy, S] en pixels CSS, world, walls, zones, t, on, hurt, veil, seed } */
    draw(o) {
      if (!B || !F) return;
      const w = o.world, cols = new Float32Array(w.sky.flatMap(hex)), V = o.view.map((v) => v * scale);
      for (const [L, under] of [[B, true], [F, false]]) {
        const { gl, full: { p, u } } = L; if (gl.isContextLost()) continue;
        gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
        if (!under) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
        gl.useProgram(p); gl.uniform2f(u.R, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.uniform3fv(u.V, under ? V : [V[0], V[1] + (o.cam ?? 0) * V[2], V[2]]); gl.uniform1f(u.t, o.t); gl.uniform3fv(u.C, cols);
        if (under) {
          gl.uniform1i(u.K, w.ground); gl.uniform1i(u.Z, w.zone); gl.uniform1f(u.on, o.on); gl.uniform1f(u.seed, o.seed);
          for (const n of ["cam", "Y", "up", "dn", "old"]) gl.uniform1f(u[n], o[n] ?? 0);
          // le sol fixe : refait seulement si la salle, les pierres ou la finesse changent
          const q = Math.min(2, Math.ceil(V[2] * 1.3 * 4) / 4), key = `${w.ground}.${o.seed}.${o.Y}.${q}.${o.walls.map((r) => [r.x, r.y, r.w, r.h])}`;
          if (key !== L.key) {
            const W_ = Math.round(BOX[2] * q), H_ = Math.round(BOX[3] * q); L.key = key; if (L.kept?.q !== q) { L.kept?.l.forEach((x) => gl.deleteTexture(x)); L.kept = { q, l: [L.image(1, W_, H_, gl.CLAMP_TO_EDGE), L.image(2, W_, H_, gl.CLAMP_TO_EDGE)] }; }
            const a = new Float32Array(64); o.walls.slice(0, 16).forEach((r, i) => a.set([r.x, r.y, r.w, r.h], i * 4));
            L.once(L.still, L.kept.l, W_, H_, (u) => { gl.uniform2f(u.R, W_, H_); gl.uniform1f(u.seed, o.seed); gl.uniform1f(u.Y, o.Y); gl.uniform4fv(u.bx, BOX); gl.uniform1i(u.K, w.ground); gl.uniform4fv(u.wa, a); gl.uniform1i(u.nw, Math.min(16, o.walls.length)); });
            gl.useProgram(p); gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
          }
          const z = new Float32Array(24); o.zones.slice(0, 8).forEach((r, i) => z.set([r.x, r.y, r.r], i * 3));
          gl.uniform3fv(u.zo, z); gl.uniform1i(u.nz, Math.min(8, o.zones.length));
        } else { gl.uniform1f(u.rays, w.rays); gl.uniform1f(u.mist, w.mist); gl.uniform1f(u.hurt, o.hurt); gl.uniform1f(u.veil, o.veil); }
        gl.bindVertexArray(L.qv); gl.drawArrays(gl.TRIANGLES, 0, 3);
        let n = 0;
        for (const q of parts) {
          if (q.under !== under) continue;
          const k = q.t / q.life, fade = Math.min(1, q.t / Math.min(0.12, q.life * 0.3)) * (1 - k ** 3);
          let i = n++ * 10; buf[i++] = q.x; buf[i++] = q.y; buf[i++] = q.end === undefined ? q.size : q.size + (q.end - q.size) * k; buf[i++] = q.rot; buf[i++] = q.c[0]; buf[i++] = q.c[1]; buf[i++] = q.c[2];
          buf[i++] = q.alpha * fade * (q.pulse ? 0.55 + 0.45 * Math.sin(q.t * q.pulse) : 1); buf[i++] = q.shape; buf[i] = q.glow; // sans tableau jetable : il y en a des centaines par image
        }
        if (!n) continue;
        gl.useProgram(L.dots.p); gl.uniform2f(L.dots.u.R, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.uniform3fv(L.dots.u.V, V);
        gl.bindVertexArray(L.pv); gl.bindBuffer(gl.ARRAY_BUFFER, L.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, buf, 0, n * 10); gl.drawArrays(gl.POINTS, 0, n);
      }
    },
  };
}
