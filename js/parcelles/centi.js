// Centi décode : le plateau d'une manche du « Mur ». Un objet se cache derrière 84 cubes qui se retournent peu à peu ;
// plus le mur est découvert, moins la bonne réponse rapporte (100, 75, 50 puis 25 points), avec trois erreurs au plus.
// Centi, la mascotte, n'a pas de visage : son écran ne montre que des symboles.
import { creerMatieres } from '../kit.js';

const COL = 12, RAN = 7, N = COL * RAN, PAS = .68, COTE = .64, PROF = .56;   // le mur : 12 × 7 cubes
const Y0 = .74, ZM = -3.62;                                    // bas des cubes, axe du mur
const DUREE = 32, AVANCE = 7;                                  // secondes pour tout découvrir ; cubes retournés d'entrée
const POINTS = [100, 75, 50, 25], ESSAIS = 3, FERME = 1.25;    // FERME : le mur se referme entre deux manches
const BOUCLE = 14.2, GAGNE = 10.4, DEBUT = 4.4;                // démonstration : durée, bonne réponse, moment où elle commence
const OBJETS = [
  { id: 'photo', teinte: '#d9502e', fr: 'Appareil photo', en: 'Camera', un: 'un appareil photo', a: 'a camera', indice: { fr: 'Indice de Centi : cet objet capte la lumière.', en: 'Centi’s hint: this object captures light.' } },
  { id: 'moto', teinte: '#c8352b', fr: 'Moto', en: 'Motorbike', un: 'une moto', a: 'a motorbike', indice: { fr: 'Indice de Centi : deux roues et un moteur.', en: 'Centi’s hint: two wheels and an engine.' } },
  { id: 'piano', teinte: '#8455e0', fr: 'Piano', en: 'Piano', un: 'un piano', a: 'a piano', indice: { fr: 'Indice de Centi : on en joue du bout des doigts.', en: 'Centi’s hint: you play it with your fingertips.' } },
  { id: 'tshirt', teinte: '#2f7bff', fr: 'T-shirt', en: 'T-shirt', un: 'un T-shirt', a: 'a T-shirt', indice: { fr: 'Indice de Centi : il se plie et se range dans une armoire.', en: 'Centi’s hint: you fold it and put it in a wardrobe.' } },
  { id: 'grue', teinte: '#e09a12', fr: 'Grue', en: 'Crane', un: 'une grue', a: 'a crane', indice: { fr: 'Indice de Centi : elle soulève des charges sur un chantier.', en: 'Centi’s hint: it lifts loads on a building site.' } },
];
const hasard = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// Ordre d'ouverture : le mur se découvre en biais, depuis un coin (celui de gauche deux fois sur trois), avec du désordre.
// Jamais les deux côtés à la fois : quelques cubes placés en miroir sur un dessin symétrique évoqueraient un visage.
const BIAIS = [[-1, -.55], [1, -.7], [-1, .6]];
const ordreDe = (o, n) => { const [bx, by] = BIAIS[(n + o) % 3], c = i => .5 - (bx * (i % COL - 5.5) / 11 + by * ((i / COL | 0) - 3) / 6) / (1 + Math.abs(by)) + .5 * hasard(i * 3.7 + (n % 3) * 41.3 + o * 17.9); return Array.from({ length: N }, (_, i) => i).sort((x, y) => c(x) - c(y)); };
const borne = x => Math.min(1, Math.max(0, x)), doux = x => (x = borne(x), x * x * (3 - 2 * x));

