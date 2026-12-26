// Parcelle libre : « Votre projet ». Le visiteur choisit, la grue va chercher chaque bloc au stock et monte la maquette.
const M = [3.4, -2.9], HT = 7.2, C = [-1.7, 1], DALLE = .14, CALE = .1;   // mât, hauteur du pivot, centre du chantier, dessus de la dalle et des madriers
const PARC = { th: -2.3, r: 4.4, y: 6.2 };                                // grue au repos, crochet haut, à côté de l'ouvrage
const TYPES = ['web', 'mobile', 'api'];
const MOTS = {
  web: { fr: 'La grue monte un site, bloc par bloc.', en: 'The crane is building a website, block by block.' },
  mobile: { fr: 'La grue monte l’application, bloc par bloc.', en: 'The crane is building a mobile app, block by block.' },
  api: { fr: 'La grue monte les serveurs, puis le pipeline.', en: 'The crane is building the servers, then the pipeline.' },
};
const FIN = {
  web: { fr: 'C’est monté. Et le vôtre\u00a0? Une ligne par e-mail suffit.', en: 'Built. What about your project? A one-line email is enough.' },
  mobile: { fr: 'C’est monté. Et la vôtre\u00a0? Une ligne par e-mail suffit.', en: 'Built. What about your project? A one-line email is enough.' },
  api: { fr: 'C’est en place. Et chez vous\u00a0? Une ligne par e-mail suffit.', en: 'All in place. What about your project? A one-line email is enough.' },
};
const OBJET = {
  web: { fr: 'Projet de site ou d’application web', en: 'Website or web app project' },
  mobile: { fr: 'Projet d’application mobile', en: 'Mobile app project' },
  api: { fr: 'Projet d’API et de DevOps', en: 'API and DevOps project' },
};
const S = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, u) => a + (b - a) * u;

// Plusieurs volumes en une seule géométrie (et leurs arêtes vives, pour le plan)
function fondre(T, L) {
  const f = (l, noms) => { const g = new T.BufferGeometry(); for (const n of noms) g.setAttribute(n, new T.Float32BufferAttribute(l.flatMap(x => [...x.attributes[n].array]), 3)); return g; };
  const plat = x => x.index ? x.toNonIndexed() : x, g = f(L.map(plat), ['position', 'normal']);
  g.vif = f(L.map(x => plat(x.vif || x)), ['position']); return g;
}

