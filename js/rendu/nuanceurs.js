// Les programmes de la carte graphique (GLSL).
// Repère : tout est en points CSS, y vers le bas ; la créature a pour unité son rayon uR.

const ENTETE = `#version 300 es
precision highp float;
precision highp int;
`;

const HASARD = `
uvec3 brasser(uvec3 v){
  v = v*1664525u + 1013904223u;
  v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y;
  v ^= v >> 16u;
  v.x += v.y*v.z; v.y += v.z*v.x; v.z += v.x*v.y;
  return v;
}
vec3 h3(ivec3 i){ return vec3(brasser(uvec3(i + 40000)) & 0xffffu) / 65535.; }
vec3 bruit(vec3 p){
  ivec3 i = ivec3(floor(p)); vec3 f = fract(p); f = f*f*(3.-2.*f);
  const ivec2 o = ivec2(0,1);
  return mix(mix(mix(h3(i), h3(i+o.yxx), f.x), mix(h3(i+o.xyx), h3(i+o.yyx), f.x), f.y),
             mix(mix(h3(i+o.xxy), h3(i+o.yxy), f.x), mix(h3(i+o.xyy), h3(i+o.yyy), f.x), f.y), f.z)*2.-1.;
}
`;

/** Un grand triangle qui couvre tout l'écran. vPos : position en points CSS, y vers le bas. */
export const PLEIN = `${ENTETE}
uniform vec2 uTaille;
out vec2 vPos; out vec2 vUv;
void main(){
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  vUv = p;
  vPos = vec2(p.x, 1.-p.y)*uTaille;
  gl_Position = vec4(p*2.-1., 0., 1.);
}`;

/** Un carré posé autour de la créature. vQ : position en rayons, y vers le haut. */
export const CARRE = `${ENTETE}
uniform vec2 uTaille, uCentre; uniform float uR, uEtendue;
out vec2 vQ;
void main(){
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1)*2.-1.;
  vQ = c*uEtendue;
  vec2 e = uCentre + vec2(vQ.x, -vQ.y)*uR;
  vec2 n = e/uTaille*2.-1.;
  gl_Position = vec4(n.x, -n.y, 0., 1.);
}`;

