// Les décors de sa chambre : un morceau de nuanceur chacun, ajouté à la pièce commune.
//
// Chaque décor écrit une fonction « vec3 decor(vec2 u) » :
//   u.x va de -0.5 à 0.5, u.y part de 0 en haut (même unité : la largeur de l'écran).
// Constantes à régler : BRUME (fond nébuleux), SOL (anneaux au sol), FAISCEAU (rayon qui la porte).

const COMMUN = `
float h1(float n){ return fract(sin(n*127.1)*43758.5453); }
float h2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
float ligne(vec2 p, vec2 a, vec2 b){ vec2 d=b-a, q=p-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
`;

const VIDE = { brume: 1, sol: 1, faisceau: 1, code: 'vec3 decor(vec2 u){ return vec3(0.); }' };

export const DECORS = {
  refuge: VIDE,

  pluie: {
    brume: 0.35, sol: 0.75, faisceau: 0.8,
    code: `${COMMUN}
vec3 lueurs(vec2 u){
  vec3 c = vec3(0.);
  for (int i=0;i<18;i++){
    float n = float(i);
    vec2 p = vec2(h1(n+.3)*1.3-.65, .62+h1(n+4.7)*1.35);
    float r = .035+.055*h1(n+9.1), d = length(u-p);
    float disque = smoothstep(r, r*.80, d)*(.55+.45*smoothstep(r*.2, r*.95, d));
    vec3 k = mix(vec3(.10,.34,1.), vec3(1.,.50,.16), step(.66, h1(n+2.2)));
    k = mix(k, vec3(1.,.18,.55), step(.88, h1(n+7.7)));
    c += k*disque*(.55+.45*sin(uT*.5+n*2.4));
  }
  return c;
}
// xy : décalage de l'image vue à travers la goutte ; z : présence
vec3 gouttes(vec2 u, float n, float v){
  vec2 g = vec2(u.x*n, u.y*n*.36);
  float col = floor(g.x), r = h1(col+n);
  g.y -= uT*v*(.5+r)+r*17.;
  vec2 id = floor(g), f = fract(g)-.5;
  float a = h2(id+n), x = (a-.5)*.55 + sin(g.y*3.+a*20.)*.05;
  vec2 p = vec2(f.x-x, (f.y-.22)*2.78);
  float d = length(p*vec2(1.,.82));
  float tete = smoothstep(.15, .07, d);
  float haut = -p.y;
  float queue = smoothstep(.055, .0, abs(p.x))*smoothstep(.0,.15,haut)*smoothstep(1.7,.2,haut)*.55;
  float perles = smoothstep(.05,.015,length(vec2(p.x, fract(haut*3.2+a)*.31-.15)))*smoothstep(.1,.4,haut)*smoothstep(1.9,.6,haut);
  float k = max(tete, max(queue, perles*.8));
  return vec3(p*tete*.9, k)*step(.18, a);
}
vec3 decor(vec2 u){
  vec3 a = gouttes(u, 9., .30), b = gouttes(u+.37, 16., .20);
  vec2 dep = (a.xy+b.xy)*.55;
  float k = max(a.z, b.z*.7);
  vec3 flou = lueurs(u)*.30;
  vec3 net = lueurs(u+dep)*1.25+vec3(.10,.22,.42);
  vec3 c = mix(flou, net, k*.62);
  // Montants de la fenêtre, à peine visibles
  float m = smoothstep(.006,.0,abs(abs(u.x)-.455))*.05;
  return c+vec3(.3,.6,1.)*m;
}` },

  ville: {
    brume: 0.5, sol: 0.8, faisceau: 0.8,
    code: `${COMMUN}
vec3 immeubles(vec2 u, float n, float base, float haut, float graine, float force){
  float x = u.x*n+graine*3.7, id = floor(x), f = fract(x);
  float h = haut*(.35+.65*h1(id+graine));
  float cime = base-h, bord = .035;
  float dedans = step(bord, f)*step(f, 1.-bord)*step(cime, u.y);
  if (dedans < .5) {
    float lueur = exp(-max(cime-u.y,0.)*26.);
    return vec3(.02,.07,.22)*lueur*force*step(u.y,cime);
  }
  float colonnes = 3.+floor(h1(id+graine+.5)*3.);
  vec2 g = vec2((f-bord)/(1.-2.*bord)*colonnes, (u.y-cime)*n*colonnes*.62);
  vec2 k = floor(g), q = abs(fract(g)-.5);
  float a = h2(k+id*13.+graine*7.);
  // Quelqu'un allume, quelqu'un éteint. Lentement.
  float cycle = floor(uT*.045+a*7.);
  float allume = step(.71, h2(k+id*3.1+cycle*1.7+graine));
  float vitre = smoothstep(.36,.30,q.x)*smoothstep(.33,.27,q.y)*step(.4, g.y);
  vec3 t = mix(vec3(1.,.62,.26), vec3(.36,.72,1.), step(.55, a));
  t = mix(t, vec3(.9,.35,.75), step(.94, a));
  vec3 c = vec3(.006,.016,.045)*(1.+.8*smoothstep(.03,0.,u.y-cime));
  return (c + t*vitre*(allume*.62+.022))*force;
}
vec3 decor(vec2 u){
  float base = uSol/uTaille.x+.55;
  float x = uT*.0014;
  vec3 c = vec3(.016,.030,.085)*smoothstep(.1,1.2,u.y);
  vec3 a = immeubles(u+vec2(x*.4,0.), 9., base, 1.05, 1.3, .34);
  vec3 b = immeubles(u+vec2(x,0.), 6., base, .74, 4.1, .62);
  vec3 d = immeubles(u+vec2(x*2.,0.), 3.8, base, .42, 8.6, 1.);
  c += a; 
  if (dot(b,vec3(1.)) > .012) c = b;
  if (dot(d,vec3(1.)) > .018) c = d;
  float antenne = smoothstep(.004,.0,length(u-vec2(.285,base-.80)))*step(.5,fract(uT*.42));
  return c+vec3(1.,.12,.2)*antenne*1.6;
}` },

  abysse: {
    brume: 0.45, sol: 0.7, faisceau: 0.45,
    code: `${COMMUN}
vec3 decor(vec2 u){
  float y = u.y;
  vec3 c = mix(vec3(.012,.115,.20), vec3(.002,.016,.055), smoothstep(.1,1.5,y));
  // Rais de lumière qui descendent de la surface
  vec2 s = u-vec2(-.12,-.55);
  float a = atan(s.x, s.y);
  float r = .5+.5*sin(a*19.+uT*.21), q = .5+.5*sin(a*31.-uT*.16+2.);
  c += vec3(.10,.46,.62)*pow(r*q,2.2)*exp(-y*1.25)*.62;
  // Reflets d'eau
  vec2 p = u*vec2(7.,11.)+vec2(uT*.11,0.);
  float v = abs(sin(p.x+sin(p.y*.8+uT*.5)*1.3)+sin(p.y*.7-uT*.33+sin(p.x*1.2)));
  c += vec3(.10,.42,.52)*pow(max(0.,1.-v*.9),5.)*exp(-y*2.6)*.5;
  // Bulles
  for (int i=0;i<9;i++){
    float n = float(i), t = fract(uT*(.030+.028*h1(n))+h1(n+3.));
    vec2 b = vec2(h1(n+7.)*1.05-.52+sin(uT*.8+n*2.)*.016, 2.05-t*2.2);
    float ra = .006+.012*h1(n+5.), d = length(u-b);
    c += vec3(.35,.80,.95)*(smoothstep(.003,.0,abs(d-ra))*.42+smoothstep(ra*.35,0.,length(u-b+ra*.4))*.6)*smoothstep(0.,.1,t)*smoothstep(1.,.8,t);
  }
  // Neige marine
  vec2 g = (u+vec2(sin(uT*.05)*.05,-uT*.010))*24.;
  vec2 id = floor(g); float h = h2(id);
  c += vec3(.4,.75,.9)*smoothstep(.09,.0,length(fract(g)-vec2(.2+.6*h,.2+.6*h2(id+9.))))*step(.72,h)*(.18+.14*sin(uT+h*40.));
  // Algues, au bord
  for (int i=0;i<6;i++){
    float n = float(i), cote = mod(n,2.)<.5 ? -1. : 1.;
    float x0 = cote*(.36+.15*h1(n+1.)), haut = .34+.40*h1(n+2.);
    float t = clamp((2.12-y)/haut, 0., 1.);
    float x = x0+sin(uT*.55+t*4.2+n)*.032*t;
    float l = .011*(1.-t*.75);
    float d = abs(u.x-x);
    c += mix(vec3(.0,.30,.26), vec3(.08,.62,.58), t)*(smoothstep(l,l*.4,d)*.34+exp(-d*70.)*.10)*smoothstep(1.,.80,t);
  }
  return c;
}` },

  serre: {
    brume: 0.5, sol: 0.85, faisceau: 0.8,
    code: `${COMMUN}
vec3 fougere(vec2 u, vec2 pied, float haut, float courbe, float graine){
  float t = (pied.y-u.y)/haut;
  if (t < 0. || t > 1.02) return vec3(0.);
  float balance = sin(uT*.42+graine*5.+t*1.5)*.012*t;
  float x = pied.x+courbe*t*t+balance;
  float dx = u.x-x, ad = abs(dx);
  float large = .135*haut*sin(min(1.,t*1.25+.12)*2.75)*(1.-t*.35);
  float tige = smoothstep(.0035,.0008,ad)*.75;
  // Folioles : des bandes inclinées qui s'affinent vers la pointe
  float s = fract(t*21.-ad*7.5/haut+graine);
  float k = clamp(ad/max(large,.001),0.,1.);
  float feuille = smoothstep(.5*(1.-k*k),.5*(1.-k*k)-.16,abs(s-.5))*step(ad,large)*step(.06,t);
  float nerf = smoothstep(.07,.0,abs(s-.5))*step(ad,large)*step(.06,t);
  vec3 c = mix(vec3(.01,.20,.24), vec3(.10,.85,.72), t);
  float pulse = .72+.28*sin(uT*.7+graine*9.-t*5.);
  return c*(feuille*.20+nerf*.22+tige)*pulse;
}
vec3 decor(vec2 u){
  vec3 c = vec3(.004,.030,.040)*smoothstep(.2,1.8,u.y);
  // Verrière
  float m = smoothstep(.0028,.0,abs(fract(u.x*3.4+.5)-.5)/3.4)+smoothstep(.0028,.0,abs(length(vec2(u.x,u.y-1.18)*vec2(1.,.80))-.90));
  c += vec3(.10,.32,.42)*m*.24*smoothstep(1.25,.2,u.y);
  c += fougere(u, vec2(-.50,1.98), .95, .15, .1)*.6;
  c += fougere(u, vec2(.52,2.02), 1.05, -.16, .7)*.6;
  c += fougere(u, vec2(-.40,2.10), .74, -.13, .33);
  c += fougere(u, vec2(.36,2.12), .66, .15, .58);
  c += fougere(u, vec2(-.58,2.02), .70, .22, .85);
  c += fougere(u, vec2(.60,1.88), .82, -.20, .21);
  // Lucioles
  for (int i=0;i<10;i++){
    float n = float(i);
    vec2 p = vec2(sin(uT*(.07+.05*h1(n))+n*2.3)*.46, .62+.95*h1(n+5.)+sin(uT*.23+n)*.06);
    float f = pow(.5+.5*sin(uT*(.6+h1(n+8.))+n*3.),3.);
    c += vec3(.85,1.,.45)*(exp(-length(u-p)*170.)*1.6+exp(-length(u-p)*38.)*.12)*f;
  }
  return c;
}` },

  observatoire: {
    brume: 0.6, sol: 0.7, faisceau: 0.8,
    code: `${COMMUN}
vec3 etoiles(vec2 p, float n, float seuil){
  vec2 g = p*n, id = floor(g); float h = h2(id);
  vec2 o = vec2(.2+.6*h2(id+3.), .2+.6*h2(id+7.));
  float d = length(fract(g)-o);
  float f = step(seuil,h)*(.55+.45*sin(uT*(.6+h*2.)+h*60.));
  vec3 t = mix(vec3(.6,.82,1.), vec3(1.,.80,.62), step(.93,h2(id+11.)));
  return t*(smoothstep(.055,.0,d)+exp(-d*15.)*.22)*f;
}
// Une constellation. Il faut connaître l'animal pour le voir.
vec3 figure(vec2 p){
  vec2 q[11] = vec2[11](vec2(-.150,.052),vec2(-.142,.004),vec2(-.098,-.026),vec2(-.070,-.052),vec2(-.040,-.018),
    vec2(.040,-.036),vec2(.112,-.010),vec2(.108,.058),vec2(.050,.030),vec2(-.030,.034),vec2(-.036,.082));
  float d = 1., e = 1.;
  for (int i=0;i<10;i++) d = min(d, ligne(p,q[i],q[i+1]));
  d = min(d, ligne(p,q[9],q[1]));
  for (int i=0;i<11;i++) e = min(e, length(p-q[i]));
  return vec3(.35,.62,1.)*smoothstep(.0016,.0003,d)*.20+vec3(.8,.93,1.)*(smoothstep(.0052,.0014,e)+exp(-e*230.)*.4);
}
vec3 decor(vec2 u){
  float a = uT*.0042;
  vec2 p = u-vec2(.1,1.0);
  p = mat2(cos(a),-sin(a),sin(a),cos(a))*p;
  vec3 c = etoiles(p, 17., .80)*.95+etoiles(p+3.3, 34., .86)*.5;
  float voie = exp(-pow((p.x*.8+p.y*.45)*2.6,2.));
  c += vec3(.05,.09,.22)*voie*.55;
  c += figure((u-vec2(.235,.46))*1.05)*(.75+.25*sin(uT*.5));
  // Une planète se lève à gauche
  vec2 s = u-vec2(-.46,.94); float r = length(s);
  float ra = .245;
  float nuit = smoothstep(ra+.002, ra-.002, r);
  float lum = clamp(dot(normalize(vec3(s,sqrt(max(ra*ra-r*r,0.0001)))), normalize(vec3(.75,-.62,.18))),0.,1.);
  float bandes = .75+.25*sin(s.y*62.+sin(s.x*17.)*1.7);
  c = mix(c, vec3(.09,.26,.62)*pow(lum,1.35)*bandes+vec3(.002,.006,.018), nuit);
  c += vec3(.22,.52,1.)*exp(-abs(r-ra)*85.)*.34*smoothstep(-.2,.9,dot(normalize(s),normalize(vec2(.75,-.62))));
  float an = length(mat2(.94,-.34,.34,.94)*s*vec2(1.,3.9));
  float devant = step(0., dot(s, vec2(.34,.94)));
  c += vec3(.42,.62,1.)*(smoothstep(.022,.0,abs(an-.36))*.16+smoothstep(.008,.0,abs(an-.40))*.13)*max(devant,1.-nuit);
  return c;
}` },

  archives: {
    brume: 0.35, sol: 0.7, faisceau: 0.7,
    code: `${COMMUN}
vec3 decor(vec2 u){
  float horizon = uCentre.y/uTaille.x;
  vec2 p = vec2(u.x, u.y-horizon);
  float ax = max(abs(p.x), .0008);
  // Mur : profondeur selon l'écart au centre
  float z = .5/ax, y = p.y/ax*.5;
  float mur = step(abs(y), 1.32);
  float av = z*1.5+uT*.045;
  vec2 g = vec2(av*2., y*5.);
  vec2 id = floor(g), f = fract(g);
  float cote = p.x < 0. ? 0. : 31.;
  float a = h2(id+cote);
  float ex = .07*z, ey = .05*z*.8;
  vec2 q = min(f, 1.-f);
  float cadre = 1.-smoothstep(0., .05+ex*.10, min(q.x-.045, q.y-.06));
  float brume = exp(-z*.42)*smoothstep(1.0,1.5,z);
  float loin = exp(-z*.36);
  float actif = step(.90, h2(id+cote+floor(uT*.12+a*5.)));
  vec3 t = mix(vec3(.05,.20,.62), vec3(.26,.72,1.), actif);
  vec3 c = t*(cadre*.30+actif*.13*(1.-cadre))*loin*mur;
  // Une petite étiquette lumineuse sur chaque tiroir
  float et = step(abs(f.x-.5),.17)*step(abs(f.y-.34),.055);
  float voyant = smoothstep(.10,.03,length((f-vec2(.5,.72))*vec2(1.,.62)));
  c += vec3(.32,.66,1.)*et*.24*loin*mur*step(.3,a);
  c += mix(vec3(.2,.85,1.), vec3(1.,.52,.2), step(.86,a))*voyant*loin*mur*(.35+.65*step(.35,fract(uT*(.12+a*.3)+a*9.)))*.75;
  // Un trait de lumière parcourt les rayonnages
  float balai = exp(-abs(fract(av*.11-uT*.05)-.5)*70.);
  c += vec3(.16,.50,1.)*balai*loin*mur*.35;
  // Sol et plafond
  float zs = 1.32*.5/max(abs(p.y),.001);
  float plan = 1.-mur;
  float raies = smoothstep(.06+zs*.02,.0,abs(fract(zs*3.+uT*.09)-.5)*.9);
  c += vec3(.03,.12,.38)*raies*exp(-zs*.6)*plan*.45;
  c += vec3(.12,.36,.95)*exp(-length(p)*5.)*.16;
  return c;
}` },

  aurores: {
    brume: 0.4, sol: 0.75, faisceau: 0.7,
    code: `${COMMUN}
float voile(vec2 u, float n, float v){
  float x = u.x*1.7+n*3.1;
  float onde = sin(x*2.1+uT*v)*.10+sin(x*4.7-uT*v*1.6+n)*.045+sin(x*9.3+uT*v*.7)*.018;
  float pied = .92+.10*n+onde;
  float h = pied-u.y;
  float raies = .55+.45*bruit(vec3(x*8.+onde*22., uT*v*.8, n*5.)).x;
  raies *= .7+.3*bruit(vec3(x*24., uT*v*1.3, n)).y;
  return smoothstep(-.012,.05,h)*exp(-max(h,0.)*(2.6+n*.5))*raies*(.72+.28*sin(x*1.3-uT*v*.5+n*2.));
}
vec3 decor(vec2 u){
  vec3 c = vec3(.004,.012,.038);
  vec2 g = u*30., id = floor(g); float h = h2(id);
  c += vec3(.7,.86,1.)*smoothstep(.07,.0,length(fract(g)-vec2(.2+.6*h2(id+3.),.2+.6*h2(id+7.))))*step(.84,h)*(.35+.3*sin(uT*(.7+h*2.)+h*50.))*smoothstep(1.6,.6,u.y);
  float sol = uSol/uTaille.x+.02;
  vec2 m = u; float reflet = 1.;
  if (u.y > sol) { m.y = sol-(u.y-sol)*1.5; m.x += sin(u.y*70.+uT*.8)*.006; reflet = .26*exp(-(u.y-sol)*2.2); }
  float a = voile(m, 0., .16), b = voile(m, .8, .12), d = voile(m, -.7, .10);
  vec3 aur = mix(vec3(.05,1.,.55), vec3(.10,.55,1.), smoothstep(.95,.35,m.y))*a*.62;
  aur += mix(vec3(.10,.95,.70), vec3(.45,.20,1.), smoothstep(1.0,.35,m.y))*b*.46;
  aur += vec3(.42,.16,.95)*d*.30;
  c += aur*reflet;
  // Montagnes lointaines
  float cime = sol-.055-.050*bruit(vec3(u.x*4.2+2.,1.,3.)).x-.022*bruit(vec3(u.x*13.,4.,1.)).x;
  if (u.y > cime && u.y < sol) c = mix(vec3(.010,.028,.062), vec3(.020,.060,.105), smoothstep(cime+.05,cime,u.y))+aur*.05;
  c += vec3(.10,.30,.42)*exp(-abs(u.y-sol)*150.)*.22;
  // Neige fine
  for (int i=0;i<12;i++){
    float n = float(i), t = fract(uT*(.020+.018*h1(n))+h1(n+2.));
    vec2 q = vec2(fract(h1(n+6.)+uT*.008*(h1(n)-.3))*1.1-.55+sin(uT*.5+n)*.02, t*2.2);
    c += vec3(.75,.90,1.)*smoothstep(.0052,.0012,length(u-q))*.55;
  }
  return c;
}` },

  // Un bureau, une lampe, de la pluie au carreau. Il faut l'avoir mérité.
  'piece-de-nuit': {
    brume: 0.3, sol: 0.55, faisceau: 0.75,
    code: `${COMMUN}
float boite(vec2 p, vec2 c, vec2 d){ vec2 q = abs(p-c)-d; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float tube(float d){ d = abs(d); return exp(-d*420.)*1.1+exp(-d*60.)*.34; }
vec3 decor(vec2 u){
  vec3 c = vec3(0.);
  float table = 1.655;
  // La fenêtre : des lueurs floues, et la pluie qui tombe devant.
  float f = boite(u, vec2(0.,.80), vec2(.455,.56));
  if (f < 0.) {
    for (int i=0;i<11;i++){
      float n = float(i);
      vec2 p = vec2(h1(n+1.3)-.5, .78+h1(n+6.1)*.55);
      float r = .025+.045*h1(n+3.7), d = length(u-p);
      vec3 k = mix(vec3(.12,.36,1.), vec3(1.,.55,.20), step(.62, h1(n+8.2)));
      c += k*smoothstep(r, r*.7, d)*.20*(.6+.4*sin(uT*.4+n*1.9));
    }
    for (int k=0;k<2;k++){
      float n = 46.+float(k)*37., col = floor(u.x*n), a = h1(col+float(k)*17.);
      float y = fract(u.y*(1.1+float(k)*.5)-uT*(.42+a*.5)+a*13.);
      float x = abs(fract(u.x*n)-.5);
      c += vec3(.30,.58,1.)*smoothstep(.90,1.,y)*smoothstep(.42,.05,x)*step(.5,h1(col+4.4))*.20;
    }
    float m = smoothstep(.0035,.0,abs(u.x))+smoothstep(.0035,.0,abs(u.y-1.02));
    c += vec3(.25,.5,1.)*m*.10;
  }
  c += vec3(.28,.56,1.)*(smoothstep(.005,.0,abs(f))*.22+exp(-abs(f)*70.)*.035);
  // Une lune en tube de verre, accrochée près de la fenêtre. Elle a un faux contact.
  vec2 l = u-vec2(.335,1.475);
  float lune = max(length(l)-.052, .047-length(l-vec2(.027,-.014)));
  c += vec3(1.,.34,.66)*tube(lune)*(h1(floor(uT*11.)) < .03 ? .35 : 1.)*.85;
  // La lampe de bureau et ce qu'elle éclaire.
  vec2 pied = vec2(-.375,table), coude = vec2(-.425,1.525), tete = vec2(-.325,1.435);
  float bras = min(ligne(u,pied,coude), ligne(u,coude,tete));
  c += vec3(.45,.72,1.)*(smoothstep(.0042,.0012,bras)*.75+exp(-bras*90.)*.10);
  float socle = ligne(u,pied+vec2(-.035,-.002),pied+vec2(.035,-.002));
  c += vec3(.45,.72,1.)*smoothstep(.0055,.0015,socle)*.7;
  vec2 axe = normalize(vec2(.55,1.)), v = u-tete;
  float le = dot(v,axe), tr = abs(dot(v,vec2(axe.y,-axe.x)));
  float abat = max(tr-(.012+le*.62), max(-le, le-.055));
  c += vec3(.55,.80,1.)*smoothstep(.0045,.0,abs(abat))*.8;
  float cone = smoothstep(.0,-.09,tr-(.030+le*.74))*smoothstep(.03,.09,le)*smoothstep(.40,.04,le)*step(u.y,table);
  c += vec3(1.,.66,.30)*cone*.24;
  float nappe = exp(-pow((u.x+.21)/.17,2.))*exp(-max(u.y-table,0.)*52.)*step(table,u.y);
  c += vec3(1.,.64,.28)*nappe*.55;
  // Le bord de la table, et la tasse, beaucoup trop près.
  float bord = smoothstep(.0035,.0,abs(u.y-table))*smoothstep(.31,.30,u.x);
  c += vec3(.35,.62,1.)*bord*.55;
  c += vec3(.35,.62,1.)*smoothstep(.0035,.0,abs(u.x-.305))*step(table,u.y)*smoothstep(1.80,table,u.y)*.35;
  vec2 t = u-vec2(.262,table-.034);
  float tasse = boite(t, vec2(0.), vec2(.030-t.y*.10,.032));
  float anse = max(abs(length(t-vec2(-.040,.002))-.016), t.x+.032);
  c += vec3(.62,.86,1.)*(smoothstep(.0038,.0,abs(tasse))+smoothstep(.0038,.0,anse))*.7;
  float vapeur = smoothstep(.006,.0,abs(t.x-.010*sin(t.y*46.+uT*1.6)))*smoothstep(-.115,-.05,t.y)*step(t.y,-.040);
  return c+vec3(.6,.8,1.)*vapeur*.20;
}` },
};

export const NOMS_DECORS = Object.keys(DECORS);
