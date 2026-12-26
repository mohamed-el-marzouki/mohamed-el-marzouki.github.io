// Logareth : une arène eSport à trois tribunes, une par structure (A, B, C), et un seul portique d'entrée : la passerelle API.
// En main : une requête n'atteint que la tribune de sa structure ; si elle en vise une autre, le portique se ferme.
const RAD = Math.PI / 180, PI8 = Math.PI / 8, TAN = Math.tan(PI8), CZ = -1, ANNEAU = 2.3, PORTE = 3.5, FACE = 4.1;
const RANGS = 5, R0 = 2.7, PAS = .35, H = .3, HAUT = H * RANGS, MUR = R0 + RANGS * PAS;
// Tribunes : axe, début, fin, en degrés (0 = avant, laissé ouvert) ; même ouverture de 75° pour chacune
const TRIBUNES = [[270, 217.5, 292.5], [180, 142.5, 217.5], [90, 67.5, 142.5]].map(t => t.map(d => d * RAD));
const N = 9, V_DEMO = 2.6, V = 5.8, CONTROLE = .6;        // paquets ; vitesses ; durée du contrôle au portique
const NOMS = ['A', 'B', 'C'], borne = v => Math.min(1, Math.max(0, v));

const REQUETE = { fr: 'Envoyer une requête', en: 'Send a request' }, VISER = b => ({ fr: `Viser la structure ${b}`, en: `Target organisation ${b}` });
const LANCER = { fr: 'Lancer l’événement', en: 'Start the event' }, ARRETER = { fr: 'Arrêter l’événement', en: 'Stop the event' };
const autres = n => NOMS.filter((_, i) => i !== n);
const DIT = {
  choix: a => ({ fr: `Vous agissez pour la structure ${a}. Envoyez une requête : seule sa tribune doit s’allumer.`, en: `You are acting for organisation ${a}. Send a request: only its stand should light up.` }),
  depart: a => ({ fr: `Requête de la structure ${a} : la passerelle contrôle le compte et ses droits.`, en: `Request from organisation ${a}: the gateway checks the account and its permissions.` }),
  recu: (a, [b, c]) => ({ fr: `Droits valides : la requête atteint la structure ${a}. Rien ne parvient à ${b} ni à ${c}.`, en: `Permissions valid: the request reaches organisation ${a}. Nothing reaches ${b} or ${c}.` }),
  vise: (a, b) => ({ fr: `Un compte de la structure ${a} demande les données de la structure ${b}.`, en: `An account from organisation ${a} asks for organisation ${b}’s data.` }),
  refus: (a, b) => ({ fr: `Refusé à la passerelle : ce compte n’a de droits que dans la structure ${a}. ${b} n’a rien reçu.`, en: `Refused at the gateway: this account only has permissions in organisation ${a}. ${b} received nothing.` }),
  evenement: (a, [b, c]) => ({ fr: `Événement de la structure ${a} : ses gradins, écrans et projecteurs s’animent. ${b} et ${c} restent éteintes.`, en: `Organisation ${a}’s event: its stand, screens and spotlights come alive. ${b} and ${c} stay dark.` }),
  fin: a => ({ fr: `Événement de la structure ${a} terminé.`, en: `Organisation ${a}’s event is over.` }),
};

// Cadre de manipulation : le nom reste au-dessus du panneau. La nuit, il est sur la face avant du caisson, donc plus bas ; au téléphone, le panneau est ailleurs.
let socle = null; const etroit = matchMedia('(max-width:860px) and (min-height:501px)');