// ---- Les images : une planche de 2 × 3 vignettes (cinq objets, puis la face cachée du mur) et deux aplats
const LV = 1008, HV = 588, PLANCHE = 2048, PX = 1032, PY = 606, YA = 1840;
const ENCRE = '#1b2a31', PAPIER = '#f6f3ea', CACHE = '#0e8396';
const dessiner = cv => {
  const c = cv.getContext('2d'); cv.width = cv.height = PLANCHE; c.lineJoin = c.lineCap = 'round';
  const poly = (coul, ...p) => { c.fillStyle = coul; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fill(); };
  const ligne = (coul, e, ...p) => { c.strokeStyle = coul; c.lineWidth = e; c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); };
  const rond = (coul, x, y, r) => { c.fillStyle = coul; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  const bloc = (coul, x, y, l, h, r = 0) => { c.fillStyle = coul; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + l, y, x + l, y + h, r); c.arcTo(x + l, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + l, y, r); c.closePath(); c.fill(); };
  const courbe = (coul, d, e) => { const p = new Path2D(d); if (e) { c.strokeStyle = coul; c.lineWidth = e; c.stroke(p); } else { c.fillStyle = coul; c.fill(p); } };
  const DESSINS = {
    photo(t) {
      bloc(ENCRE, 262, 66, 150, 60, 14); bloc(ENCRE, 700, 84, 96, 40, 10);
      poly(ENCRE, [392, 122], [440, 44], [610, 44], [658, 122]);
      bloc(ENCRE, 164, 108, 680, 420, 46); bloc(t, 300, 196, 544, 244); for (let i = 0; i < 6; i++) bloc('#35505c', 196, 214 + i * 38, 92, 16, 8);   // la poignée d'un côté, le cuir de l'autre
      rond(ENCRE, 525, 318, 192); rond(PAPIER, 525, 318, 168); rond(ENCRE, 525, 318, 146); rond('#35505c', 525, 318, 104); rond(ENCRE, 525, 318, 56);
      courbe(PAPIER, 'M445 268 A94 94 0 0 1 505 226', 20); bloc(PAPIER, 716, 136, 88, 40, 8);
    },
    moto(t) {
      for (const x of [236, 772]) { rond(ENCRE, x, 420, 138); rond(PAPIER, x, 420, 98); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + .3; ligne(ENCRE, 12, [x, 420], [x + Math.cos(a) * 100, 420 + Math.sin(a) * 100]); } rond(ENCRE, x, 420, 30); }
      ligne(ENCRE, 26, [236, 420], [440, 402]); ligne('#8a979d', 28, [772, 420], [668, 158]);
      courbe(t, 'M640 300 A140 140 0 0 1 886 330 L858 344 A112 112 0 0 0 664 322 Z');
      poly(ENCRE, [392, 292], [630, 292], [600, 452], [420, 452]); for (const y of [330, 362, 394]) ligne('#8a979d', 12, [446, y], [570, y]);
      ligne('#8a979d', 30, [430, 474], [330, 482], [150, 452]); ligne('#8a979d', 40, [240, 474], [130, 448]);
      courbe(ENCRE, 'M150 214 L300 226 Q372 262 446 236 L452 292 L330 306 Q250 292 176 252 Z');
      courbe(t, 'M432 236 Q470 142 590 150 Q664 156 694 224 L650 304 L452 304 Z'); ligne(PAPIER, 14, [490, 226], [632, 226]);
      courbe(t, 'M112 196 L252 214 L300 272 L238 268 Z');
      ligne(ENCRE, 24, [672, 170], [644, 100], [560, 86]); poly(ENCRE, [672, 128], [762, 150], [752, 226], [690, 214]); poly('#f2c14e', [748, 156], [780, 172], [770, 220], [744, 222]);
    },
    piano(t) {
      bloc(ENCRE, 66, 62, 876, 470, 30); bloc(t, 66, 100, 876, 86); bloc('#35505c', 392, 116, 224, 54, 8); for (const x of [130, 186, 242, 298]) bloc(PAPIER, x, 128, 32, 32, 6); for (const x of [676, 740, 804, 868]) bloc(PAPIER, x, 122, 14, 44, 5);
      const l = 842 / 10; for (let i = 0; i < 10; i++) bloc(PAPIER, 83 + i * l + 3, 204, l - 6, 306, 10);
      for (const i of [1, 2, 4, 5, 6, 8, 9]) bloc(ENCRE, 83 + i * l - 27, 200, 54, 184, 8);
    },
    tshirt(t) {
      courbe(t, 'M384 46 L232 98 Q168 128 100 262 L222 330 L286 268 L286 548 L722 548 L722 268 L786 330 L908 262 Q840 128 776 98 L624 46 Q504 140 384 46 Z');
      courbe(ENCRE, 'M384 46 Q504 140 624 46 L656 57 Q504 194 352 57 Z'); ligne(ENCRE, 9, [286, 268], [302, 178]); ligne(ENCRE, 9, [722, 268], [706, 178]);
      ligne(ENCRE, 16, [116, 236], [240, 306]); ligne(ENCRE, 16, [892, 236], [768, 306]); bloc('#a9c8ff', 286, 300, 436, 48); bloc('#a9c8ff', 286, 384, 436, 48);
    },
    grue(t) {
      const treillis = (n, f) => { for (let i = 0; i < n; i++) ligne(t, 13, f(i, 0), f(i, 1), f(i + 1, 0)); };
      ligne(t, 20, [292, 150], [292, 540]); ligne(t, 20, [376, 150], [376, 540]); treillis(5, (i, d) => [d ? 376 : 292, 176 + i * 72]);
      bloc(ENCRE, 206, 526, 256, 36, 6); ligne(ENCRE, 9, [334, 42], [860, 136]); ligne(ENCRE, 9, [334, 42], [112, 136]); poly(t, [308, 148], [334, 30], [360, 148]);
      ligne(t, 18, [90, 150], [930, 150]); ligne(t, 18, [376, 206], [900, 206], [930, 150]); treillis(8, (i, d) => [400 + i * 64 + d * 32, d ? 206 : 150]);
      bloc(ENCRE, 84, 150, 110, 108, 8); bloc(ENCRE, 384, 214, 92, 96, 10); bloc('#a9c4cc', 414, 230, 50, 46, 6);
      bloc(ENCRE, 742, 196, 78, 30, 6); ligne(ENCRE, 8, [781, 220], [781, 356]); ligne(ENCRE, 8, [781, 350], [700, 412]); ligne(ENCRE, 8, [781, 350], [862, 412]); rond(ENCRE, 781, 350, 15);
      bloc('#b9764a', 672, 410, 218, 106, 6); for (const x of [744, 818]) ligne(PAPIER, 7, [x, 418], [x, 508]); ligne(PAPIER, 7, [680, 463], [882, 463]);
    },
  };
  const vignette = (n, f) => { c.save(); c.translate(n % 2 * PX, (n / 2 | 0) * PY); c.beginPath(); c.rect(0, 0, LV + 10, HV + 10); c.clip(); f(); c.restore(); };
  OBJETS.forEach((o, n) => vignette(n, () => { c.fillStyle = PAPIER; c.fillRect(0, 0, LV + 10, HV + 10); DESSINS[o.id](o.teinte); }));
  vignette(5, () => {                                          // face cachée : chaque cube a sa nuance et un liseré
    c.fillStyle = CACHE; c.fillRect(0, 0, LV + 10, HV + 10);
    for (let i = 0; i < N; i++) { const x = i % COL * 84, y = (i / COL | 0) * 84, h = hasard(i + 3); c.fillStyle = h > .5 ? `rgba(255,255,255,${(h - .5) * .22})` : `rgba(0,30,40,${(.5 - h) * .3})`; c.fillRect(x, y, 84, 84); c.strokeStyle = 'rgba(255,255,255,.2)'; c.lineWidth = 3; c.strokeRect(x + 15, y + 15, 54, 54); }
  });
  c.fillStyle = '#0a5e6d'; c.fillRect(0, YA, 512, 208); c.fillStyle = '#ffffff'; c.fillRect(512, YA, 512, 208);
};
const uvVignette = (n, x, y) => [(n % 2 * PX + x * LV) / PLANCHE, 1 - ((n / 2 | 0) * PY + (1 - y) * HV) / PLANCHE];   // x, y : 0 → 1 depuis le coin bas gauche
const APLAT = { chant: [256 / PLANCHE, 1 - (YA + 104) / PLANCHE], lampe: [768 / PLANCHE, 1 - (YA + 104) / PLANCHE] };

let nuit = false;                                              // la nuit, le nom est sur le flanc du socle : le cadre du jeu descend jusqu'à lui

