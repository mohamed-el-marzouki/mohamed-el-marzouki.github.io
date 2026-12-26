// Le Bureau des Énigmes : un immeuble en coupe, six pièces, une loupe qui les éclaire une à une. Le visiteur mène l'enquête :
// le bureau est inondé, d'où vient l'eau ? La réponse se lit dans la maquette, jamais dans le texte avant d'être trouvée.
// Une seule solution : l'eau descend. Le mur du bureau est mouillé depuis le plafond, celui de la cuisine aussi ; au-dessus il n'y a que
// la buanderie et son tuyau débranché. Sous la salle de bains, la bibliothèque est sèche ; l'atelier est au rez-de-chaussée, son mur est sec.
const PAS = 1.6, H = 1.45, Y0 = .2, RL = 2.75, ZB = -2.95, ZF = -.5, YH = Y0 + 3 * PAS;      // étage, hauteur libre, rez-de-chaussée, largeur d'une pièce, mur du fond, plan de coupe, plancher du toit
const XA = -4.75, XB = XA + RL, XC = XB + .12, XD = XC + 1.1, XE = XD + .12, XF = XE + RL, MUR = .18, XM = (XA + XF) / 2;   // pièces de gauche, cage d'escalier, pièces de droite
const FUITE = .62;                                  // l'eau tombe toujours à cette distance du mur de gauche
const VISITE = 2.6, VOL = 1;                        // démonstration : secondes par pièce, dont le trajet
const MOTIF = .7, MANCHE = .85, BRAS = 2.2, EPAULE = [-.35, .62, 2.8];                   // loupe : rayon, manche, bras, articulation du pied

// col 0 à gauche, 1 à droite ; vise : où la loupe se place [distance au mur de gauche, hauteur, distance au mur du fond] ; indice : ce qu'elle grossit, si ce n'est pas au centre ; carte : place sur le tableau [x, y, travers]
const PIECES = {
  bureau: { col: 0, et: 0, vise: [.74, .3, .3], carte: [-.52, .52, .05], fr: 'Bureau : une flaque au sol, et le mur est mouillé depuis le plafond.', en: 'Study: a puddle on the floor, and the wall is wet from the ceiling down.' },
  cuisine: { col: 0, et: 1, vise: [.74, .3, .3], carte: [-.62, 1.38, -.07], fr: 'Cuisine : évier vide, robinet fermé. Ici aussi, l’eau a coulé le long du mur.', en: 'Kitchen: empty sink, tap closed. Here too, water has run down the wall.' },
  buanderie: { col: 0, et: 2, vise: [.7, .24, .5], indice: [.62, .14, .5], carte: [-.5, 2.24, .06], fr: 'Buanderie : la machine est arrêtée, le linge est plié, le mur du fond est sec.', en: 'Laundry: the machine is off, the linen is folded, the back wall is dry.' },
  salle: { col: 1, et: 2, vise: [.98, .3, 1.3], indice: [.82, .2, 1.4], carte: [.56, 2.2, -.05], fr: 'Salle de bains : la baignoire est pleine, mais le tapis et le carrelage sont secs.', en: 'Bathroom: the tub is full, but the mat and the tiles are dry.' },
  biblio: { col: 1, et: 1, vise: [1.05, .5, .3], carte: [.5, 1.34, .06], fr: 'Bibliothèque : aucun robinet. Les murs et les livres sont parfaitement secs.', en: 'Library: no tap in here. The walls and the books are perfectly dry.' },
  atelier: { col: 1, et: 0, vise: [1.84, .42, .4], indice: [2.14, .3, .45], carte: [.6, .5, -.06], fr: 'Atelier : un seau plein sous l’évier, un établi bien rangé. Le mur est sec.', en: 'Workshop: a full bucket under the sink, a tidy bench. The wall is dry.' },
};
const NOMS = Object.keys(PIECES), TOURNEE = ['atelier', 'biblio', 'salle', 'buanderie', 'cuisine', 'bureau'], ENQUETE = ['bureau', 'cuisine', 'biblio', 'atelier', 'salle', 'buanderie'];
const FAUX = {
  cuisine: { fr: 'Pas la cuisine : l’eau y est arrivée par le plafond, comme au bureau.', en: 'Not the kitchen: the water came in through the ceiling, as in the study.' },
  salle: { fr: 'Pas la salle de bains : la pièce juste en dessous est restée sèche.', en: 'Not the bathroom: the room right below it stayed dry.' },
  atelier: { fr: 'Pas l’atelier : l’eau descend, elle ne remonte pas. Comparez les murs, étage par étage.', en: 'Not the workshop: water runs down, never up. Compare the walls, floor by floor.' },
  bureau: { fr: 'Le bureau a reçu l’eau, mais il n’a pas de robinet. Cherchez d’où elle tombe.', en: 'The study took the water, but it has no tap. Find out where it falls from.' },
  biblio: { fr: 'Pas la bibliothèque : ni robinet, ni tuyau, ni trace d’eau.', en: 'Not the library: no tap, no pipe, no trace of water.' },
};
const TROUVE = { fr: 'Résolu ! Le tuyau débranché de la buanderie : l’eau a traversé la cuisine, puis le bureau.', en: 'Solved! The loose hose in the laundry: water ran through the kitchen, then the study.' };
const DEJA = { fr: 'Affaire résolue : c’était le tuyau de la buanderie. « Recommencer » relance l’enquête.', en: 'Case solved: it was the hose in the laundry. “Start again” reopens the case.' };
const petit = matchMedia('(max-width:860px),(max-height:500px)');      // au téléphone, le message prend la place du titre : il doit poser la question lui-même
const INVITE = {
  get fr() { return petit.matches ? 'D’où vient l’eau ? Touchez une pièce, comparez, puis répondez.' : 'Cliquez sur une pièce : la loupe s’y rend. Comparez, puis répondez.'; },
  get en() { return petit.matches ? 'Where did the water come from? Tap a room, compare, then answer.' : 'Click a room: the magnifier goes there. Compare, then answer.'; },
};
const ENONCE = { fr: 'Le bureau est inondé. Visitez les pièces, comparez, puis donnez votre réponse.', en: 'The study is flooded. Visit the rooms, compare them, then give your answer.' };

const ETROIT = matchMedia('(max-width:860px) and (min-height:501px)'), MOYEN = matchMedia('(min-width:861px) and (max-width:1100px) and (min-height:501px)'); let recul = 0, sombre = 0;      // recul : part du cadre large, au téléphone ; sombre : la nuit, dont on retire la marge ajoutée pour le socle
const TB = [4.25, .5, -1.65], RT = [-.1, .34, 0], LAMPE = [4.25 + Math.sin(.34) * 1.5, 2.75, -1.65 + Math.cos(.34) * 1.5];                 // tableau : place, orientation, sa lampe
const f = v => v.toFixed(3);
// Lumière des pièces : une lampe par pièce, arrêtée par les murs, et le rond de lumière de la loupe. Ajoutée au nuanceur commun, pour cette parcelle seulement.
const MAISON = `uniform float uLum[6]; uniform vec3 uChaud, uLoupe, uAxe; uniform float uRond, uTab; uniform vec3 uBois;
  bool dedans(vec3 p) { return p.x > ${f(XA - .03)} && p.x < ${f(XF + .03)} && p.z > ${f(ZB - .03)} && p.z < ${f(ZF + .012)} && p.y > ${f(Y0 - .02)} && p.y < ${f(YH - .06)}; }
  vec4 murs(vec3 p) { float y = ${f(Y0)} + floor((p.y - ${f(Y0 - .03)}) / ${f(PAS)}) * ${f(PAS)}; vec2 x = p.x < ${f(XB + .06)} ? vec2(${f(XA)}, ${f(XB)}) : p.x < ${f(XD + .06)} ? vec2(${f(XC)}, ${f(XD)}) : vec2(${f(XE)}, ${f(XF)}); return vec4(x, y, y + ${f(H)}); }
  float ombreMaison(vec3 p, vec3 n) {
    if (!dedans(p)) return occlusion(p, n);
    vec4 m = murs(p); vec3 e = exp(-3.4 * max(vec3(p.x - m.x, p.y - m.z, p.z - ${f(ZB)}), 0.)) + exp(-3.4 * max(vec3(m.y - p.x, m.w - p.y, 9.), 0.));
    return clamp(.06 + .3 * dot(e, 1. - abs(n)) + .3 * smoothstep(${f(ZF)}, ${f(ZB)}, p.z), 0., .8);
  }
  float lumiereDe(vec3 p) { vec4 m = murs(p); int r = int(clamp((m.z - ${f(Y0)}) / ${f(PAS)} + .5, 0., 2.)); return m.x > ${f(XD)} ? uLum[r + 3] : m.x > ${f(XB)} ? .3 * max(uLum[r], uLum[r + 3]) : uLum[r]; }
  float lampes(vec3 p, vec3 n, float oc) {
    if (dedans(p)) {
      vec4 m = murs(p); vec3 l = vec3((m.x + m.y) * .5, m.w - .3, ${f(ZB + 1.45)}) - p; float d = dot(l, l), v = lumiereDe(p), s = v * (.2 + .8 * max(dot(n, l) / sqrt(d), 0.)) / (.5 + d * .55);
      vec3 q = p - uLoupe; q -= uAxe * dot(q, uAxe); return (s + uRond * v * .55 * smoothstep(${f(MOTIF * 1.12)}, ${f(MOTIF * .86)}, length(q)) * max(dot(n, uAxe), 0.)) * (1. - oc * .75);
    }
    float s = 0.; if (p.x > ${f(XF + .5)}) { vec3 l = vec3(${LAMPE.map(f).join()}) - p; float d = dot(l, l); s = uTab * max(dot(n, l) / sqrt(d), 0.) / (.5 + d * .34); }   // la lampe du tableau
    if (p.z < ${f(ZF)}) return s;                                      // la lumière sort par la coupe et tombe sur la plaque
    for (int i = 0; i < 6; i++) { vec3 l = vec3(i < 3 ? ${f((XA + XB) / 2)} : ${f((XE + XF) / 2)}, ${f(Y0 + H / 2)} + float(i % 3) * ${f(PAS)}, ${f(ZF - .3)}) - p; float d = dot(l, l), r = 1. / sqrt(d); s += uLum[i] * max(dot(n, l) * r, 0.) * max(-l.z * r, 0.) / (.45 + d * .5); }
    return s;
  }`;