/* ---------------------------------------------------------------- */
/* Le corps : des milliers de points                                  */
/* ---------------------------------------------------------------- */
export const CORPS_V = `${ENTETE}
layout(location=0) in vec3 aA;
layout(location=1) in vec3 aB;
layout(location=2) in vec4 aG;
uniform vec2 uTaille, uCentre;
uniform float uR, uDpr, uT, uMorph, uEchelle, uPique, uAffaisse, uGlitch, uLum, uDisp, uPetale, uTremble, uVoix, uDessin, uBascule, uRoule, uNet, uChaud;
uniform vec4 uAngles, uFlux;
uniform mat3 uRot, uIncline;
uniform vec4 uDoigt;
uniform vec4 uOndes[3];
uniform vec4 uVisage;
uniform vec3 uC1, uC2, uC3, uCg;
out vec4 vC;
${HASARD}
mat2 r2(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
void main(){
  float g = aG.w;
  float m = clamp(uMorph*1.7 - aG.x*.7, 0., 1.); m = m*m*(3.-2.*m);
  vec3 p = mix(aA, aB, m);
  p += bruit(p*1.4 + aG.xyz*4. + uT*.3)*sin(m*3.14159)*.8;

  bool coque = g < .5, noyau = g > .5 && g < 1.5, anneau = g > 1.5 && g < 2.5;
  float angle = coque ? uAngles.x : noyau ? uAngles.y : anneau ? uAngles.z : uAngles.w;
  p.xz = r2(angle)*p.xz;
  p.xy = r2(uRoule)*p.xy;

  // Ce qui flotte : filaments, chevelure, fils.
  float loin = max(0., dot(p, uFlux.xyz) - .62)*uFlux.w;
  if (loin > 0.) {
    vec3 a1 = normalize(cross(uFlux.xyz, vec3(.31,.07,1.))), a2 = cross(uFlux.xyz, a1);
    float q = dot(p, uFlux.xyz);
    p += (a1*sin(q*3.1 - uT*1.9 + aG.z*.7 + angle) + a2*cos(q*2.3 - uT*1.5 + aG.z*.6))*loin*1.5;
  }
  p.yz = r2(uBascule)*p.yz;

  vec3 d = normalize(p + 1e-4);
  vec3 n = bruit(d*1.7 + vec3(0., uT*.24, 7.));
  if (coque) {
    p += (d*n.x*.075 + n.zxy*.035)*(1.-uNet);
    vec3 s = bruit(d*3.6 + uT*vec3(.9,1.3,.7));
    p += d*pow(max(s.y, 0.), 1.6)*uPique*1.25;
    float az = atan(d.x, d.z);
    p += d*uPetale*pow(.5+.5*sin(az*5. + d.y*2.2 + uT*.5), 3.)*(1.-.6*abs(d.y));
  } else if (noyau) {
    p += bruit(aG.xyz*9. + uT*.5)*.12*(1.-uNet*.93);
  } else if (anneau) {
    p = uIncline*p;
  } else {
    p += bruit(aG.xyz*13. + uT*.12)*.28*(1.-uNet*.7);
  }

  // Fatigue : le bas s'alourdit, un peu de lumière goutte.
  float bas = clamp(.5-.5*d.y, 0., 1.);
  p.y -= uAffaisse*(.13 + .10*bas*bas);
  p.y *= 1.-.20*uAffaisse;
  p.xz *= 1.+.22*uAffaisse*bas;
  float goutte = 0.;
  if (g > 2.5 && aG.y < uAffaisse*.7) {
    float ch = fract(uT*(.10+.12*aG.x) + aG.z);
    p = vec3((aG.x-.5)*1.5, -.55-ch*1.35, (aG.z-.5)*.9);
    goutte = sin(ch*3.14159);
  }

  p *= uEchelle*(1.+uVoix*.05);
  p = uRot*p;
  p.xy += (h3(ivec3(int(uT*34.), int(aG.x*50.), 3)).xy-.5)*uTremble*.06;

  // Le doigt attire la matière.
  vec2 v = p.xy - uDoigt.xy;
  float f = exp(-dot(v,v)*uDoigt.w)*uDoigt.z*(coque || noyau ? 1. : .5);
  p.xy -= v*.42*f;
  p.xy += vec2(-v.y, v.x)*.25*f;
  p.z += .3*abs(f);

  // Ondes sur la surface.
  float vague = 0.;
  vec3 dv = normalize(p + 1e-4);
  for (int i=0;i<3;i++) {
    float age = uOndes[i].w;
    if (age >= 0.) {
      float th = acos(clamp(dot(dv, uOndes[i].xyz), -1., 1.));
      float o = exp(-pow((th-age*2.7)*3.6, 2.))*exp(-age*1.5);
      vague += o;
    }
  }
  p += dv*vague*.17;

  // Corruption : des tranches se décalent.
  float casse = 0.;
  if (uGlitch > .001) {
    float pas = floor(uT*9.);
    vec3 h = h3(ivec3(int(floor(p.y*7.+20.)), int(pas), 11));
    casse = step(1.-uGlitch*.42, h.x);
    p.x += casse*(h.y-.5)*1.1*uGlitch;
    vec3 z = bruit(d*2.1 + vec3(3.7, floor(uT*1.5)*.7, 0.));
    casse = max(casse, smoothstep(.62-.5*uGlitch, .9-.4*uGlitch, z.x)*uGlitch*1.4);
  }

  p += (h3(ivec3(gl_VertexID, 5, 9))-.5)*vec3(5.,7.,4.)*uDisp*(.4+aG.x);

  float k = 5./(5.-p.z);
  vec2 e = uCentre + vec2(p.x,-p.y)*k*uR;
  vec2 c = e/uTaille*2.-1.;
  gl_Position = vec4(c.x, -c.y, 0., 1.);

  float prof = smoothstep(-1.15, 1.15, p.z);
  float bord = pow(1.-abs(normalize(p+1e-4).z), 1.7);
  vec3 col = mix(uC2, uC1, clamp(.15+bord*.75+.3*prof+.35*n.y, 0., 1.));
  col = mix(col, uC3, smoothstep(.12, .75, n.z)*.7);
  float taille, i;
  if (coque) { taille = 1.75; i = mix(.10,.42,prof) + bord*.62; }
  else if (noyau) { taille = 2.5; i = .34; col = mix(mix(uC1, vec3(1.), .35), vec3(1., .60, .26), uChaud); }
  else if (anneau) { taille = 1.5; i = mix(.22,.85,prof)*step(.22, fract(aG.y*7.)); col = mix(uC1, uC3, aG.x*.4); }
  else { taille = 1.3+aG.x*1.7; i = .20+.30*sin(uT*(1.+aG.y*2.)+aG.z*40.); i = mix(max(i,0.), goutte*.9, step(.001, goutte)); }

  // Un objet dessiné : la lumière est concentrée sur ses traits, il en faut moins.
  if (coque) i = mix(i, .20+.34*prof, uNet);

  // Zone du visage assombrie pour que les yeux ressortent.
  vec2 w = (p.xy-uVisage.xy)/uVisage.zw;
  float masque = (1.-smoothstep(.45, 1.35, length(w)));
  i *= 1.-masque*(coque ? .86*smoothstep(-.1,.35,p.z) : noyau ? .72 : 0.);

  i *= uLum*(1.+uVoix*.35) + vague*1.1;
  i += abs(f)*.35;
  col = mix(col, uCg, clamp(casse, 0., 1.));
  i *= 1.+casse*.8;
  i *= 1.-.55*uDisp;
  i *= step(aG.x, uDessin);
  vC = vec4(col, i);
  gl_PointSize = taille*k*uDpr*clamp(uR/84., .75, 1.5)*(1.+uDisp*.6);
}`;

