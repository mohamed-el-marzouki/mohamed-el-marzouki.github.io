// Focale : l'appareil photo est la plateforme, entourée de ses 10 microservices (et de leurs 10 bases).
// Devant, le séquestre : payé → bloqué dans le coffre → photos livrées → argent libéré.
// Tout tient dans une pellicule u (secondes) : la démonstration la déroule en boucle, le visiteur la fait avancer étape par étape.
const X = [-4.2, -1.4, 1.4, 4.2], ZR = 3.45;            // les 4 socles et l'axe du rail
const PENTE = .3, BOUCLE = 17;                           // inclinaison de la rampe (rad), durée de la démonstration (s)
const HEX = [-4.9, -3.7, -2.5, -1.3, -.1], HAUT = [1.6, 1.05, 1.35, .8, .65];
// Étapes 0 commande, 1 paiement, 2 livraison, 3 libération : début, fin et instant où l'événement part
const DEBUT = [-1, 1.2, 6, 10.6], FIN = [.8, 3.6, 9.1, 13.2], EVT = [Infinity, 3.3, 8.8, 12.8];
// Colonnes prévenues à chaque événement (0 à 4 à gauche, 5 à 9 à droite) : choix de démonstration, pas la vraie carte des abonnements
const ABONNES = [[], [3, 8, 4, 6, 2], [8, 3, 5, 9], [2, 7, 9, 3, 6]];
const doux = (t, a, b) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };

const SUITE = [
  { fr: 'Réserver et payer', en: 'Book and pay' }, { fr: 'Livrer les photos', en: 'Deliver the photos' },
  { fr: 'Valider la livraison', en: 'Approve the delivery' }, { fr: 'Recommencer', en: 'Start again' },
];
const DIT = [
  { fr: 'Nouvelle commande : l’argent est chez le client.', en: 'New order: the money is with the client.' },
  { fr: 'Payé : l’argent est bloqué dans le coffre.', en: 'Paid: the money is held in the safe.' },
  { fr: 'Photos livrées. L’argent attend l’accord du client.', en: 'Photos delivered. The money awaits client approval.' },
  { fr: 'Livraison validée : le prestataire est payé.', en: 'Delivery approved: the provider is paid.' },
];
const REFUS = { fr: 'Refusé : rien n’est livré, donc l’argent reste bloqué.', en: 'Refused: nothing delivered, so the money stays held.' };
const VIDE = { fr: 'Rien à libérer : le client n’a pas encore payé.', en: 'Nothing to release: the client has not paid yet.' };
const TROP_TOT = { fr: 'Pas encore payé : le client doit d’abord réserver.', en: 'Not paid yet: the client must book first.' };
const DEJA_LIVRE = { fr: 'Photos déjà livrées : au client de valider.', en: 'Photos already delivered: the client can approve.' };
const DEJA_PAYE = { fr: 'Terminé : le prestataire a déjà reçu l’argent.', en: 'Done: the provider already has the money.' };

