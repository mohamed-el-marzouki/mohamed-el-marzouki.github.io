// VinBOT : des annonces défilent sur un convoyeur, un portique les compare à la photo de référence.
// Bleu = retenu (bac et alerte), blanc = écarté, noir = doublon déjà vu.
// Une seule simulation (avancer) sert à la démonstration automatique et à la prise en main.
const INCL = .56;                                   // inclinaison commune du panneau, de l'afficheur et du téléphone
const V = .75, PAS = 1.85, X0 = -4.83, X1 = 4.83;   // vitesse du tapis, écart entre articles, entrée, sortie
const XTRI = 2.9, ZT = 2.9, YT = .8, ZBAC = .5;     // point de tri, axe et hauteur du tapis, axe du bac
const VOL = 1.1, SEUIL = 80;                        // secondes entre le portique et le téléphone ; seuil de départ, en %

// Ressemblance illustrative : cosinus entre de petits descripteurs, comme CLIP compare des vecteurs (bien plus longs).
// [tissu, haut, bas, manches longues, ouverture, col, épaisseur, rayures, poches]
const MODELES = {
  tshirt: { d: [.6, 1, 0, 0, 0, 0, 0, 0, 0], fr: 'T-shirt', en: 'T-shirt' },
  tshirtR: { d: [.6, 1, 0, 0, 0, 0, 0, .6, 0], fr: 'T-shirt rayé', en: 'Striped T-shirt' },
  chemise: { d: [.6, 1, 0, .6, .5, .5, 0, 0, 0], fr: 'Chemise', en: 'Shirt' },
  chemiseR: { d: [.6, 1, 0, .6, .5, .5, 0, .7, 0], fr: 'Chemise rayée', en: 'Striped shirt' },
  pantalon: { d: [.6, 0, 1.2, 0, 0, 0, 0, 0, 0], fr: 'Pantalon', en: 'Trousers' },
  pantalonP: { d: [.6, 0, 1.2, 0, 0, 0, 0, 0, .7], fr: 'Pantalon à poches', en: 'Cargo trousers' },
  veste: { d: [.6, 1, 0, .6, .7, 0, .9, 0, 0], fr: 'Veste', en: 'Jacket' },
  vesteP: { d: [.6, 1, 0, .6, .7, 0, .9, 0, .8], fr: 'Veste à poches', en: 'Jacket with pockets' },
};
const NOMS = Object.keys(MODELES), DEFILE = ['pantalon', 'chemiseR', 'veste', 'tshirt', 'pantalonP', 'chemise', 'vesteP', 'tshirtR'];
const ressemblance = (a, b) => {
  let ab = 0, aa = 0, bb = 0; MODELES[a].d.forEach((x, i) => { const y = MODELES[b].d[i]; ab += x * y; aa += x * x; bb += y * y; });
  return Math.round(98 * ab / Math.sqrt(aa * bb));
};
const texteSeuil = v => ({ fr: `Seuil : ${v} %`, en: `Threshold: ${v}%` });