export const POINT_F = `${ENTETE}
in vec4 vC; out vec4 o;
void main(){
  vec2 q = gl_PointCoord*2.-1.;
  float a = max(0., 1.-dot(q,q));
  o = vec4(vC.rgb*vC.a*a*a, 0.);
}`;

/** Les choses posées dans sa chambre : des points fixes, qui scintillent. aP.w : 0 = trait, 1 = lueur chaude. */
export const MEUBLE_V = `${ENTETE}
layout(location=0) in vec4 aP;
uniform vec2 uTaille, uCentre; uniform float uS, uDpr, uT, uLum, uNait;
uniform vec3 uTeinte, uChaud; uniform mat3 uRot;
out vec4 vC;
${HASARD}
void main(){
  vec3 a = h3(ivec3(gl_VertexID, 7, 3));
  vec3 p = aP.xyz + bruit(aP.xyz*5. + uT*.25)*.012 + (a-.5)*(1.-uNait)*2.6;
  p = uRot*p;
  float persp = 1. + p.z*.09;
  vec2 e = uCentre + vec2(p.x, -p.y)*uS*persp;
  vec2 n = e/uTaille*2.-1.;
  gl_Position = vec4(n.x, -n.y, 0., 1.);
  float chaud = aP.w;
  gl_PointSize = uDpr*(chaud > .5 ? 4.6 : 2.3)*(.75+.5*a.x);
  float eclat = .72 + .28*sin(uT*(1.+2.*a.y) + a.z*30.);
  float devant = clamp(.75 + .35*p.z, .4, 1.15);
  vC = vec4(mix(uTeinte, uChaud, chaud), (chaud > .5 ? .2 : .5)*eclat*devant*uLum*uNait);
}`;

/** Étincelles, flux et poussières : simulés sur le processeur, en points CSS. */
export const ETINCELLE_V = `${ENTETE}
layout(location=0) in vec4 aP;
layout(location=1) in vec4 aC;
uniform vec2 uTaille; uniform float uDpr;
out vec4 vC;
void main(){
  vec2 n = aP.xy/uTaille*2.-1.;
  gl_Position = vec4(n.x, -n.y, 0., 1.);
  gl_PointSize = aP.z*uDpr;
  vC = aC;
}`;