export default {
  id: 'focale', accent: '#ff6a2b',
  essai: {
    titre: { fr: 'Faites passer un paiement par le séquestre', en: 'Send a payment through escrow' },
    commandes: [
      { id: 'suite', type: 'bouton', ...SUITE[0] },
      { id: 'liberer', type: 'bouton', fr: 'Libérer l’argent', en: 'Release the money' },
    ],
    cadre: { c: [.15, 1.25, .6], az: 20, el: 26, f: 24, l: 13, h: 8.2 },
  },
  etiquettes: [
    { p: [-1.4, 2.6, 2.71], plan: [-1.4, 0, 2.3], fr: 'Séquestre', en: 'Escrow' },
    { p: [2.05, .95, 1.2], plan: [2.25, 0, 2.3], fr: 'Livraison', en: 'Delivery' },
    { p: [4.7, 1.8, -4.9], fr: '10 microservices', en: '10 microservices' },
  ],
  construire(k) {
    const T = k.T, SANS = { traits: false }, DEVANT = [Math.PI / 2, 0, 0], PI = Math.PI;
    const arrondi = (l, p, r) => {
      const s = new T.Shape(), x = l / 2, y = p / 2;
      s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0);
      s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2);
      s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI);
      s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5);
      return s;
    };
    const bloc = (l, p, r, h, seg = 3) => k.galette(arrondi(l, p, r), h, seg);
    const anneau = (R, r) => { const s = new T.Shape().absarc(0, 0, R, 0, PI * 2); s.holes.push(new T.Path().absarc(0, 0, r, 0, PI * 2, true)); return s; };
    const poly = pts => new T.Shape(pts.map(p => new T.Vector2(...p)));
    // Bague crantée : n dents ; en plan, seul son contour lisse est tracé
    const crantee = (R, h, n, d = .05) => {
      const pts = []; for (let i = 0; i < n; i++) for (const [j, r] of [[0, R], [.62, R], [.81, R - d]]) { const a = (i + j) / n * 2 * PI; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      const g = new T.ExtrudeGeometry(poly(pts), { depth: h, bevelEnabled: false }).rotateX(-PI / 2); g.vif = new T.CylinderGeometry(R, R, h, 30).translate(0, h / 2, 0); return g;
    };

    // --- Appareil photo (face avant à z = -1.7) ---
    const CX = -.15, CZ = -2.75, LX = -.75, LY = 1.6;
    k.fixe(bloc(6.1, 2.5, .5, .12), 'beton', [CX, 0, CZ]);
    k.fixe(bloc(5.7, 2.1, .42, .5), 'blanc', [CX, .12, CZ]);
    k.fixe(bloc(5.56, 1.96, .36, 1.7), 'beton', [CX, .62, CZ]);
    k.fixe(bloc(5.7, 2.1, .42, .6), 'blanc', [CX, 2.32, CZ]);
    // poignée et son grip strié
    k.fixe(bloc(1.05, .9, .3, 2.5), 'blanc', [-2.4, .12, -1.5]);
    const strie = k.galette(arrondi(1.09, .94, .32), .045, 2);
    for (let i = 0; i < 8; i++) k.fixe(strie, 'sombre', [-2.4, .66 + i * .18, -1.5], undefined, SANS);
    // viseur : prisme, fenêtre avant, œilleton arrière, griffe à glissières
    k.fixe(k.galette(poly([[-1.05, 0], [1.05, 0], [.62, .8], [-.62, .8]]), 2.1), 'blanc', [LX, 2.92, -3.4], DEVANT);
    k.fixe(k.galette(poly([[-.6, .16], [.6, .16], [.4, .56], [-.4, .56]]), .04), 'ecran', [LX, 2.92, -1.31], DEVANT, SANS);
    k.fixe(k.boite(.9, .55, .16), 'sombre', [LX, 2.98, -3.46]);
    k.fixe(k.boite(.72, .05, .8), 'sombre', [LX, 3.71, -2.6]);
    for (const x of [-.31, .31]) { k.fixe(k.boite(.07, .13, .8), 'beton', [LX + x, 3.74, -2.6], undefined, SANS); k.fixe(k.boite(.14, .04, .8), 'beton', [LX + x * .87, 3.85, -2.6]); }
    k.fixe(k.boite(.62, .13, .07), 'beton', [LX, 3.74, -2.97], undefined, SANS);
    k.fixe(k.cylindre(.09, .09, .03, 14), 'beton', [LX, 3.75, -2.5], undefined, SANS);
    // capot : molette des vitesses graduée, correcteur, petit écran, levier du déclencheur
    k.fixe(k.cylindre(.54, .54, .034, 24), 'beton', [1.85, 2.92, -2.8]);
    k.fixe(crantee(.46, .32, 24, .035), 'sombre', [1.85, 2.96, -2.8]);
    k.fixe(k.cylindre(.35, .35, .034, 24), 'blanc', [1.85, 3.27, -2.8]);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; k.fixe(k.boite(.025, .02, .09), i ? 'sombre' : 'accent', [1.85 + Math.sin(a) * .27, 3.31, -2.8 + Math.cos(a) * .27], [0, a, 0], SANS); }
    k.fixe(crantee(.26, .2, 16, .03), 'beton', [.95, 2.92, -3.3]);
    k.fixe(k.boite(.8, .04, .46), 'ecran', [.88, 2.92, -2.4]);
    k.fixe(crantee(.34, .1, 18, .03), 'beton', [-2.4, 2.92, -1.75]);
    k.fixe(bloc(1.02, .86, .28, .3, 2), 'blanc', [-2.4, 2.62, -1.5]);
    k.fixe(k.boite(.1, .05, .5), 'sombre', [-2.05, 2.95, -1.9], [0, -.7, 0], SANS);
    // façade : bouton de déverrouillage, fenêtre du retardateur, vis et attaches de courroie
    k.fixe(k.cylindre(.13, .13, .12, 16), 'beton', [.72, 1.1, -1.8], DEVANT, SANS);
    k.fixe(k.cylindre(.11, .11, .06, 16), 'ecran', [2.25, 2.62, -1.72], DEVANT, SANS);
    for (const x of [-1.95, .55, 2.3]) k.fixe(k.cylindre(.05, .05, .03, 8), 'beton', [x + CX, .36, -1.71], DEVANT, SANS);
    for (const s of [-1, 1]) k.fixe(new T.TorusGeometry(.13, .035, 5, 12), 'beton', [CX + s * 2.93, 2.45, -2.6], undefined, SANS);

    // objectif : monture, bagues lisses et crantées empilées vers l'avant, parasoleil creux
    let z = -1.78; const bague = (g, m, l, o) => { k.fixe(g, m, [LX, LY, z], DEVANT, o); z += l; };
    bague(k.cylindre(1.36, 1.36, .16, 28), 'sombre', .16);
    bague(k.cylindre(1.26, 1.18, .22, 32), 'beton', .22);
    bague(crantee(1.25, .4, 36, .05), 'sombre', .4);
    bague(k.cylindre(1.15, 1.15, .1, 28), 'accent', .1, SANS);
    for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * PI; k.fixe(k.boite(.025, .012, i % 3 ? .08 : .14), 'sombre', [LX + Math.sin(a) * 1.145, LY + Math.cos(a) * 1.145, z + .1], [0, 0, -a], SANS); }   // échelle des distances
    bague(k.cylindre(1.15, 1.15, .22, 32), 'blanc', .22);
    bague(crantee(1.26, .4, 40, .045), 'sombre', .4);
    k.fixe(k.galette(anneau(1.2, .97), .36, 17), 'blanc', [LX, LY, z], DEVANT);
    k.fixe(k.galette(anneau(.99, .84), .045, 12), 'sombre', [LX, LY, z + .18], DEVANT, SANS);
    k.fixe(k.cylindre(.97, .97, .012, 32), 'sombre', [LX, LY, z], DEVANT, SANS);
    // lentille frontale bombée
    const R = 2.2, al0 = Math.asin(.97 / R);
    k.fixe(new T.SphereGeometry(R, 28, 4, 0, 2 * PI, 0, al0).translate(0, -R * Math.cos(al0), 0), 'verre', [LX, LY, z + .2], DEVANT, SANS);
    // diaphragme : 6 lames qui coulissent, l'ouverture reste un hexagone régulier
    const al = Math.acos(.25 / .9), lameG = k.galette(new T.Shape().absarc(0, 0, .9, -al, al), .01, 5).rotateX(PI / 2);
    const lames = [...Array(6)].map((_, i) => k.mobile(lameG, 'beton', [LX, LY, z + .02 + i * .012], [0, 0, i * PI / 3], SANS));

    // --- 10 microservices : un prisme hexagonal et sa base de données chacun, reliés au boîtier ---
    const hexa = k.cylindre(.52, .52, 1, 6), socleH = k.cylindre(.58, .58, .1, 6), cap = k.cylindre(.3, .3, .034, 6), bande = k.cylindre(.535, .535, .034, 6);
    const branche = k.boite(.8, .045, .16), tronc = k.boite(.2, .09, 4.96), arrivee = k.boite(.9, .08, .3), base = k.cylindre(.2, .2, .32, 8), lien = k.boite(.3, .045, .1);
    const voyantG = new T.CylinderGeometry(.43, .43, .16, 6).translate(0, .08, 0).toNonIndexed(), voyants = []; voyantG.computeVertexNormals();
    for (const s of [-1, 1]) {
      HEX.forEach((hz, i) => {
        const h = HAUT[i];
        k.fixe(socleH, 'beton', [s * 4.7, 0, hz]);
        k.fixe(hexa.clone().scale(1, h, 1), 'blanc', [s * 4.7, .1, hz]);
        k.fixe(bande, 'sombre', [s * 4.7, h - .12, hz], undefined, SANS);
        k.fixe(cap, 'sombre', [s * 4.7, h + .1, hz]);
        k.fixe(branche, 'beton', [s * 4, 0, hz]);
        k.fixe(base, 'beton', [s * 5.6, 0, hz]);
        k.fixe(lien, 'beton', [s * 5.33, 0, hz], undefined, SANS);
        voyants.push(k.mobile(voyantG, 'accent', [s * 4.7, h + .1, hz], undefined, SANS));
      });
      k.fixe(tronc, 'beton', [s * 3.55, 0, -2.5]);
      k.fixe(arrivee, 'beton', [s * 3.2, 0, -2.5]);
    }
    const puce = k.boite(.24, .2, .24), puces = [...Array(6)].map(() => k.mobile(puce, 'accent', [0, .09, 0]));

    // --- Rail du séquestre ---
    k.fixe(k.boite(8.4, .2, .7), 'beton', [0, 0, ZR]);
    k.fixe(k.boite(8.4, .06, .16), 'sombre', [0, .4, ZR], undefined, SANS);
    const socle = bloc(1.7, 1.7, .12, .4, 1), pion = k.boite(.1, .03, .1);
    X.forEach((x, i) => {
      k.fixe(socle, 'blanc', [x, 0, ZR]);
      for (let n = 0; n <= i; n++) k.fixe(pion, 'sombre', [x + (n - i / 2) * .2, .4, ZR + .785], undefined, SANS);  // 1, 2, 3, 4 repères
    });
    for (const i of [0, 3]) k.fixe(k.galette(anneau(.66, .57), .12, 8), 'beton', [X[i], .4, ZR]);
    k.fixe(k.boite(.3, .08, 4.15), 'beton', [X[1], 0, .57]);                                // la plateforme commande le coffre
    // côté client : un terminal de paiement ; côté prestataire : un trépied
    k.fixe(bloc(.95, 1.25, .14, .16, 1), 'blanc', [X[0], .1, 1.75], [.16, 0, 0]);
    k.fixe(k.boite(.8, .2, .3), 'beton', [X[0], 0, 1.3]);
    k.fixe(k.boite(.72, .03, .42), 'ecran', [X[0], .3, 1.44], [.16, 0, 0], SANS);
    for (let i = 0; i < 9; i++) k.fixe(k.boite(.17, .04, .12), i === 8 ? 'accent' : 'sombre', [X[0] + (i % 3 - 1) * .24, .245 - (i / 3 | 0) * .03, 1.8 + (i / 3 | 0) * .19], [.16, 0, 0], SANS);
    for (let i = 0; i < 3; i++) { const a = i * 2 * PI / 3 + .5; k.fixe(k.cylindre(.045, .035, 1.15, 8), 'sombre', [X[3] + Math.sin(a) * .45, 0, 1.65 + Math.cos(a) * .45], [-.4 * Math.cos(a), 0, .4 * Math.sin(a)], SANS); }
    k.fixe(k.cylindre(.12, .12, .16, 14), 'beton', [X[3], 1, 1.65], undefined, SANS);
    k.fixe(k.boite(.34, .07, .42), 'beton', [X[3], 1.16, 1.65]);

    // coffre : fond sombre, montants, équerres, parois de verre, deux portes coulissantes
    const CH = 1.15, C = .74;
    k.fixe(k.boite(1.4, .03, 1.4), 'sombre', [X[1], .4, ZR], undefined, SANS);
    for (const x of [-C, C]) for (const s of [-C, C]) {
      k.fixe(k.boite(.05, CH, .05), 'sombre', [X[1] + x, .4, ZR + s], undefined, SANS);
      k.fixe(k.boite(.13, .12, .13), 'beton', [X[1] + x, CH + .28, ZR + s], undefined, SANS);
    }
    for (const s of [-C, C]) {
      k.fixe(k.boite(1.56, .1, .1), 'sombre', [X[1], .4 + CH, ZR + s]);
      k.fixe(k.boite(.1, .1, 1.4), 'sombre', [X[1] + s, .4 + CH, ZR], undefined, SANS);
      k.fixe(new T.PlaneGeometry(1.4, CH), 'verre', [X[1], .4 + CH / 2, ZR + s], undefined, SANS);
    }
    k.fixe(new T.PlaneGeometry(1.4, 1.4), 'verre', [X[1], .45 + CH, ZR], [-PI / 2, 0, 0], SANS);
    const porte = new T.PlaneGeometry(1.38, CH - .08).rotateY(PI / 2).translate(0, CH / 2 - .04, 0), portes = [-C, C].map(x => k.mobile(porte, 'verre', [X[1] + x, .47, ZR]));
    const barrage = k.mobile(porte, 'voile', [X[1] + C + .02, .47, ZR], undefined, SANS);    // la porte rougeoie quand la libération est refusée
    // cadenas posé sur le bord arrière du toit ; l'anse pivote autour d'une de ses pattes
    const TY = .5 + CH, TZ = ZR - C;
    const cadenas = k.mobile(k.boite(.66, .5, .28), 'sombre', [X[1], TY, TZ]), dans = (geo, m, p, r = [0, 0, 0]) => { const o = k.piece(geo, m, SANS); o.position.set(...p); o.rotation.set(...r); cadenas.add(o); return o; };
    dans(k.cylindre(.12, .12, .03, 18), 'beton', [0, .28, .135], DEVANT);
    dans(k.boite(.04, .13, .02), 'sombre', [0, .19, .165]);
    const tube = new T.CatmullRomCurve3([[0, -.2], [0, .18], [-.06, .33], [-.19, .39], [-.32, .33], [-.38, .18], [-.38, -.2]].map(([x, y]) => new T.Vector3(x, y, 0)));
    const anse = dans(new T.TubeGeometry(tube, 16, .05, 7), 'beton', [.19, .5, 0]);

    // --- Rampe de livraison : de la fente du boîtier au 3e socle ---
    const rampe = z => .5 + (2.45 - z) * Math.tan(PENTE);                                  // hauteur du plan incliné
    k.fixe(k.boite(1.6, .3, .1), 'sombre', [X[2], 1.64, -1.74]);
    k.fixe(k.boite(1.36, .07, 4.2 / Math.cos(PENTE)).translate(0, -.1, 0), 'beton', [X[2], rampe(.38), .38], [PENTE, 0, 0]);
    for (const x of [-.68, .68]) k.fixe(k.boite(.05, .1, 4.2 / Math.cos(PENTE)).translate(0, -.06, 0), 'blanc', [X[2] + x, rampe(.38), .38], [PENTE, 0, 0]);
    for (const pz of [-.6, .7, 1.9]) k.fixe(k.boite(.9, rampe(pz) - .12, .1), 'blanc', [X[2], 0, pz], undefined, SANS);
    // trois tirages : papier blanc, image en relief très fin
    const papier = k.boite(1.24, .04, .94), image = k.boite(1.06, .012, .76);
    const SUJETS = [
      [poly([[-.53, 0], [-.27, .4], [-.08, .2], [.18, .5], [.53, 0]]), new T.Shape().absarc(-.3, .58, .08, 0, 2 * PI)],                      // montagnes
      [poly([[-.42, 0], [-.42, .3], [-.2, .3], [-.2, .56], [.02, .56], [.02, .2], [.2, .2], [.2, .42], [.42, .42], [.42, 0]])],               // ville
      [poly([[-.53, 0], [-.53, .16], [-.1, .3], [.53, .12], [.53, 0]]), poly([[-.06, .34], [.3, .3], [-.06, .66]])],                         // voile sur l'eau
    ];
    const tirages = SUJETS.map(formes => {
      const o = k.mobile(papier, 'blanc', [X[2], 0, 0]), poser = (g, m, y, pz) => { const r = k.piece(g, m, SANS); r.position.set(0, y, pz); r.castShadow = false; o.add(r); };
      poser(image, 'ecran', .038, 0); poser(k.galette(formes[0], .012), 'beton', .05, .38); if (formes[1]) poser(k.galette(formes[1], .014, 8), 'accent', .05, .38);
      return o;
    });

    // --- La pièce, avec un euro en relief ---
    const piece = k.mobile(k.cylindre(.5, .5, .16, 32), 'accent');
    const euro = new T.Shape().absarc(.04, 0, .3, .85, PI * 2 - .85).absarc(.04, 0, .215, PI * 2 - .85, .85, true);
    const barre = y => poly([[-.36, y - .03], [.1, y - .03], [.1, y + .03], [-.36, y + .03]]);
    const e = k.piece(k.galette([euro, barre(.07), barre(-.07)], .03, 10), 'blanc', SANS); e.position.y = .16; piece.add(e);
    const bouton = k.mobile(k.cylindre(.2, .2, .14, 24), 'accent', [-2.4, 3.02, -1.75]);

    // --- Zones cliquables, jamais dessinées : plus grandes que les pièces, donc faciles à toucher au doigt ---
    const invisible = new T.MeshBasicMaterial({ visible: false });
    for (const [nom, l, h, p, x, y, pz] of [['piece', 1.7, .9, 1.7, X[0], 0, ZR], ['coffre', 1.75, 2.5, 1.8, X[1], 0, ZR], ['photos', 1.7, .8, 1.7, X[2], 0, ZR], ['photos', 1.4, 1.6, 3.4, X[2], .1, .9], ['paye', 1.7, .9, 1.7, X[3], 0, ZR], ['appareil', 5.8, 3.1, 2.9, CX, 0, -2.4], ['appareil', 2.6, 2.9, 1.6, LX, .2, -.6]]) {
      const m = new T.Mesh(new T.BoxGeometry(l, h, p), invisible); m.position.set(x, y + h / 2, pz); m.userData.touche = nom; k.corps.add(m);
    }
    for (const m of [piece, ...tirages]) m.userData.touche = m === piece ? 'piece' : 'photos';

    // Pose de toute la maquette à l'instant u de la pellicule ; `reste` (0 à 1) efface la commande en cours
    function poser(u, reste = 1, choc = 0) {
      if (u < 0) u += BOUCLE;
      const fin = (1 - doux(u, 16, 16.6)) * reste, sur = u > 10 ? doux(u, 11.6, 12) - doux(u, 12.2, 12.7) : 0;       // la pièce passe au-dessus des photos
      piece.position.set(X[0] + 2.8 * doux(u, 1.4, 2.6) + 5.6 * doux(u, 11.2, 12.8) + choc * .2, .47 + sur * .32, ZR);
      piece.scale.setScalar(Math.max(.001, (u < 16 ? doux(u, .1, .7) : 1) * fin));
      portes[0].position.y = .47 + 1.2 * (doux(u, 1.2, 1.6) - doux(u, 2.5, 2.9));
      portes[1].position.y = .47 + 1.2 * (doux(u, 10.9, 11.3) - doux(u, 12.2, 12.6));
      const ouvert = 1 - doux(u, 2.9, 3.2) + doux(u, 10.6, 10.9);
      anse.position.y = .5 + .17 * ouvert; anse.rotation.y = -.75 * ouvert;
      // trois déclenchements : le bouton s'enfonce, le diaphragme se ferme, un tirage sort et glisse jusqu'au socle
      let clic = 0;
      for (let i = 0; i < 3; i++) {
        const a = 6.05 + i * .5; clic += doux(u, a, a + .1) - doux(u, a + .16, a + .36);
        const q = doux(u, a + .15, a + 1.75), o = tirages[i], pz = -2.5 + (ZR - .02 + 2.5) * q, plat = doux(pz, 1.75, 2.75);
        o.visible = u > a + .15 && fin > .01; o.scale.setScalar(Math.max(.001, fin));
        o.position.set(X[2], rampe(Math.min(pz, 2.45)) * (1 - plat) + (.47 + i * .055) * plat, pz);
        o.rotation.set(PENTE * (1 - plat), [.13, -.1, .03][i] * plat, 0);
      }
      bouton.position.y = 3.02 - .09 * clic;
      for (let i = 0; i < 6; i++) { const a = i * PI / 3, s = .24 - .2 * clic; lames[i].position.x = LX + Math.cos(a) * s; lames[i].position.y = LY + Math.sin(a) * s; }
    }

    // L'événement n, parti depuis `age` secondes : il sort du coffre (ou du boîtier), puis une copie rejoint chaque abonné, qui s'allume
    function diffuser(n, age) {
      const L = ABONNES[n], d = n === 2 ? 0 : .7; for (const v of voyants) v.visible = false;
      puces[5].visible = n > 0 && d > 0 && age < d; puces[5].position.set(X[1], .08, 2.5 - 4 * doux(age, 0, d));
      for (let i = 0; i < 5; i++) {
        const c = L[i], w = (age - d - i * .3) / 1.1, p = puces[i]; p.visible = c !== undefined && w > 0 && w < 1; if (c === undefined) continue;
        const s = c < 5 ? -1 : 1, hz = HEX[c % 5], v = voyants[c];
        if (p.visible) p.position.set(s * (2.9 + .65 * doux(w, 0, .25) + .7 * doux(w, .75, 1)), .09, -2.5 + (hz + 2.5) * doux(w, .22, .78));
        v.visible = w >= 1; v.position.y = HAUT[c % 5] + .1 + .22 * (doux(w, 1, 1.15) - doux(w, 1.15, 1.5));                     // il saute, puis reste allumé
      }
    }

    // --- Ce que fait le visiteur ---
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    let u = 0, etape = 0, attente = 0, evt = 0, age = 0, refus = 0, efface = 0, demo = 0, appui = null;
    const but = () => (etape + attente) % 4, segment = v => v < DEBUT[1] ? 0 : v < DEBUT[2] ? 1 : v < DEBUT[3] ? 2 : v < 16 ? 3 : 0;
    // Première action : on repart exactement de ce que montrait la démonstration
    function prendre() {
      if (demo < 0) return;
      u = demo; etape = segment(u); if (u >= 16) u -= BOUCLE; attente = refus = efface = 0; demo = -1;
      evt = u >= EVT[etape] ? etape : 0; age = evt ? u - EVT[evt] : 0;
    }
    const annoncer = () => { k.regler('suite', SUITE[but()]); k.dire(DIT[but()]); };
    const suite = () => { attente++; refus = 0; annoncer(); };
    function refuser() { refus = 1; k.dire(REFUS); }
    const essayer = {
      liberer() { const b = but(); b === 0 ? k.dire(VIDE) : b === 1 ? refuser() : b === 2 ? suite() : k.dire(DEJA_PAYE); },
      piece() { but() % 3 ? this.liberer() : suite(); },                                         // socle du client : payer, ou repasser commande
      coffre() { this.liberer(); },
      paye() { this.liberer(); },
      photos() { but() < 2 ? this.appareil() : this.liberer(); },
      appareil() { const b = but(); b === 0 ? k.dire(TROP_TOT) : b === 1 ? suite() : k.dire(b === 2 ? DEJA_LIVRE : DEJA_PAYE); },
    };

    return {
      maj(t, dt) {
        if (demo >= 0) {                                                                         // un appui annulé ne prend pas la main : la démonstration continue
          if (!k.enMain || !calme.matches) demo = t % BOUCLE; const n = segment(demo); poser(demo); barrage.visible = false; cadenas.position.x = X[1];
          return diffuser(demo >= EVT[n] ? n : 0, demo - EVT[n]);
        }
        const net = calme.matches;
        if (efface > 0) { efface -= dt; if (efface <= 0 || net) { efface = 0; u = 0; etape = 0; evt = 0; } }
        else {
          u = net ? FIN[etape] : Math.min(FIN[etape], u + dt * (1 + 2 * attente));             // les clics rapides accélèrent, sans rien sauter
          if (evt !== etape && u >= EVT[etape]) { evt = etape; age = 0; }
          if (u >= FIN[etape] && attente) { do { attente--; etape = (etape + 1) % 4; u = DEBUT[etape]; } while (net && attente); if (net) u = FIN[etape]; if (!etape || net) { evt = net ? etape : 0; age = 0; } }
        }
        age += net ? 9 : dt; refus = Math.max(0, refus - dt / 1.1);
        const f = net ? 0 : refus, tape = f > .55 ? Math.sin((1 - f) / .45 * PI) : 0;             // la pièce bute contre la porte, le cadenas tremble
        poser(u, efface > 0 ? efface / .25 : 1, tape); diffuser(evt, age);
        barrage.visible = refus > 0 && u >= FIN[1] - .01 && etape === 1; cadenas.position.x = X[1] + Math.sin(f * 42) * .05 * f;
      },
      agir(id) {
        const neuf = demo >= 0; prendre();
        if (neuf && etape) { efface = .25; attente = 0; etape = 0; evt = 0; }                     // le panneau dit « Réserver » : pour les deux boutons, la commande repart du client
        id === 'suite' ? suite() : essayer.liberer();
      },
      // On agit au relâchement, si le doigt n'a pas glissé : un défilement de page ne paie rien. Le dernier doigt posé compte seul.
      toucher(m, point, phase, id = 0) {
        if (phase === 'bas') { appui = { nom: m.userData.touche, p: point, id }; return true; }
        if (appui?.id !== id) return;
        if (phase === 'glisse') { if (appui && (!point || point.distanceTo(appui.p) > .5)) appui = null; return; }
        if (phase === 'haut' && appui) { const neuf = demo >= 0; prendre(); if (neuf) k.regler('suite', SUITE[but()]); essayer[appui.nom](); }
        appui = null;
      },
      repos() { demo = 0; attente = refus = efface = 0; appui = null; k.regler('suite', SUITE[0]); k.dire(null); },
    };
  },
};