export default {
  id: 'libre', accent: '#0c8f63',
  etiquettes: [],
  essai: {
    titre: { fr: 'Et vous, que voulez-vous construire\u00a0?', en: 'What about you? What would you like to build?' },
    commandes: [{ id: 'type', type: 'choix', discret: true, fr: 'Construire', en: 'Build', valeur: '', options: [
      { v: 'web', fr: 'Site ou application web', en: 'Site or web app' }, { v: 'mobile', fr: 'Application mobile', en: 'Mobile app' }, { v: 'api', fr: 'API et DevOps', en: 'API and DevOps' }] }],
    cadre: { c: [.3, 3.35, 0], az: 20, el: 14, f: 24, l: 13.4, h: 11.6 },
  },
  construire(k) {
    const T = k.T, B = (l, h, p, x = 0, y = 0, z = 0) => k.boite(l, h, p).translate(x, y, z), F = (g, m, o) => k.fixe(g, m, undefined, undefined, o), sans = { traits: false };
    const HAUT = new T.Vector3(0, 1, 0), va = new T.Vector3(), q = new T.Quaternion();
    const barre = (a, b, e) => { va.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = va.length(); return k.boite(e, l, e).applyQuaternion(q.setFromUnitVectors(HAUT, va.normalize())).translate(...a); };
    const debout = (pts, e, z = 0) => { const f = !Array.isArray(pts) ? pts : new T.Shape(pts.map(p => new T.Vector2(...p))); return k.galette(f, e, 6).rotateX(Math.PI / 2).translate(0, 0, z); };   // forme dressée face à +z
    const rond = (r, e, x, y, z) => k.cylindre(r, r, e, 20).rotateX(Math.PI / 2).translate(x, y, z);

    // --- le terrain : limite de parcelle, dalle, chaises d'implantation et cordeau
    for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const u = -4.8 + i * 1.2; F(B(.6, .025, .05, u, 0, s < 0 ? -5.4 : 4.45), 'accent', sans); F(B(.05, .025, .6, s * 5.5, 0, u * .92 - .45), 'accent', sans); }
    F(B(5.5, DALLE, 2.1, C[0], 0, C[1]), 'beton');
    const cx = 3.05, cz = 1.4, yc = .46;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const x = C[0] + sx * (cx + .12), z = C[1] + sz * (cz + .12);
      for (const [a, b] of [[0, 0], [-sx * .5, 0], [0, -sz * .5]]) F(k.boite(.06, .56, .06).translate(x + a, 0, z + b), 'blanc');
      F(B(.62, .1, .03, x - sx * .25, .36, z + sz * .04), 'blanc'); F(B(.03, .1, .62, x + sx * .04, .36, z - sz * .25), 'blanc');
    }
    for (const s of [-1, 1]) { F(B(2 * cx + .3, .026, .026, C[0], yc, C[1] + s * (cz - .12)), 'accent', sans); F(B(.026, .026, 2 * cz + .3, C[0] + s * (cx - .12), yc + .02, C[1]), 'accent', sans); }

    // --- le stock : madriers au sol, réserve de parpaings, tubes et planches au fond
    for (const x of [1.95, 2.75, 3.55, 4.35, 5.05]) F(B(.16, CALE, 4.7, x, 0, 1.7), 'blanc');
    for (let i = 0; i < 9; i++) F(B(.72, .34, .4, -4.6 + (i % 3) * .76, .08 + (i / 3 | 0) * .35, -3.7), i === 7 ? 'accent' : 'beton');
    for (let i = 0; i < 3; i++) F(B(.72, .34, .4, -4.6 + i * .76, .08, -3.25), 'beton');
    for (const x of [-4.7, -3.1]) F(B(.1, .08, 1.1, x, 0, -3.5), 'blanc');
    for (let i = 0; i < 6; i++) { const n = i < 3 ? i : i < 5 ? i - 2.5 : 1; F(k.cylindre(.13, .13, 2.5, 14).rotateZ(Math.PI / 2).translate(.9, .13 + (i < 3 ? 0 : i < 5 ? .225 : .45), -4.4 + n * .26), 'blanc'); }
    for (let i = 0; i < 4; i++) F(B(2.3, .07, .34, -1 + (i % 2) * .08, i * .075, -3.2), i % 2 ? 'blanc' : 'beton');

    // --- la grue : lest, mât en treillis et échelle
    F(B(2, .26, 2, M[0], 0, M[1]), 'beton');
    for (const s of [-1, 1]) { F(B(.5, .42, 1.7, M[0] + s * .7, .26, M[1]), 'beton'); F(B(.52, .05, 1.72, M[0] + s * .7, .42, M[1]), 'sombre', sans); }
    const mt = [], d = .36, pas = .69;
    for (const x of [-d, d]) for (const z of [-d, d]) F(B(.09, HT - .26, .09, M[0] + x, .26, M[1] + z), 'blanc');
    for (let i = 0; i < 10; i++) for (const s of [-1, 1]) {
      const y = .28 + i * pas, a = i % 2 ? d : -d;
      mt.push(barre([s * d, y, -a], [s * d, y + pas, a], .042), barre([-a, y, s * d], [a, y + pas, s * d], .042), barre([s * d, y, -d], [s * d, y, d], .042), barre([-d, y, s * d], [d, y, s * d], .042));
    }
    for (const x of [-.12, .12]) mt.push(B(.028, HT - .4, .028, x, .3, .2));
    for (let y = .5; y < HT - .2; y += .23) mt.push(B(.24, .024, .024, 0, y, .2));
    for (const g of mt) F(g.translate(M[0], 0, M[1]), 'blanc', sans);

    // partie tournante : couronne, cabine vide, flèche triangulée, porte-à-faux, contrepoids, haubans
    const assembler = (parts, m0) => { const m = m0 || Object.keys(parts)[0], p = k.mobile(fondre(T, parts[m]), m); for (const n in parts) if (n !== m) p.add(k.piece(fondre(T, parts[n]), n)); return p; };
    const Lf = 8.7, fl = [], y0 = .42, y1 = .98, zf = .25, nb = 14, px = (Lf - .5) / nb;
    for (const z of [-zf, zf]) fl.push(barre([-2.9, y0, z], [Lf, y0, z], .075));
    fl.push(barre([.2, y1, 0], [Lf - .5, y1, 0], .075), barre([Lf - .5, y1, 0], [Lf, y0, zf], .05), barre([Lf - .5, y1, 0], [Lf, y0, -zf], .05));
    for (let i = 0; i < nb; i++) { const x = .3 + i * px; for (const s of [-1, 1]) fl.push(barre([x, y0, s * zf], [x + px / 2, y1, 0], .036), barre([x + px / 2, y1, 0], [x + px, y0, s * zf], .036)); fl.push(barre([x, y0, -zf], [x, y0, zf], .036)); }
    for (const s of [-1, 1]) { fl.push(barre([-.25, .3, s * .22], [0, 2.1, 0], .06), barre([.25, .3, s * .22], [0, 2.1, 0], .06)); for (let i = 0; i < 4; i++) fl.push(barre([-.7 - i * .7, y0, s * zf], [-.7 - i * .7, y0 + .42, s * zf], .026)); fl.push(barre([-.7, y0 + .42, s * zf], [-2.8, y0 + .42, s * zf], .026)); }
    for (const [x, y] of [[3.2, y1], [6.6, y1], [-2.6, y0]]) fl.push(barre([0, 2.08, 0], [x, y, 0], .032));
    const tete = assembler({
      blanc: [...fl, B(.05, .42, .4, .8, -.28, .56), B(.44, .42, .05, .52, -.28, .8)], accent: [k.cylindre(.52, .52, .16, 28), B(.74, .2, .74, 0, .16), B(.62, .72, .5, .5, -.5, .56), B(.2, .12, .2, 0, 2.04)],
      sombre: [B(2.3, .03, .44, -1.7, y0), k.cylindre(.2, .2, .46, 18).rotateX(Math.PI / 2).translate(-1.35, y0 + .24, -.23)],
      beton: [0, 1, 2].map(i => B(.26, .95, .74, -2.1 - i * .3, y0 - .62)),
    });
    tete.position.set(M[0], HT, M[1]);
    const chariot = k.piece(fondre(T, [B(.5, .1, .56, 0, .27), ...[-.17, .17].flatMap(x => [-zf, zf].map(z => rond(.07, .05, x, .37, z - .025)))]), 'sombre'); tete.add(chariot);
    const cable = k.mobile(fondre(T, [-1, 1].map(s => new T.BoxGeometry(.024, 1, .024).translate(s * .1, -.5, 0))), 'accent', undefined, undefined, sans);
    const croc = new T.TorusGeometry(.1, .032, 8, 18, Math.PI * 1.5).rotateZ(-Math.PI * .75);
    const moufle = assembler({ accent: [B(.36, .3, .16, 0, .3), B(.05, .16, .05, 0, .16), croc.translate(0, .08, 0)], blanc: [rond(.12, .2, 0, .45, -.1)] });
    const elingues = k.mobile(fondre(T, [-1, 1].map(x => barre([0, 0, 0], [x, -1, 0], .03))), 'accent', undefined, undefined, sans);   // un V, étiré à la mesure de la charge

    // --- les lots de blocs. A = place au stock [x, z, quart de tour], B = place dans l'ouvrage [x, y, z]
    const lieu = (x, y, z, a) => { const dx = x - M[0], dz = z - M[1]; return { x, y, z, a, r: Math.hypot(dx, dz), th: Math.atan2(-dz, dx) }; };
    const bloc = (parts, h, w, [ax, az, qt = 0], [x, y, z = 0]) => { const m = assembler(parts); m.visible = false; return { m, h, w, s: Math.max(.5, w * .5), A: lieu(ax, CALE, az, qt * Math.PI / 2), B: lieu(C[0] + x, DALLE + y, C[1] + z, 0), x: 0, y: 0, z: 0, a: 0 }; };
    const lignes = (z, ...l) => l.map(([w, x, y, h = .06]) => B(w, h, .03, x, y, z));

    // démonstration : un mur de parpaings que la grue monte puis démonte
    const mur = (m, a, b) => bloc({ [m]: [B(1.3, .78, .9)] }, .78, .42, a, b);
    const demo = { haut: 1.7, P: [mur('blanc', [2.7, .4], [-1.36, 0]), mur('beton', [2.7, .4], [0, 0]), mur('blanc', [2.7, .4], [1.36, 0]), mur('accent', [2.7, .4], [-.68, .78]), mur('blanc', [4.4, .4], [.68, .78]), mur('beton', [2.7, 1.9], [0, 1.56]), bloc({ blanc: [B(1.3, .78, .9)], beton: [B(1.3, .78, .9, -1.7, 0, 1.4)] }, .78, .42, [4.4, 1.9], [0, 0])] };

    // site web : un cadre, les blocs de la page empilés dedans, la barre d'adresse par-dessus
    const carte = (x, sx) => bloc({ blanc: [B(1.4, .92, .42)], [x ? 'beton' : 'accent']: [B(1.2, .4, .04, 0, .42, .21)], sombre: lignes(.215, [.9, -.15, .25], [.6, -.3, .12, .045]) }, .92, .45, [4.05, sx], [x, .38, .03]);
    const web = { haut: 2.5, P: [
      bloc({ sombre: [B(4.6, 2.5, .14, 0, 0, -.27), B(.12, 2.5, .62, -2.24), B(.12, 2.5, .62, 2.24), B(4.5, .1, .6)] }, 2.5, 1.7, [1.95, 1.75, 1], [0, 0]),
      bloc({ beton: [B(4.32, .28, .42)], sombre: lignes(.215, [.8, -1.6, .11], [.5, -.1, .11], [.5, .7, .11], [.5, 1.5, .11]) }, .28, 1.5, [2.65, 1.75, 1], [0, .1, .03]),
      carte(-1.46, 1.75), carte(0, 2.65), carte(1.46, 3.55),
      bloc({ blanc: [B(2.14, 1.2, .42)], sombre: lignes(.215, [1.6, -.14, .92, .11], [1.1, -.39, .74, .11], [1.7, -.09, .56, .045], [1.4, -.24, .45, .045]), accent: [B(.62, .2, .06, -.63, .14, .22)] }, 1.2, .75, [4.05, -.15], [-1.09, 1.3, .03]),
      bloc({ accent: [B(2.14, 1.2, .42)], blanc: [debout([[-.85, .16], [-.3, .82], [0, .47], [.25, .7], [.85, .16]], .05, .2), rond(.13, .05, .5, .9, .2)] }, 1.2, .75, [4.05, .8], [1.09, 1.3, .03]),
      bloc({ sombre: [B(4.64, .46, .68)], blanc: [B(2.7, .2, .05, .2, .13, .33), rond(.07, .05, -1.72, .23, .33)], beton: [rond(.07, .05, -1.52, .23, .33)], accent: [rond(.07, .05, -1.92, .23, .33), B(.32, .2, .05, 1.95, .13, .33)] }, .46, 1.6, [5.15, 1.75, 1], [0, 2.5]),
    ] };

    // application mobile : une coque ouverte en haut, l'interface glissée dedans, puis le haut du téléphone
    const R = .36, U = new T.Shape(), D = new T.Shape(), H = new T.Shape(), l = 1.1, hc = 3.7;
    D.moveTo(-l, hc); D.lineTo(-l, R); D.absarc(-l + R, R, R, Math.PI, 1.5 * Math.PI); D.lineTo(l - R, 0); D.absarc(l - R, R, R, -Math.PI / 2, 0); D.lineTo(l, hc);
    U.moveTo(-l, hc); U.lineTo(-l, R); U.absarc(-l + R, R, R, Math.PI, 1.5 * Math.PI); U.lineTo(l - R, 0); U.absarc(l - R, R, R, -Math.PI / 2, 0); U.lineTo(l, hc); U.lineTo(l - .13, hc); U.lineTo(l - .13, .16); U.lineTo(-l + .13, .16); U.lineTo(-l + .13, hc);
    H.moveTo(-l, 0); H.lineTo(l, 0); H.lineTo(l, .44 - R); H.absarc(l - R, .44 - R, R, 0, Math.PI / 2); H.lineTo(-l + R, .44); H.absarc(-l + R, .44 - R, R, Math.PI / 2, Math.PI);
    const rang = (sx, y) => bloc({ blanc: [B(1.9, .56, .44)], beton: [B(.34, .34, .04, -.68, .11, .215)], sombre: lignes(.225, [.95, .1, .32, .07], [.65, -.05, .17, .045]) }, .56, .65, [4.2, sx], [0, y, .05]);
    const mobile = { haut: hc, P: [
      bloc({ sombre: [debout(D, .16, -.32), debout(U, .64, -.32), B(.05, .5, .16, 1.11, 2.5), B(.05, .3, .16, -1.11, 2.7)] }, hc, .8, [2.15, 1.3, 1], [0, 0]),
      bloc({ blanc: [B(1.9, .42, .44)], beton: [-.66, -.22, .22, .66].map(x => B(.2, .2, .04, x, .11, .215)) }, .42, .65, [4.2, 3.7], [0, .16, .05]),
      rang(2.8, .58), rang(1.9, 1.14),
      bloc({ accent: [B(1.9, 1.3, .44)], blanc: [.3, .5, .42, .72, .92].map((h, i) => B(.2, h, .05, -.64 + i * .32, .18, .215)) }, 1.3, .65, [4.2, .95], [0, 1.7, .05]),
      bloc({ blanc: [B(1.9, .7, .44)], sombre: lignes(.225, [.9, -.35, .36, .11], [.6, -.5, .2, .045]), accent: [rond(.15, .05, .62, .34, .2)] }, .7, .65, [4.2, -.1], [0, 3, .05]),
      bloc({ sombre: [debout(H, .64, -.32)], beton: [B(.52, .1, .04, 0, .12, .31)] }, .44, .75, [2.6, 3.9], [0, hc]),
    ] };

    // API et DevOps : une baie, ses serveurs, puis le pipeline qui l'alimente
    const bx = 1.6, tx = -1.05, voyants = [];
    const serveur = (i, sx, sz) => {
      const b = bloc({ beton: [B(1.6, .68, 1.1)], sombre: [B(1.52, .56, .04, 0, .06, .54)], blanc: i % 2 ? [0, 1, 2, 3].map(j => B(.8, .035, .03, -.24, .16 + j * .11, .57)) : [0, 1, 2, 3, 4].map(j => B(.15, .4, .03, -.62 + j * .2, .14, .57)) }, .68, .55, [sx, sz], [bx, .2 + i * .7, .04]);
      const v = k.piece(fondre(T, [0, 1, 2].map(j => B(.08, .08, .03, .42 + j * .13, .3, .57))), 'accent', sans); b.m.add(v); voyants.push(v); return b;
    };
    const etape = (i, signe) => bloc({ blanc: [B(.76, .76, .76)], accent: [...signe, k.cylindre(.1, .1, i > 1 ? .36 : .28, 16).rotateZ(-Math.PI / 2).translate(.37, .38, 0)] }, .76, .3, [2.95 + i * .98, 3.5], [tx - 1.02 + i * 1.02, .22, -.14]);
    const pl = [B(1.9, .2, 1.3)]; for (const x of [-.89, .89]) for (const z of [-.59, .59]) pl.push(B(.12, 2.85, .12, x, .15, z)); pl.push(B(1.7, 2.8, .06, 0, .2, -.6));
    const api = { haut: 3, P: [
      bloc({ sombre: pl }, 3, .85, [2.55, 1.15], [bx, 0]),
      serveur(0, 4.4, 2.3), serveur(1, 4.4, 1.1), serveur(2, 4.4, -.1), serveur(3, 2.6, -.25),
      bloc({ sombre: [B(1.96, .2, 1.36)], accent: [B(1.5, .05, .04, 0, .08, .67)] }, .2, .7, [2.6, 2.45], [bx, 3]),
      bloc({ beton: [B(3.12, .22, 1.14)], blanc: [B(3.12, .05, .04, 0, .22, .27), B(3.12, .05, .04, 0, .22, .53)] }, .27, 1.1, [3.5, 4.15], [tx, 0]),
      etape(0, [new T.TorusGeometry(.17, .04, 8, 24).translate(0, .4, .39)]),
      etape(1, [barre([-.2, .4, .4], [-.05, .24, .4], .07), barre([-.06, .24, .4], [.22, .56, .4], .07)]),
      etape(2, [debout([[-.14, .18], [.22, .39], [-.14, .6]], .05, .36)]),
    ] };
    const LOTS = { demo, web, mobile, api };

    // la vie, une fois l'ouvrage fini : un curseur, un onglet, des paquets qui filent dans la baie
    const fleche = [[0, 0], [0, -.62], [.14, -.5], [.24, -.72], [.35, -.67], [.25, -.45], [.44, -.45]];
    const curseur = assembler({ sombre: [debout(fleche, .06)], blanc: [debout(fleche.map(([x, y]) => [(x - .15) * 1.32 + .14, (y + .38) * 1.22 - .38]), .05, -.03)] });
    const onglet = k.mobile(B(.26, .26, .05), 'accent'), paquets = [0, 1].map(() => k.mobile(B(.17, .17, .17), 'accent'));
    const vie = { web: [curseur], mobile: [onglet], api: paquets };

    // --- la conduite de la grue
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    const G = { ...PARC, y: 5 }, dep = { ...G }, bal = { r: 0, vr: 0, t: 0, vt: 0, pr: G.r, pt: G.th, ar: 0, at: 0 };
    let nom = 'demo', suivant = null, f = 1, etat = 'pose', n = 3, sens = 1, tau = 0, piece = null, de, vers, ouvre = 0, wE = .4, sE = .5, tenue = false, vite = 1, tv = 0, appui = null, doigt = 0, lien = null, base = '', lgM = '';

    const placer = p => { p.m.position.set(p.x, p.y * f, p.z); p.m.rotation.y = p.a; p.m.scale.y = f; };
    const ranger = (p, o) => { p.x = o.x; p.y = o.y; p.z = o.z; p.a = o.a; p.m.userData.touche = o === p.A; placer(p); };
    const poserTout = (nb) => LOTS[nom].P.forEach((p, i) => { p.m.visible = true; ranger(p, i < nb ? p.B : p.A); });
    const montrerVie = v => { for (const g in vie) for (const m of vie[g]) m.visible = v && g === nom; };
    const repartir = () => { Object.assign(dep, G); tau = 0; tenue = false; };
    const tache = () => {                                      // le bloc suivant : du stock à l'ouvrage, ou l'inverse pour la démonstration
      const P = LOTS[nom].P; repartir();
      if (nom === 'demo') { if (n === 6) sens = -1; else if (n === 3) sens = 1; piece = P[sens > 0 ? n : n - 1]; }
      else if (n === P.length) { etat = 'fini'; tv = 0; montrerVie(true); if (k.enMain) k.dire(FIN[nom]); return; }
      else piece = P[n];
      de = sens > 0 ? piece.A : piece.B; vers = sens > 0 ? piece.B : piece.A;
    };
    const installer = v => { nom = v; n = v === 'demo' ? 3 : 0; sens = 1; vite = 1; f = .001; etat = 'leve'; montrerVie(false); poserTout(n); };
    const changer = v => { suivant = v; etat = 'couche'; repartir(); montrerVie(false); };

    // l'objet du message suit le choix et la langue ; le lien affiché ne change pas
    const courrier = v => { lien ||= document.querySelector('[data-lot="libre"] a[href^="mailto:"]'); if (!lien) return; base ||= lien.getAttribute('href').split('?')[0];
      lgM = document.documentElement.lang === 'en' ? 'en' : 'fr'; lien.setAttribute('href', v ? base + '?subject=' + encodeURIComponent(OBJET[v][lgM]) : base); };
    let choix = null;
    const choisir = v => {
      if (v === choix) return; choix = v; courrier(v);
      if (calme.matches) { for (const p of LOTS[nom].P) p.m.visible = false; installer(v); f = 1; n = LOTS[v].P.length; poserTout(n); Object.assign(G, PARC); ouvre = 0; tache(); return; }
      k.dire(MOTS[v]); changer(v);
    };

    function avancer(dt) {
      if (etat === 'couche') {                                 // l'ouvrage redevient un plan, puis le nouveau stock se lève
        f = Math.max(.001, f - dt / .35); ouvre *= 1 - Math.min(1, dt * 8); LOTS[nom].P.forEach(placer);
        if (f <= .001) { for (const p of LOTS[nom].P) p.m.visible = false; installer(suivant); }
      } else if (etat === 'leve') { f = Math.min(1, f + dt / .5); const g = f; f = S(0, 1, g) || .001; LOTS[nom].P.forEach(placer); f = g; if (f === 1) { etat = 'pose'; tache(); } }
      if (etat === 'couche' || etat === 'leve') { G.y += (5.9 - G.y) * (1 - Math.exp(-5 * dt)); return; }
      if (etat === 'fini') { tau += dt; const u = S(0, 1.6, tau); G.th = mix(dep.th, PARC.th, u); G.r = mix(dep.r, PARC.r, u); G.y = mix(dep.y, PARC.y, u); return; }
      tau += dt * (nom === 'demo' ? .75 : [1.5, 2, 2.5][n] || 2.9) * vite;
      const p = piece, L = LOTS[nom], sol = nom !== 'demo' && !n ? 1.5 : L.haut + .3, haut = Math.min(6.5, sol + p.h + p.s), hA = de.y + p.h + p.s, hB = vers.y + p.h + p.s;
      wE = p.w; sE = p.s;
      if (tau < 2) { const u = S(0, .95, tau); G.th = mix(dep.th, de.th, u); G.r = mix(dep.r, de.r, u); } else { const u = S(2.1, 3.15, tau); G.th = mix(de.th, vers.th, u); G.r = mix(de.r, vers.r, u); }
      G.y = tau < .75 ? mix(dep.y, haut, S(0, .5, tau)) : tau < 1.65 ? mix(haut, hA, S(.75, 1.35, tau)) : tau < 2.9 ? mix(hA, haut, S(1.65, 2.4, tau)) : tau < 3.95 ? mix(haut, hB, S(3.05, 3.7, tau)) : mix(hB, haut, S(3.95, 4.4, tau));
      ouvre = tau < 2 ? S(1.05, 1.5, tau) : 1 - S(3.8, 4.1, tau);
      if (tau >= 1.6 && tau < 3.95) { tenue = true; p.m.userData.touche = false; }
      else if (tau >= 3.95 && (tenue || p.x !== vers.x || p.y !== vers.y)) { tenue = false; ranger(p, vers); }
      if (tau >= 4.4) { n += sens; tache(); }
    }

    function dessiner(dt) {
      // le câble penche quand la grue accélère, puis se calme ; il est d'aplomb pour saisir et poser
      if (dt) for (const [c, v, a, prec, val, bras] of [['r', 'vr', 'ar', 'pr', G.r, 1], ['t', 'vt', 'at', 'pt', G.th, G.r]]) {
        const w = (val - bal[prec]) * bras / dt; bal[v] += (-14 * bal[c] - 3.2 * bal[v] - Math.max(-9, Math.min(9, (w - bal[a]) / dt)) * .09) * dt; bal[c] = Math.max(-.12, Math.min(.12, bal[c] + bal[v] * dt)); bal[a] = w; bal[prec] = val;
      }
      const cib = etat === 'pose' && piece ? (tau < 2 ? de.y : vers.y) + piece.h + piece.s : 0, e = S(.05, 1.1, G.y - cib), hc = HT + .27, L = hc - G.y - .5;
      const cs = Math.cos(G.th), sn = Math.sin(G.th), ir = bal.r * e, it = bal.t * e, r = G.r + ir * L, x = M[0] + r * cs + it * L * sn, z = M[1] - r * sn + it * L * cs;
      tete.rotation.y = G.th; chariot.position.x = G.r;
      cable.position.set(M[0] + G.r * cs, hc, M[1] - G.r * sn); cable.rotation.set(-it * cs, G.th, ir, 'YXZ'); cable.rotation.x = -it; cable.scale.y = L;
      moufle.position.set(x, G.y, z); moufle.rotation.y = G.th;
      const a = tenue ? mix(de.a, vers.a, S(2.1, 3.1, tau)) : piece && etat === 'pose' ? tau < 2 ? de.a : vers.a : G.th, w = mix(.05, wE, ouvre), s = mix(.55, sE, ouvre);
      elingues.position.set(x, G.y + .02, z); elingues.rotation.y = a; elingues.scale.set(w, s, 1);
      if (tenue) { piece.x = x; piece.y = G.y - piece.s - piece.h; piece.z = z; piece.a = a; placer(piece); }
    }

    function animer(dt) {                                      // petite démonstration de l'ouvrage terminé
      if (!calme.matches) tv += dt;
      if (nom === 'web') { const i = Math.floor(tv / 1.6), u = S(0, .7, tv - i * 1.6), X = [-1.2, .2, 1.7, -.5], Y = [.95, .9, .95, 1.62], a = i % 4, b = (i + 3) % 4, m = i ? u : 1;
        curseur.position.set(C[0] + mix(X[b], X[a], m), DALLE + mix(Y[b], Y[a], m), C[1] + .42 - .1 * Math.sin(Math.PI * S(.8, 1.15, tv - i * 1.6)));
        for (let j = 0; j < 3; j++) web.P[2 + j].m.position.z = web.P[2 + j].B.z + (j === a ? .07 * m : j === b && i ? .07 * (1 - u) : 0); }
      if (nom === 'mobile') { const i = Math.floor(tv / 1.4), u = i ? S(0, .4, tv - i * 1.4) : 1, x = j => -.66 + .44 * (j % 4); onglet.position.set(C[0] + mix(x(i + 3), x(i), u), DALLE + .24, C[1] + .28); }
      if (nom === 'api') { paquets.forEach((m, i) => { const u = (tv * .28 + i / 2 + .1) % 1, e = S(0, .06, u) * (1 - S(.94, 1, u)) || .001; m.position.set(C[0] + tx - 1.5 + u * 3.05, DALLE + .22, C[1] + .4); m.scale.setScalar(e); }); voyants.forEach((v, i) => v.visible = Math.sin(tv * 5 + i * 1.9) > -.6); }
    }

    poserTout(3); montrerVie(false); tache();
    const engins = [tete, cable, moufle, elingues]; tete.userData.touche = moufle.userData.touche = true;
    return {
      maj(t, dt) {
        const cuisson = t === 4 && !dt; engins.forEach(m => m.visible = !cuisson); demo.P.forEach((p, i) => { if (nom === 'demo') p.m.visible = !cuisson || i < 3; });   // rien de mobile dans les ombres de contact
        if (calme.matches && k.enMain && nom === 'demo') return;
        avancer(dt); dessiner(dt); if (etat === 'fini') animer(dt);
        if (choix && lgM !== (document.documentElement.lang === 'en' ? 'en' : 'fr')) courrier(choix);
      },
      agir(id, v) { choisir(v); },
      // Toucher la grue ou le stock : l'ouvrage suivant ; pendant la pose, le chantier accélère.
      toucher(p, pt, phase, id = 0) {
        if (phase === 'bas') { appui = pt.clone(); doigt = id; } else if (doigt !== id) return true;          // le dernier doigt posé compte seul
        else if (phase === 'glisse') { if (!pt || appui && pt.distanceTo(appui) > .4) appui = null; }
        else if (phase === 'annule') appui = null;
        else if (appui) { appui = null; if (choix && etat !== 'fini') { vite = 2.5; return true; } const v = TYPES[(TYPES.indexOf(choix) + 1) % 3]; k.regler('type', { valeur: v }); choisir(v); }
        return true;
      },
      repos() { choix = null; courrier(null); k.dire(null); k.regler('type', { valeur: '' }); if (calme.matches) { for (const p of LOTS[nom].P) p.m.visible = false; f = 1; installer('demo'); f = 1; etat = 'pose'; poserTout(3); tache(); } else if (nom !== 'demo' || suivant && etat === 'couche') changer('demo'); },
    };
  },
};