/* ---------------------------------------------------------------- */
/* Les néons : formes simples des mini-jeux et des objets en orbite    */
/* ---------------------------------------------------------------- */
// aA : x, y, demi-largeur, demi-hauteur (points CSS)
// aB : genre, rotation (sens horaire), épaisseur du trait (0 = plein), paramètre
// aC : couleur, intensité
export const NEON_V = `${ENTETE}
layout(location=0) in vec4 aA;
layout(location=1) in vec4 aB;
layout(location=2) in vec4 aC;
uniform vec2 uTaille;
out vec2 vP; flat out vec4 vA; flat out vec4 vB; flat out vec4 vC;
void main(){
  vec2 c = vec2(gl_VertexID & 1, gl_VertexID >> 1)*2.-1.;
  vec2 p = c*(aA.zw+(aB.x > 5.5 ? 0. : 13.));
  float s = sin(aB.y), k = cos(aB.y);
  vec2 n = (aA.xy+vec2(p.x*k-p.y*s, p.x*s+p.y*k))/uTaille*2.-1.;
  gl_Position = vec4(n.x, -n.y, 0., 1.);
  vP = p; vA = aA; vB = aB; vC = aC;
}`;

export const NEON_F = `${ENTETE}
in vec2 vP; flat in vec4 vA; flat in vec4 vB; flat in vec4 vC;
out vec4 o; uniform float uDpr;
float boite(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
float hexagone(vec2 p, float r){
  const vec3 k = vec3(-.8660254, .5, .5773503);
  p = abs(p); p -= 2.*min(dot(k.xy,p),0.)*k.xy;
  p -= vec2(clamp(p.x,-k.z*r,k.z*r), r);
  return length(p)*sign(p.y);
}
float triangle(vec2 p, float r){
  const float k = 1.7320508;
  p.y = -p.y; p.x = abs(p.x)-r; p.y += r/k;
  if (p.x+k*p.y > 0.) p = vec2(p.x-k*p.y, -k*p.x-p.y)*.5;
  p.x -= clamp(p.x, -2.*r, 0.);
  return -length(p)*sign(p.y);
}
float losange(vec2 p, vec2 b){
  p = abs(p);
  vec2 q = b-2.*p;
  float h = clamp((q.x*b.x-q.y*b.y)/dot(b,b), -1., 1.);
  return length(p-.5*b*vec2(1.-h,1.+h))*sign(p.x*b.y+p.y*b.x-b.x*b.y);
}
float arc(vec2 p, float r, float demi){
  p.x = abs(p.x); p.y = -p.y;
  vec2 sc = vec2(sin(demi), cos(demi));
  return sc.y*p.x > sc.x*p.y ? length(p-sc*r) : abs(length(p)-r);
}
void main(){
  int g = int(vB.x+.5);
  vec2 p = vP, b = vA.zw;
  if (g == 6) { float l = length(p/b); float k = max(0., 1.-l); o = vec4(vC.rgb*vC.a*k*k, 0.); return; }
  float d;
  if (g == 0) d = length(p)-b.x;
  else if (g == 1) d = boite(p, b, min(vB.w, min(b.x,b.y)));
  else if (g == 2) d = hexagone(p, b.x*.94);
  else if (g == 3) d = triangle(p, b.x);
  else if (g == 4) { vec2 q = abs(p)/b; d = (pow(q.x,.6)+pow(q.y,.6)-1.)*min(b.x,b.y)*.62; }
  else d = arc(p, b.x, vB.w);
  float e = vB.z;
  float f = g == 5 ? d-e*.5 : e > 0. ? abs(d)-e*.5 : d;
  float aa = .8/uDpr;
  float plein = smoothstep(aa, -aa, f);
  float ext = max(f, 0.);
  float bord = max(0., 1.-ext/12.);
  o = vec4(vC.rgb*vC.a*(plein+exp(-ext*.34)*.26*bord*bord*(1.-plein)), 0.);
}`;