export default {
  id: 'bureau', accent: '#d62f4c',
  etiquettes: [
    { p: [XM, 6.4, -1.75], plan: [XM, 0, -2.9], fr: 'L’immeuble en coupe', en: 'The building in cross-section' },
    { p: [4.25, 3.65, -1.65], plan: [4.25, 0, -1.65], fr: 'Indices reliés', en: 'Linked clues' },
    { p: [EPAULE[0] - .55, .14, EPAULE[2] + .1], plan: [EPAULE[0], 0, EPAULE[2]], fr: 'La loupe', en: 'The magnifier' },
  ],
  essai: {
    titre: { fr: 'Le bureau est inondé : d’où vient l’eau ?', en: 'The study is flooded: where did the water come from?' },
    get cadre() { return ETROIT.matches ? { c: [-1.3 + 1.5 * recul, 3 - .5 * recul + .75 * sombre, -.6 + .6 * recul], az: 15, el: 12, f: 26, l: 7.5 + 3.4 * recul - 1.64 * sombre, h: 6 - 1.34 * sombre } : { c: [.1, MOYEN.matches ? 3.1 : 2.5, 0], az: 15, el: 14, f: 26, l: MOYEN.matches ? 12.4 : 11, h: 7.9 }; },      // fenêtre moyenne : les repères passent en haut, le toit descend
    commandes: [
      { id: 'suivante', type: 'bouton', fr: 'Pièce suivante', en: 'Next room' },
      { id: 'recommencer', type: 'bouton', fr: 'Recommencer', en: 'Start again' },
      { id: 'reponse', type: 'choix', fr: 'Réponse', en: 'Answer', valeur: '', options: [
        { v: 'cuisine', fr: 'Cuisine', en: 'Kitchen' }, { v: 'salle', fr: 'Bains', en: 'Bathroom' }, { v: 'buanderie', fr: 'Buanderie', en: 'Laundry' }] },
    ],
  },
  construire(k) {
    const T = k.T, PI = Math.PI, SANS = { traits: false }, pas = (x, a, b) => T.MathUtils.smoothstep(x, a, b), V = (...a) => new T.Vector3(...a), calme = matchMedia('(prefers-reduced-motion: reduce)');
    // ---- matières de la parcelle : couleurs que la palette commune n'a pas, puis la lumière des pièces sur toutes
    const PROPRES = {                               // [nuit, jour, plan de nuit, plan de jour], rugosité, part émise
      eau: [['#4d8fc4', '#6fa9c9', '#35587a', '#bcd6e4'], .1, 0], humide: [['#5489a8', '#a3c0cc', '#2a3338', '#e3ebee'], .3, 0], kraft: [['#8f6c42', '#c4965c', '#2c2822', '#e9dfcd'], .8, 0],
      vert: [['#2f8a5e', '#2f8a60', '#24483a', '#cfe3d8'], .3, .5], lueur: [['#ffdca6', '#ffe9c8', '#4a4438', '#fbf3e2'], .5, 1],
    };
    for (const [nom, [c, r, e]] of Object.entries(PROPRES)) {
      const m = k.mat.sombre.clone(); m.onBeforeCompile = k.mat.ecran.onBeforeCompile; m.customProgramCacheKey = k.mat.ecran.customProgramCacheKey;
      m.roughness = r; m.metalness = 0; m.userData = { c: c.map(x => new T.Color(x)), e }; k.mat[nom] = m;
    }
    const U = { uLum: { value: [0, 0, 0, 0, 0, 0] }, uChaud: { value: new T.Color() }, uLoupe: { value: V() }, uAxe: { value: V(0, 0, 1) }, uRond: { value: 1 }, uTab: { value: 0 } }, uBois = { value: new T.Color() }, UN = { value: new T.Color(1, 1, 1) };   // uBois : la nuit, les sols métalliques deviennent du parquet sous la lampe
    for (const nom of ['blanc', 'beton', 'sombre', 'ecran', 'accent', 'plaque', ...Object.keys(PROPRES)]) {
      const m = k.mat[nom], base = m.onBeforeCompile, cle = 'bureau-' + m.customProgramCacheKey();
      m.onBeforeCompile = s => {
        base(s); Object.assign(s.uniforms, U, { uBois: nom === 'beton' ? uBois : UN }); const rem = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('bureau : ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
        rem('void main() {', MAISON + '\nvoid main() {'); rem('occlusion(pp, nw)', 'ombreMaison(pp, nw)');
        rem('reflectedLight.directSpecular *= 1. - uPlat;', 'reflectedLight.directDiffuse += diffuseColor.rgb * uBois * uChaud * (lampes(pp, nw, oc) * (1. - uPlat) * uLeve * uAmb); if (dedans(pp)) { totalEmissiveRadiance *= .25 + lumiereDe(pp); reflectedLight.indirectSpecular *= .15; reflectedLight.directSpecular *= .3; }\nreflectedLight.directSpecular *= 1. - uPlat;');
      };
      m.customProgramCacheKey = () => cle;
    }
    const dessus = [], commune = k.habiller, teindre = () => {        // suit le thème et la montée, comme la palette commune
      const jour = k.jour.visible, v = pas(k.leve, .05, .85); sombre = jour ? 0 : 1;
      for (const nom in PROPRES) { const m = k.mat[nom], { c, e } = m.userData; m.color.copy(c[jour ? 3 : 2]).lerp(c[jour ? 1 : 0], v); m.emissive.copy(c[jour ? 1 : 0]).multiplyScalar(e * v * (jour ? .5 : .9)); }
      U.uChaud.value.set(jour ? '#ffe3bd' : '#ffc588').multiplyScalar(jour ? 1.8 : 2.5); U.uTab.value = jour ? .15 : .7; uBois.value.setRGB(...jour ? [1, 1, 1] : [1.35, .82, .5]);
      for (const m of dessus) m.visible = k.leve > .02;       // plan 2D : on retire le toit, le dernier étage se lit en plan
    };
    k.habiller = P => { commune.call(k, P); teindre(); };

    // ---- outils de dessin
    const poly = pts => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); return s; };
    const rect = (x, y, l, h) => poly([[x - l / 2, y - h / 2], [x + l / 2, y - h / 2], [x + l / 2, y + h / 2], [x - l / 2, y + h / 2]]);
    const trait = (x, y, u, v, e) => { const n = Math.hypot(u - x, v - y), a = (y - v) / n * e / 2, b = (u - x) / n * e / 2; return poly([[x - a, y - b], [u - a, v - b], [u + a, v + b], [x + a, y + b]]); };
    const rond = (x, y, r) => new T.Shape().absarc(x, y, r, 0, PI * 2, false);
    const arrondi = (l, p, r) => { const s = new T.Shape(), x = l / 2, y = p / 2; s.absarc(x - r, y - r, r, 0, PI / 2); s.absarc(-x + r, y - r, r, PI / 2, PI); s.absarc(-x + r, -y + r, r, PI, PI * 1.5); s.absarc(x - r, -y + r, r, PI * 1.5, PI * 2); return s; };
    const percer = (s, ...trous) => { s.holes.push(...trous.map(t => new T.Path(t.getPoints(6)))); return s; };
    const relief = (s, h, seg = 6) => new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: seg });
    const bloc = (l, h, p) => Math.max(l, h, p) > .9 && Math.min(l, h, p) > .05 ? k.boite(l, h, p) : new T.BoxGeometry(l, h, p).translate(0, h / 2, 0);   // arêtes adoucies seulement où on les voit
    const cyl = (a, b, h, n = 12) => new T.CylinderGeometry(b, a, h, n).translate(0, h / 2, 0);
    const tube = (pts, r, n = 12, c = 6) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, c);
    const fondre = L => {                           // plusieurs volumes en un seul maillage : [géométrie, position, rotation]
      const unir = G => { const g = new T.BufferGeometry(); for (const a of ['position', 'normal']) { const n = G.reduce((s, x) => s + x.attributes[a].array.length, 0), t = new Float32Array(n); let o = 0; for (const x of G) { t.set(x.attributes[a].array, o); o += x.attributes[a].array.length; } g.setAttribute(a, new T.BufferAttribute(t, 3)); } return g; };
      const P = L.map(([g, p = [0, 0, 0], r = [0, 0, 0]]) => { const m = new T.Matrix4().compose(V(...p), new T.Quaternion().setFromEuler(new T.Euler(...r)), V(1, 1, 1)); return [g, g.vif || g].map(x => (x.index ? x.toNonIndexed() : x.clone()).applyMatrix4(m)); });
      const g = unir(P.map(x => x[0])); g.vif = unir(P.map(x => x[1])); return g;
    };
    const tache = (rx, ry, graine) => poly(Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 2 * PI, r = 1 + .13 * Math.sin(a * 2 + graine) + .09 * Math.sin(a * 3 + graine * 2.3) + .05 * Math.sin(a * 5 + graine); return [Math.cos(a) * rx * r, Math.sin(a) * ry * r]; }));

    // ---- gros œuvre : socle, planchers, murs, escalier. La tranche coupée est rouge, comme sur un plan de coupe.
    k.fixe(k.boite(XF - XA + 1, Y0 - .02, ZF - ZB + .75), 'beton', [XM, 0, (ZF + ZB) / 2 + .1]);
    const LX = XF - XA + 2 * MUR, PZ = ZF - ZB, ZM = (ZF + ZB) / 2, coupe = [], cote = r => Y0 + r * PAS;
    for (const r of [0, 1, 2]) {
      for (const [a, b] of [[XA, XB], [XE, XF]]) k.fixe(k.boite(b - a, .05, PZ), 'beton', [(a + b) / 2, cote(r) - .05, ZM]);
      if (r) { k.fixe(k.boite(XB - XA + .06, .1, PZ), 'blanc', [(XA + XB) / 2, cote(r) - .15, ZM], undefined, SANS); k.fixe(k.boite(RL + .06, .1, PZ), 'blanc', [(XE + XF) / 2, cote(r) - .15, ZM], undefined, SANS); coupe.push(rect((XA + XB) / 2, cote(r) - .075, RL, .15), rect((XE + XF) / 2, cote(r) - .075, RL, .15)); }
    }
    const comble = k.mobile(k.boite(LX, .15, PZ + MUR), 'blanc', [XM, YH - .15, ZM - MUR / 2]);
    coupe.push(rect(XM, YH - .075, LX, .15), rect(XM, Y0 - .06, LX, .12)); for (const [a, l] of [[XA - MUR, MUR], [XB, .12], [XD, .12], [XF, MUR]]) coupe.push(rect(a + l / 2, (Y0 + YH) / 2 - .075, l, YH - Y0 - .15));
    k.fixe(relief(coupe, .03), 'accent', [0, 0, ZF], undefined, SANS);
    k.fixe(k.boite(LX, YH - .15 - Y0, MUR), 'blanc', [XM, Y0, ZB - MUR / 2]);
    for (const x of [XB + .06, XD + .06]) k.fixe(k.boite(.12, YH - .15 - Y0, PZ), 'blanc', [x, Y0, ZM]);
    // murs de côté, percés d'une fenêtre par étage ; croisillons et vitres
    const MZ = .25, baie = r => rect(MZ, cote(r) + .82, .82, .8), pignon = relief(percer(rect(0, (Y0 + YH - .15) / 2, PZ, YH - .15 - Y0), ...[0, 1, 2].map(baie)), MUR - .001).rotateY(PI / 2);
    for (const x of [XA - MUR, XF]) {
      k.fixe(pignon, 'blanc', [x, 0, ZM]);
      for (const r of [0, 1, 2]) { const y = cote(r), z = ZM - MZ, m = x + MUR / 2; k.fixe(bloc(.05, .8, .035), 'sombre', [m, y + .42, z], undefined, SANS); k.fixe(bloc(.05, .035, .82), 'sombre', [m, y + .86, z], undefined, SANS); k.fixe(new T.BoxGeometry(.02, .8, .82), 'verre', [m, y + .82, z], undefined, SANS); k.fixe(bloc(MUR + .12, .05, .94), 'beton', [m, y + .38, z], undefined, SANS); }
    }
    k.fixe(cyl(.05, .05, YH - .1, 8), 'sombre', [XF + MUR + .07, 0, ZB + .1], undefined, SANS);       // descente d'eau de pluie, dehors
    // escalier à deux volées par étage
    const LV = .5, marche = new T.BoxGeometry(LV, .09, .2), N = 8, h = PAS / 2 / N;
    for (const r of [0, 1]) {
      for (let i = 0; i < N; i++) { k.fixe(marche, 'beton', [XC + .27, cote(r) + h * (i + 1) - .045, ZF - .32 - i * .19], undefined, r ? {} : SANS); k.fixe(marche, 'beton', [XD - .27, cote(r) + PAS / 2 + h * (i + 1) - .045, ZB + .6 + i * .19], undefined, r ? {} : SANS); }
      k.fixe(bloc(1.1, .08, .55), 'beton', [XC + .55, cote(r) + PAS / 2 - .08, ZB + .27], undefined, SANS); k.fixe(bloc(1.1, .08, .3), 'beton', [XC + .55, cote(r + 1) - .08, ZF - .15], undefined, SANS);
      const l = Math.hypot(.19 * N, PAS / 2), a = Math.atan2(PAS / 2, .19 * N);
      k.fixe(bloc(.035, .05, l), 'sombre', [XC + .55, cote(r) + PAS / 4 + .42, ZF - .32 - .19 * N / 2], [a, 0, 0], SANS); k.fixe(bloc(.035, .05, l), 'sombre', [XC + .55, cote(r) + PAS * .75 + .42, ZF - .32 - .19 * N / 2], [-a, 0, 0], SANS);
    }
    k.fixe(k.boite(1.1, .05, PZ), 'beton', [XC + .55, Y0 - .05, ZM], undefined, SANS); k.fixe(k.boite(1.5, .1, .4), 'blanc', [XC + .55, 0, ZF + .72]);

    // ---- toit : deux versants à joints debout, retirés dans le plan 2D pour laisser voir le dernier étage
    const DB = .3, PH = 1.3, demi = LX / 2 + DB, pente = Math.atan2(PH, LX / 2), bas = YH - DB * Math.tan(pente), haut = YH + PH, ZT = [ZB - MUR - .1, ZF + .12], pl = ZT[1] - ZT[0];
    const chevron = (e, d = 0) => poly([[-demi, bas + d], [0, haut + d], [demi, bas + d], [demi, bas + d + e], [0, haut + d + e], [-demi, bas + d + e]]), joints = [];
    for (let i = 0; i < 7; i++) joints.push([relief(chevron(.05, .1), .04), [XM, 0, ZT[0] + .02 + i * (pl - .08) / 6]]);
    const toit = k.mobile(fondre([[relief(chevron(.11), pl), [XM, 0, ZT[0]]], ...joints, [k.boite(.22, .06, pl), [XM, haut + .13, (ZT[0] + ZT[1]) / 2]], [k.boite(.5, .62, .5), [XM + 2.05, haut - .72, -2.6]], [cyl(.1, .08, .16, 10), [XM + 1.95, haut - .1, -2.6]], [cyl(.1, .08, .16, 10), [XM + 2.17, haut - .1, -2.6]]]), 'beton');
    const rive = k.mobile(relief(chevron(.11), .03), 'accent', [XM, 0, ZT[1]], undefined, SANS);
    const ferme = [trait(-LX / 2, YH + .05, LX / 2, YH + .05, .1), trait(0, YH + .1, 0, haut, .1), ...[-1, 1].flatMap(s => [trait(s * LX / 2, YH + .04, 0, haut - .05, .1), trait(s * .05, YH + .15, s * LX / 4, YH + PH / 2 - .04, .07), trait(s * LX / 4, YH + .1, s * LX / 4, YH + PH / 2 - .04, .06)])];
    const charpente = k.mobile(fondre([-1.15, -2.2, -3.2].map(z => [relief(ferme, .1), [XM, 0, z]])), 'kraft', undefined, undefined, SANS), fronton = k.mobile(relief(poly([[-LX / 2, YH], [LX / 2, YH], [0, haut]]), .1), 'blanc', [XM, 0, ZB - MUR], undefined, SANS);
    dessus.push(comble, toit, rive, charpente, fronton);

    // ---- meubles : ici(pièce) pose une boîte repérée depuis le mur de gauche (u), le sol (y) et le mur du fond (w)
    const ici = n => {
      const { col, et } = PIECES[n], x0 = col ? XE : XA, y0 = cote(et), o0 = et === 2 ? {} : SANS;
      const g = (geo, m, u, y, w, r, o = o0) => k.fixe(geo, m, [x0 + u, y0 + y, ZB + w], r, o), b = (m, l, h, p, u, y, w, r, o) => g(bloc(l, h, p), m, u, y, w, r, Math.max(l, p) < .3 ? SANS : o);
      // suspension : fil, abat-jour, ampoule
      const lampe = (u, w, y = .98, m = 'sombre') => { g(cyl(.008, .008, H - y - .1, 3), 'sombre', u, y + .1, w, undefined, SANS); g(cyl(.17, .05, .12, 12), m, u, y, w, undefined, SANS); g(new T.SphereGeometry(.06, 8, 4), 'lueur', u, y, w, undefined, SANS); };
      const robinet = (u, y, w, r = 0, s = 1) => g(fondre([[tube([[0, 0, 0], [0, .15 * s, 0], [0, .2 * s, .05], [0, .19 * s, .13], [0, .14 * s, .14]], .018, 7, 5)], [cyl(.03, .03, .03, 6)], [new T.BoxGeometry(.09, .02, .02), [.06, .05, 0]]]), 'sombre', u, y, w, [0, r, 0], SANS);
      return { g, b, lampe, robinet };
    };
    const pieds = (b, m, l, p, h, u, w, e = .05) => { for (const s of [-1, 1]) for (const t of [-1, 1]) b(m, e, h, e, u + s * (l / 2 - e), 0, w + t * (p / 2 - e)); };
    const porte = n => { const { b, g } = ici(n); b('kraft', .03, 1.12, .56, .02, 0, 1.75); b('sombre', .05, .03, .68, .02, 1.12, 1.75); g(new T.SphereGeometry(.03, 6, 4), 'sombre', .06, .55, 1.55, undefined, SANS); };
    porte('atelier'); porte('biblio'); porte('salle');

    { // bureau : la scène. Lampe verte, dossiers ; à gauche le mur ruisselle et la flaque gagne.
      const { g, b, lampe } = ici('bureau'), u = 1.85, w = 1.25;
      b('kraft', 1.3, .06, .62, u, .5, w); for (const s of [-1, 1]) { b('kraft', .34, .5, .54, u + s * .44, 0, w); for (const y of [.06, .21, .36]) b('sombre', .16, .02, .02, u + s * .44, y + .05, w + .28); }
      b('sombre', .42, .05, .4, u, .36, w - .5); b('sombre', .42, .5, .05, u, .42, w - .7); b('sombre', .05, .36, .05, u, 0, w - .5); b('sombre', .36, .03, .05, u, 0, w - .5); b('sombre', .05, .03, .36, u, 0, w - .5);
      g(cyl(.09, .09, .03, 14), 'sombre', u - .42, .56, w, undefined, SANS); g(cyl(.014, .014, .26, 6), 'sombre', u - .42, .58, w, undefined, SANS); g(relief(poly([[-.17, 0], [.17, 0], [.12, .1], [-.12, .1]]), .16), 'vert', u - .42, .8, w - .08, undefined, SANS); b('lueur', .28, .015, .1, u - .42, .79, w);
      b('blanc', .3, .012, .22, u + .02, .56, w + .06, [0, .15, 0]); b('blanc', .3, .012, .22, u + .06, .572, w + .02, [0, -.1, 0]); b('accent', .26, .05, .2, u + .45, .56, w - .02, [0, .2, 0]); b('kraft', .26, .04, .2, u + .45, .61, w - .02, [0, .05, 0]);
      b('beton', .42, 1, .42, 2.45, 0, .24); for (const y of [.1, .42, .74]) { b('sombre', .36, .02, .02, 2.45, y + .24, .46); b('sombre', .12, .03, .03, 2.45, y + .13, .46); }
      b('sombre', .84, .58, .03, 1.62, .72, .02); b('blanc', .76, .5, .02, 1.62, .76, .04); g(relief([trait(-.3, -.12, -.05, .1, .025), trait(-.05, .1, .12, -.05, .025), trait(.12, -.05, .3, .14, .025), rond(-.3, -.12, .035), rond(.3, .14, .035)], .012), 'accent', 1.62, 1.01, .06, undefined, SANS);
      lampe(1.4, 1.5);
    }
    { // cuisine : plan de travail, évier vide, plaque et hotte ; le mur de gauche est mouillé aussi
      const { g, b, lampe, robinet } = ici('cuisine');
      b('blanc', 1.42, .5, .5, 1.96, 0, .27); b('kraft', 1.48, .05, .56, 1.96, .5, .29); for (const u of [1.6, 1.96, 2.32]) b('sombre', .015, .4, .01, u, .06, .525); for (const u of [1.5, 1.7, 2.06, 2.22]) b('sombre', .02, .12, .02, u, .3, .53);
      b('sombre', .46, .012, .32, 1.55, .55, .3); b('beton', .38, .014, .24, 1.55, .553, .3); robinet(1.55, .55, .11);
      b('sombre', .5, .014, .4, 2.3, .55, .3); for (const s of [-.12, .12]) g(cyl(.075, .075, .012, 14), 'beton', 2.3 + s, .564, .3, undefined, SANS); g(cyl(.09, .1, .11, 14), 'accent', 2.18, .576, .3, undefined, SANS); g(cyl(.075, .02, .03, 12), 'accent', 2.18, .686, .3, undefined, SANS);
      g(relief(poly([[-.3, 0], [.3, 0], [.12, .26], [-.12, .26]]), .36), 'beton', 2.3, 1, .02, undefined, SANS); b('beton', .22, .2, .22, 2.3, 1.25, .14);
      b('kraft', .7, .03, .2, 1.55, 1, .11); for (const i of [0, 1, 2, 3]) g(cyl(.045, .05, .1, 10), i === 2 ? 'accent' : 'blanc', 1.29 + i * .17, 1.03, .11, undefined, SANS);
      g(k.cylindre(.46, .46, .05, 24), 'kraft', 1.75, .46, 1.6); g(cyl(.05, .05, .46, 8), 'sombre', 1.75, 0, 1.6); g(cyl(.24, .2, .03, 16), 'sombre', 1.75, 0, 1.6, undefined, SANS); g(cyl(.09, .16, .09, 14), 'blanc', 1.75, .51, 1.6, undefined, SANS);
      for (const [u, w] of [[1.12, 1.72], [2.38, 1.75]]) { g(cyl(.16, .16, .05, 14), 'blanc', u, .3, w, undefined, SANS); for (let i = 0; i < 3; i++) g(cyl(.018, .018, .31, 4), 'sombre', u + Math.sin(i * 2.1) * .11, 0, w + Math.cos(i * 2.1) * .11, undefined, SANS); }
      lampe(1.75, 1.5, .96, 'accent');
    }
    { // buanderie : le tuyau d'arrivée d'eau pend au mur, décroché de la machine
      const { g, b, lampe } = ici('buanderie'), u = 1.62;
      b('blanc', .74, .84, .62, u, 0, .42); b('sombre', .74, .02, .01, u, .68, .735); b('sombre', .74, .1, .01, u, .72, .735);
      g(new T.TorusGeometry(.2, .03, 5, 20), 'beton', u, .36, .735, undefined, SANS); g(cyl(.18, .18, .02, 18), 'ecran', u, .36, .72, [PI / 2, 0, 0], SANS);
      for (let i = 0; i < 4; i++) b(i === 1 ? 'accent' : i === 3 ? 'kraft' : 'blanc', .36, .065, .26, u - .1, .845 + i * .068, .38, [0, (i % 2 - .5) * .1, 0]);
      b('kraft', .95, .035, .24, 1.75, 1.2, .13); for (const [d, m, y] of [[-.3, 'accent', .16], [-.1, 'blanc', .2], [.12, 'sombre', .14]]) b(m, .13, y, .12, 1.75 + d, 1.235, .13);
      // arrivée d'eau : robinet au mur, tuyau clair dont l'embout est tombé au sol, à demi caché par le panier
      b('sombre', .1, .1, .04, .92, .84, .02); g(cyl(.028, .028, .12, 8), 'beton', .92, .89, .03, [PI / 2, 0, 0], SANS); b('sombre', .035, .13, .03, .92, .9, .12);
      g(tube([[.92, .87, .14], [.93, .7, .17], [.91, .42, .2], [.84, .16, .26], [.68, .05, .4], [.5, .045, .5]], .032, 20, 6), 'blanc', 0, 0, 0, undefined, SANS); g(fondre([[cyl(.05, .05, .07, 10)], [cyl(.062, .062, .025, 10), [0, .06, 0]]]), 'sombre', .5, .05, .5, [0, .5, PI / 2], SANS);
      // séchoir et ses serviettes, panier
      for (const s of [-1, 1]) for (const t of [-1, 1]) b('sombre', .025, .8, .025, 2.45 + t * .13, 0, 1.45 + s * .4, [0, 0, t * .16]); for (const x of [-.1, .1]) b('sombre', .02, .02, .84, 2.45 + x, .78, 1.45);
      b('accent', .02, .4, .3, 2.35, .4, 1.64); b('blanc', .02, .46, .32, 2.35, .34, 1.27);
      g(cyl(.19, .23, .26, 14), 'kraft', 1.22, 0, 1.3, undefined, SANS); g(cyl(.2, .14, .06, 12), 'blanc', 1.22, .25, 1.3, undefined, SANS);
      lampe(2, 1.3, 1.1);
    }
    { // salle de bains : baignoire pleine, tapis sec ; carrelage à mi-hauteur
      const { g, b, lampe, robinet } = ici('salle'), u = 1.15, w = 1.05;
      const joints = []; for (let i = 0; i < 4; i++) joints.push(rect(RL / 2, .22 + i * .22, RL, .012)); for (let i = 1; i < 12; i++) joints.push(rect(i * RL / 12, .44, .012, .88)); g(relief(joints, .008), 'beton', 0, 0, 0, undefined, SANS); b('sombre', RL, .03, .03, RL / 2, .9, .015);
      g(relief(percer(arrondi(1.55, .78, .38), arrondi(1.39, .62, .3)), .46, 5).rotateX(-PI / 2), 'blanc', u, .1, w); g(relief(arrondi(1.4, .63, .3), .04, 4).rotateX(-PI / 2), 'blanc', u, .12, w, undefined, SANS); g(relief(arrondi(1.4, .63, .3), .02, 4).rotateX(-PI / 2), 'eau', u, .51, w, undefined, SANS);
      for (const s of [-1, 1]) for (const t of [-1, 1]) g(cyl(.03, .05, .12, 8), 'sombre', u + s * .52, 0, w + t * .24, undefined, SANS); robinet(u - .68, .55, w, PI / 2, 1.25);
      b('accent', .78, .025, .42, u + .1, 0, 1.85); for (const s of [-.33, .33]) b('blanc', .03, .03, .42, u + .1 + s, 0, 1.85);
      b('blanc', .56, .12, .36, 2.12, .56, .2); g(cyl(.13, .11, .56, 12), 'blanc', 2.12, 0, .16); b('beton', .4, .012, .22, 2.12, .675, .21); robinet(2.12, .68, .07, 0, .8); b('kraft', .46, .42, .03, 2.12, .93, .02); b('ecran', .38, .34, .02, 2.12, .97, .035);
      b('sombre', .5, .025, .025, .72, 1.06, .1); for (const x of [.49, .95]) b('sombre', .025, .025, .1, x, 1.06, .05); b('accent', .3, .36, .03, .72, .72, .12); b('blanc', .3, .035, .034, .72, .78, .12); b('kraft', .3, .3, .3, 2.45, 0, 1.6); b('blanc', .24, .08, .2, 2.45, .3, 1.6);
      lampe(1.5, 1.45);
    }
    { // bibliothèque : des livres du sol au plafond, un fauteuil ; pas une goutte
      const { g, b } = ici('biblio'), u = 1, MB = ['blanc', 'sombre', 'kraft', 'blanc', 'accent', 'beton', 'blanc', 'kraft', 'sombre', 'blanc', 'kraft'];
      b('kraft', 1.7, 1.34, .04, u, 0, .03); for (const s of [-1, 0, 1]) b('kraft', .05, 1.34, .3, u + s * .83, 0, .16); for (let r = 0; r < 5; r++) b('kraft', 1.7, .04, .3, u, r * .325, .16);
      let n = 0; for (let r = 0; r < 4; r++) for (const s of [0, 1]) { let x = u - .8 + s * .83; const fin = x + .7 - ((r * 2 + s) * 5 % 4) * .09; while (x < fin) { const l = .045 + (n * 7 % 5) * .011, ht = .2 + (n * 5 % 4) * .02; b(MB[(n * 3 + r) % 11], l - .006, ht, .19, x + l / 2, r * .325 + .04, .17, undefined, SANS); x += l; n++; } }
      g(relief(rond(0, 0, .72), .02, 28).rotateX(-PI / 2), 'accent', 1.72, 0, 1.5, undefined, SANS); g(relief(rond(0, 0, .62), .025, 28).rotateX(-PI / 2), 'blanc', 1.72, 0, 1.5, undefined, SANS);
      const F = (m, l, h, p, x, y, z, rx = 0) => k.fixe(k.boite(l, h, p).rotateX(rx).translate(x, y, z).rotateY(-.35), m, [XE + 1.95, cote(1), ZB + 1.35], undefined, SANS);
      F('sombre', .5, .2, .5, 0, .1, .04); F('sombre', .56, .62, .13, 0, .14, -.24, -.14); for (const s of [-1, 1]) F('sombre', .13, .4, .58, s * .31, .06, .02); F('kraft', .4, .08, .4, 0, .3, .06);
      g(cyl(.13, .13, .025, 14), 'sombre', 2.5, 0, .85, undefined, SANS); g(cyl(.014, .014, 1.02, 6), 'sombre', 2.5, 0, .85, undefined, SANS); g(cyl(.17, .11, .2, 16), 'lueur', 2.5, 1, .85, undefined, SANS);
      b('kraft', .52, .32, .36, .98, .06, 1.55); b('sombre', .44, .06, .28, .98, 0, 1.55); b('sombre', .012, .24, .01, .98, .1, 1.735);      // meuble bas et son globe terrestre
      g(cyl(.1, .1, .025, 14), 'sombre', .98, .38, 1.55, undefined, SANS); g(new T.SphereGeometry(.13, 14, 9), 'humide', .98, .585, 1.55, undefined, SANS); g(new T.TorusGeometry(.155, .012, 4, 22, PI * 1.1), 'accent', .98, .585, 1.55, [0, -.5, -PI * .72], SANS); g(cyl(.008, .008, .33, 4), 'sombre', .93, .43, 1.55, [0, 0, -.3], SANS);
      for (const s of [-1, 1]) b('sombre', .03, 1.36, .04, .42 + s * .13, 0, .52, [-.17, 0, 0]); for (let i = 1; i < 6; i++) b('sombre', .24, .025, .03, .42, i * .22, .52 - i * .22 * .17);
    }
    { // atelier : établi, outils au mur, évier et son seau ; le mur est sec
      const { g, b, lampe, robinet } = ici('atelier'), u = 1.05;
      b('kraft', 1.4, .08, .56, u, .5, .42); pieds(b, 'kraft', 1.34, .52, .5, u, .42, .08); b('kraft', 1.2, .04, .44, u, .14, .42); b('accent', .36, .16, .2, u - .3, .18, .44); b('sombre', .18, .025, .03, u - .3, .36, .44); b('blanc', .3, .2, .24, u + .25, .18, .42);
      b('sombre', .16, .12, .12, u + .5, .58, .62); b('sombre', .06, .16, .16, u + .42, .6, .62); b('kraft', .5, .04, .14, u - .3, .58, .5, [0, .2, 0]); b('kraft', .1, .06, .1, u + .06, .58, .35);
      b('beton', 1.3, .52, .03, u, .8, .02);
      const O = [rect(-.5, -.06, .035, .28), rect(-.5, .1, .16, .07), poly([[-.3, .12], [.02, .06], [.02, -.02], [-.3, -.04]]), rect(.08, .02, .1, .12), rect(.24, -.02, .03, .26), rect(.24, .13, .06, .06), rect(.36, -.02, .03, .26), rect(.36, .13, .05, .08), trait(.47, -.12, .57, .14, .03)];
      g(relief(O, .03), 'sombre', u, 1.06, .05, undefined, SANS); g(relief([rect(-.5, -.13, .05, .14), rect(.24, -.11, .05, .12), rect(.36, -.11, .05, .12)], .035), 'accent', u, 1.06, .055, undefined, SANS);
      b('blanc', .52, .2, .4, 2.25, .5, .22); b('sombre', .4, .012, .28, 2.25, .695, .22); robinet(2.25, .7, .06); b('beton', .04, .5, .04, 2.05, 0, .3); b('beton', .04, .5, .04, 2.45, 0, .3);
      g(cyl(.12, .16, .28, 16), 'beton', 2.25, 0, .5, undefined, SANS); g(cyl(.14, .145, .012, 16), 'eau', 2.25, .275, .5, undefined, SANS);
      for (const s of [-1, 1]) { for (const t of [-1, 1]) b('kraft', .04, .42, .04, 1.55 + s * .42, 0, 1.75 + t * .09, [-t * .2, 0, 0]); b('kraft', .06, .05, .3, 1.55 + s * .42, .4, 1.75); } b('kraft', 1.3, .035, .2, 1.55, .45, 1.75);
      g(cyl(.14, .14, .04, 12), 'accent', .62, .34, 1.35, undefined, SANS); for (let i = 0; i < 3; i++) g(cyl(.016, .016, .34, 4), 'sombre', .62 + Math.sin(i * 2.1) * .09, 0, 1.35 + Math.cos(i * 2.1) * .09, undefined, SANS);
      lampe(1.4, 1.35);
    }

    // ---- l'eau : coulures le long du mur du fond et flaques, à l'aplomb les unes des autres
    const aureole = (e, g) => { const s = new T.Shape(), l = .56 + e, n = 14; s.moveTo(-l, 0); s.lineTo(l, 0); for (let i = 0; i <= n; i++) { const a = 1 - 2 * i / n; s.lineTo(a * l, -(.5 + e) * (1 - .5 * a * a) - .05 * Math.sin(i * 1.9 + g) - .03 * Math.sin(i * 3.7 + g)); } return s; };
    for (const [r, g] of [[0, 1.4], [1, 4.1]]) {
      const x = XA + FUITE, y = cote(r) + H - .01; k.fixe(relief(aureole(0, g), .008), 'humide', [x, y, ZB], undefined, SANS);
      k.fixe(relief([[-.4, .75], [-.27, 1.1], [-.13, 1.43], [-.02, 1.43], [.11, 1.43], [.24, .95], [.38, 1.3]].map(([u, h]) => rect(u + .02 * Math.sin(g + u * 9), -h / 2, .03 + .02 * Math.abs(Math.sin(u * 7 + g)), h)), .014), 'eau', [x, y, ZB], undefined, SANS);
      k.fixe(relief(tache(.56, .5, g), .016).rotateX(-PI / 2), 'eau', [x + .02, cote(r), ZB + .56], undefined, SANS);
    }
    k.fixe(relief(tache(.36, .27, 2.6), .014).rotateX(-PI / 2), 'humide', [XA + FUITE, cote(2), ZB + .5], undefined, SANS);
    const goutte = new T.SphereGeometry(.045, 7, 5).scale(1, 1.5, 1), onde = new T.TorusGeometry(.2, .012, 3, 18).rotateX(PI / 2);
    const gouttes = [0, 1].map(r => ({ r, g: k.mobile(goutte, 'eau', undefined, undefined, SANS), o: k.mobile(onde, 'lueur', undefined, undefined, SANS) }));

    // ---- le trait de coupe dessiné sur la plaque
    const tirets = []; for (let x = -5.3; x < 2.8; x += .5) tirets.push(rect(x + .15, 0, .3, .035)); for (const x of [-5.45, 2.95]) tirets.push(rect(x, .14, .05, .34), poly([[x - .13, .28], [x + .13, .28], [x, .5]]));
    k.fixe(relief(tirets, .014).rotateX(-PI / 2), 'accent', [0, 0, .75], undefined, SANS);

    // ---- tableau de liège : une fiche par pièce, rangées comme dans l'immeuble ; elles se retournent quand la pièce est vue
    const tab = new T.Group(); tab.position.set(...TB); tab.rotation.set(...RT); k.corps.add(tab); tab.updateMatrix();
    const sur = (geo, m, p, o) => k.fixe(geo, m, V(...p).applyMatrix4(tab.matrix).toArray(), RT, o);
    sur(k.boite(2.42, 2.82, .08), 'kraft', [0, 0, 0]); for (const s of [-1, 1]) { sur(k.boite(.1, 3, .16), 'sombre', [s * 1.24, -.09, 0]); sur(k.boite(2.5, .1, .16), 'sombre', [0, s > 0 ? 2.81 : -.09, 0]); k.fixe(k.boite(.12, .6, .12), 'sombre', V(s * .95, 0, -.02).applyMatrix4(tab.matrix).setY(0).toArray(), [0, RT[1], 0]); }
    k.fixe(k.boite(2.4, .06, .8), 'sombre', [TB[0], 0, TB[2]], [0, RT[1], 0]);
    // sa lampe, absente de la carte de hauteurs : sinon elle ombrerait les fiches de haut en bas
    for (const [g, m] of [[fondre([[k.boite(1.5, .09, .13), [0, 3, .44]], ...[-1, 1].map(s => [bloc(.045, .045, .46), [s * .5, 3.02, .2]])]), 'sombre'], [bloc(1.36, .02, .08).translate(0, 2.985, .44), 'lueur']]) { const p = k.piece(g, m, SANS); p.layers.set(1); p.castShadow = false; tab.add(p); }
    const ICONES = {
      bureau: [poly([[-.17, .06], [.17, .06], [.1, .2], [-.1, .2]]), rect(0, -.05, .03, .22), rect(0, -.18, .22, .05)],
      cuisine: [rect(0, -.06, .32, .2), rect(.25, .01, .2, .04), rect(0, .08, .38, .035), rect(0, .13, .07, .05)],
      buanderie: [percer(rect(0, 0, .36, .42), rond(0, -.05, .13)), rond(0, -.05, .09)],
      salle: [poly([[-.24, .02], [.24, .02], [.19, -.16], [-.19, -.16]]), rect(0, .04, .54, .04), rect(-.2, .14, .035, .18), rect(-.14, .22, .13, .035)],
      biblio: [rect(-.13, 0, .09, .4), rect(-.02, -.02, .09, .36), trait(.1, -.19, .2, .16, .09)],
      atelier: [rect(0, -.06, .06, .34), rect(-.02, .15, .3, .1)],
    };
    const papier = relief(rect(0, 0, .82, .7), .02).translate(0, 0, -.01), fiches = {}, epingle = [];
    for (const n of NOMS) {
      const [x, y, a] = PIECES[n].carte, p = k.piece(papier, 'blanc'), i = k.piece(relief([...ICONES[n].map(s => s), rect(0, -.28, .5, .025)], .016).translate(0, 0, .01), 'sombre', SANS); p.position.set(x, y, .11); p.rotation.z = a; p.add(i); tab.add(p); fiches[n] = { p, i, v: 0 };
      epingle.push([new T.SphereGeometry(.05, 8, 6), [x, y + .27, .17]]);
    }
    tab.add(k.piece(fondre(epingle), 'accent', SANS));
    // le fil rouge : un brin par lien prouvé, tendu d'épingle en épingle ; et le même fil sur la coupe, de la buanderie au bureau
    const brin = new T.CylinderGeometry(.027, .027, 1, 6).translate(0, .5, 0), bout = n => V(PIECES[n].carte[0], PIECES[n].carte[1] + .27, .2);
    const fil = (a, b) => { const m = k.piece(brin, 'accent', SANS), d = bout(b).sub(bout(a)), l = d.length(); m.position.copy(bout(a)); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); tab.add(m); return { m, l, v: 0 }; };
    const fils = [fil('bureau', 'cuisine'), fil('cuisine', 'buanderie')];
    const XV = XA + FUITE + .45, chemin = k.mobile(fondre([[cyl(.028, .028, 1, 8)]]), 'accent', [XV, 0, ZF + .1], undefined, SANS), clous = [2, 1, 0].map(r => k.mobile(new T.SphereGeometry(.085, 10, 7), 'accent', [XV, cote(r) + .7, ZF + .1], undefined, SANS));

    // ---- dossier kraft sur son pupitre, et tampon
    const PU = .68, RD = .24, ED = .8, PD = [4.15, .66, 2.85], dos = new T.Group(); dos.rotation.set(PU, RD, 0, 'YXZ'); dos.position.set(...PD); dos.scale.setScalar(ED); k.corps.add(dos); dos.updateMatrix();
    const penche = new T.Euler().setFromQuaternion(dos.quaternion), RP = [penche.x, penche.y, penche.z], piles = {}, poser = (geo, m, p, r = 0) => (piles[m] ||= []).push([geo, p, [0, r, 0]]), reduire = g => { g.scale(ED, ED, ED); g.vif?.scale(ED, ED, ED); return g; };
    const couv = poly([[-1.35, -.95], [1.35, -.95], [1.35, .95], [.1, .95], [-.02, 1.1], [-1.1, 1.1], [-1.22, .95], [-1.35, .95]]), EP = .08, tiretes = [];
    poser(k.galette(couv, .05), 'kraft', [0, 0, 0]); poser(bloc(2.5, .035, 1.8), 'blanc', [.13, .05, -.02], -.025); poser(bloc(2.5, .035, 1.8), 'blanc', [.09, .085, -.06], .03); poser(k.galette(rect(0, 0, 2.7, 1.9), .05), 'kraft', [0, .12, .03], .012);
    poser(bloc(1.06, .012, .42), 'blanc', [-.72, .17, -.62]); for (const [l, z] of [[.7, -.72], [.7, -.62], [.45, -.52]]) poser(bloc(l, .01, .035), 'sombre', [-.72 - (.7 - l) / 2, .18, z]);
    // la place du tampon, en pointillés ; un élastique rouge au bord droit ; un trombone tient deux feuilles
    for (const s of [-1, 1]) { for (let i = 0; i < 11; i++) tiretes.push(rect(-1.22 + i * .244, s * .56, .13, .028)); for (let i = 0; i < 5; i++) tiretes.push(rect(s * 1.28, -.44 + i * .22, .028, .12)); }
    poser(relief(tiretes, .008).rotateX(-PI / 2), 'sombre', [.03, .17, .24], .07);
    poser(bloc(.04, .03, 1.96), 'accent', [1.315, .165, .03]); for (const z of [1, -.94]) poser(bloc(.04, .2, .03), 'accent', [1.315, 0, z]);
    poser(bloc(.62, .014, .5), 'blanc', [.66, .17, -.76], -.09); poser(bloc(.4, .01, .035), 'sombre', [.62, .182, -.72], -.09); poser(bloc(.3, .01, .035), 'sombre', [.58, .182, -.62], -.09);
    poser(tube([[-.05, 0, -.16], [-.05, 0, .1], [0, 0, .15], [.05, 0, .1], [.05, 0, -.2], [0, 0, -.25], [-.09, 0, -.2], [-.09, 0, .06]], .014, 18, 5), 'accent', [.5, .195, -.92], -.09);
    poser(k.boite(2.3, .07, 1.7), 'sombre', [0, -.07, 0]); poser(k.boite(2.3, .22, .07), 'sombre', [0, -.07, 1.02]);
    for (const m in piles) k.fixe(reduire(fondre(piles[m])), m, PD, RP, m === 'kraft' ? undefined : SANS);
    const flanc = reduire(relief(poly([[-.72, 0], [.72, 0], [.72, 1.26], [.6, 1.26], [-.72, .2]]), .07).rotateY(PI / 2));       // deux flancs en coin portent le pupitre
    for (const x of [-.95, .88]) k.fixe(flanc, 'sombre', V(x * ED, 0, 0).applyAxisAngle(V(0, 1, 0), RD).add(V(PD[0], 0, PD[2])).toArray(), [0, RD, 0], SANS);
    const E = .08, L = .25, M = .54, lettres = { R: [[0, 0, 0, M], [0, M, L, M], [L, M, L, M * .5], [0, M * .5, L, M * .5], [L * .35, M * .5, L, 0]], E: [[0, 0, 0, M], [0, M, L, M], [0, M / 2, L * .85, M / 2], [0, 0, L, 0]], S: [[0, 0, L, 0], [L, 0, L, M / 2], [0, M / 2, L, M / 2], [0, M / 2, 0, M], [0, M, L, M]], O: [[0, 0, 0, M], [L, 0, L, M], [0, 0, L, 0], [0, M, L, M]], L: [[0, 0, 0, M], [0, 0, L, 0]], U: [[0, 0, 0, M], [L, 0, L, M], [0, 0, L, 0]] };
    const mot = [...'RESOLU'].flatMap((c, i) => lettres[c].map(([a, b, u, v]) => { const n = Math.hypot(u - a, v - b), x = (u - a) / n * E / 2, y = (v - b) / n * E / 2, X = -1.13 + i * .4, Y = -M / 2; return trait(X + a - x, Y + b - y, X + u + x, Y + v + y, E); })); mot.push(trait(-.64, .36, -.52, .46, E * .8));
    for (const s of [-1, 1]) mot.push(rect(0, s * .56, 2.62, .06), rect(s * 1.28, 0, .06, 1.18));
    const resolu = k.piece(relief(mot, .016).rotateX(-PI / 2), 'accent', SANS); resolu.position.set(.03, .172, .24); resolu.rotation.y = .07; dos.add(resolu);
    const TR = V(2.15, 0, 3.55), QR = new T.Quaternion().setFromEuler(new T.Euler(0, .3, 0)), QF = dos.quaternion.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, .07, 0))), tampon = k.piece(fondre([[k.boite(.95, .16, .42), [0, .07, 0]], [cyl(.13, .09, .16, 14), [0, .22, 0]], [k.cylindre(.09, .17, .42, 18), [0, .38, 0]]]), 'sombre'), encre = k.piece(new T.BoxGeometry(.9, .07, .38).translate(0, .035, 0), 'accent', SANS); tampon.add(encre); k.corps.add(new T.Group().add(tampon));

    // ---- la loupe et son bras articulé
    k.fixe(k.cylindre(.62, .58, .14, 24), 'sombre', [EPAULE[0], 0, EPAULE[2]]); k.fixe(k.cylindre(.12, .1, .42, 14), 'sombre', [EPAULE[0], .14, EPAULE[2]]); k.fixe(cyl(.15, .15, .3, 14), 'accent', [EPAULE[0] - .15, EPAULE[1], EPAULE[2]], [0, 0, -PI / 2], SANS);
    const loupe = new T.Group(), bras = [0, 1].map(i => k.piece(fondre([[k.boite(.05, BRAS, .07), [-.085, 0, 0]], [k.boite(.05, BRAS, .07), [.085, 0, 0]], [cyl(i ? .07 : .11, i ? .07 : .11, .27, 12), [-.135, BRAS, 0], [0, 0, -PI / 2]], ...[.3, .7].map(q => [new T.BoxGeometry(.16, .05, .05), [0, BRAS * q, 0]])]), 'sombre')), porteur = new T.Group();
    porteur.add(...bras); k.corps.add(porteur, loupe);
    loupe.add(k.piece(new T.TorusGeometry(MOTIF, .075, 7, 36), 'sombre'), k.piece(new T.TorusGeometry(MOTIF - .07, .022, 4, 30).translate(0, 0, -.05), 'lueur', SANS));
    loupe.add(k.piece(fondre([[k.cylindre(.075, .105, MANCHE - .1, 16), [0, -MOTIF - .1, 0], [PI, 0, 0]], [new T.SphereGeometry(.105, 10, 6), [0, -MOTIF - MANCHE + .02, 0]]]), 'accent', SANS), k.piece(cyl(.06, .06, .12, 12), 'beton', SANS)); loupe.children[3].position.y = -MOTIF - .15;
    const verre = k.piece(new T.SphereGeometry(1.9, 24, 2, 0, 2 * PI, 0, Math.asin((MOTIF - .06) / 1.9)).translate(0, -1.9 * Math.cos(Math.asin((MOTIF - .06) / 1.9)), 0).rotateX(PI / 2), 'verre', SANS); loupe.add(verre);
    // Ce que montre le verre : l'image déjà dessinée autour de l'indice, agrandie. Une copie d'un petit carré d'écran, aucun objet redessiné.
    const TAILLE = 512, copie = new T.WebGLRenderTarget(TAILLE, TAILLE, { depthBuffer: false }), v2 = () => ({ value: new T.Vector2() }), G = { uVue: { value: copie.texture }, uCentre: v2(), uVers: v2(), uCoin: v2(), uZoom: { value: 1 }, uRayon: { value: 1 } };
    const image = new T.Mesh(relief(rond(0, 0, MOTIF - .045), .001, 28), new T.ShaderMaterial({ uniforms: G, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform sampler2D uVue; uniform vec2 uCentre, uVers, uCoin; uniform float uZoom, uRayon;
        vec3 lire(vec2 p) { return texture2D(uVue, (p - uCoin) / ${TAILLE.toFixed(1)}).rgb; }
        void main() {
          if (uZoom < 1.) discard;
          vec2 e = gl_FragCoord.xy - uCentre; float r = length(e) / uRayon; vec2 p = uVers + e / uZoom; vec3 c = lire(p);
          float n = .1 * min(1., (uZoom - 1.) * 2.); c = c * (1. + 4. * n) - n * (lire(p + vec2(1., 0.)) + lire(p - vec2(1., 0.)) + lire(p + vec2(0., 1.)) + lire(p - vec2(0., 1.)));      // un peu de netteté rendue
          gl_FragColor = vec4(max(c, 0.) * (1. - .22 * smoothstep(.82, 1., r)), 1.);
        }` }));
    image.layers.set(1); image.renderOrder = 5; verre.renderOrder = 6; loupe.add(image); let nette = 1; const indice = V(), pc = V(), pv = V(), pr = V();
    const ZOOM = 1.75, INDICES = {}, versEcran = (v, cam, c) => { v.project(cam); return v.set((v.x * .5 + .5) * c.width, (v.y * .5 + .5) * c.height, 0); };
    image.onBeforeRender = (rendu, scene, cam, geo, mat) => {
      mat.uniformsNeedUpdate = true; if (rendu.getRenderTarget() || k.leve < .98) { G.uZoom.value = 0; return; }        // pas dans le reflet du sol, ni pendant la montée
      const c = rendu.domElement; image.getWorldPosition(pc); pr.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(MOTIF - .045).add(pc); versEcran(pc, cam, c); versEcran(pr, cam, c); versEcran(k.corps.localToWorld(pv.copy(indice)), cam, c);
      const R = pc.distanceTo(pr), z = Math.max(1 + (ZOOM - 1) * nette, 2.1 * R / TAILLE), max = R * (1 - 1 / z) * .92; pv.sub(pc).multiplyScalar(nette); if (pv.length() > max) pv.setLength(max); pv.add(pc);
      const x = Math.max(0, Math.round(pv.x - TAILLE / 2)), y = Math.max(0, Math.round(pv.y - TAILLE / 2));
      G.uZoom.value = z; G.uRayon.value = R; G.uCentre.value.set(pc.x, pc.y); G.uVers.value.set(pv.x, pv.y); G.uCoin.value.set(x, y); rendu.initRenderTarget(copie); rendu.copyFramebufferToTexture(copie.texture, G.uCoin.value);
    };
    const AXE = V(Math.sin(.27) * Math.cos(.22), Math.sin(.22), Math.cos(.27) * Math.cos(.22)), epaule = V(...EPAULE), POLE = V(.25, .5, 1).normalize(), LIEU = {};
    for (const n of NOMS) { const { col, et, vise, indice = vise } = PIECES[n], [p, q] = [vise, indice].map(([u, y, w]) => V((col ? XE : XA) + u, cote(et) + y, ZB + w)); INDICES[n] = q; LIEU[n] = p.addScaledVector(AXE, (ZF + .5 - p.z) / AXE.z); }
    const base = new T.Matrix4(), ax = V(), ay = V(), az = V(), main = V(), coude = V(), dir = V(), orienter = (o, y, z0) => { ay.copy(y); ax.crossVectors(ay, z0).normalize(); az.crossVectors(ax, ay); base.makeBasis(ax, ay, az); o.quaternion.setFromRotationMatrix(base); };
    const placer = c => {                           // le manche vise le pied ; le coude se plie vers le visiteur
      loupe.position.copy(c); dir.copy(epaule).sub(c); dir.addScaledVector(AXE, -dir.dot(AXE)).normalize().negate(); orienter(loupe, dir, AXE); main.copy(c).addScaledVector(dir, -MOTIF - MANCHE);
      dir.copy(main).sub(epaule); const d = Math.min(dir.length(), BRAS * 1.998); dir.normalize(); az.copy(POLE).addScaledVector(dir, -POLE.dot(dir)).normalize(); coude.copy(epaule).addScaledVector(dir, d / 2).addScaledVector(az, Math.sqrt(BRAS * BRAS - d * d / 4));
      const p0 = az.clone(); bras[0].position.copy(epaule); orienter(bras[0], dir.copy(coude).sub(epaule).normalize(), p0); bras[1].position.copy(coude); orienter(bras[1], dir.copy(main).sub(coude).normalize(), p0);
      U.uLoupe.value.copy(c); U.uAxe.value.copy(AXE);
    };

    // ---- zones de clic, généreuses : une par pièce, une par fiche, le dossier et le tampon
    const invisible = new T.MeshBasicMaterial({ visible: false }), zone = (quoi, l, h, p, pos, rot = 0) => { const m = new T.Mesh(new T.BoxGeometry(l, h, p), invisible); m.position.set(...pos); m.rotation.y = rot; m.userData.touche = quoi; k.corps.add(m); };
    for (const n of NOMS) { const { col, et, carte: [x, y] } = PIECES[n]; zone(n, RL + .3, PAS, PZ + .06, [(col ? XE : XA) + RL / 2 + (col ? .1 : -.1), cote(et) + H / 2, ZM + .06]); zone(n, 1.1, .86, .3, V(x, y, .15).applyMatrix4(tab.matrix).toArray(), RT[1]); }
    zone('dossier', 2.4, 1.3, 1.6, [PD[0], .65, PD[2]], RD); zone('tampon', 1.2, 1, .8, [TR.x, .45, TR.z], .3);

    // ---- déroulé
    const lieu = V(), cible = V(), ecart = V(), vues = new Set(), lum = Array(6).fill(0); let enJeu = false, regard = 'bureau', resoluA = Infinity, horloge = 0, tSim = -9, appui = null, vite = true, voix = null;
    const demo = t => {                             // une tournée complète en 15,6 s : une fonction du temps, sans mémoire
      const i = Math.floor(t / VISITE) % 6, q = pas(t % VISITE, 0, VOL), a = TOURNEE[(i + 5) % 6], b = TOURNEE[i]; regard = q > .5 ? b : a;
      return cible.copy(LIEU[a]).lerp(LIEU[b], t < VOL ? 1 : q).addScaledVector(AXE, t < VOL ? 0 : .5 * Math.sin(PI * q));
    };
    const voir = n => { regard = n; vues.add(n); };
    const entrer = () => { if (enJeu) return; enJeu = true; vues.clear(); resoluA = Infinity; };
    const visiter = n => { voir(n); k.regler('reponse', { valeur: resoluA < Infinity ? 'buanderie' : '' }); k.dire({ fr: PIECES[n].fr, en: PIECES[n].en }); };
    const repondre = n => {
      if (resoluA < Infinity) { voir('buanderie'); k.regler('reponse', { valeur: 'buanderie' }); return k.dire(DEJA); }      // déjà résolu : on ne revient pas en arrière
      voir(n); k.regler('reponse', { valeur: n }); if (n !== 'buanderie') return k.dire(FAUX[n]);
      vues.add('bureau').add('cuisine'); resoluA = horloge; k.dire(TROUVE);
    };
    const recommencer = () => { vues.clear(); voir('bureau'); resoluA = Infinity; k.regler('reponse', { valeur: '' }); k.dire(ENONCE); };
    const suivante = () => { const i = ENQUETE.indexOf(regard); visiter(!vues.size ? 'bureau' : ENQUETE.find(n => !vues.has(n)) || ENQUETE[(i + 1) % 6]); };
    return {
      maj(t, dt) {
        const jour = k.jour.visible, saut = Math.abs(t - tSim - dt) > .002, net = saut || calme.matches || vite, va = (a, b, v) => net ? b : a + (b - a) * (1 - Math.exp(-v * dt)); tSim = t; horloge += dt; vite = false;
        if (enJeu) { cible.copy(LIEU[regard]); if (net) lieu.copy(cible); else { const d = lieu.distanceTo(cible); lieu.lerp(cible, 1 - Math.exp(-4.2 * dt)); if (d > .6) lieu.addScaledVector(AXE, Math.min(.5, (d - .6) * .3) * dt * 3); } const n = regard; ecart.copy(lieu).sub(demo(t)); regard = n; }
        else { demo(t); if (net) ecart.set(0, 0, 0); else ecart.multiplyScalar(Math.exp(-2.6 * dt)); lieu.copy(cible).add(ecart); }
        placer(lieu); indice.copy(INDICES[regard]); nette = 1 - pas(lieu.distanceTo(LIEU[regard]), .06, .75); image.visible = k.leve > .98;
        if (!enJeu && k.dire !== voix) { voix = k.dire; voix?.(INVITE); }      // l'invitation, dès que le panneau existe
        const s = calme.matches && resoluA < Infinity ? 9 : horloge - resoluA, gagne = s >= 0; recul = va(recul, gagne && s > .5 ? 1 : 0, 2.2); const fond = jour ? .12 : .14;
        NOMS.forEach(n => { const { col, et } = PIECES[n], i = col * 3 + et, but = n === regard ? 1 : gagne && !col ? .8 : fond; lum[i] = U.uLum.value[i] = va(lum[i], but, 5); });
        // fiches : retournées une fois la pièce vue ; en démonstration, toutes montrées, celle de la pièce éclairée s'avance
        for (const n of NOMS) { const c = fiches[n]; c.v = va(c.v, !enJeu || vues.has(n) ? 1 : 0, 7); c.p.rotation.y = (1 - c.v) * PI; c.i.visible = c.v > .5; c.p.position.z = .11 + Math.sin(PI * c.v) * .4; }
        fils[0].v = va(fils[0].v, !enJeu || vues.has('bureau') && vues.has('cuisine') ? 1 : 0, 6); fils[1].v = gagne ? pas(s, .9, 1.6) : 0; for (const q of fils) { q.m.visible = q.v > .01; q.m.scale.y = q.l * Math.max(q.v, .01); }
        // résolu : le fil descend la coupe, le tampon frappe le dossier
        const c = gagne ? pas(s, .5, 1.7) : 0; chemin.visible = c > .01; chemin.scale.y = Math.max(c, .01) * 2 * PAS; chemin.position.y = cote(2) + .7 - chemin.scale.y; clous.forEach((m, i) => { const e = pas(c, i * .48 - .02, i * .48 + .04) * (gagne ? 1 : 0); m.visible = e > .01; m.scale.setScalar(Math.max(e, .01)); });
        const aller = gagne ? pas(s, .9, 1.5) * (1 - pas(s, 1.95, 2.6)) : 0, frappe = gagne ? pas(s, 1.5, 1.66) * (1 - pas(s, 1.78, 1.98)) : 0; dir.set(.03, .19 + (1 - frappe) * .9, .24).applyMatrix4(dos.matrix); tampon.position.copy(TR).lerp(dir, aller); tampon.position.y += Math.sin(PI * aller) * .5; tampon.quaternion.copy(QR).slerp(QF, aller); resolu.visible = gagne && s > 1.64;
        // une goutte toutes les 1,7 s au bureau et à la cuisine
        for (const { r, g, o } of gouttes) { const q = ((t + .5 + r * .8) % 1.7) / 1.7, y = cote(r), ch = Math.min(1, q / .45), pose = calme.matches; g.position.set(XA + FUITE + .1, y + H - .12 - (H - .15) * (pose ? .45 : ch * ch), ZB + .55); g.visible = pose || q < .45; const e = (q - .45) / .55; o.visible = !pose && e > 0 && e < .8; o.scale.set(.3 + e * 1.6, 1, .3 + e * 1.4); o.position.set(XA + FUITE + .1, y + .02, ZB + .55); }
      },
      agir(id, v) { entrer(); if (id === 'reponse') repondre(v); if (id === 'suivante') suivante(); if (id === 'recommencer') recommencer(); },
      // On agit au relâchement, si le doigt n'a pas glissé. Une pièce ou sa fiche : la loupe y va ; le dossier rappelle l'énoncé ; le tampon propose la pièce regardée.
      toucher(piece, point, phase, id = 0) {
        if (phase === 'bas') { appui = { quoi: piece.userData.touche, p: point, id }; return true; }
        if (appui?.id !== id) return;
        if (phase === 'glisse') { if (!point || point.distanceTo(appui.p) > .6) appui = null; return; }
        if (phase === 'haut') { const { quoi } = appui, n = regard; entrer(); if (quoi === 'dossier') { if (!vues.size) voir('bureau'); k.dire(resoluA < Infinity ? DEJA : ENONCE); } else if (quoi === 'tampon') repondre(n); else visiter(quoi); }
        appui = null;
      },
      repos() { enJeu = false; appui = null; resoluA = Infinity; vues.clear(); if (calme.matches) vite = true; k.regler('reponse', { valeur: '' }); k.dire(INVITE); },
    };
  },
};
