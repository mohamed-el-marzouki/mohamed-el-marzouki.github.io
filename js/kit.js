// Kit commun des maquettes : matières, lumière, assemblage pièce par pièce et fusion des pièces fixes d'une parcelle.
// Une parcelle = plaque de 12 × 12. Origine au centre, dessus de plaque à y = 0, avant vers +z.
// Deux mondes, une seule géométrie : la nuit, une galerie (socles noirs, projecteurs) ; le jour, un atelier (carton plume, bouleau, plexi).
import * as THREE from '../vendor/three.min.js';
import { boite, cylindre, galette } from './geometries.js';

export const SOCLE = 2.1, SOL = -.36 - SOCLE;     // la nuit : hauteur des socles, niveau du sol de la salle
export const TABLE = -.66;                        // le jour : niveau de la table, juste sous la plaque
const CARTE = 14;                                 // côté couvert par la carte de hauteurs d'une parcelle

// Rendu des tons : fidèle jusqu'à 0,72 (les couleurs des projets ne virent pas), puis épaule douce vers le blanc.
const C = THREE.ShaderChunk;
C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure; float p = max(color.r, max(color.g, color.b)); if (p < .72) return color;
  float n = 1. - .0784 / (p + .28 - .72); return mix(vec3(n), color * n / p, 1. / (.12 * (p - n) + 1.)); }`);

// Ombres douces et sans grain : grille fixe de 16 relevés filtrés par le matériel, pondérés en cloche.
{
  const s = C.shadowmap_pars_fragment, a = s.indexOf('float getShadow( sampler2DShadow'), b = s.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )', a);
  if (a > 0 && b > 0) C.shadowmap_pars_fragment = s.slice(0, a) + `float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
      vec3 c = shadowCoord.xyz / shadowCoord.w; c.z += shadowBias;
      if (c.x < 0. || c.x > 1. || c.y < 0. || c.y > 1. || c.z > 1.) return 1.;
      float s = 0., pas = shadowRadius / shadowMapSize.x;
      for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) { vec2 o = vec2(float(i), float(j)) - 1.5; s += texture(shadowMap, vec3(c.xy + o * pas, c.z)) * (abs(o.x) < 1. ? .34 : .16) * (abs(o.y) < 1. ? .34 : .16); }
      return mix(1., s, shadowIntensity);
    }
  ` + s.slice(b);
}

// `objet` : la maquette montée ; `plan` : le même projet couché, dessiné au trait.
export const PALETTES = {
  nuit: {
    objet: { blanc: '#d2d0cc', beton: '#8b8d92', sombre: '#0b0c0e', ecran: '#12161c', plaque: '#3b3d41', socle: '#15161a', verre: '#dfe9f5' },
    plan: { blanc: '#7a828e', beton: '#262a31', sombre: '#0e1013', ecran: '#14181e', plaque: '#1a1c20', socle: '#15161a', verre: '#a9c4e6' },
    pas: 16.5, verreA: .1, trait: '#e8ebee', traitA: .5, encre: '#f1efe9', fond: '#0c0d0f', sol: '#494b50', reflet: .5, rugosite: .5, ombre: .05, ambiance: .3,
    cle: '#fff5ea', cleI: 4.3, cleAz: -84, cleEl: 49, flou: 1.9, contre: '#a9c1ea', contreI: 1.5, ciel: '#8fa0bd', cielI: .16, env: .9, filet: .8, halo: .036, accent: .3, diffus: .55, lueur: .016,
  },
  jour: {
    plan: { blanc: '#fbfaf7', beton: '#d5d5d0', sombre: '#2b2e33', ecran: '#3a3f47', plaque: '#f6f5f1', verre: '#ffffff' },
    pas: 13.5, verreA: .16, trait: '#17191c', traitA: .5, encre: '#17191c', fond: '#e3e5e1', reflet: 0, ombre: 1, ambiance: 1,
    cle: '#fff4e6', cleI: 4.15, cleAz: -112, cleEl: 43, flou: 2.6, contre: '#dfe9ff', contreI: 0, ciel: '#ffffff', cielI: 0, env: .54, filet: 0, halo: 0, accent: 0, diffus: 1, lueur: 0,
  },
};
const POLI = { blanc: .5, beton: .36, sombre: .2, ecran: .12, accent: .3, plaque: .42, socle: .24, verre: .06, voile: .6 };

// Le jour, chaque matière prend une « peau ». Une parcelle peut en changer : def.peaux = { blanc: 'bois' }.
const PEAUX = { blanc: 'carton', beton: 'bois', sombre: 'metal', ecran: 'fume', accent: 'plexi', plaque: 'carton', socle: 'metal', tranche: 'bois', verre: 'verre', voile: 'voile' };
const PROPRES = { ronin: { blanc: 'bois', beton: 'carton' } };       // Rōnin : le relief est taillé dans le bouleau, la route est en carton
const PEAU = {                                                       // couleur, rugosité, métal
  carton: ['#f3f2ee', .86, 0], bois: ['#ffffff', .6, 0], metal: ['#5b5e63', .42, .9], fume: ['#15181d', .1, 0], plexi: [null, .12, 0], verre: ['#ffffff', .05, 0], voile: ['#000000', .6, 0],
};
const TEINTE = {
  carton: 'diffuseColor.rgb *= 1. + uPeau * (.07 * texture2D(uGrain, (abs(vNo.y) > .5 ? vPo.xz : vPo.zy + vPo.x) * .42).b - .035);',
  bois: `{ float cote = smoothstep(.75, .55, abs(vNo.y)); vec4 gr = texture2D(uGrain, vPo.xz * vec2(.12, .17) + vPo.y * .37);
    vec3 face = mix(vec3(.79, .60, .385), vec3(.60, .40, .215), gr.r * .75) * (.93 + .14 * gr.g);
    float pli = vPo.y / .068, k = abs(fract(pli * .5) - .5) * 4. - 1.; vec4 gc = texture2D(uGrain, vec2((vPo.x + vPo.z) * .3, floor(pli) * .37));
    vec3 chant = mix(vec3(.40, .235, .115), vec3(.80, .60, .37), mix(smoothstep(-.18, .18, k), .52, clamp(fwidth(pli) * 1.6, 0., 1.))) * (.86 + .26 * gc.g);
    diffuseColor.rgb *= mix(vec3(1.), mix(face, chant, cote), uPeau); }`,
  metal: 'float br = texture2D(uGrain, abs(vNo.y) > .5 ? vPo.zx * vec2(.9, .06) : vec2(vPo.y * .9, (vPo.x + vPo.z) * .06)).a; diffuseColor.rgb *= mix(1., .9 + .2 * br, uPeau);',
};
export const commun = { uGrain: { value: null }, uPlat: { value: 0 } };   // uPlat = 1, vue de dessus : plus de brillances, le dessin reste net

// Veinage du bois (r), fibres (g), grain du papier (b), brossage du métal (a) : une texture dessinée une fois par la carte graphique.
export function creerGrain(rendu, dans = commun) {
  const t = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: 8 });
  const m = new THREE.ShaderMaterial({ depthTest: false, toneMapped: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 u;
    float ha(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float no(vec2 p, vec2 per){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 a = mod(i, per), b = mod(i + 1., per); return mix(mix(ha(a), ha(vec2(b.x, a.y)), f.x), mix(ha(vec2(a.x, b.y)), ha(b), f.x), f.y); }
    float fb(vec2 p, vec2 per){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * no(p, per); p *= 2.; per *= 2.; a *= .5; } return s; }
    void main(){ float w = fb(u * vec2(2., 3.), vec2(2., 3.)), v = .5 + .5 * sin((u.y * 9. + w * 5.) * 6.2831853); v = pow(v, 2.2) * (.35 + .65 * fb(u * vec2(3., 24.), vec2(3., 24.)));
      float f = fb(u * vec2(8., 160.), vec2(8., 160.)), tiret = smoothstep(.83, .93, no(u * vec2(40., 300.), vec2(40., 300.)));
      gl_FragColor = vec4(v + tiret * .35, f, fb(u * 90., vec2(90.)), no(u * vec2(420., 5.), vec2(420., 5.)) * .6 + no(u * vec2(130., 3.), vec2(130., 3.)) * .4); }` });
  const q = new THREE.FullScreenQuad(m); rendu.setRenderTarget(t); q.render(rendu); rendu.setRenderTarget(null); q.dispose(); m.dispose(); dans.uGrain.value = t.texture;
}