/* ---------------------------------------------------------------- */
/* Le fond : la pièce où elle vit                                     */
/* ---------------------------------------------------------------- */
/** decor : { brume, sol, faisceau, code }, voir decors.js */
export const fondPour = (decor) => `${ENTETE}
in vec2 vPos; in vec2 vUv; out vec4 o;
uniform vec2 uTaille, uCentre; uniform float uR, uT, uSol, uAmb, uLum, uHaut, uSolForce, uDecor;
uniform vec3 uFond, uC1, uC2, uC3;
${HASARD}
float nuage(vec2 p){
  float s = 0., a = .5;
  for (int i=0;i<3;i++){ s += a*bruit(vec3(p, uT*.03 + float(i)*3.1)).x; p = p*2.03+7.1; a *= .5; }
  return s*.5+.5;
}
float trait(float x, float e){ float w = max(fwidth(x), 1e-4); return 1.-smoothstep(e*.5, e*.5+w*1.4, abs(x)); }
const float BRUME = ${decor.brume.toFixed(2)}, SOL = ${decor.sol.toFixed(2)}, FAISCEAU = ${decor.faisceau.toFixed(2)};
${decor.code}
void main(){
  vec2 q = (vPos-uCentre)/uR;
  float ech = uTaille.x;
  vec3 c = vec3(0.);

  // Brume lointaine
  float br = nuage(vPos/ech*vec2(2.4,1.7) + vec2(uT*.012, -uT*.008));
  float loin = exp(-dot(q*vec2(.27,.21), q*vec2(.27,.21)));
  c += mix(uC2, uC3, br*.55)*br*br*loin*.20*uAmb*BRUME;
  c += decor(vec2((vPos.x-uTaille.x*.5)/ech, vPos.y/ech))*uAmb*uDecor*(1.-.6*smoothstep(.80,.96,vPos.y/uTaille.y));
  c += uC2*exp(-pow((vPos.y-uSol)/(ech*.20), 2.))*.055*uAmb;

  // Lueur propre de la créature
  float r2c = dot(q,q);
  c += uC2*exp(-r2c*.42)*.135*uLum + uC1*exp(-r2c*3.2)*.045*uLum;

  // Sol : anneaux de projection, vus en perspective
  float y = (vPos.y-uSol)/ech;
  if (y > -.02) {
    float zc = .115;
    vec2 s = vec2((vPos.x-uCentre.x)/ech, (y-zc)*3.35);
    float d = length(s);
    float ext = exp(-d*d*5.5)*smoothstep(-.02,.05,y);
    float an = trait(d-.20, .004)*.9 + trait(d-.255, .0022)*.5 + trait(d-.385, .0018)*.28;
    float az = atan(s.y, s.x);
    float cran = step(.62, fract(az*36./6.28318+uT*.02))*trait(d-.225, .014)*.42;
    float pulse = fract(uT*.16);
    float vague = trait(d-(.08+pulse*.52), .003)*(1.-pulse)*.55;
    vec3 sol = uC1*(an+cran+vague)*ext*.52*uAmb*(.55+.45*uLum);
    sol += uC2*exp(-d*d*17.)*.42*uLum*uAmb*smoothstep(-.02,.06,y);
    float rayons = pow(.5+.5*sin(az*18.), 12.)*exp(-pow(d-.31,2.)*260.);
    sol += uC1*rayons*.10*uAmb*ext;
    c += sol*uSolForce*SOL;
  }

  // Faisceau qui la porte
  float yb = (vPos.y-uCentre.y)/uR;
  float haut = (uSol+ech*.115-uCentre.y)/uR;
  if (yb > 0. && yb < haut) {
    float t = yb/haut;
    float large = mix(.42, .86, t*t);
    float cote = abs(q.x)/large;
    float fais = exp(-cote*cote*2.6)*smoothstep(.10,.55,t)*(1.-smoothstep(.93,1.,t));
    float lignes = .72+.28*sin((vPos.y+uT*16.)*1.35);
    c += uC1*fais*lignes*.085*uAmb*(.5+.5*uLum)*(.35+.65*uSolForce)*FAISCEAU;
  }

  // Fondu exact vers la couleur unie du haut et du bas de l'écran
  float ferme = smoothstep(uHaut, uHaut+ech*.24, vPos.y)*(1.-.75*smoothstep(uTaille.y*.80, uTaille.y, vPos.y));
  o = vec4(uFond + c*ferme, 1.);
}`;