export default {
  id: 'logareth', accent: '#12b76a',
  etiquettes: [
    { p: [-.72, 2, PORTE], fr: 'Passerelle API', en: 'API gateway' },
    { p: [4.55, 1.2, .88], plan: [3.6, 0, -3.75], fr: 'Isolation', en: 'Isolation' },
    { p: [0, 4.6, CZ], plan: [0, 0, CZ - 1.9], fr: 'Événements', en: 'Events' },
  ],
  essai: {
    titre: { fr: 'Envoyez une requête\u00a0: une seule structure la reçoit', en: 'Send a request: only one organisation receives it' },
    invite: { fr: 'Cliquez sur une tribune pour changer de structure.', en: 'Click a stand to switch organisation.' },
    commandes: [
      { id: 'structure', type: 'choix', valeur: '', fr: 'Structure', en: 'Organisation', options: ['a', 'b', 'c'].map((v, i) => ({ v, fr: NOMS[i], en: NOMS[i] })) },
      { id: 'requete', type: 'bouton', ...REQUETE },          // une fois la requête reçue, le même bouton propose de viser la structure voisine
      { id: 'evenement', type: 'bouton', ...LANCER },
    ],
    get cadre() { const [y, h] = etroit.matches ? [.5, 9] : socle?.visible ? [-.8, 10.7] : [.2, 9.3]; return { c: [0, y, 0], az: -22, el: 37, f: 26, l: 13, h }; },
  },
  construire(k) {
    socle = k.nuit;
    const T = k.T, sansTrait = { traits: false }, calme = matchMedia('(prefers-reduced-motion: reduce)');
    const forme = (pts, ...trous) => { const v = l => l.map(p => new T.Vector2(...p)), s = new T.Shape(v(pts)); s.holes = trous.map(t => new T.Path(v(t))); return s; };
    // point à la distance r du centre dans la direction d, décalé de u sur le côté
    const pt = (d, r, u = 0, y = 0) => [Math.sin(d) * r + Math.cos(d) * u, y, CZ + Math.cos(d) * r - Math.sin(d) * u];
    // octogone d'apothème a ; bande droite d'un seul côté, entre les apothèmes a et b
    const octo = a => forme([...Array(8)].map((_, i) => { const d = (i + .5) * Math.PI / 4, r = a / Math.cos(PI8); return [Math.sin(d) * r, Math.cos(d) * r]; }));
    const bande = (a, b, h, jeu = 0) => k.galette(forme([[-a * TAN + jeu, -a], [a * TAN - jeu, -a], [b * TAN - jeu, -b], [-b * TAN + jeu, -b]]), h);
    // arc de l'octogone entre deux directions, bords reculés de `jeu` : c'est le vide laissé entre deux tribunes
    const rayon = (a, d) => a / Math.cos(d - Math.round(d / (2 * PI8)) * 2 * PI8);
    const arc = (d0, d1, a, b, h, y, jeu = .1) => {
      const bord = r => { const l = [d0 + jeu / r]; for (let i = Math.ceil(d0 / PI8); i * PI8 < d1 - .02; i++) if (i % 2 && i * PI8 > d0 + .02) l.push(i * PI8); return [...l, d1 - jeu / r].map(d => [Math.sin(d) * rayon(r, d), -Math.cos(d) * rayon(r, d)]); };
      return k.galette(forme([...bord(a), ...bord(b).reverse()]), h).translate(0, y, CZ);
    };
    const fusion = liste => {
      const assembler = l => { const g = new T.BufferGeometry(); for (const a of ['position', 'normal']) g.setAttribute(a, new T.Float32BufferAttribute(l.flatMap(x => [...x.attributes[a].array]), 3)); return g; };
      const plat = g => g.index ? g.toNonIndexed() : g, g = assembler(liste.map(plat)); g.vif = assembler(liste.map(x => plat(x.vif || x))); return g;
    };
    const brut = (l, h, p) => new T.BoxGeometry(l, h, p).translate(0, h / 2, 0);                       // petites pièces : sans chanfrein, il ne se verrait pas
    const poser = (g, p, ry = 0) => { const c = g.clone().rotateY(ry).translate(...p); c.vif = g.vif?.clone().rotateY(ry).translate(...p); return c; };

    // --- sol, anneau de distribution et voie d'accès
    k.fixe(k.galette(octo(4.55), .05), 'beton', [0, 0, CZ]);
    for (let i = 0; i < 8; i++) k.fixe(bande(ANNEAU - .16, ANNEAU + .16, .09), 'blanc', [0, 0, CZ], [0, i * Math.PI / 4, 0], sansTrait);
    k.fixe(k.boite(.32, .08, PORTE - 1.46), 'blanc', [0, 0, (PORTE + 1.46) / 2], [0, 0, 0], sansTrait);
    k.fixe(k.boite(9.6, .03, .34), 'beton', [0, 0, FACE]);
    for (const x of [-4.95, 4.95]) k.fixe(k.boite(.3, .14, .6), 'ecran', [x, 0, FACE]);                         // bornes de départ
    for (const s of [-1, 1]) k.fixe(k.boite(.05, .06, .62), 'blanc', [s * .34, 0, FACE], [0, 0, 0], sansTrait);    // case de contrôle

    // --- tribunes : une pièce cliquable par structure
    const siege = new T.ExtrudeGeometry(forme([[0, 0], [.17, 0], [.17, .22], [.13, .22], [.13, .08], [0, .08]]), { depth: .2, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(.1, 0, 0);
    const lettres = [
      forme([[-.28, -.32], [-.14, -.32], [-.09, -.17], [.09, -.17], [.14, -.32], [.28, -.32], [.08, .32], [-.08, .32]], [[-.05, -.05], [.05, -.05], [0, .13]]),
      forme([[-.24, -.32], [.14, -.32], [.25, -.21], [.25, -.07], [.18, .01], [.23, .08], [.23, .21], [.12, .32], [-.24, .32]], [[-.11, -.21], [.08, -.21], [.12, -.17], [.12, -.09], [.08, -.05], [-.11, -.05]], [[-.11, .06], [.07, .06], [.1, .09], [.1, .18], [.07, .21], [-.11, .21]]),
      forme([[.27, -.2], [.15, -.32], [-.14, -.32], [-.26, -.2], [-.26, .2], [-.14, .32], [.15, .32], [.27, .2], [.27, .1], [.14, .1], [.14, .15], [.09, .2], [-.08, .2], [-.13, .15], [-.13, -.15], [-.08, -.2], [.09, -.2], [.14, -.15], [.14, -.1], [.27, -.1]]),
    ];
    const tribunes = TRIBUNES.map(([axe, d0, d1], n) => {
      const corps = [], places = [], nez = [], touche = m => (m.userData.touche = n + 1, m);
      for (let j = 0; j < RANGS; j++) {
        const r = R0 + j * PAS, y = H * (j + 1);
        corps.push(arc(d0, d1, r, r + PAS, y, 0));
        const rampe = arc(d0, d1, r - .03, r + .035, .1, y - .08, .14);
        nez.push(touche(k.mobile(j < 4 ? rampe : fusion([rampe, arc(d0, d1, MUR - .02, MUR + .13, .08, HAUT + .32)]), 'accent', [0, 0, 0], [0, 0, 0], sansTrait)));   // rampe lumineuse du rang ; la dernière éclaire aussi la crête
        corps.push(poser(brut(.46, H / 2, .16), pt(axe, r - .08, 0, H * j), axe));                                            // demi-marche de l'allée
        for (const c of [axe - Math.PI / 4, axe, axe + Math.PI / 4]) for (let u = .4 + (j == 4 ? .32 : 0), l = r * TAN - .16; u < l; u += .29) for (const s of [-1, 1]) {
          const d = c + Math.atan2(s * u, r + .2), q = Math.hypot(u, r + .2);
          if (Math.sin(d - d0) * q > .27 && Math.sin(d1 - d) * q > .27) places.push(poser(siege, pt(c, r + .12, s * u, y), c));
        }
      }
      corps.push(arc(d0, d1, MUR, MUR + .1, HAUT + .32, 0));
      for (let d = d0 + 5 * RAD; d < d1; d += 13 * RAD) corps.push(poser(brut(.09, HAUT + .2, .1), pt(d, rayon(MUR + .13, d)), Math.round(d / (2 * PI8)) * 2 * PI8));   // contreforts
      places.push(poser(k.boite(1.16, .06, .34), pt(axe, R0 + 4.5 * PAS, 0, HAUT), axe));                                       // casier de données de la structure
      for (const u of [-.56, -.19, .19, .56]) places.push(poser(k.boite(.04, .16, .34), pt(axe, R0 + 4.5 * PAS, u, HAUT), axe));
      const masse = touche(k.mobile(fusion(corps), 'blanc')); touche(k.mobile(fusion(places), 'beton', [0, 0, 0], [0, 0, 0], sansTrait));
      // écran incliné au nom de la structure, lisible de face comme de dessus
      const [x, , z] = pt(axe, 4.72, n == 1 ? 1.15 : (n - 1) * 1.1);
      for (const s of [-.36, .36]) k.fixe(k.boite(.07, 2.35, .07), 'sombre', [x + s, 0, z], [0, 0, 0], sansTrait);
      const ecran = touche(k.mobile(k.boite(1.16, .09, .9), 'blanc', [x, 2.3, z], [.5, 0, 0]));
      const lettre = k.piece(k.galette(lettres[n], .05), 'sombre'); lettre.position.y = .085; ecran.add(lettre);
      return { nez, masse, ecran, lettre, axe, v: 0 };
    });
    // cloisons de verre dans les vides, entre deux montants
    for (const d of [67.5, 142.5, 217.5, 292.5].map(d => d * RAD)) {
      const b0 = rayon(R0 - .1, d), b1 = rayon(4.55, d);
      k.fixe(new T.ExtrudeGeometry(forme([[b0, 0], [b1, 0], [b1, 2.5], [b1 - .5, 2.5], [b0, 1]]), { depth: .05, bevelEnabled: false }).translate(0, 0, -.025).rotateY(-Math.PI / 2), 'verre', [0, 0, CZ], [0, d, 0]);
      k.fixe(brut(.07, 1.05, .07), 'sombre', pt(d, b0), [0, d, 0], sansTrait); k.fixe(brut(.07, 2.55, .07), 'sombre', pt(d, b1), [0, d, 0], sansTrait);
    }

    // --- enceinte avant : on n'entre que par le portique
    const muret = bande(4.42, 4.55, .5);
    for (const s of [-1, 1]) {
      k.fixe(muret, 'blanc', [0, 0, CZ], [0, s * Math.PI / 4, 0]);
      const l = 4.48 * TAN - .72; k.fixe(k.boite(l, .5, .13), 'blanc', [s * (.72 + l / 2), 0, PORTE - .015]);
      k.fixe(k.boite(.4, .12, .64), 'sombre', [s * .58, 0, PORTE], [0, 0, 0], sansTrait);
      k.fixe(k.boite(.1, .62, .1), 'sombre', [s * .86, 0, FACE - .16], [0, 0, 0], sansTrait); k.fixe(k.boite(.2, .05, .18), 'ecran', [s * .86, .62, FACE - .16], [.5, 0, 0], sansTrait);   // lecteurs de contrôle
    }
    const portique = k.mobile(fusion([...[-1, 1].map(s => poser(k.boite(.28, 1.7, .5), [s * .58, 0, PORTE])), poser(k.boite(1.44, .3, .5), [0, 1.7, PORTE])]), 'accent');
    k.fixe(k.boite(.88, 1.7, .04), 'voile', [0, 0, PORTE], [0, 0, 0], sansTrait);
    const faisceau = k.mobile(k.boite(.86, .06, .1), 'blanc', [0, 1.6, PORTE + .1], [0, 0, 0], sansTrait);
    // volet de refus, déroulé depuis le linteau, barré d'une croix
    const volet = k.mobile(k.boite(.9, 1.6, .12).translate(0, -1.6, 0), 'sombre', [0, 1.7, PORTE + .16], [0, 0, 0], sansTrait);
    volet.add(k.piece(fusion([-1, 1].map(s => k.boite(.13, .86, .05).translate(0, -.43, 0).rotateZ(s * Math.PI / 4).translate(0, -.8, .075))), 'blanc', sansTrait));

    // --- scène : deux rangées de cinq postes face à face, tous vides
    k.fixe(k.galette(octo(1.95), .3), 'blanc', [0, 0, CZ]);
    for (const s of [-1, 1]) {
      k.fixe(k.boite(.46, .05, 2.5), 'beton', [s * .92, .54, CZ]);
      for (let i = -2; i <= 2; i++) {
        const z = CZ + i * .5;
        k.fixe(brut(.4, .24, .05), 'sombre', [s * .92, .3, z - .2], [0, 0, 0], sansTrait);
        k.fixe(k.boite(.05, .27, .38), 'ecran', [s * .79, .64, z]); k.fixe(brut(.06, .06, .06), 'sombre', [s * .79, .59, z], [0, 0, 0], sansTrait);
        k.fixe(k.boite(.11, .02, .28), 'sombre', [s * 1.02, .59, z], [0, 0, 0], sansTrait);
        k.fixe(brut(.2, .16, .22), 'sombre', [s * 1.34, .3, z], [0, 0, 0], sansTrait);
        k.fixe(k.boite(.05, .42, .22), 'sombre', [s * 1.45, .3, z], [0, 0, 0], sansTrait);
      }
    }
    // charpente légère sur quatre poteaux, avec ses projecteurs
    for (const x of [-.78, .78]) {
      for (const z of [-1.82, 1.82]) { k.fixe(k.boite(.1, 4.1, .1), 'blanc', [x, .3, CZ + z]); k.fixe(k.boite(.26, .06, .26), 'sombre', [x, .3, CZ + z], [0, 0, 0], sansTrait); }
      for (const y of [4.16, 4.42]) k.fixe(k.boite(.07, .07, 3.9), 'blanc', [x, y, CZ]);
      for (let i = -4; i < 4; i++) k.fixe(k.boite(.04, .53, .04).translate(0, -.265, 0), 'blanc', [x, 4.325, CZ + (i + .5) * .47], [i % 2 ? 1.05 : -1.05, 0, 0], sansTrait);
      for (const z of [-1.3, -.45, .45, 1.3]) k.fixe(k.cylindre(.1, .07, .2, 10), 'sombre', [x, 3.96, CZ + z], [0, 0, 0], sansTrait);
    }
    for (const z of [-1.82, 0, 1.82]) k.fixe(k.boite(1.7, .1, .1), 'blanc', [0, 4.28, CZ + z]);
    // cube d'écrans suspendu : un arbre de tournoi, ou la lettre de la structure dont l'événement est en cours
    const rect = (x, y, l, h) => forme([[x, y], [x + l, y], [x + l, y + h], [x, y + h]]), e = .035, arbre = [];
    for (const m of [-1, 1]) {
      const X = (x, l) => m > 0 ? x : -x - l;
      for (const y of [-.28, -.1, .1, .28]) arbre.push(rect(X(-.48, .2), y - e / 2, .2, e));
      for (const y of [-.19, .19]) arbre.push(rect(X(-.28 - e, e), y - .09 - e / 2, e, .18 + e), rect(X(-.28, .14), y - e / 2, .14, e));
      arbre.push(rect(X(-.14 - e, e), -.19 - e / 2, e, .38 + e));
    }
    arbre.push(rect(-.08, -.08, .16, .16));
    const cube = k.mobile(k.boite(1.24, 1, 1.24), 'blanc', [0, 2.9, CZ]);
    const faces = (geo, m) => { const p = k.piece(fusion([0, 1, 2, 3].map(i => geo.clone().rotateY(i * Math.PI / 2))), m, sansTrait); cube.add(p); return p; };
    const dessin = f => new T.ExtrudeGeometry(f, { depth: .02, bevelEnabled: false }).translate(0, .5, .64);
    const dalles = faces(k.boite(1.12, .86, .04).translate(0, .07, .62), 'ecran'), tournoi = faces(dessin(arbre), 'accent'), noms = lettres.map(l => faces(dessin(l), 'sombre'));
    const coiffe = k.piece(k.boite(1.3, .08, 1.3), 'ecran'); coiffe.position.y = 1; cube.add(coiffe);
    cube.add(k.piece(k.cylindre(.04, .04, .3, 8).translate(0, 1.08, 0), 'ecran', sansTrait));
    // faisceaux des projecteurs, tournés vers la seule tribune choisie
    const cone = new T.CylinderGeometry(.05, .3, 4.1, 20, 1, true).translate(0, -2.05, 0).rotateX(-Math.PI / 2).toNonIndexed();
    const lumieres = [0, 1, 2].map(() => { const m = k.mobile(cone, 'voile', [0, 0, 0], [0, 0, 0], sansTrait); m.rotation.order = 'YXZ'; m.visible = false; return m; });

    // --- trajets : voie d'accès, portique, anneau, puis montée dans LA tribune de sa structure
    const trajet = (x, n, place) => {
      const d = TRIBUNES[n][0], s = d > Math.PI ? -1 : 1, coins = n == 1 ? 4 : 2, p = [[x, .03, FACE], [0, .03, FACE], [0, .09, CZ + ANNEAU]];
      for (let i = 0; i < coins; i++) p.push(pt(s * (i + .5) * Math.PI / 4, ANNEAU / Math.cos(PI8), 0, .09));
      p.push(pt(d, ANNEAU, 0, .09), pt(d, R0 - .2, 0, .36), pt(d, R0 + 3.5 * PAS, place, HAUT + .06), pt(d, R0 + 4.5 * PAS, place, HAUT + .06));
      const L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1], p[i][2] - p[i - 1][2]));
      return { p, L, d, bout: L.at(-1) };
    };
    const avancer = (m, { p, L, d }, s, taille) => {
      const fin = L.length - 1; let j = 1; while (j < fin && s > L[j]) j++;
      const u = borne((s - L[j - 1]) / (L[j] - L[j - 1])), a = p[j - 1], b = p[j];
      m.position.set(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u);
      m.rotation.y = j >= fin - 2 ? d : 0; m.scale.setScalar(Math.max(.001, taille)); m.visible = taille > .01;
    };
    const fond = trajet(4.6, 1, 0).bout, geoP = k.boite(.28, .28, .28), colis = [];
    for (let i = 0; i < N; i++) {
      // démonstration : un paquet par seconde ; côtés A et C, la montée est ralentie pour que les arrivées ne se croisent jamais
      const auto = trajet(i % 2 ? 4.6 : -4.6, i % 3, (Math.floor(i / 3) - 1) * .375), f = auto.L.length - 1, reste = fond - auto.bout;
      auto.L[f - 1] += reste; auto.L[f] += reste;
      colis.push({ m: k.mobile(geoP, 'blanc'), auto, vif: null, n: 0, refus: false, age: 0, etat: 0, taille: 0 });   // etat : 0 libre, 1 en route, 2 arrivé
    }
    const chemins = [0, 1, 2].map(n => [-1, 0, 1].map(i => trajet(-3.4, n, i * .375))), CONTROLE_A = 3.4;   // la case de contrôle est au bout de la voie

    // --- état du visiteur
    let pris = false, choisi = 0, cible = 0, recu = false, refuse = false, fete = false, dernier = null, rang = 0, suite = 'requete', ferme = 0;
    const bouton = s => { if (s !== suite) { suite = s; k.regler('requete', s === 'autre' ? VISER(NOMS[(choisi + 1) % 3]) : REQUETE); } };
    const vider = () => { for (const c of colis) c.etat = 0; dernier = null; recu = refuse = false; };
    const feter = v => { if (v !== fete) { fete = v; k.regler('evenement', v ? ARRETER : LANCER); } };
    const prendre = () => { if (!pris) { pris = true; vider(); k.regler('structure', { valeur: 'abc'[choisi] }); } };
    const choisir = n => { prendre(); if (n !== choisi) { vider(); feter(false); } choisi = n; bouton('requete'); k.regler('structure', { valeur: 'abc'[n] }); k.dire(DIT.choix(NOMS[n])); };
    const envoyer = refus => {
      if (dernier?.etat == 1 && (refus || dernier.age < .35)) return;                 // déjà en route
      if (refuse || refus) vider();
      cible = (choisi + 1) % 3;
      const c = dernier = colis[rang++ % N]; c.vif = chemins[choisi][rang % 3]; c.refus = refus; c.age = calme.matches ? 99 : 0; c.etat = 1; c.taille = 0;
      if (!calme.matches) k.dire(refus ? DIT.vise(NOMS[choisi], NOMS[cible]) : DIT.depart(NOMS[choisi]));
    };
    const conclure = c => {
      c.etat = 2; if (c.refus) refuse = true; else recu = true;
      if (c !== dernier) return;
      bouton(c.refus ? 'requete' : 'autre'); k.dire(c.refus ? DIT.refus(NOMS[choisi], NOMS[cible]) : DIT.recu(NOMS[choisi], autres(choisi)));
    };

    const allumer = (n, v, actif, vise) => {                                            // v : part des rangs allumés, du bas vers le haut
      const t = tribunes[n]; t.nez.forEach((m, j) => m.visible = v * RANGS > j + .5);
      t.ecran.material = actif ? k.mat.accent : k.mat.blanc; t.lettre.material = vise && !actif ? k.mat.accent : k.mat.sombre;
    };
    const projeter = (t, visible) => lumieres.forEach((m, i) => {
      m.visible = visible; if (!visible) return;
      const { axe } = tribunes[choisi], s = i - 1, [x, , z] = pt(axe, .55, s * .6); m.position.set(x, 4, z);
      m.rotation.set(.76, axe + s * .22 + Math.sin(t * 1.1 + i * 2) * .2, 0);
    });
    const demo = temps => {
      // calage : à t = 4, la tribune du fond vient de recevoir son paquet
      const D = fond / V_DEMO, t = temps + D + 1.45 - 4;
      for (let i = 0; i < N; i++) {
        const { m, auto } = colis[i], age = (((t - i) % N) + N) % N, s = age * V_DEMO;
        colis[i].taille = borne(age * 3) * borne((N - age) * 2); avancer(m, auto, s, colis[i].taille); m.material = s > auto.L[1] + .5 ? k.mat.accent : k.mat.blanc;
      }
      for (let n = 0; n < 3; n++) { const q = (((t - D - n) % 3) + 3) % 3, on = q < 1.05; allumer(n, on ? borne(q * 3) : 0, on, false); }
      portique.material = k.mat.accent; volet.visible = false; faisceau.position.y = .85 + .75 * Math.cos(t * Math.PI * 2);
      projeter(0, false); tournoi.visible = true; dalles.material = k.mat.ecran; noms.forEach(m => m.visible = false); cube.rotation.y = temps * .15;
    };

    return {
      maj(t, dt) {
        if (!pris) { if (!(k.enMain && calme.matches)) demo(t); return; }
        const net = calme.matches; let balaye = 1.6;
        for (const c of colis) {
          if (!c.etat) { if (c.taille > 0) { c.taille = net ? 0 : Math.max(0, c.taille - dt * 5); c.m.scale.setScalar(Math.max(.001, c.taille)); } c.m.visible = c.taille > 0; continue; }
          c.age += dt; c.taille = net ? 1.25 : Math.min(1.25, c.taille + dt * 6);
          const t1 = CONTROLE_A / V, attente = c.age - t1, passe = attente > CONTROLE, s = c.refus || !passe ? Math.min(CONTROLE_A, c.age * V) : CONTROLE_A + (attente - CONTROLE) * V;
          avancer(c.m, c.vif, s, c.taille); c.m.material = passe && !c.refus ? k.mat.accent : k.mat.blanc;
          if (attente > 0 && !passe) balaye = 1.6 - 1.5 * Math.sin(attente / CONTROLE * Math.PI);
          if (c.etat == 1 && (c.refus ? passe : s >= c.vif.bout)) conclure(c);
        }
        faisceau.position.y = balaye;
        // le portique se ferme : il perd sa couleur et le volet tombe
        ferme = net ? +refuse : borne(ferme + (refuse ? 7 : -5) * dt); volet.visible = ferme > .01; volet.scale.y = Math.max(.01, ferme); portique.material = refuse ? k.mat.ecran : k.mat.accent;
        const clair = net || Math.sin(t * 4) > -.4;
        tribunes.forEach((q, n) => {
          const a = n === choisi; q.v = a && (recu || fete) ? net ? 1 : Math.min(1, q.v + dt * 1.8) : net ? 0 : Math.max(0, q.v - dt * 4);
          allumer(n, q.v, a, (refuse || dernier?.refus) && n === cible && clair);
          if (a && fete && !net) q.nez.forEach((m, j) => m.visible = q.v * RANGS > j + .5 && ((t * 5 - j) % 5 + 5) % 5 < 3.4);   // vague qui monte dans les gradins
        });
        projeter(net ? 0 : t, fete); tournoi.visible = !fete; dalles.material = fete ? k.mat.accent : k.mat.ecran; noms.forEach((m, n) => m.visible = fete && n === choisi);
        if (!net) cube.rotation.y = t * .15;
      },
      agir(id, v) {
        if (id === 'structure') return choisir('abc'.indexOf(v));
        prendre();
        if (id === 'requete') return envoyer(suite === 'autre');
        if (refuse) vider();
        feter(!fete); k.dire(fete ? DIT.evenement(NOMS[choisi], autres(choisi)) : DIT.fin(NOMS[choisi]));
      },
      // un clic sur une tribune la choisit ; un geste qui glisse ou qu'annule le navigateur ne change rien ; le dernier doigt posé compte seul
      toucher(piece, point, phase, id = 0) {
        if (phase === 'bas') { this.vise = piece.userData.touche; this.depart = point.clone(); this.doigt = id; return true; }
        if (this.doigt !== id) return true;
        if (phase === 'glisse') { if (!point || point.distanceTo(this.depart) > .5) this.vise = 0; return true; }
        if (this.vise && phase === 'haut') choisir(this.vise - 1); this.vise = 0;
      },
      repos() { vider(); feter(false); bouton('requete'); k.regler('structure', { valeur: '' }); k.dire(null); pris = false; choisi = 0; ferme = 0; tribunes.forEach(q => q.v = 0); },
    };
  },
};