// Reflets : une petite salle avec ses panneaux lumineux, calculée une seule fois par thème.
export function creerReflets(rendu) {
  const pm = new THREE.PMREMGenerator(rendu), cuire = (haut, bas, panneaux) => {
    const s = new THREE.Scene();
    s.add(new THREE.Mesh(new THREE.SphereGeometry(60, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { h: { value: new THREE.Color(haut) }, b: { value: new THREE.Color(bas) } }, vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 v; uniform vec3 h, b; void main(){ gl_FragColor = vec4(mix(b, h, smoothstep(-.25, .5, v.y)), 1.); }' })));
    for (const [i, t, l, h, x, y, z] of panneaux) { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(t).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
    const t = pm.fromScene(s, .025, .1, 100).texture; s.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return t;
  };
  const r = {
    nuit: cuire('#0a0b0d', '#0a0b0d', [[9, '#fff1df', 1.1, 16, -4, 9, 0], [7, '#fff1df', 1.1, 16, 3, 10, 0], [3.2, '#b9cdf2', 9, 2.2, 0, 3.4, -12], [2.4, '#fff1df', 2, 7, -13, 4, 3], [2, '#cfdcf5', 2, 7, 13, 4, -2]]),
    jour: cuire('#6f757c', '#b9b3a8', [[5.2, '#fff8ee', 26, 20, -20, 24, 2], [2.6, '#eef4ff', 5, 30, 28, 12, 8], [1.5, '#ffffff', 34, 7, 4, 13, -30], [3.2, '#ffffff', 5, 9, -9, 15, 30], [1.15, '#fffaf2', 34, 14, 2, 11, 32]]),
  };
  pm.dispose(); return r;
}

export function creerLumieres(scene) {
  const cle = new THREE.DirectionalLight(), contre = new THREE.DirectionalLight(), ciel = new THREE.HemisphereLight('#fff', '#000', 1);
  cle.castShadow = true; cle.shadow.bias = -.0004; cle.shadow.normalBias = .05; cle.shadow.mapSize.set(2048, 2048);
  scene.add(cle, cle.target, contre, contre.target, ciel);
  return { cle, contre, ciel };
}

const LUMIERE = 'getDirectionalLightInfo( directionalLight, directLight );';
export const remplacer = (s, a, b) => { if (!s.includes(a)) throw new Error('shader : ' + a); return s.replace(a, b); };
export const chunkLumiere = f => remplacer(C.lights_fragment_begin, LUMIERE, LUMIERE + f);
export const versMonde = s => remplacer(remplacer(s, '#include <common>', '#include <common>\nvarying vec3 vMonde;'), '#include <project_vertex>', '#include <project_vertex>\nvMonde = (modelMatrix * vec4(transformed, 1.)).xyz;');

// Assemblage : chaque pièce attend son tour (aD), sort du plan, dépasse un peu et se pose. Les pièces mobiles arrivent en dernier.
const MONTE = `
attribute float aD; uniform float uLeve, uTrace; varying vec3 vMonde;
float monte(float y) {
  float o = aD > 0. ? aD : .92, p = clamp((uLeve - o * .64) / .36, 0., 1.) - 1., e = 1. + 2.3 * p * p * p + 1.3 * p * p;
  if (y < .001) return y;
  return uTrace < o * .8 + .1 ? -.05 : y * mix(.012, 1., e);
}`;
const POSER = `
vec4 monde4 = modelMatrix * vec4(transformed, 1.); monde4.y = monte(monde4.y); vMonde = monde4.xyz;
vec4 mvPosition = viewMatrix * monde4; gl_Position = projectionMatrix * mvPosition;`;

// Ajoute aux matières standard : l'assemblage, l'occlusion lue dans la carte de hauteurs (r = hauteur, g = plexi), et l'esprit de chaque thème.
function eclairer(m, u, peau) {
  m.dithering = true;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, commun, u);
    let v = remplacer(s.vertexShader, '#include <common>', '#include <common>\nvarying vec3 vPo, vNo;' + MONTE);
    v = remplacer(v, '#include <begin_vertex>', '#include <begin_vertex>\nvPo = position; vNo = normal;'); v = remplacer(v, '#include <project_vertex>', POSER);
    s.vertexShader = remplacer(v, '#include <worldpos_vertex>', 'vec4 worldPosition = monde4;');
    let f = remplacer(s.fragmentShader, '#include <common>', `#include <common>
      varying vec3 vMonde, vPo, vNo; uniform vec2 uCentre; uniform float uEclat, uAmb, uBrume, uDiffus, uPlat, uLueur, uPeau, uLeve; uniform vec3 uTeinte, uFond; uniform sampler2D uH, uGrain;
      vec2 uvH(vec2 q) { return vec2(q.x, -q.y) / ${CARTE.toFixed(1)} + .5; }
      float occlusion(vec3 p, vec3 n) {          // horizon de la carte dans 5 directions, à deux distances, puis pied des murs
        float s = 0., m = 1. - abs(n.y);
        for (int i = 0; i < 5; i++) {
          float a = float(i) * 1.25664 + .35; vec2 d = vec2(cos(a), sin(a)); float w = max(0., dot(n.xz, d)) * 2.2;
          vec2 h = vec2(textureLod(uH, uvH(p.xz + d * .3), .6).r, textureLod(uH, uvH(p.xz + d * 1.05), 2.2).r) - p.y - .03;
          h = max(h, 0.); h = h / sqrt(h * h + vec2(.09, 1.1)); s += mix(h.x * h.x * 1.1 + h.y * h.y, (h.x + h.y) * w * .8, m);
        }
        float g = p.y - textureLod(uH, uvH(p.xz + n.xz * .22), 0.).r;
        return clamp(s * .15 + m * .42 * exp(-max(g, 0.) * 3.4), 0., 1.);
      }`);
    f = remplacer(f, '#include <color_fragment>', `#include <color_fragment>\n#ifdef JOUR\n${TEINTE[peau] || ''}\n#endif`);
    f = remplacer(f, '#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n#ifdef JOUR\n${peau === 'metal' ? 'roughnessFactor += (br - .5) * .12 * uPeau;' : ''}\n#endif`);
    f = remplacer(f, '#include <lights_fragment_begin>', chunkLumiere(`
      #ifndef JOUR
      directLight.color *= uEclat * mix(1.16, .5, smoothstep(2., 9.2, length(vMonde.xz - uCentre)));      // projecteur centré sur le socle
      #endif`));
    f = remplacer(f, '#include <aomap_fragment>', `
      vec3 nw = inverseTransformDirection(normal, viewMatrix), pp = vec3(vMonde.x - uCentre.x, vMonde.y, vMonde.z - uCentre.y);
      float oc = pp.y < -.02 || uPlat > .97 ? 0. : occlusion(pp, nw), ao = 1. - oc * .92, vue = saturate(dot(normal, normalize(vViewPosition)));
      #ifdef JOUR
        vec3 aoc = pow(vec3(ao), vec3(1.) - .32 * diffuseColor.rgb);                                       // la lumière rebondit entre pièces claires
        reflectedLight.indirectDiffuse *= aoc; reflectedLight.directDiffuse *= mix(vec3(1.), aoc, .3);
        reflectedLight.indirectSpecular *= mix(ao, 1., .25); reflectedLight.directSpecular *= smoothstep(.12, .5, roughnessFactor);
        ${peau === 'plexi' ? `// plexi teinté dans la masse : clair au chant, dense de face
        float courbe = length(fwidth(vNo)) / max(length(fwidth(vPo)), 1e-5), chant = max(smoothstep(6., 18., courbe), smoothstep(.6, .66, abs(vNo.y)) * smoothstep(.82, .76, abs(vNo.y)) * step(courbe, .3));
        totalEmissiveRadiance += uTeinte * (chant * .5 + .2 + .14 * pow(1. - vue, 2.)) * uPeau;` : `// le plexi alentour colore ce qui le touche
        float reb = textureLod(uH, uvH(pp.xz + nw.xz * .3), 1.6).g * .5 + textureLod(uH, uvH(pp.xz + nw.xz * .8), 3.4).g * .9;
        reflectedLight.indirectDiffuse += diffuseColor.rgb * uTeinte * reb * exp(-max(0., pp.y - textureLod(uH, uvH(pp.xz), 3.).r - .4) * .8) * .34 * uPeau;`}
      #else
        reflectedLight.indirectDiffuse *= ao * uAmb * uDiffus; reflectedLight.indirectSpecular *= mix(.35, 1., ao) * uAmb${peau === 'fume' ? ' * .3; reflectedLight.directSpecular *= .4' : ''};      // un écran reste lisible sous les lampes
        reflectedLight.directDiffuse *= mix(.72, 1., ao); totalEmissiveRadiance *= uAmb;
        if (vMonde.y < -.5) totalEmissiveRadiance += uTeinte * uLueur * exp(-(vMonde.y - ${(SOL + .2).toFixed(2)}) * 2.4);   // la laque renvoie le filet lumineux
      #endif
      reflectedLight.directSpecular *= 1. - uPlat; reflectedLight.indirectSpecular *= 1. - uPlat;`);
    f = remplacer(f, '#include <dithering_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, uFond, uBrume);\n#include <dithering_fragment>');
    if (peau === 'verre') f = remplacer(f, '#include <opaque_fragment>', `
      #ifdef JOUR
        diffuseColor.a = clamp(.07 + .3 * pow(1. - vue, 5.) + max(max(totalSpecular.r, totalSpecular.g), totalSpecular.b), 0., 1.) * (1. - uBrume);
        outgoingLight = (totalDiffuse * .12 + vec3(.02, .03, .03) + totalSpecular) / max(diffuseColor.a, .02);
      #else
        diffuseColor.a = clamp(diffuseColor.a + pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.) * .35 + max(totalSpecular.r, totalSpecular.b) * .5, 0., .92) * (1. - uBrume);
      #endif
      #include <opaque_fragment>`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'maquette-' + peau;
  return m;
}

const dense = c => { const d = new THREE.Color(c); return d.setRGB(...[d.r, d.g, d.b].map(v => .86 * v ** 1.15)); };
export function creerMatieres(accent, u, peaux = {}) {
  const S = (nom, o = {}) => { const p = peaux[nom] || PEAUX[nom], m = eclairer(new THREE.MeshStandardMaterial({ roughness: POLI[nom] ?? .5, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...o }), u, p); m.peau = p; m.jourC = PEAU[p][0] ? new THREE.Color(PEAU[p][0]) : dense(accent); return m; };
  const t = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
  const trait = new THREE.LineBasicMaterial({ transparent: true, depthWrite: false });
  trait.onBeforeCompile = s => {                    // le tracé se dessine : chaque ligne part d'un bout et file vers l'autre
    Object.assign(s.uniforms, u);
    s.vertexShader = remplacer(remplacer(s.vertexShader, '#include <common>', '#include <common>\nattribute vec2 aT; varying vec2 vT;' + MONTE), '#include <project_vertex>', 'vT = aT;' + POSER);
    s.fragmentShader = remplacer(remplacer(s.fragmentShader, '#include <common>', '#include <common>\nuniform float uTrace, uBrume; varying vec2 vT;'), '#include <opaque_fragment>', `if (vT.y > (uTrace - (vT.x > 0. ? vT.x * .7 : .7)) / .3) discard;
      diffuseColor.a *= 1. - uBrume;\n#include <opaque_fragment>`);
  };
  trait.customProgramCacheKey = () => 'trait';
  return {
    blanc: S('blanc'), beton: S('beton'), sombre: S('sombre'), ecran: S('ecran'), plaque: S('plaque'), socle: S('socle'), tranche: S('tranche'),
    accent: S('accent', { color: accent, emissive: accent }),
    verre: S('verre', t), voile: S('voile', { ...t, color: accent, emissive: accent, opacity: .3 }),
    trait, filet: new THREE.MeshBasicMaterial({ color: accent }),
  };
}

const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _v = new THREE.Vector3(), _c = new THREE.Color(), _b = new THREE.Box3();
const hasard = n => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); }, borne = x => Math.min(1, Math.max(0, x));

export class Parcelle {
  constructor(def) {
    this.def = def; this.T = THREE; this.leve = this.lum = this.vu = 0;
    this.group = new THREE.Group();       // socle et plaque
    this.corps = new THREE.Group();       // ce qui se monte, pièce par pièce (dans le nuanceur : les repères restent ceux de la maquette finie)
    this.group.add(this.corps);
    const V = v => ({ value: v });
    this.u = { uCentre: V(new THREE.Vector2()), uEclat: V(1), uAmb: V(1), uBrume: V(0), uDiffus: V(1), uLueur: V(0), uPeau: V(0), uLeve: V(0), uTrace: V(0), uTeinte: V(new THREE.Color(def.accent)), uFond: V(new THREE.Color()), uH: V(null), ...def.uniformes };   // def.uniformes : grain propre à un autre canevas
    this.mat = creerMatieres(def.accent, this.u, def.peaux || PROPRES[def.id]);
    this.ombre = new THREE.MeshDepthMaterial();
    this.ombre.onBeforeCompile = s => { Object.assign(s.uniforms, this.u); s.vertexShader = remplacer(remplacer(s.vertexShader, '#include <common>', '#include <common>' + MONTE), '#include <project_vertex>', POSER); };
    this.ombre.customProgramCacheKey = () => 'ombre';
    this.releve = new THREE.ShaderMaterial({ uniforms: { ...this.u, uPlexi: V(0) }, side: THREE.DoubleSide, vertexShader: MONTE + 'void main(){ vec3 transformed = position;' + POSER + '}', fragmentShader: 'varying vec3 vMonde; uniform float uPlexi; void main(){ gl_FragColor = vec4(max(vMonde.y, 0.), uPlexi, 0., 1.); }' });
    this.carte = new THREE.WebGLRenderTarget(256, 256, { type: THREE.HalfFloatType, format: THREE.RGFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.u.uH.value = this.carte.texture;
    this._fixe = new Map(); this._traits = []; this._n = 0;
    const poser = (ou, geo, m, y, o) => { const p = this.piece(geo, m, o); p.position.y = y; ou.add(p); return p; }, sans = { traits: false };
    this.nuit = new THREE.Group(); this.jour = new THREE.Group(); this.group.add(this.nuit, this.jour);
    // la nuit : plaque sur caisson laqué, joint creux et filet lumineux au pied. def.taille = [largeur, profondeur] ; def.socle = hauteur du caisson
    const [lg, pr] = def.taille || [12, 12], so = def.socle || SOCLE, bas = -.36 - so;
    this.plaque = poser(this.nuit, this.boite(lg, .36, pr), 'plaque', -.36);
    poser(this.nuit, this.boite(lg - .3, .12, pr - .3), 'sombre', -.46, sans);
    poser(this.nuit, this.boite(lg, so - .34, pr), 'socle', bas + .24, sans);
    this.filet = poser(this.nuit, new THREE.BoxGeometry(lg - .28, .1, pr - .28).translate(0, .05, 0), 'filet', bas + .1, sans); this.filet.castShadow = false;
    poser(this.nuit, new THREE.BoxGeometry(lg - .5, .26, pr - .5).translate(0, .13, 0), 'sombre', bas, sans);
    // le jour : carton plume collé sur du contreplaqué
    poser(this.jour, this.boite(lg, .2, pr), 'plaque', -.2);
    poser(this.jour, this.boite(lg + .16, -TABLE - .2, pr + .16), 'tranche', TABLE, sans);
    const r = def.construire(this); this.jeu = typeof r === 'function' ? { maj: r } : r || {}; this.maj = this.jeu.maj || (() => {});
    this._finir();
  }
  // Géométries : base posée à y = 0, centrées en x et z.
  boite(l, h, p) { return boite(l, h, p); }
  cylindre(rBas, rHaut, h, seg) { return cylindre(rBas, rHaut, h, seg); }
  // Forme THREE.Shape dessinée en (x, y) : posée à plat, le « haut » de la forme part vers -z, épaisseur vers +y.
  galette(forme, h, seg) { return galette(forme, h, seg); }

  // Ordre de montée d'une pièce : du sol vers le haut, avec un léger désordre, comme des mains qui assemblent.
  _tour(g) { _b.setFromBufferAttribute(g.attributes.position); const c = _b.getCenter(_v); return .02 + .9 * borne(.52 * Math.max(0, _b.min.y) / 3.2 + .3 * (c.x + c.z + 11) / 22 + .18 * hasard(++this._n)); }
  // Pièce FIXE : fusionnée avec les autres de la même matière (gratuite en performances).
  fixe(geo, matiere, pos = [0, 0, 0], rot = [0, 0, 0], { traits = true, angle = 25 } = {}) {
    const m = new THREE.Matrix4().compose(_p.set(...pos), _q.setFromEuler(_e.set(...rot)), _s);
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m), d = this._tour(g);
    g.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(d), 1));
    if (!this._fixe.has(matiere)) this._fixe.set(matiere, []);
    this._fixe.get(matiere).push(g);
    if (!traits) return;
    const l = new THREE.EdgesGeometry(geo.vif || geo, angle).applyMatrix4(m), p = l.attributes.position, t = new Float32Array(p.count * 2), h = .25 * hasard(this._n);
    for (let i = 0; i < p.count; i++) { const j = i & ~1; t[i * 2] = .01 + .98 * borne((p.getX(j) - p.getZ(j) + 11) / 22 * .75 + h); t[i * 2 + 1] = i & 1; }
    l.setAttribute('aT', new THREE.BufferAttribute(t, 2)); l.setAttribute('aD', new THREE.BufferAttribute(new Float32Array(p.count).fill(d), 1)); this._traits.push(l);
  }
  // Pièce MOBILE : renvoie un Mesh indépendant (à animer dans maj). À limiter à ~25 par parcelle.
  mobile(geo, matiere, pos = [0, 0, 0], rot = [0, 0, 0], opts = {}) {
    const m = this.piece(geo, matiere, opts);
    m.position.set(...pos); m.rotation.set(...rot);
    this.corps.add(m); return m;
  }
  piece(geo, matiere, { traits = true, angle = 25 } = {}) {
    const m = new THREE.Mesh(geo, this.mat[matiere]);
    m.castShadow = matiere !== 'verre' && matiere !== 'voile'; m.receiveShadow = m.castShadow; m.customDepthMaterial = this.ombre;
    if (!m.castShadow) m.layers.set(1);              // calque 1 : absent de la carte de hauteurs
    else m.onBeforeRender = (r, s, c, g, q) => { const x = q.uniforms?.uPlexi; if (x) { x.value = m.material === this.mat.accent ? 1 : 0; q.uniformsNeedUpdate = true; } };
    if (traits) { const l = new THREE.LineSegments(new THREE.EdgesGeometry(geo.vif || geo, angle), this.mat.trait); l.layers.set(1); m.add(l); }
    return m;
  }
  _finir() {
    const fusion = (liste, attrs) => {
      const g = new THREE.BufferGeometry();
      for (const [a, k] of attrs) {
        const n = liste.reduce((s, x) => s + x.attributes[a].array.length, 0), t = new Float32Array(n);
        let o = 0; for (const x of liste) { t.set(x.attributes[a].array, o); o += x.attributes[a].array.length; }
        g.setAttribute(a, new THREE.BufferAttribute(t, k));
      }
      return g;
    };
    for (const [nom, liste] of this._fixe) this.corps.add(this.piece(fusion(liste, [['position', 3], ['normal', 3], ['aD', 1]]), nom, { traits: false }));
    if (this._traits.length) { const l = new THREE.LineSegments(fusion(this._traits, [['position', 3], ['aT', 2], ['aD', 1]]), this.mat.trait); l.layers.set(1); this.corps.add(l); }
    this._fixe = this._traits = null;
  }
  // Point le plus haut de la maquette montée : c'est là que s'accroche son nom sur la vue d'ensemble.
  cime() {
    const P = []; let h = 0; this.group.updateMatrixWorld(true);
    this.corps.traverse(o => { if (o.isMesh && o.visible && o.castShadow) { const q = o.geometry.attributes.position; for (let i = 0; i < q.count; i++) { _v.fromBufferAttribute(q, i).applyMatrix4(o.matrixWorld); if (_v.y > h - .2) { h = Math.max(h, _v.y); P.push(_v.toArray()); } } } });
    const T = P.filter(p => p[1] > h - .2), m = k => T.reduce((s, p) => s + p[k], 0) / T.length; return [m(0), h + .1, m(2)];
  }
  // Change de monde : mêmes matières, autre nuanceur (gardé en mémoire : le retour est immédiat).
  changer(P) {
    const jour = P === PALETTES.jour; this.jour.visible = jour; this.nuit.visible = !jour;
    for (const m of Object.values(this.mat)) if (m.peau && !!m.defines.JOUR !== jour) { jour ? m.defines.JOUR = 1 : delete m.defines.JOUR; m.needsUpdate = true; }
  }
  // Du dessin à l'objet : teinte, métal, rugosité et traits suivent la montée ; tout suit l'éclairage et la présence (vu : 0 = effacée).
  habiller(P) {
    const jour = P === PALETTES.jour, v = THREE.MathUtils.smoothstep(this.leve, .05, .85), l = this.lum, m = this.mat, u = this.u, a = this.def.accent;
    for (const k in m) { const q = m[k]; if (!q.peau || k === 'voile' || k === 'accent') continue; const plan = P.plan[k] || P.plan.plaque; q.color.set(plan).lerp(jour ? q.jourC : _c.set(P.objet[k] || plan), v); }
    for (const k in m) { const q = m[k]; if (q.peau) { q.roughness = jour ? PEAU[q.peau][1] : POLI[k] ?? .5; q.metalness = jour ? PEAU[q.peau][2] * v : k === 'beton' ? .82 * v : 0; } }
    m.accent.color.set(a); if (jour) m.accent.color.lerp(m.accent.jourC, v); m.accent.emissiveIntensity = P.accent;
    m.voile.color.set(jour ? 0 : a); m.voile.emissiveIntensity = jour ? 1 : .3 + P.accent; m.voile.opacity = .3 * this.vu; m.verre.opacity = P.verreA;
    m.trait.color.set(P.trait); m.trait.opacity = P.traitA * (1 - v) * (.22 + .78 * l); m.trait.visible = m.trait.opacity > .01;
    // filet : la teinte du projet, adoucie vers le blanc chaud pour ne pas virer au néon
    _c.set(a); const g = .3 * _c.r + .55 * _c.g + .15 * _c.b; m.filet.color.setRGB(_c.r + (g * 1.06 - _c.r) * .3, _c.g + (g - _c.g) * .3, _c.b + (g * .9 - _c.b) * .3).multiplyScalar(P.filet * (.1 + .9 * l)).lerp(_c.set(P.fond), 1 - this.vu);
    u.uPeau.value = v; u.uLueur.value = P.lueur * l; u.uDiffus.value = P.diffus; u.uBrume.value = 1 - this.vu; u.uFond.value.set(P.fond).convertLinearToSRGB(); u.uEclat.value = l; u.uAmb.value = P.ambiance + (1 - P.ambiance) * l;
  }
  lever(v, trace = v > 0 ? 1 : this.u.uTrace.value) { this.leve = this.u.uLeve.value = v; this.u.uTrace.value = trace; }
  // Position écran (px) d'un repère local, pour les étiquettes HTML.
  ecran([x, y, z], camera, l, h) {
    _v.set(x, y * Math.max(.012, this.leve), z); this.corps.localToWorld(_v); _v.project(camera);
    return [(_v.x + 1) / 2 * l, (1 - _v.y) / 2 * h];
  }
}

// Cartes de hauteurs, vues de dessus : elles donnent l'occlusion sans passe plein écran.
export function creerReleve(rendu, monde) {
  const cam = new THREE.OrthographicCamera(-CARTE / 2, CARTE / 2, CARTE / 2, -CARTE / 2, 0, 30); cam.up.set(0, 0, -1);
  return p => {
    const { x, z } = p.group.position, vus = monde.children.map(o => o.visible), auto = rendu.shadowMap.needsUpdate, fond = monde.background;
    cam.position.set(x, 20, z); cam.lookAt(x, 0, z); cam.updateMatrixWorld(); monde.children.forEach(o => o.visible = o === p.group); monde.background = null; monde.overrideMaterial = p.releve;
    rendu.shadowMap.needsUpdate = false; rendu.setRenderTarget(p.carte); rendu.setClearColor(0, 0); rendu.clear(); rendu.render(monde, cam); rendu.setRenderTarget(null);
    rendu.shadowMap.needsUpdate = auto; monde.overrideMaterial = null; monde.background = fond; monde.children.forEach((o, i) => o.visible = vus[i]);
  };
}