/* ---------------------------------------------------------------- */
/* Les yeux                                                           */
/* ---------------------------------------------------------------- */
export const YEUX_F = `${ENTETE}
in vec2 vQ; out vec4 o;
uniform float uR, uT, uLum, uGlitch, uRougeur, uIris;
uniform int uStyle; // 0 d'origine, 1 billes, 2 pixels, 3 anneaux, 4 losanges, 5 étoiles
uniform vec4 uA[2], uB[2], uD[2];
uniform vec3 uOeil, uC1, uRose, uCg;
// uA : centre x, centre y, demi-largeur, demi-hauteur
// uB : paupière haute, angle, courbe haute, paupière basse
// uD : courbe basse, rotation, pli, regard x
float pilule(vec2 p, vec2 b){
  float r = min(b.x, b.y);
  vec2 q = abs(p)-b+r;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
float doux(float a, float b, float k){ float h = max(k-abs(a-b), 0.)/k; return max(a,b)+h*h*k*.25; }
void main(){
  float aa = 1.1/uR;
  vec3 lum = vec3(0.); float cache = 0.;
  for (int i=0;i<2;i++) {
    float cote = i==0 ? 1. : -1.;
    vec2 p = vQ-uA[i].xy;
    float tr = uGlitch*step(.80, fract(sin(floor(vQ.y*17.)+floor(uT*13.)*7.3)*437.5));
    p.x += tr*.13*sin(uT*47.);
    float ro = uD[i].y, co = cos(ro), si = sin(ro);
    p = mat2(co,si,-si,co)*p;
    vec2 b = uA[i].zw;
    if (uStyle == 1) b = vec2(mix(b.x, b.y, .5)*1.06, b.y*.84);
    if (uStyle == 2) p = (floor(p/.043)+.5)*.043;
    float xn = p.x/max(b.x,.001);
    p.y -= uD[i].z*(1.-xn*xn);
    float s = pilule(p, b);
    if (uStyle == 1) s = (length(p/b)-1.)*min(b.x,b.y);
    else if (uStyle == 2) s = max(abs(p.x)-b.x, abs(p.y)-b.y);
    else if (uStyle == 3) s = max(s, -(s+min(b.x,b.y)*.46));
    else if (uStyle == 4) { vec2 q = abs(p)/(b*vec2(1.24,1.12)); s = (q.x+q.y-1.)*min(b.x,b.y)*.80; }
    // Paupières : deux courbes qui coupent la pilule.
    float hautL = b.y*(1.-2.*uB[i].x) - uB[i].y*p.x*cote + uB[i].z*(1.-xn*xn)*b.y;
    float basL = -b.y*(1.-2.*uB[i].w) + uD[i].x*(1.-xn*xn)*b.y;
    float k = min(.085, b.y*.6+.002);
    s = doux(s, p.y-hautL, k);
    s = doux(s, basL-p.y, k);
    if (uStyle == 5 && b.y > .05) {
      // Une étoile à quatre branches découpée dans la lumière
      vec2 q = abs(p-vec2(uD[i].w*b.x*.22, .015))/(min(b.x,b.y)*vec2(.62,.80));
      s = max(s, -(pow(q.x,.62)+pow(q.y,.62)-1.)*min(b.x,b.y)*.5);
    }
    float plein = smoothstep(aa, -aa, s);
    float ext = max(s, 0.);
    float grad = .70+.62*pow(clamp(-p.y/max(b.y,.05)*.5+.5, 0., 1.), 1.3);
    float balayage = .93+.07*sin(vQ.y*uR*2.1-uT*5.);
    // Iris : un cercle plus sombre avec un point de lumière, pour l'attention.
    vec2 ip = p-vec2(uD[i].w*b.x*.30, .02);
    float ir = length(ip/vec2(1.,1.12));
    float ri = min(b.x,b.y)*.62;
    float iris = smoothstep(ri+aa*2., ri-aa, ir)*(1.-smoothstep(ri*.46+aa, ri*.46-aa, ir));
    float reflet = smoothstep(ri*.34, 0., length(ip-vec2(-ri*.42, ri*.52)));
    if (uStyle >= 2) { iris = 0.; reflet = 0.; }
    float interieur = grad*balayage*(1.-uIris*.30*iris)+uIris*.6*reflet;
    vec3 teinte = mix(uOeil, uCg, tr*.85);
    teinte = mix(teinte, uC1*vec3(.42,.62,1.), iris*uIris*.92);
    lum += teinte*plein*interieur*1.32;
    lum += uC1*(exp(-ext*13.)*.36+exp(-ext*4.2)*.13)*(1.-plein)*smoothstep(.004,.05,b.y+.02);
    cache = max(cache, plein+(1.-plein)*exp(-ext*8.)*.78);
    // Joues
    vec2 j = (vQ-uA[i].xy-vec2(-cote*.055, -.36))/vec2(.17,.085);
    lum += uRose*exp(-dot(j,j)*1.5)*uRougeur*.42;
  }
  o = vec4(lum*uLum, cache*.9);
}`;