export default {
  id: 'centi', accent: '#0fa3b8',
  etiquettes: [
    { p: [.6, 6.35, -3.5], plan: [.6, 0, -4.4], fr: 'Le Mur, jeu en direct', en: 'Le Mur, a live game' },
    { p: [-4.5, 3.3, 1.95], plan: [-3.75, 0, .6], fr: 'Centi, dessiné en code', en: 'Centi, drawn in code' },
    { p: [5.1, 2.2, 2.3], cote: 1, plan: [4.4, 0, 2.3], fr: 'Vidéo verticale', en: 'Vertical video' },
  ],
  essai: {
    titre: { fr: 'Quel objet se cache derrière le mur ?', en: 'Which object is hiding behind the wall?' },
    invite: { fr: 'Cliquez sur un cube pour le retourner, puis devinez.', en: 'Click a cube to flip it, then guess.' },
    get cadre() { return nuit ? { c: [0, 1.95, -.2], az: 17, el: 20, f: 26, l: 14, h: 10.8 } : { c: [0, 2.5, -.4], az: 17, el: 20, f: 26, l: 14.4, h: 9.7 }; },
    commandes: [...OBJETS.map(({ id, fr, en }) => ({ id, type: 'bouton', fr, en })), { id: 'nouvelle', type: 'bouton', fr: 'Nouvelle manche', en: 'New round' }],
  },
  construire(k) {
    const T = k.T, { accent, blanc, beton, sombre, ecran } = k.mat, sans = { traits: false }, calme = matchMedia('(prefers-reduced-motion: reduce)');

    // ---- formes au trait épais, en relief : symboles et nombres
    const poly = pts => { const f = new T.Shape(); pts.forEach((p, i) => i ? f.lineTo(...p) : f.moveTo(...p)); return f; };
    const rect = (x, y, l, h) => poly([[x - l / 2, y - h / 2], [x + l / 2, y - h / 2], [x + l / 2, y + h / 2], [x - l / 2, y + h / 2]]);
    const arrondi = (x, y, l, h, r) => {
      const f = new T.Shape(), a = x - l / 2, b = x + l / 2, c = y - h / 2, d = y + h / 2;
      f.moveTo(a + r, c); f.lineTo(b - r, c); f.quadraticCurveTo(b, c, b, c + r); f.lineTo(b, d - r); f.quadraticCurveTo(b, d, b - r, d);
      f.lineTo(a + r, d); f.quadraticCurveTo(a, d, a, d - r); f.lineTo(a, c + r); f.quadraticCurveTo(a, c, a + r, c); return f;
    };
    const arc = (x, y, rx, ry, a, b, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const q = (a + (b - a) * i / n) * Math.PI / 180; return [x + Math.cos(q) * rx, y + Math.sin(q) * ry]; });
    const bande = (pts, e) => {                                 // ligne brisée → ruban d'épaisseur e, coins en onglet
      const n = pts.length, g = [], d = [], dir = i => { const [a, b] = [pts[i], pts[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
      for (let i = 0; i < n; i++) { const u = dir(Math.max(0, i - 1)), v = dir(Math.min(n - 2, i)), s = [u[0] + v[0], u[1] + v[1]], l = Math.hypot(...s) || 1, m = [-s[1] / l, s[0] / l], q = e / 2 * Math.min(1.7, 1 / Math.max(.3, m[0] * -u[1] + m[1] * u[0])); g.push([pts[i][0] + m[0] * q, pts[i][1] + m[1] * q]); d.unshift([pts[i][0] - m[0] * q, pts[i][1] - m[1] * q]); }
      return poly([...g, ...d]);
    };
    const CHIFFRES = {                                          // dans une case de .56 × 1
      0: e => { const f = poly(arc(.28, .5, .28 + e / 2, .5 + e / 2, 0, 360, 20).slice(1)); f.holes.push(new T.Path(arc(.28, .5, .28 - e / 2, .5 - e / 2, 360, 0, 20).slice(1).map(p => new T.Vector2(...p)))); return f; },
      1: e => bande([[.08, .76], [.32, 1], [.32, -e / 2]], e), 2: e => bande([...arc(.28, .7, .27, .3, 165, -30), [.02, 0], [.6, 0]], e),
      5: e => bande([[.54, 1], [.09, 1], [.05, .54], ...arc(.27, .32, .29, .32, 118, -145, 11)], e), 7: e => bande([[0, 1], [.56, 1], [.17, -e / 2]], e),
    };
    const nombre = (n, x, y, h) => {                            // centré en (x, y), hauteur h
      const c = [...String(n)], p = .82, l = c.length * p - (p - .56);
      return c.map((q, i) => { const f = CHIFFRES[q](.17), m = v => new T.Vector2(x + (v.x + i * p - l / 2) * h, y + (v.y - .5) * h), g = new T.Shape(f.getPoints(1).map(m)); g.holes = f.holes.map(t => new T.Path(t.getPoints(1).map(m))); return g; });
    };
    const relief = (f, h, z = 0) => new T.ExtrudeGeometry(f, { depth: h, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, z);
    const coque = (f, p, b, z = 0) => {                         // volume aux bords bien ronds, comme les coques de Centi
      const g = T.toCreasedNormals(new T.ExtrudeGeometry(f, { depth: p - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 2, curveSegments: 4 }), .7).translate(0, 0, z + b);
      g.vif = new T.ExtrudeGeometry(f, { depth: p, bevelEnabled: false, curveSegments: 3 }).translate(0, 0, z); g.bombe = true; return g;
    };
    const fusion = liste => {                                   // plusieurs volumes d'une même matière en une seule pièce
      const joindre = L => { const g = new T.BufferGeometry(); for (const a of ['position', 'normal']) { const l = L.map(x => x.attributes[a].array), t = new Float32Array(l.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of l) { t.set(x, o); o += x.length; } g.setAttribute(a, new T.BufferAttribute(t, 3)); } return g; };
      const plat = g => g.index ? g.toNonIndexed() : g, r = joindre(liste.map(plat)); r.vif = joindre(liste.map(g => plat(g.vif || g))); return r;
    };
    const tube = (r, ...p) => new T.TubeGeometry(new T.CatmullRomCurve3(p.map(q => new T.Vector3(...q))), p.length > 3 ? p.length * 4 : 5, r, 5);

    // ---- matière imprimée : le « blanc » du kit, avec la planche de dessins. Elle suit le thème et le montage comme les autres.
    const cv = document.createElement('canvas'); dessiner(cv);
    const planche = new T.CanvasTexture(cv); planche.colorSpace = T.SRGBColorSpace; planche.anisotropy = 8;
    const imprime = creerMatieres('#0fa3b8', k.u).blanc; imprime.map = imprime.emissiveMap = planche; imprime.emissive.set('#ffffff');
    const clair = creerMatieres('#0fa3b8', k.u).blanc; clair.emissive.set('#fff6e8');            // le blanc des écrans et du cœur : la nuit, il éclaire
    const { changer, habiller } = k;
    k.changer = P => { changer.call(k, P); const j = !!blanc.defines.JOUR; nuit = !j; for (const m of [imprime, clair]) if (!!m.defines.JOUR !== j) { j ? m.defines.JOUR = 1 : delete m.defines.JOUR; m.needsUpdate = true; } };
    k.habiller = P => { habiller.call(k, P); const j = blanc.defines.JOUR, v = k.u.uPeau.value; for (const m of [imprime, clair]) { m.color.copy(blanc.color); m.roughness = blanc.roughness; } imprime.emissiveIntensity = (j ? .24 : .34) * v; clair.emissiveIntensity = (j ? .3 : .8) * v; };
    const imprimee = (geo, traits) => { const m = k.piece(geo, 'blanc', { traits }); m.material = imprime; m.frustumCulled = false; k.corps.add(m); return m; };

    // ---- le bâti du mur
    const LM = COL * PAS, HM = RAN * PAS, HAUT = Y0 + HM;
    k.fixe(k.boite(LM + .56, .5, 1.5), 'beton', [0, 0, ZM]); k.fixe(k.boite(LM + .3, .16, .8), 'sombre', [0, .5, ZM], undefined, sans);
    for (const s of [-1, 1]) {
      k.fixe(k.boite(.22, HAUT - .42, .66), 'beton', [s * (LM / 2 + .15), .5, ZM]);
      k.fixe(k.boite(.14, 4.4, .14).rotateX(.24), 'beton', [s * 3.2, .1, ZM - 1.52]); k.fixe(k.boite(.5, .08, .9), 'sombre', [s * 3.2, 0, ZM - 1.3], undefined, sans);
    }
    k.fixe(k.boite(LM, HM, .06), 'sombre', [0, Y0 - .02, ZM - .36]);
    k.fixe(k.boite(LM + .52, .84, .5), 'beton', [0, HAUT + .05, ZM]);
    // les points encore à gagner, au fronton : la case allumée est la valeur du moment
    const lc = 1.94, xC = i => (i - 1.5) * (lc + .12), yC = HAUT + .47, zC = ZM + .25;
    const cases = POINTS.map((n, i) => k.mobile(k.boite(lc, .62, .08).translate(0, -.31, 0), 'ecran', [xC(i), yC, zC + .02]));
    POINTS.forEach((n, i) => k.fixe(relief(nombre(n, 0, 0, .36), .04), 'blanc', [xC(i), yC, zC + .05], undefined, sans));

    // ---- les cubes : un seul maillage ; chacun montre d'abord sa face cachée, puis, retourné, son morceau d'image
    const modele = k.boite(COTE, COTE, PROF).translate(0, -COTE / 2, 0), mp = modele.attributes.position.array, mn = modele.attributes.normal.array, nv = mp.length / 3;
    const mur = new T.BufferGeometry(), pos = new Float32Array(N * nv * 3), nor = new Float32Array(N * nv * 3), uv = new Float32Array(N * nv * 2);
    for (const [a, t, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) mur.setAttribute(a, new T.BufferAttribute(t, n));
    const bord = PROF / 2 - .05, faces = []; for (let v = 0; v < nv; v += 3) { const z = [0, 1, 2].map(q => mp[(v + q) * 3 + 2]); faces.push(Math.min(...z) > bord ? 1 : Math.max(...z) < -bord ? -1 : 0); }
    const coins = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x * COTE / 2, y * COTE / 2, z * PROF / 2]))), ARETES = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]].flat();
    const gl = new T.BufferGeometry(), lp = new Float32Array(N * 72); gl.setAttribute('position', new T.BufferAttribute(lp, 3));
    const xq = i => (i % COL - (COL - 1) / 2) * PAS, yq = i => HAUT - ((i / COL | 0) + .5) * PAS;
    const imprimer = o => {                                     // o : l'objet caché
      for (let i = 0; i < N; i++) for (let v = 0; v < nv; v++) {
        const f = faces[v / 3 | 0], x = mp[v * 3] / PAS + .5, y = mp[v * 3 + 1] / PAS + .5, c = i % COL, r = RAN - 1 - (i / COL | 0);
        uv.set(f ? uvVignette(f > 0 ? 5 : o, (c + (f > 0 ? x : 1 - x)) / COL, (r + y) / RAN) : APLAT.chant, (i * nv + v) * 2);
      }
      mur.attributes.uv.needsUpdate = true;
    };
    const poser = (i, a, saut) => {                             // a : 0 caché → 1 retourné ; il sort du rang en tournant, pour ne pas heurter ses voisins
      const q = Math.sin(Math.PI * a), an = Math.PI * doux(a), co = Math.cos(an), si = Math.sin(an), e = 1 - .27 * q, x0 = xq(i), y0 = yq(i), z0 = ZM + .5 * q + .22 * saut;
      for (let v = 0, o = i * nv * 3; v < nv; v++, o += 3) {
        const x = mp[v * 3], y = mp[v * 3 + 1], z = mp[v * 3 + 2], nx = mn[v * 3], nz = mn[v * 3 + 2];
        pos[o] = x0 + (x * co + z * si) * e; pos[o + 1] = y0 + y * e; pos[o + 2] = z0 + (z * co - x * si) * e; nor[o] = nx * co + nz * si; nor[o + 1] = mn[v * 3 + 1]; nor[o + 2] = nz * co - nx * si;
      }
      ARETES.forEach((c, j) => { const [x, y, z] = coins[c], o = i * 72 + j * 3; lp[o] = x0 + (x * co + z * si) * e; lp[o + 1] = y0 + y * e; lp[o + 2] = z0 + (z * co - x * si) * e; });
    };
    for (let i = 0; i < N; i++) poser(i, 0, 0);
    const leMur = imprimee(mur, true); leMur.children[0].geometry = gl; leMur.children[0].frustumCulled = false;

    // ---- projecteurs sur pied : boîtes à lumière carrées
    const lampes = [], boiteLumiere = (x, y, z, cx, cy, cz) => {
      const dx = cx - x, dy = cy - y, dz = cz - z, ta = -Math.atan2(dy, Math.hypot(dx, dz)), la = Math.atan2(dx, dz), viser = g => g.rotateX(ta).rotateY(la);
      k.fixe(viser(k.cylindre(.2, .92, .62, 4).rotateY(Math.PI / 4).rotateX(Math.PI / 2)), 'sombre', [x, y, z]); k.fixe(viser(k.boite(.34, .34, .5).translate(0, -.17, -.2)), 'beton', [x, y, z]);
      lampes.push(viser(new T.BoxGeometry(1.22, 1.22, .05).translate(0, 0, .635)).translate(x, y, z).toNonIndexed());
      k.fixe(k.cylindre(.045, .045, y - .1, 10), 'sombre', [x, .1, z], undefined, sans); k.fixe(k.cylindre(.075, .075, y * .45, 12), 'beton', [x, .2, z]);
      for (let i = 0; i < 3; i++) { const a = i * 2.0944 + .5; k.fixe(tube(.035, [x, .75, z], [x + Math.sin(a) * .32, .38, z + Math.cos(a) * .32], [x + Math.sin(a) * .62, .03, z + Math.cos(a) * .62]), 'sombre', undefined, undefined, sans); }
    };
    boiteLumiere(-4.75, 4.2, -1.35, .4, 1.4, 2.4); boiteLumiere(5.12, 4.3, -2.75, -1.4, 1.9, 1.2);

    // ---- le téléphone sur trépied : il filme le mur, son écran nous montre la manche
    const TX = 4.4, TZ = 2.75, LACET = .5, pied = new T.Group(), tel = new T.Group(); pied.position.set(TX, 0, TZ); pied.rotation.y = LACET; tel.position.y = .98; tel.rotation.x = -.13; tel.scale.setScalar(.87); pied.add(tel); k.corps.add(pied);
    pied.updateMatrix(); tel.updateMatrix(); const MT = pied.matrix.clone().multiply(tel.matrix), auTel = (g, m, o) => { g.applyMatrix4(MT); if (g.bombe) g.vif.applyMatrix4(MT); k.fixe(g, m, undefined, undefined, o); };
    const LT = 1.56, HT = 2.72; auTel(coque(arrondi(0, HT / 2, LT, HT, .2), .17, .035), 'sombre'); auTel(relief(arrondi(0, HT / 2, LT - .14, HT - .14, .14), .012, .17), 'ecran', sans);
    auTel(k.boite(.5, .5, .1).translate(-.42, HT - .72, -.06), 'beton'); auTel(k.cylindre(.13, .13, .08, 20).rotateX(-Math.PI / 2).translate(-.42, HT - .47, -.1), 'sombre', sans);
    auTel(k.boite(.72, .12, .34).translate(0, -.07, .08), 'beton'); auTel(k.boite(.3, .5, .1).translate(0, .02, -.08), 'beton');
    k.fixe(k.cylindre(.1, .13, .3, 16), 'beton', [TX, .66, TZ]); k.fixe(k.cylindre(.045, .045, .6, 10), 'sombre', [TX, .2, TZ], undefined, sans);
    for (let i = 0; i < 3; i++) { const a = LACET + i * 2.0944 + Math.PI, s = Math.sin(a), c = Math.cos(a); k.fixe(tube(.05, [TX + s * .07, .82, TZ + c * .07], [TX + s * .4, .42, TZ + c * .4], [TX + s * .74, .04, TZ + c * .74]), 'sombre'); k.fixe(k.cylindre(.09, .09, .05, 14), 'accent', [TX + s * .74, 0, TZ + c * .74], undefined, sans); }
    // sur l'écran : valeur de la manche, mur en petit, temps, essais restants, chat
    const Z = .184, lm = 1.24, hm = lm * RAN / COL, ym = 1.44, mini = new T.BufferGeometry(), nl = lampes.reduce((s, g) => s + g.attributes.position.count, 0), mP = new Float32Array((N * 6 + nl) * 3), mN = mP.slice(), mU = new Float32Array((N * 6 + nl) * 2), p3 = new T.Vector3(), CARRE = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]];
    for (let i = 0; i < N; i++) CARRE.forEach(([a, b], v) => { p3.set(((i % COL + .03 + a * .94) / COL - .5) * lm, ym + (RAN - 1 - (i / COL | 0) + .03 + b * .94) / RAN * hm, Z + .004).applyMatrix4(MT).toArray(mP, (i * 6 + v) * 3); p3.set(0, 0, 1).transformDirection(MT).toArray(mN, (i * 6 + v) * 3); });
    { let o = N * 6; for (const g of lampes) { mP.set(g.attributes.position.array, o * 3); mN.set(g.attributes.normal.array, o * 3); for (let v = 0; v < g.attributes.position.count; v++) mU.set(APLAT.lampe, (o + v) * 2); o += g.attributes.position.count; } }
    for (const [a, t, n] of [['position', mP, 3], ['normal', mN, 3], ['uv', mU, 2]]) mini.setAttribute(a, new T.BufferAttribute(t, n)); imprimee(mini, false);
    const pixel = (i, o) => { CARRE.forEach(([a, b], v) => mU.set(uvVignette(o, (i % COL + a) / COL, (RAN - 1 - (i / COL | 0) + b) / RAN), (i * 6 + v) * 2)); mini.attributes.uv.needsUpdate = true; };
    const surTel = (g, m) => { const q = k.piece(g, m, sans); q.castShadow = false; tel.add(q); return q; };
    const gValeur = [...POINTS, 0].map(n => relief(nombre(n, 0, 0, .22), .02)), valeur = surTel(gValeur[0], 'accent'); valeur.position.set(-.3, 2.4, Z);
    const gVies = [0, 1, 2, 3].map(n => n ? relief(Array.from({ length: n }, (_, i) => rect(.26 + i * .15, 2.4, .1, .1)), .02, Z) : null), vies = surTel(gVies[3], 'blanc'); vies.material = clair;
    const temps = surTel(relief(rect(.5, 0, 1, .045), .015), 'accent'); temps.position.set(-lm / 2, 1.36, Z);
    auTel(relief(arrondi(0, .22, lm, .16, .07), .012, Z), 'sombre', sans);
    const croix = r => [[-1, 1], [1, 1]].map(([a, b]) => bande([[-lm / 2 + .07 - a * r, -b * r], [-lm / 2 + .07 + a * r, b * r]], .045));
    const gChat = [.5, .78, .62, .36, .62].map((l, i) => relief([...(i === 4 ? croix(.06) : [rect(-lm / 2 + .07, 0, .14, .14)]), rect(-lm / 2 + .2 + l / 2, .032, l, .055), rect(-lm / 2 + .2 + l * .3, -.045, l * .6, .04)], .014, Z)), chat = [0, 1, 2, 3].map(i => surTel(gChat[i], 'blanc'));      // la dernière : une réponse fausse

    // ---- Centi. Mêmes proportions que la mascotte des vidéos : tête-écran, buste, cœur lumineux, antenne, deux bras. Aucun visage.
    const CX = -3.75, CZ = 1.95, estrade = .2; k.fixe(k.cylindre(1.28, 1.28, estrade, 48), 'blanc', [CX, 0, CZ]); k.fixe(k.cylindre(1.36, 1.36, .06, 48), 'accent', [CX, 0, CZ], undefined, sans);
    const centi = new T.Group(), buste = new T.Group(); centi.position.set(CX, estrade, CZ); centi.rotation.y = .4; centi.add(buste); k.corps.add(centi); centi.updateMatrix();
    for (const s of [-1, 1]) { k.fixe(k.cylindre(.115, .115, .4, 18).translate(s * .3, .1, 0).applyMatrix4(centi.matrix), 'sombre'); k.fixe(k.boite(.46, .16, .64).translate(s * .3, 0, .06).applyMatrix4(centi.matrix), 'beton'); }
    const dansBuste = (g, m, o) => { const q = k.piece(g, m, o); buste.add(q); return q; };
    dansBuste(coque(arrondi(0, 2.24, 1.56, 1.18, .28), 1.06, .13, -.53), 'blanc');
    dansBuste(coque(arrondi(0, .98, 1.36, 1.2, .27), .96, .12, -.48), 'accent');
    dansBuste(fusion([k.cylindre(.18, .18, .22, 20).translate(0, 1.5, 0), coque(arrondi(0, 2.24, 1.34, .96, .19), .08, .03, .49), k.cylindre(.14, .1, .08, 18).translate(0, 2.81, 0)]), 'beton');
    dansBuste(fusion([relief(arrondi(0, 2.24, 1.22, .84, .14), .03, .56)]), 'ecran', sans);
    const formeCoeur = new T.Shape(); formeCoeur.moveTo(0, -.2); formeCoeur.bezierCurveTo(-.42, .06, -.2, .34, 0, .13); formeCoeur.bezierCurveTo(.2, .34, .42, .06, 0, -.2);
    const coeur = dansBuste(relief(formeCoeur, .05), 'blanc', sans); coeur.position.set(0, 1.02, .47); coeur.material = clair; coeur.castShadow = false;
    const antenne = new T.Group(); antenne.position.set(0, 2.86, 0); buste.add(antenne); antenne.add(k.piece(k.cylindre(.03, .03, .34, 10), 'sombre', sans));
    const boule = k.piece(new T.SphereGeometry(.13, 18, 12), 'accent', sans); boule.position.y = .42; antenne.add(boule);
    const gBras = fusion([k.cylindre(.07, .07, .74, 14).translate(0, -.74, 0), new T.SphereGeometry(.13, 14, 9).translate(0, -.8, 0), new T.SphereGeometry(.12, 12, 8)]);
    const bras = [-1, 1].map(s => { const b = dansBuste(gBras, 'sombre', sans); b.position.set(s * .76, 1.32, .04); return b; });
    const e = .13, SYMBOLES = {
      question: [bande([...arc(0, .13, .2, .19, 172, -62), [0, -.08], [0, -.13]], e), rect(0, -.29, e * 1.05, e * 1.05)],
      juste: [bande([[-.27, .02], [-.07, -.2], [.3, .22]], e)], faux: [bande([[-.21, -.21], [.21, .21]], e), bande([[-.21, .21], [.21, -.21]], e)],
      ...Object.fromEntries(POINTS.map(n => [n, nombre(n, 0, 0, n > 99 ? .36 : .44)])),
    }, gSymbole = {}; for (const s in SYMBOLES) gSymbole[s] = relief(SYMBOLES[s], .03);
    const symbole = dansBuste(gSymbole.question, 'accent', sans); symbole.position.set(0, 2.24, .59);

    // ---- détails du plateau : angle de prise de vue au sol, repères de scotch, câbles, clap
    const auSol = (x, z, u, w, l, m) => { const n = Math.hypot(u - x, w - z); k.fixe(k.boite(l, .02, n).rotateY(Math.atan2(u - x, w - z)), m, [(x + u) / 2, 0, (z + w) / 2], undefined, sans); };
    auSol(TX - .95, TZ - .55, -4.1, -2.8, .045, 'accent'); auSol(TX - .12, TZ - 1.05, 4.1, -2.8, .045, 'accent');
    for (const [x, z] of [[-1.7, -.6], [1.5, -.6]]) { auSol(x - .22, z, x + .22, z, .07, 'sombre'); auSol(x, z - .22, x, z + .22, .07, 'sombre'); }
    k.fixe(k.boite(.9, .26, .5), 'sombre', [1.1, 0, -2.45]); for (const x of [-.28, 0, .28]) k.fixe(k.boite(.16, .1, .03), 'beton', [1.1 + x, .08, -2.19], undefined, sans);
    k.fixe(tube(.04, [TX - .1, .6, TZ - .15], [3.3, .05, 1.5], [2.5, .04, 1.15], [2.1, .04, .1], [2.35, .04, -1], [1.4, .1, -2.2]), 'sombre', undefined, undefined, sans);
    k.fixe(tube(.04, [-4.7, .3, -1.35], [-4.2, .04, -1.1], [-3, .04, -1.5], [-1.6, .04, -2.1], [-.3, .04, -1.7], [.85, .1, -2.2]), 'sombre', undefined, undefined, sans);
    k.fixe(tube(.04, [5.08, .3, -2.7], [4.7, .04, -2.1], [3.6, .04, -1.95], [2.4, .04, -2.15], [1.5, .1, -2.3]), 'sombre', undefined, undefined, sans);
    const CLAP = [-.55, 0, 3.4], ROT = .3, clap = g => g.rotateY(ROT); k.fixe(clap(k.boite(1.3, .1, .86).translate(0, 0, .16)), 'sombre', CLAP); k.fixe(clap(k.boite(1.3, .12, .2).translate(0, 0, -.4)), 'blanc', CLAP);
    for (const [x, z, l] of [[-.32, .02, .44], [.3, .02, .5], [-.32, .24, .44], [.3, .24, .5], [0, .46, 1.06]]) k.fixe(clap(k.boite(l, .015, .1).translate(x, .1, z)), 'beton', CLAP, undefined, sans);
    const rayures = [0, 1, 2, 3, 4].map(i => poly([[.06 + i * .26, -.09], [.19 + i * .26, -.09], [.25 + i * .26, .09], [.12 + i * .26, .09]]));
    k.fixe(clap(k.galette(rayures, .015).translate(-.65, .12, -.4)), 'sombre', CLAP, undefined, sans);
    const levier = new T.Group(); levier.position.set(CLAP[0], .01, CLAP[2]); levier.rotation.y = ROT; k.corps.add(levier);
    const barre = k.piece(k.boite(1.3, .11, .18).translate(.65, 0, 0), 'blanc'); barre.position.set(-.65, 0, -.61); barre.add(k.piece(k.galette(rayures, .015).translate(0, .11, 0), 'sombre', sans)); levier.add(barre);

    // ---- zones à toucher, jamais dessinées
    const invisible = new T.MeshBasicMaterial({ visible: false }), zone = (nom, l, h, p, x, y, z) => { const m = new T.Mesh(new T.BoxGeometry(l, h, p), invisible); m.position.set(x, y + h / 2, z); m.userData.touche = nom; k.corps.add(m); };
    zone('mur', LM, HM, .02, 0, Y0, ZM + PROF / 2 + .02); zone('centi', 2.2, 3.8, 1.8, CX, 0, CZ); zone('tel', 1.8, 3.8, 1.3, TX, 0, TZ); zone('clap', 1.7, .4, 1.5, CLAP[0], 0, CLAP[2]);

    // ---- la manche. Une seule simulation sert à la démonstration et au visiteur.
    const ouvert = new Uint8Array(N), a = new Float32Array(N), delai = new Float32Array(N), saut = new Float32Array(N).fill(9), pose = new Float32Array(N).fill(-1), vuPixel = new Int8Array(N).fill(-1);
    let tSim = -1, phase, etat, objet, suivant, manche, ordre, nb, reste, erreurs, total = 0, appui = null, gagne, rangDit = 0, motA = 0, tenu = false;
    let reaction, finReaction, horloge, tete, ageLigne, prochaineLigne, claque = 9, humeur = 0; const membres = [.25, .25];
    const rang = () => Math.min(3, Math.floor(nb / N * 4));
    const retourner = (i, attendre = 0) => { if (ouvert[i]) return; ouvert[i] = 1; delai[i] = attendre; nb++; };
    const reagir = (s, d = 1.1) => { reaction = s; finReaction = horloge + d; humeur = 0; };
    const ecrireLigne = (m, v) => { tete = (tete + 1) % 4; ageLigne = 0; chat[tete].geometry = gChat[v]; chat[tete].material = m; };
    const parler = m => { motA = horloge; k.dire(m); };
    const ouvrirTout = () => { for (let i = 0; i < N; i++) { const d = Math.hypot(i % COL - 5.5, (i / COL | 0) - 3) * .085; if (ouvert[i]) saut[i] = -d; else retourner(i, d); } };
    const commencer = o => { objet = o; imprimer(o); ouvert.fill(0); a.fill(0); nb = reste = 0; gagne = false; etat = 'jeu'; ordre = ordreDe(o, manche); rangDit = 0; for (let i = 0; i < AVANCE; i++) retourner(ordre[i], i * .06); };
    const fermer = o => { suivant = o; manche++; etat = 'ferme'; reste = 0; reaction = null; claque = 0; for (let i = 0; i < N; i++) { ouvert[i] = 0; delai[i] = a[i] ? hasard(i + manche) * .45 : 0; } nb = 0; };
    const terminer = ok => { etat = 'fini'; gagne = ok ? POINTS[rang()] : 0; reagir(ok ? 'juste' : 'faux', ok ? 1.3 : 1e9); ouvrirTout(); };

    const debuter = () => {                                     // à t = 4, la moitié de la moto est découverte
      horloge = 0; manche = 1; phase = DEBUT; reaction = null; finReaction = 0; tete = 3; ageLigne = 9; prochaineLigne = 3; erreurs = 0; claque = 9; saut.fill(9); chat.forEach((m, i) => { m.geometry = gChat[i]; m.material = clair; }); motA = 0;
      commencer(1); for (let i = 0; nb < 25; i++) retourner(ordre[i]); delai.fill(0); for (let i = 0; i < N; i++) a[i] = ouvert[i];
    };
    const demonstration = (p, q) => {                           // p → q : instants de la boucle
      const passe = x => p < x && q >= x;
      if (passe(3.4) || passe(6.6)) { ecrireLigne(clair, 4); reagir('faux', .9); }
      if (passe(2.2) || passe(5) || passe(8)) ecrireLigne(clair, Math.round(q) & 3);
      if (passe(GAGNE) && etat === 'jeu') { ecrireLigne(accent, 1); terminer(true); }
    };
    const avancer = dt => {
      horloge += dt; ageLigne += dt; claque += dt; humeur += dt; reste += dt; if (k.enMain !== tenu) { tenu = k.enMain; motA = horloge; }
      if (!k.enMain) {
        const p = phase; phase += dt; demonstration(p, phase);
        if (phase >= BOUCLE) { phase -= BOUCLE; fermer((objet + 2) % 5); }
      } else if (horloge > prochaineLigne && etat === 'jeu') { ecrireLigne(clair, Math.floor(hasard(horloge) * 4)); prochaineLigne = horloge + 2.6 + 2 * hasard(horloge + 1); }
      if (etat === 'ferme' && reste >= FERME) { commencer(suivant); if (k.enMain) boutons(); }
      if (etat === 'jeu') { const d = k.enMain ? DUREE / N : .165; while (reste > d && nb < N) { reste -= d; retourner(ordre.find(i => !ouvert[i])); } if (nb === N) reste = 0; }
      // la valeur vient de baisser : on le dit, sans couper un message trop frais
      if (k.enMain && etat === 'jeu' && rang() > rangDit && horloge - motA > 4.5) { rangDit = rang(); const v = POINTS[rangDit]; parler({ fr: `La bonne réponse vaut maintenant ${v} points.`, en: `The right answer is now worth ${v} points.` }); }
      if (reaction && horloge > finReaction) { reaction = etat === 'fini' && gagne ? String(gagne) : null; finReaction = 1e9; }
      for (let i = 0; i < N; i++) {
        if (saut[i] < 1) saut[i] += dt; if (a[i] === ouvert[i]) continue;
        if (k.enMain && calme.matches) { a[i] = ouvert[i]; continue; } if (delai[i] > 0) { delai[i] -= dt; continue; }
        a[i] = borne(a[i] + (ouvert[i] ? dt : -dt) / .55);
      }
    };

    const POSES = { repos: [.28, .28], explique: [.28, 1.95], juste: [2.55, 2.55], faux: [1.05, 1.05] };
    const montrer = (t, dt) => {
      const fige = k.enMain && calme.matches; let change = false;
      for (let i = 0; i < N; i++) {
        const s = fige ? 0 : Math.sin(Math.PI * borne(saut[i] / .5)), c = a[i] + s * 7; if (c !== pose[i]) { pose[i] = c; poser(i, a[i], s); change = true; }
        const o = a[i] > .5 ? objet : 5; if (vuPixel[i] !== o) { vuPixel[i] = o; pixel(i, o); }
      }
      if (change) { mur.attributes.position.needsUpdate = mur.attributes.normal.needsUpdate = gl.attributes.position.needsUpdate = true; }
      const r = etat === 'fini' && gagne ? POINTS.indexOf(gagne) : etat === 'ferme' ? 0 : rang(), perdu = etat === 'fini' && !gagne;
      cases.forEach((c, i) => { const la = i === r && !perdu; c.material = la ? accent : i < r || perdu ? beton : ecran; c.position.z = zC + (la ? .02 : i < r || perdu ? -.02 : .02); });
      valeur.geometry = gValeur[perdu ? 4 : r]; valeur.material = perdu ? clair : accent; temps.scale.x = Math.max(.001, 1 - nb / N); temps.visible = etat !== 'fini';
      const v = ESSAIS - erreurs; vies.visible = v > 0; if (v > 0) vies.geometry = gVies[v];
      const monte = fige ? 1 : doux(ageLigne / .3); for (let j = 0; j < 4; j++) { const m = chat[(tete - j + 4) % 4]; m.position.y = .44 + .24 * (j - 1 + monte); m.visible = j > 0 && (j < 3 || monte < .6) || j === 0 && monte > .25; if (j === 3) m.position.y = .44 + .24 * Math.min(3, 2 + monte); }

      // Centi : l'écran, l'antenne et les bras réagissent
      const s = reaction || 'question', nomPose = s === 'faux' ? 'faux' : s === 'question' ? etat === 'jeu' ? 'explique' : 'repos' : 'juste', P = POSES[nomPose], vite = fige ? 1 : 1 - Math.exp(-9 * dt);
      symbole.geometry = gSymbole[s]; symbole.material = boule.material = s === 'faux' ? clair : accent;
      const onde = fige ? 0 : Math.sin(t * (nomPose === 'juste' ? 6 : 1.9)) * (nomPose === 'juste' ? .2 : .06); membres.forEach((x, i) => { membres[i] += (P[i] - x) * vite; bras[i].rotation.z = (i ? 1 : -1) * (membres[i] + onde * (i ? 1 : -1) * (nomPose === 'juste' ? 1 : i)); });
      const vif = fige || !reaction ? 0 : Math.exp(-humeur * 2.4); buste.position.y = fige ? 0 : Math.sin(t * 1.7) * .02 + (s === 'juste' ? Math.abs(Math.sin(humeur * 7)) * .24 * vif : 0); buste.rotation.y = s === 'faux' ? Math.sin(humeur * 17) * .16 * vif : 0;
      antenne.rotation.z = fige ? 0 : Math.sin(t * 2.3) * .05 + Math.sin(humeur * 15) * .4 * vif; coeur.scale.setScalar(fige ? 1 : 1 + .16 * Math.sin(t * 3)); boule.scale.setScalar(fige ? 1 : 1 + .06 * Math.sin(t * 3 + 1) + .3 * vif);
      const cl = fige ? 1 : claque < .18 ? 1 - claque / .18 : doux((claque - .5) / .5); barre.rotation.y = .42 * cl;
    };

    // ---- le visiteur
    const boutons = (f = () => true) => OBJETS.forEach((o, i) => k.regler(o.id, { actif: f(i) }));
    const DEPART = { fr: 'Un nouvel objet se cache. Touchez un cube pour le retourner, ou Centi pour un indice.', en: 'A new object is hiding. Touch a cube to flip it, or Centi for a hint.' };
    // Les réponses attendent les premiers cubes : pendant que le mur se referme, l'objet encore visible n'est plus le bon.
    const nouvelle = m => {
      erreurs = 0; boutons(() => false); prochaineLigne = horloge + 3; parler(m?.fr ? m : DEPART);
      if (etat !== 'ferme') fermer((objet + 1 + Math.floor(performance.now() / 7) % 4) % 5);
    };
    const repondre = i => {
      const o = OBJETS[i], q = OBJETS[objet];
      if (etat === 'ferme') return nouvelle();
      if (etat === 'fini') return nouvelle(i === objet                                     // la démonstration venait de trouver : la réponse est reconnue, puis la main passe
        ? { fr: `Oui, c’est ${q.un}. À vous de jouer : un nouvel objet arrive.`, en: `Yes, it’s ${q.a}. Your turn: a new object is coming.` }
        : { fr: `C’était ${q.un}. À vous de jouer : un nouvel objet arrive.`, en: `It was ${q.a}. Your turn: a new object is coming.` });
      if (i === objet) {
        const n = POINTS[rang()]; total += n; ecrireLigne(accent, 1); terminer(true); boutons(() => false);
        return parler({ fr: `Bien vu, c’est ${o.un} : ${n} points.` + (total > n ? ` Total : ${total}.` : ''), en: `Well spotted, it’s ${o.a}: ${n} points.` + (total > n ? ` Total: ${total}.` : '') });
      }
      erreurs++; k.regler(o.id, { actif: false }); ecrireLigne(clair, 4); const v = ESSAIS - erreurs;
      if (!v) { terminer(false); boutons(() => false); return parler({ fr: `Trois erreurs : c’était ${q.un}. Une nouvelle manche ?`, en: `Three misses: it was ${q.a}. Another round?` }); }
      reagir('faux'); parler({ fr: `Non, ce n’est pas ${o.un}. Encore ${v} essai${v > 1 ? 's' : ''}.`, en: `No, it’s not ${o.a}. ${v} ${v > 1 ? 'tries' : 'try'} left.` });
    };
    const cube = p => {
      const i = Math.min(RAN - 1, Math.max(0, Math.floor((HAUT - p.y) / PAS))) * COL + Math.min(COL - 1, Math.max(0, Math.floor(p.x / PAS + COL / 2)));
      if (etat === 'fini') return nouvelle(); if (etat === 'ferme') return;
      if (ouvert[i]) { saut[i] = 0; return; }
      retourner(i); const v = POINTS[rangDit = rang()];
      parler(nb < N ? { fr: `Un cube de plus. La bonne réponse vaut ${v} points.`, en: `One more cube. The right answer is worth ${v} points.` } : { fr: 'Tout le mur est retourné : la bonne réponse vaut 25 points.', en: 'The whole wall is flipped: the right answer is worth 25 points.' });
    };

    return {
      maj(t, dt) {
        if (!k.enMain && Math.abs(t - tSim - dt) > .002) { debuter(); for (let s = t - dt; s > 1e-6; s -= .05) avancer(Math.min(s, .05)); membres[0] = POSES.explique[0]; membres[1] = POSES.explique[1]; }
        avancer(dt); tSim = t; montrer(t, dt);
      },
      agir(id) { if (id === 'nouvelle') nouvelle(); else repondre(OBJETS.findIndex(o => o.id === id)); },
      // On agit au relâchement, si le doigt n'a pas glissé : faire défiler la page ne retourne aucun cube.
      toucher(piece, point, phase, id = 0) {
        if (phase === 'bas') { appui = { nom: piece.userData.touche, p: point.clone(), id }; return true; }
        if (appui?.id !== id) return;
        if (phase === 'glisse') { if (!point || point.distanceTo(appui.p) > .6) appui = null; return; }
        if (phase === 'haut') {
          k.enMain = true;
          if (appui.nom === 'mur') cube(appui.p);
          else if (appui.nom === 'centi' && etat === 'jeu') { humeur = 0; antenne.rotation.z = .3; parler(OBJETS[objet].indice); }
          else nouvelle();
        }
        appui = null;
      },
      repos() { erreurs = total = 0; appui = null; boutons(); k.dire(null); phase = 0; fermer((objet + 2) % 5); },
    };
  },
};
