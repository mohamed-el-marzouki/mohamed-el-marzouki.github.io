// Ce qui porte les maquettes. La nuit, le sol de la salle : béton poli qui reçoit les projecteurs découpés, les filets
// lumineux des socles et un reflet doux (la salle redessinée en miroir, en petite définition). Le jour, une table claire.
// Au loin, l'un et l'autre deviennent exactement la couleur de la page : pas de raccord avec le texte.
import * as THREE from '../vendor/three.min.js';
import { SOL, SOCLE, TABLE, commun, versMonde, remplacer, chunkLumiere } from './kit.js';

export function creerSol(lots) {
  const n = lots.length, cible = new THREE.WebGLRenderTarget(4, 4, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, colorSpace: THREE.SRGBColorSpace, internalFormat: 'RGBA8' });
  cible.isXRRenderTarget = true;                       // mêmes tons qu'à l'écran : les nuanceurs déjà compilés servent aussi au miroir
  const u = {
    uLots: { value: lots.map(p => new THREE.Vector3(p.x, p.z, 0)) }, uTeintes: { value: lots.map(p => new THREE.Color(p.def.accent)) },
    uPente: { value: new THREE.Vector2() }, uMiroir: { value: cible.texture }, uTaille: { value: new THREE.Vector2(1, 1) },
    uFond: { value: new THREE.Color() }, uFondu: { value: new THREE.Vector4(0, 0, 30, 60) }, uReflet: { value: .4 }, uHalo: { value: .5 }, uPool: { value: 1 }, uGrain: { value: .3 }, uAmb: { value: 1 },
  };
  const m = new THREE.MeshStandardMaterial({ roughness: .5, dithering: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u); s.vertexShader = versMonde(s.vertexShader);
    let f = remplacer(s.fragmentShader, '#include <common>', `#include <common>
      varying vec3 vMonde; uniform vec3 uLots[${n}]; uniform vec3 uTeintes[${n}]; uniform vec2 uPente, uTaille; uniform sampler2D uMiroir; uniform vec3 uFond; uniform vec4 uFondu; uniform float uPool, uGrain, uReflet, uHalo, uAmb;
      float hasard(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float brume(vec2 p) { vec2 i = floor(p), f = fract(p); f *= f * (3. - 2. * f); return mix(mix(hasard(i), hasard(i + vec2(1., 0.)), f.x), mix(hasard(i + vec2(0., 1.)), hasard(i + 1.), f.x), f.y); }
      float bord(vec2 p, float demi) { vec2 q = abs(p) - demi; return length(max(q, 0.)) + min(max(q.x, q.y), 0.); }
      float projecteurs() {                       // chaque projecteur est cadré sur son socle
        vec2 q = vMonde.xz + uPente * ${SOCLE.toFixed(2)}; float m = 0.;
        for (int i = 0; i < ${n}; i++) m = max(m, uLots[i].z * (1. - smoothstep(.55, 2.3, bord(q - uLots[i].xy, 6.4))));
        return m;
      }`);
    f = remplacer(f, '#include <color_fragment>', `#include <color_fragment>
      float grain = brume(vMonde.xz * .55) * .6 + brume(vMonde.xz * 2.3) * .3 + brume(vMonde.xz * 13.) * .1;
      vec2 dalle = abs(fract(vMonde.xz / 8.5 + .5) - .5) * 8.5, fin = fwidth(vMonde.xz) + .012;
      float joint = 1. - min(smoothstep(0., fin.x * 1.5, dalle.x), smoothstep(0., fin.y * 1.5, dalle.y));
      diffuseColor.rgb *= (1. + (grain - .5) * uGrain) * (1. - .28 * joint);`);
    f = remplacer(f, '#include <lights_fragment_begin>', chunkLumiere(' directLight.color *= UNROLLED_LOOP_INDEX == 0 ? projecteurs() * uPool : .12;'));
    f = remplacer(f, '#include <aomap_fragment>', `
      vec3 lueur = vec3(0.); float occ = 0.;
      for (int i = 0; i < ${n}; i++) { float d = max(0., bord(vMonde.xz - uLots[i].xy, 5.86)); lueur += uTeintes[i] * uLots[i].z * (exp(-d * 1.15) * .5 + exp(-d * .32) * .1); occ = max(occ, uLots[i].z * exp(-d * .7)); }
      reflectedLight.indirectDiffuse *= uAmb * (1. - .62 * occ); reflectedLight.indirectSpecular *= 0.; reflectedLight.directDiffuse *= 1. - .25 * occ;
      reflectedLight.indirectDiffuse += lueur * uHalo;`);
    f = remplacer(f, '#include <opaque_fragment>', `
      if (uReflet > .003) {
      vec2 ec = gl_FragCoord.xy / uTaille; ec.x = 1. - ec.x; vec3 mir = vec3(0.);
      for (int i = 0; i < 6; i++) mir += pow(textureLod(uMiroir, ec + vec2(float(i % 2) - .5, float(i / 2) - 1.) * vec2(.0045, .0085), 1.4).rgb, vec3(2.2));
      float rase = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.);
      outgoingLight += min(mir / 6., .55) * uReflet * (.3 + .9 * rase) * (.8 + .4 * grain) * (1. - .5 * joint); }
      #include <opaque_fragment>`);
    f = remplacer(f, '#include <dithering_fragment>', `gl_FragColor.rgb = mix(gl_FragColor.rgb, uFond, smoothstep(uFondu.z, uFondu.w, length(vMonde.xz - uFondu.xy)));
      #include <dithering_fragment>`);
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => 'sol';
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), m); sol.position.y = SOL; sol.receiveShadow = true;

  // La table du jour : couleur de la page, ombres teintées, contact au pied des plaques
  const uT = { uLots: u.uLots, uFond: { value: new THREE.Color() }, uVise: { value: new THREE.Vector3() }, uClair: { value: 0 }, uGrain: commun.uGrain };
  const mt = new THREE.ShadowMaterial({ transparent: false, toneMapped: false });
  mt.onBeforeCompile = s => {
    Object.assign(s.uniforms, uT); s.vertexShader = versMonde(s.vertexShader);
    s.fragmentShader = 'varying vec3 vMonde; uniform vec3 uFond, uVise, uLots[' + n + ']; uniform float uClair; uniform sampler2D uGrain;\n' + s.fragmentShader.replace(/gl_FragColor = vec4\( color[^;]*;/, `
      float oc = 0., pres = 0., som = 1e-5;
      for (int i = 0; i < ${n}; i++) { vec2 q = abs(vMonde.xz - uLots[i].xy) - 6.08; float d = max(length(max(q, 0.)) + min(max(q.x, q.y), 0.), 0.), e = exp(-d * .5);
        oc += uLots[i].z * (.5 * exp(-d * 4.5) + .2 * exp(-d * .9)); pres += uLots[i].z * e * e; som += e * e; }
      float ombre = (1. - getShadowMask()) * pres / som * smoothstep(0., .012, som), r = length(vMonde.xz - uVise.xy) / uVise.z;
      vec3 c = uFond * (1. + uClair * .09 * exp(-r * r));
      c *= mix(vec3(1.), vec3(.52, .535, .565), ombre) * (1. - min(oc, .8) * .7);
      gl_FragColor = vec4(c * (.985 + .03 * texture2D(uGrain, vMonde.xz * .21).b), 1.);`);
  };
  mt.customProgramCacheKey = () => 'table';
  const table = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), mt); table.position.y = TABLE; table.receiveShadow = true; sol.renderOrder = table.renderOrder = 5;   // dessinés après les maquettes : rien n'est calculé dessous

  // Caméra miroir : la même image, retournée de gauche à droite (sens des faces conservé)
  const cam = new THREE.PerspectiveCamera(), S = new THREE.Matrix4().makeTranslation(0, 2 * SOL, 0).multiply(new THREE.Matrix4().makeScale(1, -1, 1)), X = new THREE.Matrix4().makeScale(-1, 1, 1);
  cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;                 // calque 0 seulement : ni traits ni verre dans le miroir
  function refleter(rendu, monde, vue) {
    cam.matrixWorld.copy(S).multiply(vue.matrixWorld).multiply(X); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.projectionMatrix.copy(vue.projectionMatrix); cam.projectionMatrix.elements[8] *= -1; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    sol.visible = false; rendu.setRenderTarget(cible); rendu.clear(); rendu.render(monde, cam); rendu.setRenderTarget(null); sol.visible = true;
  }
  return { sol, table, u, uT, refleter, taille(l, h, dpr) { cible.setSize(Math.max(4, l * .4 | 0), Math.max(4, h * .4 | 0)); u.uTaille.value.set(l * dpr, h * dpr); } };
}