/* ---------------------------------------------------------------- */
/* L'anneau vital : cinq arcs, un par jauge                           */
/* ---------------------------------------------------------------- */
export const ANNEAU_F = `${ENTETE}
in vec2 vQ; out vec4 o;
uniform float uR, uT, uVisible, uCharge, uModeCharge;
uniform float uValeurs[5], uAppels[5];
uniform vec3 uCouleurs[5];
uniform vec3 uC1, uOeil;
const float PI = 3.14159265;
const float RAYON = 1.90;
float bande(float x, float demi, float aa){ return smoothstep(demi+aa, demi-aa, abs(x)); }
void main(){
  float r = length(vQ), aa = 1.1/uR;
  float a = atan(vQ.x, vQ.y);
  vec3 c = vec3(0.);
  // Cinq arcs de 54°, ouverts en bas pour laisser passer le faisceau.
  for (int i=0;i<5;i++) {
    float centre = float(i-2)*62.*PI/180.;
    float demi = 27.*PI/180.;
    float d = a-centre;
    float dedans = smoothstep(demi+aa*.6, demi-aa*.6, abs(d));
    if (dedans <= 0.) continue;
    float v = clamp(uValeurs[i], 0., 1.);
    float s = i<2 ? (d+demi)/(2.*demi) : i>2 ? (demi-d)/(2.*demi) : 1.-abs(d)/demi;
    float rempli = smoothstep(v+aa*1.2, v-aa*1.2, s);
    float battement = .5+.5*sin(uT*4.2);
    float force = mix(1., .55+1.1*battement, uAppels[i]);
    vec3 k = uCouleurs[i];
    c += k*bande(r-RAYON, .006, aa)*.20*dedans;
    c += k*bande(r-RAYON, .017, aa)*rempli*dedans*.78*force;
    c += k*exp(-abs(r-RAYON)*22.)*rempli*dedans*.17*force;
    float tete = exp(-pow((s-v)*2.*demi*RAYON*22., 2.))*bande(r-RAYON, .040, aa)*dedans;
    c += mix(k, vec3(1.), .45)*tete*(i==2 ? .7 : .9)*force;
    float cr = abs(fract(s*10.+.5)-.5)/10.*2.*demi*RAYON;
    c += k*bande(cr, .004, aa)*bande(r-RAYON-.075, .012, aa)*.42*dedans;
  }
  c *= uVisible;

  // Mode recharge : un seul cercle, avec la zone parfaite en clair.
  if (uModeCharge > .001) {
    float t = fract(a/(2.*PI)+1.);
    float rc = 1.52;
    float v = min(uCharge, 1.);
    float plein = smoothstep(v+aa*.5, v-aa*.5, t);
    float zone = smoothstep(.835,.84,t);
    vec3 k = mix(uC1, uOeil, zone);
    vec3 m = uC1*bande(r-rc, .006, aa)*.30 + uOeil*zone*bande(r-rc, .034, aa)*.34;
    m += k*bande(r-rc, .022, aa)*plein*1.5;
    m += k*exp(-abs(r-rc)*20.)*plein*.35;
    m += vec3(1.)*exp(-pow((t-v)*2.*PI*rc*20.,2.))*bande(r-rc, .05, aa)*1.6*step(.004, v);
    c += m*uModeCharge;
  }
  o = vec4(c, 0.);
}`;