export default {
  id: 'vinbot', accent: '#2f7bff',
  etiquettes: [
    { p: [-4, 3.95, -4.15], fr: 'Photo de référence', en: 'Reference photo' },
    { p: [-1.12, 3.9, ZT + .27], plan: [0, 0, ZT - 1.75], cote: -1, fr: 'Comparaison CLIP', en: 'CLIP matching' },
    { p: [4.2, 4.4, -4.15], fr: 'Alerte Telegram', en: 'Telegram alert' },
  ],
  essai: {
    titre: { fr: 'Choisir l’article recherché (scores fictifs)', en: 'Pick the item to find (demo scores)' },
    cadre: { c: [0, 1.2, -.2], az: 14, el: 29, f: 26, l: 13.4, h: 9 },
    commandes: [
      { id: 'ref', type: 'choix', discret: true, fr: 'Article', en: 'Item', valeur: 'tshirt', options: [
        { v: 'tshirt', fr: 'T-shirt', en: 'T-shirt' }, { v: 'chemise', fr: 'Chemise', en: 'Shirt' }, { v: 'pantalon', fr: 'Pantalon', en: 'Trousers' }, { v: 'veste', fr: 'Veste', en: 'Jacket' }] },
      { id: 'republier', type: 'bouton', fr: 'Republier', en: 'Relist' },
      { id: 'seuil', type: 'curseur', ...texteSeuil(SEUIL), min: 50, max: 95, pas: 5, valeur: SEUIL },
    ],
  },
  construire(k) {
    const T = k.T, pas = (x, a, b) => T.MathUtils.smoothstep(x, a, b), mod = (a, n) => ((a % n) + n) % n, borne = T.MathUtils.clamp;
    const { blanc, beton, accent, sombre } = k.mat, calme = matchMedia('(prefers-reduced-motion: reduce)');
    const poly = pts => { const f = new T.Shape(); pts.forEach((p, i) => i ? f.lineTo(...p) : f.moveTo(...p)); return f; };
    const rect = (x, y, l, h) => poly([[x - l / 2, y - h / 2], [x + l / 2, y - h / 2], [x + l / 2, y + h / 2], [x - l / 2, y + h / 2]]);
    const trait = (x, y, u, v, e = .022) => { const n = Math.hypot(u - x, v - y), a = (y - v) / n * e / 2, b = (u - x) / n * e / 2; return poly([[x - a, y - b], [u - a, v - b], [u + a, v + b], [x + a, y + b]]); };
    const rond = (x, y, r) => { const f = new T.Shape(); f.absarc(x, y, r, 0, 7, false); return f; };
    const arrondi = (y, l, h, r) => {
      const f = new T.Shape(), a = l / 2, b = y - h / 2, c = y + h / 2;
      f.moveTo(-a + r, b); f.lineTo(a - r, b); f.quadraticCurveTo(a, b, a, b + r); f.lineTo(a, c - r); f.quadraticCurveTo(a, c, a - r, c);
      f.lineTo(-a + r, c); f.quadraticCurveTo(-a, c, -a, c - r); f.lineTo(-a, b + r); f.quadraticCurveTo(-a, b, -a + r, b); return f;
    };
    const relief = (f, h) => new T.ExtrudeGeometry(f, { depth: h, bevelEnabled: false, curveSegments: 8 });

    // ---- vêtements à plat. Contour symétrique : moitié droite, de haut en bas ; [x, y, cx, cy] = arrivée en courbe ; col = profondeur de l'encolure.
    const habit = (pts, col = 0) => {
      const f = new T.Shape(), [x, y] = pts[0], va = (p, q, s) => q[2] == null ? f.lineTo(s * p[0], p[1]) : f.quadraticCurveTo(s * q[2], q[3], s * p[0], p[1]);
      f.moveTo(x, y); for (const p of pts.slice(1)) va(p, p, 1);
      const n = pts.length - 1; if (pts[n][0]) f.lineTo(-pts[n][0], pts[n][1]);
      for (let i = n; i > 0; i--) va(pts[i - 1], pts[i], -1);
      if (col) f.quadraticCurveTo(0, y - col * 2, x, y);
      return f;
    };
    const deux = (...L) => L.flatMap(([x, y, u, v, e]) => [trait(x, y, u, v, e), trait(-x, y, -u, v, e)]);
    const cadre = (x, y, l, h) => [trait(x - l / 2, y + h / 2, x + l / 2, y + h / 2, .05), trait(x - l / 2, y - h / 2, x + l / 2, y - h / 2), trait(x - l / 2, y - h / 2, x - l / 2, y + h / 2), trait(x + l / 2, y - h / 2, x + l / 2, y + h / 2)];
    const encolure = (() => { const f = new T.Shape(); f.moveTo(-.2, .7); f.quadraticCurveTo(0, .5, .2, .7); f.lineTo(.265, .675); f.quadraticCurveTo(0, .37, -.265, .675); return f; })();
    const suite = (n, a, e, f) => Array.from({ length: n }, (_, i) => f(a + i * e));
    const dTshirt = [encolure, ...deux([.67, .27, .5, .13], [.38, .56, .41, .2, .016]), trait(-.38, -.63, .38, -.63)];
    const dChemise = [poly([[0, .46], [.17, .7], [.29, .62], [.13, .36]]), poly([[0, .46], [-.17, .7], [-.29, .62], [-.13, .36]]), trait(-.045, .42, -.045, -.68, .016), trait(.045, .42, .045, -.68, .016),
      ...suite(5, .3, -.22, y => rond(0, y, .026)), ...deux([.71, -.3, .55, -.34], [.4, .5, .425, .14, .016]), ...cadre(.24, .14, .18, .2)];
    const dPantalon = [trait(-.33, .62, .33, .62), ...suite(5, -.26, .13, x => rect(x, .665, .03, .11)), trait(0, .6, 0, .3, .016), trait(.06, .6, .06, .36, .016), ...deux([.2, .6, .34, .42], [.25, .3, .28, -.7, .014], [.15, -.65, .41, -.65])];
    const dVeste = [...deux([.05, .33, .2, .66, .07], [.055, .3, .055, -.66], [.69, -.1, .54, -.17], [.38, .56, .41, .12, .016], [.06, -.6, .4, -.6]), ...suite(4, .2, -.24, y => rond(.1, y, .03))];
    const S = {
      tshirt: [habit([[.2, .7], [.4, .63, .31, .68], [.72, .3, .6, .54], [.53, .09], [.415, .2], [.4, -.7, .39, -.2]], .1), dTshirt],
      chemise: [habit([[.17, .72], [.38, .64, .3, .7], [.6, .28, .52, .56], [.72, -.42], [.55, -.47], [.44, .14], [.42, -.58], [0, -.72, .3, -.72]]), dChemise],
      pantalon: [habit([[.34, .72], [.4, .2, .4, .5], [.43, -.72], [.13, -.72], [0, .24]]), dPantalon],
      veste: [habit([[.15, .72], [.4, .65, .32, .71], [.62, .2, .58, .5], [.72, -.2], [.54, -.28], [.43, .06], [.43, -.68], [.025, -.68], [.025, .34]]), dVeste],
    };
    S.tshirtR = [S.tshirt[0], [...dTshirt, ...suite(5, .16, -.17, y => rect(0, y, .76, .075))]];
    S.chemiseR = [S.chemise[0], [...dChemise, ...deux(...[.13, .2, .27, .34].map(x => [x, x < .16 ? .3 : .42, x, -.56, .03]))]];
    S.pantalonP = [S.pantalon[0], [...dPantalon, ...[-1, 1].flatMap(s => [...cadre(s * .31, -.16, .2, .26), rect(s * .31, -.07, .2, .08)])]];
    S.vesteP = [S.veste[0], [...dVeste, ...[-1, 1].flatMap(s => [...cadre(s * .26, .1, .2, .18), ...cadre(s * .25, -.36, .25, .26), rect(s * .25, -.27, .25, .08)])]];
    const F = {}; for (const m of NOMS) { const corps = k.galette(S[m][0], .1, 5); F[m] = { corps, bord: new T.EdgesGeometry(corps.vif, 25), detail: k.galette(S[m][1], .022, 5).translate(0, .099, 0) }; }
    const vetement = (parent = k.corps) => { const m = k.piece(F.tshirt.corps, 'blanc'); m.add(k.piece(F.tshirt.detail, 'beton', { traits: false })); parent.add(m); return m; };
    const habiller = (m, nom) => { const f = F[nom]; m.geometry = f.corps; m.children[0].geometry = f.bord; m.children[1].geometry = f.detail; };
    const teindre = (m, a, b) => { m.material = a; m.children[1].material = b; };

    // Nombre en segments, en relief ; -1 = deux tirets. Une géométrie par valeur, gardée en mémoire.
    const SEG = [119, 36, 93, 109, 46, 107, 123, 37, 127, 111], POSE = [[0, 1, 1, 0], [-.5, .5, 0, 1], [.5, .5, 0, 1], [0, 0, 1, 0], [-.5, -.5, 0, 1], [.5, -.5, 0, 1], [0, -1, 1, 0]];
    const chiffres = (n, x, y, h) => {
      const l = h * .5, e = h * .13, f = [], c = n < 0 ? [8, 8] : [SEG[Math.floor(n / 10)], SEG[n % 10]];
      c.forEach((s, i) => POSE.forEach(([a, b, plat], j) => { if (s >> j & 1) f.push(rect(x + i * h * .74 + a * l, y + b * (h - e) / 2, plat ? l + (a ? 0 : e) : e, plat ? e : h / 2 - e * .9)); }));
      if (n >= 0) { const p = x + h * 1.62; f.push(trait(p - h * .2, y - h * .42, p + h * .2, y + h * .42, e * .7), rect(p - h * .2, y + h * .3, h * .2, h * .2), rect(p + h * .2, y - h * .3, h * .2, h * .2)); }
      return f;
    };
    const garder = f => { const c = new Map(); return n => { if (!c.has(n)) c.set(n, f(n)); return c.get(n); }; };

    // ---- convoyeur
    k.fixe(k.boite(10.9, .16, 1.9), 'beton', [0, YT - .18, ZT]);
    for (const s of [-1, 1]) {
      k.fixe(k.boite(10.9, .24, .1), 'blanc', [0, YT - .25, ZT + s]);
      k.fixe(k.boite(8.1, .035, .03), 'sombre', [0, YT - .15, ZT + s * 1.055], [0, 0, 0], { traits: false });
      for (const x of [-4.9, -1.7, 1.7, 4.9]) { k.fixe(k.boite(.16, YT - .25, .16), 'blanc', [x, 0, ZT + s * .95]); k.fixe(k.boite(.3, .05, .3), 'sombre', [x, 0, ZT + s * .95], [0, 0, 0], { traits: false }); }
    }
    const PN = .6, lattes = []; for (let x = -4.8; x <= 4.8; x += PN) lattes.push(rect(x, 0, .05, 1.8));
    const tapis = k.mobile(k.galette(lattes, .015), 'blanc', [0, YT - .02, ZT], [0, 0, 0], { traits: false });
    // capots d'entrée et de sortie : les vêtements apparaissent et disparaissent dessous
    const capot = new T.ExtrudeGeometry(poly([[-1.1, 0], [-1.1, .8], [1.1, .8], [1.1, 0], [1, 0], [1, .7], [-1, .7], [-1, 0]]), { depth: 1.45, bevelEnabled: false }).rotateY(Math.PI / 2);
    for (const x of [-5.55, 4.1]) { k.fixe(capot, 'blanc', [x, YT - .25, ZT]); for (const i of [0, 1, 2, 3]) k.fixe(k.boite(.07, .02, 1.3), 'sombre', [x + .4 + i * .2, YT + .55, ZT], [0, 0, 0], { traits: false }); }
    for (const x of [-5.4, 5.4]) k.fixe(k.boite(.08, .44, 1.98), 'sombre', [x, YT, ZT], [0, 0, 0], { traits: false });

    // ---- portique scanner et son afficheur : score, jauge, repère du seuil
    for (const s of [-1, 1]) { k.fixe(k.boite(.42, 2.5, .24), 'blanc', [0, 0, ZT + s * 1.22]); k.fixe(k.boite(.62, .08, .4), 'beton', [0, 0, ZT + s * 1.22]); }
    k.fixe(k.boite(.42, .4, 2.68), 'blanc', [0, 2.5, ZT]);
    k.fixe(k.boite(.26, .16, 1.9), 'sombre', [0, 2.34, ZT]);
    for (const z of [-.55, 0, .55]) k.fixe(k.cylindre(.09, .07, .1, 14), 'beton', [0, 2.25, ZT + z], [0, 0, 0], { traits: false });
    k.fixe(relief(poly([[-.08, 1.42], [.08, 1.42], [.62, 0], [-.62, 0]]), 1.8).translate(0, 0, -.9), 'voile', [0, YT + .02, ZT], [0, 0, 0], { traits: false });
    const incl = g => g.rotateX(-INCL), A = [0, 2.88, ZT + .9], LJ = 1.9;
    k.fixe(incl(relief(arrondi(.6, 2.3, 1.24, .1), .12)), 'blanc', A);
    k.fixe(incl(relief(arrondi(.6, 2.14, 1.08, .06), .02).translate(0, 0, .12)), 'ecran', A, [0, 0, 0], { traits: false });
    k.fixe(incl(relief(rect(0, .27, LJ, .12), .015).translate(0, 0, .14)), 'beton', A, [0, 0, 0], { traits: false });
    const afficheur = new T.Group(); afficheur.position.set(...A); afficheur.rotation.x = -INCL; k.corps.add(afficheur);
    const nombre = garder(n => relief(chiffres(n, n < 0 ? -.2 : -.5, .76, .54), .03).translate(0, 0, .14)), sans = { traits: false };
    const score = k.piece(nombre(-1), 'blanc', sans), jauge = k.piece(relief(rect(.5, 0, 1, .12), .03), 'blanc', sans), repere = k.piece(relief(rect(0, 0, .045, .26), .05), 'accent', sans);
    jauge.position.set(-LJ / 2, .27, .14); repere.position.set(0, .27, .14); afficheur.add(score, jauge, repere);

    // ---- photo de référence sur chevalet ; un clic sur le vêtement passe au suivant
    const P = [-4, 1.1, -2.4];
    k.fixe(incl(relief(rect(0, 1.65, 3.1, 3.3), .1)), 'blanc', P);
    k.fixe(incl(relief(rect(0, 1.8, 2.7, 2.6), .03).translate(0, 0, .1)), 'beton', P);
    k.fixe(incl(relief([rect(-.75, .25, 1.2, .07), rect(-1, .12, .7, .05)], .02).translate(0, 0, .1)), 'sombre', P, [0, 0, 0], { traits: false });
    k.fixe(incl(relief(rect(0, 3.28, .5, .2), .2).translate(0, 0, -.04)), 'sombre', P);
    k.fixe(k.boite(3.2, .12, .36), 'blanc', [-4, .99, -2.32]);
    for (const s of [-1, 1]) k.fixe(k.boite(.12, 1, .12), 'blanc', [-4 + s * 1.3, 0, -2.36]);
    k.fixe(k.boite(.12, 3.3, .12).rotateX(.18), 'blanc', [-4, 0, -4.5]);
    const photo = vetement(); photo.userData.touche = 'photo'; teindre(photo, accent, blanc);
    photo.rotation.x = Math.PI / 2 - INCL; photo.position.set(P[0], P[1] + 1.8 * Math.cos(INCL) + .13 * Math.sin(INCL), P[2] - 1.8 * Math.sin(INCL) + .13 * Math.cos(INCL));

    // ---- les workers : trois baies
    const facade = relief(suite(7, .4, .33, y => rect(0, y, .84, .13)), .03), leds = [];
    for (const i of [-1, 0, 1]) {
      k.fixe(k.boite(1.1, 2.8, 1.1), 'blanc', [i * 1.35, 0, -4.7]);
      k.fixe(facade, 'sombre', [i * 1.35, 0, -4.15], [0, 0, 0], { traits: false });
      k.fixe(k.boite(.7, .04, .7), 'beton', [i * 1.35, 2.8, -4.7]);
      leds.push(k.mobile(relief(rect(0, 0, .3, .13), .05), 'accent', [i * 1.35, .4, -4.15], [0, 0, 0], { traits: false }));
    }

    // ---- bac des correspondances : trois articles visibles, le quatrième s'enfonce dans le fond ; une nouvelle recherche le vide
    k.fixe(k.boite(1.9, .1, 1.9), 'beton', [XTRI, 0, ZBAC]);
    for (const s of [-1, 1]) {
      k.fixe(k.boite(.1, .75, 2), 'blanc', [XTRI + s * .95, 0, ZBAC]);
      k.fixe(k.boite(1.8, .75, .1), 'blanc', [XTRI, 0, ZBAC + s * .95]);
    }
    const pile = [0, 1, 2, 3].map(() => { const m = vetement(); m.position.set(XTRI, .1, ZBAC); teindre(m, accent, blanc); return { m, serie: 0 }; });
    // poussoir
    k.fixe(k.boite(.8, .5, .4), 'blanc', [XTRI, YT - .25, 4.2]);
    k.fixe(k.boite(.3, YT - .25, .3), 'blanc', [XTRI, 0, 4.2]);
    k.fixe(k.boite(.6, .05, .5), 'sombre', [XTRI, 0, 4.2], [0, 0, 0], { traits: false });
    const poussoir = k.mobile(k.boite(.7, .22, .1), 'sombre');
    const tige = k.piece(k.boite(.1, .08, 1).translate(0, .06, .5), 'sombre', sans); poussoir.add(tige);

    // ---- téléphone (dessiné à l'échelle 1 dans son plan, puis agrandi de E)
    const Q = [4.2, .3, -1.7], E = 1.16, pose = (f, h, z) => incl(relief(f, h).translate(0, 0, z).scale(E, E, E));
    k.fixe(k.boite(2.3, .3, 1), 'beton', [4.2, 0, -1.8]);
    k.fixe(k.boite(.5, 2.8, .16).rotateX(.2), 'beton', [4.2, 0, -4.3]);
    k.fixe(pose(arrondi(2.05, 2.2, 4.1, .28), .2, 0), 'sombre', Q);
    k.fixe(pose([rect(1.11, 2.9, .04, .5), rect(-1.11, 3.1, .04, .28), rect(-1.11, 2.72, .04, .28)], .08, .06), 'beton', Q, [0, 0, 0], { traits: false });
    k.fixe(pose(arrondi(2.05, 2, 3.9, .2), .02, .2), 'ecran', Q, [0, 0, 0], { traits: false });
    k.fixe(pose(poly([[-.8, 3.6], [-.36, 3.8], [-.46, 3.4], [-.56, 3.52], [-.6, 3.42], [-.63, 3.56]]), .04, .22), 'accent', Q, [0, 0, 0], { traits: false });
    k.fixe(pose(rect(.2, 3.6, .9, .13), .03, .22), 'beton', Q, [0, 0, 0], { traits: false });
    const ecran = new T.Group(); ecran.position.set(...Q); ecran.rotation.x = -INCL; ecran.scale.setScalar(E); k.corps.add(ecran);
    const gC = relief(arrondi(0, 1.76, .88, .08), .06), gL = garder(n => relief([...chiffres(n, .06, .14, .32), rect(.34, -.2, .72, .08)], .02).translate(0, 0, .06));
    const cartes = [0, 1, 2, 3].map(() => {
      const c = k.piece(gC, 'blanc'), icone = k.piece(F.tshirt.corps, 'accent', sans), texte = k.piece(gL(98), 'sombre', sans);
      icone.rotation.x = Math.PI / 2; icone.scale.set(.5, .4, .5); icone.position.set(-.47, 0, .06); c.add(icone, texte); ecran.add(c); return { c, icone, texte };
    });

    // ---- liaisons au sol : photo -> portique, portique -> téléphone
    const VERS_PORTIQUE = [[-4.9, -2.2], [-4.9, .9], [-.3, .9], [-.3, 1.6]], VERS_TEL = [[.3, 1.6], [.3, -1], [4.2, -1], [4.2, -1.3]];
    const tracer = (m, pts, l = .07, h = .03) => pts.slice(1).forEach(([x, z], i) => {
      const [a, b] = pts[i]; k.fixe(k.boite(Math.abs(x - a) + l, h, Math.abs(z - b) + l), m, [(x + a) / 2, 0, (z + b) / 2], [0, 0, 0], { traits: false });
    });
    tracer('accent', VERS_PORTIQUE); tracer('accent', VERS_TEL);
    for (const i of [-1, 1]) tracer('beton', [[i * 1.35, -4.1], [i * 1.35, -3.2], [0, -3.2]], .07, .02);
    tracer('beton', [[0, -4.1], [0, 1.6]], .07, .02);
    const pouls = k.mobile(k.boite(.24, .12, .24), 'accent');
    const suivre = (pts, q) => {                    // place l'impulsion à la fraction q du tracé
      let n = 0; for (let i = 1; i < pts.length; i++) n += Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]);
      n *= q; for (let i = 1; i < pts.length; i++) {
        const [a, b] = pts[i - 1], [x, z] = pts[i], l = Math.abs(x - a) + Math.abs(z - b), f = borne(n / l, 0, 1);
        pouls.position.set(a + (x - a) * f, .03, b + (z - b) * f); if ((n -= l) <= 0) return;
      }
    };

    // ---- simulation : articles sur le tapis, verdicts, alerte, pile
    const articles = Array.from({ length: 6 }, () => { const mesh = vetement(), a = { mesh, actif: false }; mesh.userData.touche = a; return a; });
    const vus = new Set(), biais = n => ((n * 7) % 5 - 2) * .11;   // chaque article tombe un peu de travers
    let ref, seuil, tSim = -1, tapisX, entree, rang, tirage, numero, dernier, republier, attente, rythme, ecartes, vol, lu, verdict, change, poussee, tasse, tete, ageCarte, serie, nb, annonce = false, appui = null;   // annonce : le visiteur attend un résultat

    const poser = (x, modele, no = ++numero) => {
      const a = articles.find(q => !q.actif); if (!a) return null;
      a.actif = true; a.x = x; a.modele = modele; a.no = no; a.d = -1; a.saut = 0; a.mesh.rotation.y = 0; habiller(a.mesh, modele); teindre(a.mesh, blanc, beton); return a;
    };
    const entrer = x => {                           // un article sur trois ressemble à la référence, un sur neuf est republié
      rang++;
      if (dernier && (republier || rang % 9 === 5)) { republier = false; return poser(x, dernier.modele, dernier.no); }
      if (rang % 3 === 0) return poser(x, ref);
      let m; do m = DEFILE[tirage++ % 8]; while (m === ref); poser(x, m);
    };
    const note = a => ressemblance(ref, a.modele) - (a.modele === ref ? a.no % 3 : 0);   // même modèle, autre photo : jamais 100 %
    const pct = (n, l) => l === 'fr' ? `${n} %` : `${n}%`;
    const juger = a => {
      if (vus.has(a.no)) {
        teindre(a.mesh, sombre, beton); lu = -1; verdict = false; if (attente !== 'doublon') return;
        attente = null; k.dire({ fr: 'Doublon ignoré : annonce déjà vue, pas de nouvelle alerte.', en: 'Duplicate ignored: listing already seen, no new alert.' });
        return;
      }
      vus.add(a.no); lu = note(a); verdict = lu >= seuil; if (!verdict) return void ecartes++;
      teindre(a.mesh, accent, blanc); a.serie = serie; vol = { a: 0, modele: a.modele, n: lu, serie }; if (attente === 'ref') attente = null;
      dernier = { modele: a.modele, no: a.no }; if (k.enMain) k.regler('republier', { actif: true });
    };
    const alerter = ({ modele, n, serie: s0 }) => {
      tete = (tete + 1) % 4; ageCarte = 0; cartes[tete].icone.geometry = F[modele].corps; cartes[tete].texte.geometry = gL(n);
      if (!k.enMain || !annonce || s0 !== serie) return;                // une action, une réponse : les alertes suivantes se lisent sur le téléphone
      const m = MODELES[modele], s = ecartes > 1 ? 's' : '';
      k.dire({ fr: `${m.fr} : ${pct(n, 'fr')}, alerte envoyée.` + (ecartes ? ` ${ecartes} article${s} écarté${s}.` : ''),
        en: `${m.en}: ${pct(n)} match, alert sent.` + (ecartes ? ` ${ecartes} item${s} rejected.` : '') });
      ecartes = 0; annonce = false;
    };
    const debuter = () => {                         // à t = 4, une correspondance vient de passer et l'alerte arrive
      ref = 'tshirt'; seuil = SEUIL; articles.forEach(a => a.actif = false); vus.clear(); habiller(photo, ref);
      tapisX = tirage = numero = ecartes = 0; rang = 3; rythme = 1; republier = false; attente = vol = null; change = poussee = tasse = 9; tete = 3; ageCarte = 9; verdict = false;
      const x = 1.2 - V * 4; poser(x + 2 * PAS, 'chemiseR'); poser(x + PAS, 'veste'); vus.add(1).add(2); lu = ressemblance(ref, 'veste');
      poser(x, ref); poser(x - PAS, 'pantalon'); entree = x - PAS; dernier = { modele: ref, no: 0 }; vus.add(0);
      serie = 0; nb = 4; pile.forEach((q, i) => { q.serie = 0; q.m.rotation.y = biais(i); habiller(q.m, i === 1 ? 'tshirtR' : ref); }); cartes.forEach((c, i) => { c.icone.geometry = F[ref].corps; c.texte.geometry = gL([98, 97, 87, 98][i]); });
    };
    const avancer = dt => {
      rythme += ((attente ? 2.6 : 1) - rythme) * (1 - Math.exp(-5 * dt)); const d = dt * rythme;   // le tapis accélère jusqu'au résultat attendu
      tapisX += d * V; entree += d * V; change += dt; poussee += d; tasse += d; ageCarte += d;
      for (const a of articles) {
        if (!a.actif) continue;
        a.saut = Math.max(0, a.saut - dt * 2.6);
        if (a.x < XTRI || a.mesh.material !== accent) {
          const avant = a.x; a.x += d * V; if (avant < 0 && a.x >= 0) juger(a);
          if (a.mesh.material === accent && a.x >= XTRI) { a.x = XTRI; a.d = poussee = 0; } else if (a.x > X1) a.actif = false;
        } else if ((a.d += d) >= 1) {               // tombé dans le bac : il devient le dessus de la pile
          a.actif = false; if (a.serie !== serie) continue;
          const bas = pile.shift(); habiller(bas.m, a.modele); bas.serie = serie; bas.m.rotation.y = biais(a.no); pile.push(bas); nb = Math.min(nb + 1, 4); tasse = 0;
        }
      }
      while (entree > X0 + PAS) { entree -= PAS; entrer(entree); }
      if (vol && (vol.a += d) >= VOL) { const v = vol; vol = null; alerter(v); }
    };
    const montrer = t => {
      tapis.position.x = mod(tapisX, PN);
      let lecture = null;
      for (const a of articles) {
        const m = a.mesh; if (!(m.visible = a.actif)) continue;
        if (a.x > -.6 && a.x < 0) lecture = a;
        const range = a.x >= XTRI && m.material === accent ? a.d : 0;
        m.rotation.y = range && biais(a.no) * pas(range, .2, 1);
        m.position.set(a.x, YT + .005 - pas(range, .55, 1) * (a.serie === serie ? .7 - .1 * Math.min(nb, 3) : .95) + Math.sin(a.saut * Math.PI) * .3, ZT + (ZBAC - ZT) * pas(range, 0, .75));
      }
      const push = pas(poussee, 0, .75) * (1 - pas(poussee, .75, 1.2));
      poussoir.position.set(XTRI, YT + .03, 3.9 - push * 2.1); tige.scale.z = .15 + push * 2.1;
      const e = nb < 4 ? 1 : 1 - pas(tasse, 0, .4), vide = .6 * pas(change, 0, .5);
      pile.forEach(({ m, serie: s }, i) => { const y = s === serie ? i - 4 + nb + e : i + 1 - vide * 10; m.position.y = .005 + .1 * y; m.visible = y > 0; });

      // afficheur : le score monte pendant la lecture, puis reste jusqu'à l'article suivant
      const n = !lecture ? lu : vus.has(lecture.no) ? -1 : Math.round(note(lecture) * (lecture.x + .6) / .6), ok = !lecture && verdict;
      score.geometry = nombre(n); jauge.material = ok ? accent : blanc; jauge.visible = n > 0; jauge.scale.x = Math.max(n, 1) / 100 * LJ; repere.position.x = (seuil / 100 - .5) * LJ;

      const g = 1 + .22 * Math.sin(Math.PI * borne(change / .45, 0, 1)); photo.scale.set(1.6 * g, 1, 1.6 * g);
      pouls.visible = !!vol || change < 1; if (vol) suivre(VERS_TEL, pas(vol.a, 0, VOL)); else if (change < 1) suivre(VERS_PORTIQUE, pas(change, 0, 1));

      const monte = pas(ageCarte, 0, .3), nee = pas(ageCarte, .1, .4);   // les anciennes montent, puis la nouvelle grandit
      for (let j = 0; j < 4; j++) {
        const { c, icone, texte } = cartes[(tete - j + 4) % 4], ech = j === 0 ? nee : j === 3 ? 1 - pas(ageCarte, 0, .2) : 1, neuve = j === 0 && ageCarte < 4.2;
        c.visible = ech > .01; c.scale.setScalar(Math.max(ech, .01));
        c.position.set(0, .74 + .97 * (j === 0 ? 0 : j === 3 ? 2 : j - 1 + monte), .23 + (j ? 0 : .08 * nee * (1 - pas(ageCarte, 3.4, 4.2))));
        c.material = neuve ? accent : blanc; icone.material = neuve ? blanc : accent; texte.material = neuve ? blanc : sombre;   // non lue : accent
      }
      for (let i = 0; i < 3; i++) { const l = leds[i], q = mod(t * 1.1 + i * 2.3, 7), r = Math.floor(q); l.position.y = .4 + r * .33; l.position.x = (i - 1) * 1.35 - .27 + pas(q - r, 0, .8) * .54; }
    };

    const choisir = m => {
      ref = m; habiller(photo, m); change = nb = 0; serie++; vus.clear(); dernier = null; republier = false; rang = 2; ecartes = 0; lu = -1; verdict = false; attente = 'ref'; annonce = true;
      k.regler('ref', { valeur: m }); k.regler('republier', { actif: false });
      k.dire({ fr: `Référence : ${MODELES[m].fr.toLowerCase()}. Comparaison des articles en cours.`, en: `Reference: ${MODELES[m].en.replace(/^[SJ]|^Tr|^C/, c => c.toLowerCase())}. Comparing items.` });
    };
    return {
      maj(t, dt) {
        if (k.enMain && calme.matches) {            // mouvement réduit : on passe d'un coup au résultat, puis plus rien ne bouge
          if (attente) { const r = attente === 'ref'; for (let i = 0; attente && i < 800; i++) avancer(.05); rythme = 1; for (let i = 0; i < (r ? 31 : 18); i++) avancer(.05); }
          change = 9; t = 4;
        } else {
          if (!k.enMain && Math.abs(t - tSim - dt) > .002) { debuter(); for (let s = t - dt; s > 1e-6; s -= .05) avancer(Math.min(s, .05)); }
          avancer(dt);
        }
        tSim = t; montrer(t);
      },
      agir(id, v) {
        if (id === 'ref') choisir(v);
        if (id === 'republier' && dernier) { republier = true; attente = 'doublon'; annonce = false; k.dire({ fr: `${MODELES[dernier.modele].fr} : la même annonce revient sur le tapis.`, en: `${MODELES[dernier.modele].en}: the same listing is back on the belt.` }); }
        if (id === 'seuil') {
          seuil = v; const n = NOMS.filter(m => ressemblance(ref, m) >= v).length; k.regler('seuil', texteSeuil(v));
          k.dire(n > 1 ? { fr: `À ${pct(v, 'fr')}, ${n} des 8 modèles du tapis seraient retenus.`, en: `At ${pct(v)}, ${n} of the 8 models on the belt would be kept.` }
            : { fr: `À ${pct(v, 'fr')}, seul le même modèle est retenu.`, en: `At ${pct(v)}, only the same model is kept.` });
        }
      },
      // On agit au relâchement, si le doigt n'a pas glissé : un défilement de page ne change pas la recherche. Le dernier doigt posé compte seul.
      toucher(piece, point, phase, id = 0) {
        if (phase === 'bas') { const a = piece.userData.touche; appui = { a, modele: a.modele, p: point, id }; return true; }
        if (appui?.id !== id) return;
        if (phase === 'glisse') { if (!point || point.distanceTo(appui.p) > .5) appui = null; return; }
        if (phase === 'haut') {
          const { a, modele } = appui; k.enMain = true;
          if (a === 'photo') choisir(NOMS[(NOMS.indexOf(ref) + 1) % 8]); else { if (a.modele === modele) a.saut = 1; choisir(modele); }   // l'article montré à l'appui, même s'il a quitté le tapis
        }
        appui = null;
      },
      repos() {                                     // la démonstration reprend là où en est le tapis
        ref = 'tshirt'; seuil = SEUIL; habiller(photo, ref); attente = appui = null; annonce = republier = false; rang = 2; dernier ??= { modele: ref, no: 0 }; vus.add(dernier.no);
        k.regler('ref', { valeur: ref }); k.regler('seuil', { ...texteSeuil(SEUIL), valeur: SEUIL }); k.regler('republier', { actif: true }); k.dire(null);
      },
    };
  },
};