/* ---------------------------------------------------------------- */
/* Halo et image finale                                               */
/* ---------------------------------------------------------------- */
export const REDUIRE_F = `${ENTETE}
in vec2 vUv; out vec4 o; uniform sampler2D uImage; uniform vec2 uPas; uniform float uSeuil;
void main(){
  vec3 c = texture(uImage, vUv).rgb*4.;
  c += texture(uImage, vUv-uPas).rgb + texture(uImage, vUv+uPas).rgb;
  c += texture(uImage, vUv+vec2(uPas.x,-uPas.y)).rgb + texture(uImage, vUv-vec2(uPas.x,-uPas.y)).rgb;
  c /= 8.;
  if (uSeuil > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uSeuil*.4, uSeuil*2.2, l); }
  o = vec4(c, 1.);
}`;

export const AGRANDIR_F = `${ENTETE}
in vec2 vUv; out vec4 o; uniform sampler2D uImage; uniform vec2 uPas; uniform float uForce;
void main(){
  vec3 c = texture(uImage, vUv+vec2(-uPas.x*2.,0.)).rgb + texture(uImage, vUv+vec2(uPas.x*2.,0.)).rgb;
  c += texture(uImage, vUv+vec2(0.,uPas.y*2.)).rgb + texture(uImage, vUv+vec2(0.,-uPas.y*2.)).rgb;
  c += (texture(uImage, vUv+vec2(-uPas.x,uPas.y)).rgb + texture(uImage, vUv+vec2(uPas.x,uPas.y)).rgb
      + texture(uImage, vUv+vec2(-uPas.x,-uPas.y)).rgb + texture(uImage, vUv+vec2(uPas.x,-uPas.y)).rgb)*2.;
  o = vec4(c/12.*uForce, 1.);
}`;

export const FINAL_F = `${ENTETE}
in vec2 vUv; in vec2 vPos; out vec4 o;
uniform sampler2D uImage, uHalo, uFlou;
uniform vec2 uTaille; uniform float uT, uForceHalo, uGlitch, uSol, uSolForce, uSombre, uHaut;
uniform vec3 uFond;
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
void main(){
  vec2 uv = vUv;
  float bande = step(1.-uGlitch*.10, h(vec2(floor(vPos.y/9.), floor(uT*12.))));
  uv.x += bande*(h(vec2(floor(uT*12.), 3.))-.5)*.05*uGlitch;
  float ec = uGlitch*.0032*(1.+bande*3.);
  vec3 c;
  if (uGlitch > .01) {
    c = vec3(texture(uImage, uv+vec2(ec,0.)).r, texture(uImage, uv).g, texture(uImage, uv-vec2(ec,0.)).b);
  } else c = texture(uImage, uv).rgb;
  c -= uFond;
  vec3 halo = texture(uHalo, uv).rgb;
  c += halo*uForceHalo;

  // Sol poli : le halo se reflète, atténué.
  float ys = uSol+uTaille.x*.10;
  if (vPos.y > ys) {
    float dy = (vPos.y-ys)/uTaille.y;
    vec2 m = vec2(uv.x, 1.-(ys-(vPos.y-ys)*1.15)/uTaille.y);
    // Net près du bord, plus doux en s'éloignant : douze points en spirale sur l'image en pleine finesse.
    float rayon = .4+dy*11.;
    vec3 r = vec3(0.);
    for (int i = 0; i < 12; i++) {
      float a = float(i)*2.39996;
      vec2 d = vec2(cos(a), sin(a))*sqrt((float(i)+.5)/12.)*rayon;
      r += max(texture(uImage, m+d/uTaille).rgb-uFond, 0.);
    }
    r = r/12. + texture(uFlou, m).rgb*.05;
    // Sans sol (dans les jeux), pas de reflet : il recopiait le plateau par-dessus lui-même.
    c += r*.55*smoothstep(0., .035, dy)*exp(-dy*5.)*smoothstep(.05, .45, uSolForce);
  }
  c = max(c, 0.);
  c = 1.-exp(-c*1.32);
  c = pow(c, vec3(.94));
  vec2 v = vUv-.5;
  c *= 1.-dot(v,v)*.55;
  c *= 1.-uSombre;
  c *= .985+.015*sin(vPos.y*2.094);
  float grain = (h(vPos+fract(uT)*61.)-.5)/255.;
  float ouvert = smoothstep(uHaut, uHaut+10., vPos.y);
  o = vec4(uFond + (c + grain*2.2)*ouvert, 1.);
}`;
