// Atrium (nom modifié) : un réseau de tubes pneumatiques. Une demande part du guichet, la passerelle l'aiguille
// vers les services utiles, un par un, puis elle revient à l'unique écran.
// Une seule simulation (avancer) sert à la démonstration et à la prise en main.
const PI = Math.PI, INC = .73, SI = Math.sin(INC), CI = Math.cos(INC);   // inclinaison commune des enseignes et de l'écran
const SX = 0, SZ = -.7, RB = .82, YC = 1.44;                             // passerelle : centre, rayon des berceaux, hauteur des capsules
const V = 5.2, ECART = .75, BOUCHE = .72, TRAVAIL = .85;                 // vitesse dans les tubes, distance entre deux capsules, bouche d'un tube, temps passé dans un service
const PAS = 8, PHASE = 3.213, AVANCE = 48;                                   // démonstration : un départ toutes les 8 s, calage de la pose à 4 s, durée rejouée pour la retrouver
const MAX = 2, FILE = 6;                                                 // capsules en route par sorte de demande, demandes gardées au guichet

// Les six services : place du pavillon, hauteur du muret, dessin de l'enseigne.
const SERVICES = [
  { x: -4.45, z: 2.15, h: .35, d: 'projets', fr: 'le module Projets', en: 'the Projects module' },
  { x: -4.45, z: -1.35, h: .7, d: 'taches', fr: 'le module Tâches', en: 'the Tasks module' },
  { x: -2.15, z: -4.6, h: 1, d: 'agenda', fr: 'le module Agenda', en: 'the Calendar module' },
  { x: 2.15, z: -4.6, h: 1, d: 'rapports', fr: 'le module Rapports', en: 'the Reports module' },
  { x: 4.45, z: -1.35, h: .7, d: 'calculs', fr: 'le module Calculs', en: 'the Calculations module' },
  { x: 4.45, z: 2.15, h: .35, d: 'temps', fr: 'le module Temps', en: 'the Time module' },
];
const [PROJETS, TACHES, AGENDA, RAPPORTS, CALCULS, TEMPS] = [0, 1, 2, 3, 4, 5];
// Les trois demandes : services visités (choix de démonstration), case de l'écran, ce qui est dit à chaque passage.
const DEMANDES = {
  tache: { par: [PROJETS, TACHES], fr: 'La tâche a avancé.', en: 'Task moved forward.', part: { fr: 'Tâche : la capsule part vers la passerelle.', en: 'Task: the capsule heads for the gateway.' },
    dit: [{ fr: 'Projets : le bon projet est ouvert.', en: 'Projects: the right project is open.' }, { fr: 'Tâches : la tâche passe dans la colonne suivante.', en: 'Tasks: the task moves to the next column.' }] },
  temps: { par: [TEMPS, AGENDA, CALCULS], fr: 'Feuille de temps à jour.', en: 'Timesheet up to date.', part: { fr: 'Feuille de temps : la capsule part vers la passerelle.', en: 'Timesheet: the capsule heads for the gateway.' },
    dit: [{ fr: 'Feuilles de temps : les heures sont saisies.', en: 'Timesheets: the hours are entered.' }, { fr: 'Agenda : les jours travaillés sont vérifiés.', en: 'Calendar: the working days are checked.' }, { fr: 'Calculs : les totaux se font tout seuls.', en: 'Calculations: the totals add up on their own.' }] },
  projet: { par: [AGENDA, TACHES, RAPPORTS], fr: 'Projet à jour.', en: 'Project up to date.', part: { fr: 'Suivi de projet : la capsule part vers la passerelle.', en: 'Project tracking: the capsule heads for the gateway.' },
    dit: [{ fr: 'Agenda : les échéances sont relues.', en: 'Calendar: the deadlines are checked.' }, { fr: 'Tâches : les tâches finies sont comptées.', en: 'Tasks: the finished tasks are counted.' }, { fr: 'Rapports : l’avancement est tracé.', en: 'Reports: the progress is charted.' }] },
};
const SORTES = Object.keys(DEMANDES), NB = { fr: ['', 'Un module a', 'Deux modules ont', 'Trois modules ont'], en: ['', 'One module', 'Two modules', 'Three modules'] };
const COUPER = { fr: 'Couper le module Tâches', en: 'Shut off the Tasks module' };
const etroit = matchMedia('(max-width:860px) and (min-height:501px)');

export default {
  id: 'atrium', accent: '#c2388f',
  etiquettes: [
    { p: [1.45, 1.75, 3.2], plan: [0, 0, 2.95], fr: 'Un seul écran', en: 'A single screen' },
    { p: [-1.15, 1.3, .3], plan: [0, 0, -2.3], fr: 'Passerelle', en: 'Gateway' },
    { p: [5.5, 1.7, -2.2], plan: [5.3, 0, 1.15], cote: 1, fr: 'Un module par fonction', en: 'One module per feature' },
  ],
  essai: {
    titre: { fr: 'Suivez une demande, d’un module à l’autre', en: 'Follow a request from one module to the next' },
    invite: { fr: 'Cliquez sur un module pour couper sa vanne, puis envoyez une demande.', en: 'Click a module to close its valve, then send a request.' },
    get cadre() { return { c: [0, 1.15, -.3], az: 13, el: 33, f: 26, l: etroit.matches ? 14.4 : 12.8, h: 9.2 }; },      // au téléphone, un peu plus d'air
    commandes: [
      { id: 'tache', type: 'bouton', fr: 'Tâche', en: 'Task' },
      { id: 'temps', type: 'bouton', fr: 'Feuille de temps', en: 'Timesheet' },
      { id: 'projet', type: 'bouton', fr: 'Projet', en: 'Project' },
      { id: 'couper', type: 'bouton', ...COUPER },
    ],
  },
  construire(k) {
    const T = k.T, SANS = { traits: false }, { accent, sombre, blanc, beton } = k.mat, calme = matchMedia('(prefers-reduced-motion: reduce)');
    const vec = p => new T.Vector3(...p), borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = (x, a = 0, b = 1) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); };
    const poly = pts => new T.Shape(pts.map(p => new T.Vector2(...p)));
    const rect = (x, y, l, h) => poly([[x - l / 2, y - h / 2], [x + l / 2, y - h / 2], [x + l / 2, y + h / 2], [x - l / 2, y + h / 2]]);
    const cadre = (x, y, l, h, e) => { const f = rect(x, y, l, h), a = l / 2 - e, b = h / 2 - e; f.holes.push(new T.Path([[-a, -b], [-a, b], [a, b], [a, -b]].map(p => new T.Vector2(x + p[0], y + p[1])))); return f; };
    const trait = (x, y, u, v, e) => { const n = Math.hypot(u - x, v - y), a = (y - v) / n * e / 2, b = (u - x) / n * e / 2; return poly([[x - a, y - b], [u - a, v - b], [u + a, v + b], [x + a, y + b]]); };
    const anneau = (R, r) => { const s = new T.Shape().absarc(0, 0, R, 0, PI * 2); s.holes.push(new T.Path().absarc(0, 0, r, 0, PI * 2, true)); return s; };
    const relief = (f, h) => new T.ExtrudeGeometry(f, { depth: h, bevelEnabled: false, curveSegments: 6 });
    const brique = (l, h, p) => new T.BoxGeometry(l, h, p).translate(0, h / 2, 0);     // petite pièce à arêtes vives
    const incl = g => g.rotateX(-INC), suite = (n, f) => Array.from({ length: n }, (_, i) => f(i));
    const fondre = liste => {
      const P = [], N = []; for (const x of liste) { const g = x.index ? x.toNonIndexed() : x; for (const a of g.attributes.position.array) P.push(a); for (const a of g.attributes.normal.array) N.push(a); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
    };

    // ---- dessins des enseignes, dans une feuille de 1,5 x 1,25 : traits fixes, pièce de couleur, et sa pose (n : passages, q : 0 → 1 pendant l'animation)
    const saut = q => Math.sin(PI * borne(q)), entre = (a, b, q) => a + (b - a) * doux(q);
    const CASES = [[1, 1], [2, 2], [3, 0], [0, 2], [2, 0], [1, 2]], COL = [[-.5, -.42], [0, -.08], [.5, -.08]], ETAPES = [[-.3, .48], [-.08, .16], [.16, -.16], [.4, -.48]], OPS = [[-.38, .32], [.38, .32], [-.38, -.32], [.38, -.32]];
    // ep, em : épaisseur des traits fixes et de la pièce de couleur sur le pavillon ; sous : hauteur de la pile sous la feuille
    const DESSINS = {
      agenda: { ep: .07, em: .12, f: [rect(0, .52, 1.56, .24), ...suite(12, i => rect((i % 4 - 1.5) * .39, .19 - (i / 4 | 0) * .34, .27, .24))], a: rect(0, 0, .37, .33),
        pose(m, n, q) { const a = CASES[(n + 5) % 6], b = CASES[n % 6]; m.position.set((entre(a[0], b[0], q) - 1.5) * .39, .19 - entre(a[1], b[1], q) * .34, .12 * saut(q)); } },
      taches: { ep: .13, em: .17, f: [...[-.5, 0, .5].map(x => rect(x, .64, .44, .26)), ...[[-.5, .26], [-.5, -.08], [0, .26], [.5, .26]].map(([x, y]) => rect(x, y, .44, .28))], a: rect(0, 0, .44, .28),
        pose(m, n, q) { const a = COL[(n + 2) % 3], b = COL[n % 3]; m.position.set(entre(a[0], b[0], q), entre(a[1], b[1], q), .12 * saut(q)); } },
      // un planning : des barres en escalier, la barre de couleur descend d'étape en étape
      projets: { ep: .1, em: .16, f: [...ETAPES.map(([x, y]) => rect(x, y, .62, .2)), rect(-.72, 0, .06, 1.24)], a: rect(0, 0, .62, .21),
        pose(m, n, q) { const a = ETAPES[(n + 3) % 4], b = ETAPES[n % 4]; m.position.set(entre(a[0], b[0], q), entre(a[1], b[1], q), .01 + .12 * saut(q)); } },
      // les quatre opérations, et un cadre qui passe de l'une à l'autre
      calculs: { ep: .13, em: .17, f: [rect(-.38, .32, .4, .11), rect(-.38, .32, .11, .4), rect(.38, .32, .4, .11), trait(-.52, -.46, -.24, -.18, .11), trait(-.52, -.18, -.24, -.46, .11), rect(.38, -.24, .4, .1), rect(.38, -.42, .4, .1)], a: cadre(0, 0, .7, .6, .07),
        pose(m, n, q) { const a = OPS[(n + 3) % 4], b = OPS[n % 4]; m.position.set(entre(a[0], b[0], q), entre(a[1], b[1], q), .12 * saut(q)); } },
      // une feuille sous une pince, avec un cadran : l'aiguille avance d'un quart à chaque passage
      temps: { ep: .06, em: .13, sous: .1, f: [anneau(.6, .5), ...suite(12, i => { const a = i * PI / 6, r = i % 3 ? .43 : .38; return trait(Math.sin(a) * r, Math.cos(a) * r, Math.sin(a) * .47, Math.cos(a) * .47, i % 3 ? .035 : .06); }), rect(0, .12, .08, .3)], a: poly([[-.055, -.1], [-.055, .36], [0, .44], [.055, .36], [.055, -.1]]),
        pose(m, n, q) { m.position.set(0, 0, .02); m.rotation.z = -PI / 2 * (n + doux(q)); } },
      rapports: { ep: .24, em: .3, haut: 1.5, f: [rect(0, -.6, 1.5, .07), rect(-.55, -.36, .29, .42), rect(-.18, -.2, .29, .74), rect(.19, -.28, .29, .58)], a: rect(0, .5, .29, 1),
        pose(m, n, q, h = 1) { m.position.set(.56, -.565, .01); m.scale.set(1, .05 + entre(0, [1.08, .9, 1][n % 3] * h, q), 1); } },
    };

    // ---- la passerelle : socle, corps nervuré, plateau tournant à huit berceaux, cadran
    const C = [SX, SZ], st = (g, m, y, o, r) => k.fixe(g, m, [C[0], y, C[1]], r, o);
    st(k.cylindre(1.95, 1.95, .1, 32), 'beton', 0); st(k.cylindre(1.62, 1.62, .1, 28), 'sombre', .1, SANS);
    st(k.cylindre(1.42, 1.36, .74, 28), 'blanc', .2); st(k.cylindre(1.52, 1.52, .16, 32), 'beton', .94);
    st(k.galette(anneau(1.5, 1.3), .1, 9), 'sombre', 1.1, SANS);
    st(fondre(suite(24, i => new T.BoxGeometry(.09, .56, .07).translate(0, .28, 1.41).rotateY(i * PI / 12))), 'sombre', .3, SANS);
    const plateau = k.mobile(k.cylindre(1.27, 1.27, .08, 32), 'beton', [SX, 1.1, SZ]);
    const creux = k.piece(fondre(suite(8, i => fondre([new T.BoxGeometry(.05, .1, .5).translate(-.23, 0, RB), new T.BoxGeometry(.05, .1, .5).translate(.23, 0, RB)]).rotateY(i * PI / 4))), 'sombre', SANS); creux.position.y = .12; plateau.add(creux);
    st(k.cylindre(.3, .24, .62, 20), 'blanc', 1.18); st(k.cylindre(.46, .46, .1, 28), 'sombre', 1.8);
    st(fondre(suite(8, i => new T.BoxGeometry(.03, .02, .1).translate(0, 0, .38).rotateY(i * PI / 4))), 'blanc', 1.905, SANS);
    const aiguille = k.mobile(k.galette(poly([[-.06, .1], [.06, .1], [.02, -.4], [-.02, -.4]]), .05).rotateY(PI), 'accent', [SX, 1.92, SZ], undefined, SANS);

    // ---- les pavillons : muret, toit incliné qui porte l'enseigne, faîte plat où arrive le tube
    const LP = 2.1, LE = 1.72, FAITE = .5, DP = LE * SI + FAITE, HE = LE * CI;
    const coin = (h, l, L, f, larg = 0) => k.galette(poly([[0, 0], [0, h], [L * SI, h + L * CI], [L * SI + f, h + L * CI], [L * SI + f, 0]]), l, 1).rotateX(PI / 2).rotateY(PI / 2).translate(-l / 2 + larg, 0, 0);
    const EP = .05, HAUT_E = .86, ECH = 1.12, gLueur = relief([cadre(0, HAUT_E, 1.94, 1.66, .07)], .1), gVolet = fondre(suite(9, i => relief(rect(0, -.085 - i * .17, 1.86, .15), .05)));
    const gLevier = fondre([new T.BoxGeometry(.08, .4, .05).translate(0, .13, 0), new T.CylinderGeometry(.07, .07, .1, 10).rotateX(PI / 2)]);
    const pav = SERVICES.map((s, i) => {
      const zf = s.z + DP / 2, d = DESSINS[s.d], zi = zf - LE * SI - FAITE / 2, yf = s.h + HE;
      k.fixe(brique(LP + .2, .08, DP + .2), 'sombre', [s.x, 0, s.z], undefined, SANS);
      k.fixe(coin(s.h, LP, LE, FAITE), 'beton', [s.x, .06, zf]);
      const g = new T.Group(); g.position.set(s.x, s.h + .06, zf); g.rotation.x = -INC; k.corps.add(g);
      const P = [s.x, s.h + .06, zf], ES = EP + (d.sous || 0), sur = (g, m, o) => k.fixe(incl(g), m, P, undefined, o);
      sur(relief(rect(0, HAUT_E, 1.84, 1.56), EP).translate(0, 0, ES - EP), 'blanc');
      sur(relief(d.f, d.ep).scale(ECH, ECH, 1).translate(0, HAUT_E, ES), 'sombre');
      // ce qui rend chaque pavillon reconnaissable de loin : une reliure, une pile de feuilles sous une pince
      if (s.d === 'agenda') sur(fondre([-.66, -.22, .22, .66].map(x => new T.TorusGeometry(.13, .035, 3, 9).rotateY(PI / 2).translate(x, HAUT_E + .8, ES))), 'sombre', SANS);
      if (d.sous) { [-.09, .07].forEach((a, j) => sur(relief(rect(0, 0, 1.98, 1.58), .04).rotateZ(a).translate(0, HAUT_E, j * .05), 'blanc')); sur(relief([rect(0, HAUT_E + .78, .74, .2), rect(0, HAUT_E + .93, .3, .14)], .16).translate(0, 0, ES), 'sombre'); }
      for (const c of [-1, 1]) for (let j = 0; j < 2; j++) k.fixe(new T.BoxGeometry(.03, .06, .62).translate(0, .03, 0), 'sombre', [s.x + c * LP / 2, .26 + j * .17, zf - 1.05], undefined, SANS);   // ouïes
      k.fixe(k.cylindre(.33, .33, .1, 14), 'sombre', [s.x, yf + .05, zi]);                                          // embase du tube
      const motif = k.piece(relief(d.a, d.em), 'accent', SANS), pose = new T.Group(); pose.position.set(0, HAUT_E, ES); pose.scale.set(ECH, ECH, 1); pose.add(motif); g.add(pose);
      const lueur = k.piece(gLueur, 'sombre', SANS); lueur.position.z = ES - EP; g.add(lueur);
      const volet = k.piece(gVolet, 'sombre', SANS); volet.position.set(0, HAUT_E + .77, ES + Math.max(d.ep, d.em - .06) + .03); g.add(volet);
      k.fixe(brique(.3, .24, .16), 'sombre', [s.x, yf + .34, zi + .27], undefined, SANS);                          // boîtier de la vanne
      const levier = k.mobile(gLevier, 'accent', [s.x, yf + .46, zi + .38], undefined, SANS);
      return { s, d, motif, lueur, volet, levier, zi, yi: yf + .06, n: 0, q: 9, lit: 0, coupe: false, f: 0, dans: null, libre: true };
    });

    // Le jour, le plexi standard se perd sur le carton clair : celui des tubes est fumé, dense sur les bords (cette parcelle seulement).
    const { verre: plexi } = k.mat, base = plexi.onBeforeCompile, corps = '(.17 + .5 * pow(1. - vue, 1.5))';
    plexi.onBeforeCompile = (s, r) => { base(s, r); s.fragmentShader = s.fragmentShader.replace('.07 + .3 * pow(1. - vue, 5.)', corps).replace('vec3(.02, .03, .03)', 'vec3(.19, .24, .31) * ' + corps); }; plexi.customProgramCacheKey = () => 'maquette-tube';

    // ---- les tubes : courbe, table de points à pas égal, colliers et potences
    const port = (a, r, y = YC) => [SX + Math.sin(a) * r, y, SZ + Math.cos(a) * r], R = .25, axeZ = new T.Vector3(0, 0, 1), reseau = [];
    const tracer = (pts, de, a, n) => {              // de, a : début et fin du verre, en longueur (négatif : depuis la fin)
      const c = new T.CatmullRomCurve3(pts.map(vec)), L = c.getLength(), m = 64, P = c.getSpacedPoints(m), fin = a <= 0 ? L + a : a;
      const verre = new T.CatmullRomCurve3(suite(n + 1, i => c.getPointAt((de + (fin - de) * i / n) / L)));
      const g = new T.TubeGeometry(verre, n, R, 9), A = g.attributes.position; k.fixe(g, 'verre', undefined, undefined, SANS);
      // un rail court sous chaque tube : de loin, c'est lui qui dessine le réseau
      let j = 0; for (let i = 1; i < 9; i++) if (A.getY(20 + i) < A.getY(20 + j)) j = i;
      reseau.push(new T.TubeGeometry(new T.CatmullRomCurve3(suite(n + 1, i => new T.Vector3().fromBufferAttribute(A, i * 10 + j))), n, .042, 3));
      const nb = Math.round((fin - de) / 1.9);
      for (let i = 0; i <= nb; i++) { const s = de + (fin - de) * i / nb, p = c.getPointAt(s / L); reseau.push(new T.TorusGeometry(R + .005, .026, 3, 10).applyQuaternion(new T.Quaternion().setFromUnitVectors(axeZ, c.getTangentAt(s / L))).translate(p.x, p.y, p.z)); }
      return { L, P, m, potence(i, cote) {           // un poteau à côté du tube, un bras jusqu'au collier
        const s = de + (fin - de) * i / nb, p = c.getPointAt(s / L), t = c.getTangentAt(s / L), l = Math.hypot(t.x, t.z) || 1, x = p.x + t.z / l * cote, z = p.z - t.x / l * cote, y = p.y + .06;
        k.fixe(k.cylindre(.045, .045, y, 6), 'beton', [x, 0, z], undefined, SANS); k.fixe(k.cylindre(.16, .16, .05, 8), 'sombre', [x, 0, z], undefined, SANS);
        const b = Math.abs(cote) - R; k.fixe(new T.BoxGeometry(b, .07, .07), 'beton', [x - t.z / l * Math.sign(cote) * b / 2, y - .06, z + t.x / l * Math.sign(cote) * b / 2], [0, Math.atan2(t.x, t.z), 0], SANS);
      } };
    };
    const lire = (r, s, p, v) => { const f = borne(s / r.L) * r.m, i = Math.min(r.m - 1, f | 0), a = r.P[i], b = r.P[i + 1]; p.lerpVectors(a, b, f - i); v.subVectors(b, a).normalize(); };
    const ANGLES = [-1.02, -1.75, -2.72, 2.72, 1.75, 1.02], ENTREE = 6, SORTIE = 7; ANGLES[ENTREE] = -.42; ANGLES[SORTIE] = .42;
    const routes = pav.map((v, i) => {
      const a = ANGLES[i], c = Math.sign(v.s.x), { x } = v.s, { zi: z, yi: y } = v, d = port(a, RB), e = port(a, 1.45), bas = [[x, y + .75, z], [x, y + .25, z], [x, y - .5, z]];
      const r = tracer(i === 2 || i === 3 ? [d, e, [c * .62, 1.75, SZ - 2], [c * .6, 2.75, SZ - 3], [c * .95, 3.35, z + .25], [c * 1.6, 3.4, z], ...bas]
        : [d, e, port(a, 1.95, 1.62), [(port(a, 2)[0] + x) / 2, y + 1.05, (port(a, 2)[2] + z) / 2], [x - c * .55, y + 1.28, z - (z - port(a, 2)[2]) * .1], ...bas], .62, -.5, 22);
      r.potence(1, i % 2 ? .5 : -.5); return r;
    });
    const guichet = (c, a) => tracer([[c * 2.2, 1.06, 3.85], [c * 2.2, 1.06, 2.85], [c * 2.12, 1.32, 2.15], [c * 1.5, 1.62, 1.45], port(a, 1.9, 1.5), port(a, 1.45), port(a, RB)], .95, -.62, 16);
    const aller = guichet(-1, ANGLES[ENTREE]), retour = guichet(1, ANGLES[SORTIE]); aller.potence(1, -.5); retour.potence(1, .5);
    { const g = fondre(reseau); g.setAttribute('aD', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(.8), 1)); const m = k.piece(g, 'sombre', SANS); m.raycast = () => {}; k.corps.add(m); }      // rails et colliers ne gênent pas le clic sur ce qui est derrière
    for (const a of ANGLES) k.fixe(brique(.5, .3, .16), 'beton', port(a, 1.41, 1.04), [0, a, 0], SANS);              // sellettes des bouches

    // ---- le guichet unique : pupitre, écran, trappe de départ et bac de retour
    const LG = 3.35, LS = 1.8, HG = .42, ZG = 4.35, G = [0, HG + .06, ZG];
    k.fixe(brique(LG + .16, .08, LS * SI + .5), 'sombre', [0, 0, ZG - LS * SI / 2 - .17], undefined, SANS);
    k.fixe(coin(HG, LG, LS, .34), 'blanc', [0, .06, ZG]);
    k.fixe(incl(relief(rect(0, .9, 3.2, 1.7), .05)), 'sombre', G); k.fixe(incl(relief(rect(0, .9, 3.06, 1.56), .012).translate(0, 0, .05)), 'ecran', G, undefined, SANS);
    k.fixe(brique(2.3, .06, .05), 'beton', [0, .24, ZG + .01], undefined, SANS);
    for (const c of [-1, 1]) {
      k.fixe(k.boite(.86, .74, 2.1), 'blanc', [c * 2.2, .06, 3.3]); k.fixe(brique(.96, .08, 2.2), 'sombre', [c * 2.2, 0, 3.3], undefined, SANS);
      k.fixe(brique(.62, .05, 1.25), 'sombre', [c * 2.2, .8, 3.65], undefined, SANS);
      for (const x of [-.27, .27]) k.fixe(brique(.07, .2, 1.25), 'beton', [c * 2.2 + x, .82, 3.65], undefined, SANS);
      k.fixe(k.boite(.72, .62, .2), 'beton', [c * 2.2, .8, 2.86]);
    }
    k.fixe(k.galette(poly([[-.2, -.12], [.2, -.12], [0, .16]]), .03).rotateX(PI / 2), 'accent', [-2.2, .45, 4.35], undefined, SANS);    // sens : départ, retour
    k.fixe(k.galette(poly([[-.2, .12], [.2, .12], [0, -.16]]), .03).rotateX(PI / 2), 'accent', [2.2, .45, 4.35], undefined, SANS);
    // l'écran : bandeau, menu, et trois cases qui attendent leur réponse
    const ecran = new T.Group(); ecran.position.set(...G); ecran.rotation.x = -INC; k.corps.add(ecran);
    const surE = (f, m, h = .015) => k.fixe(incl(relief(f, h).translate(0, 0, .062)), m, G, undefined, SANS), XP = [-.79, .15, 1.09], YP = .74;
    surE([rect(-1.02, 1.5, .8, .1), rect(1.2, 1.5, .4, .1)], 'blanc'); surE([rect(-1.4, .82, .012, 1.24), ...suite(5, i => rect(-1.4, 1.2 - i * .2, .1, .1)), ...XP.map(x => cadre(x, YP, .88, 1.1, .02)), ...XP.map(x => rect(x - .16, YP + .42, .42, .06))], 'beton'); surE([rect(-1.4, 1.5, .12, .12)], 'accent');
    const cases = ['taches', 'temps', 'rapports'].map((nom, i) => {
      const d = DESSINS[nom], g = new T.Group(), fond = k.piece(relief(d.f, .03), 'blanc'), motif = k.piece(relief(d.a, .09), 'accent', SANS);
      fond.castShadow = motif.castShadow = false; g.add(fond, motif); g.position.set(XP[i], YP - .1, .065); ecran.add(g);
      const attente = k.piece(relief(suite(3, j => rect((j - 1) * .17, 0, .1, .1)), .02), 'beton', SANS); attente.castShadow = false; attente.position.set(XP[i], YP - .1, .065); ecran.add(attente);
      return { d, g, motif, attente, plein: true, e: 1, n: i, q: 9 };
    });

    // ---- les capsules : six en route au plus, une toujours prête dans la trappe
    const gCorps = new T.CylinderGeometry(.175, .175, .44, 14).rotateX(PI / 2), gFeutre = fondre([-1, 1].map(c => new T.CylinderGeometry(.21, .21, .09, 14).rotateX(PI / 2).translate(0, 0, c * .22)));
    const capsule = () => { const m = k.mobile(gCorps, 'accent'); m.add(k.piece(gFeutre, 'sombre', SANS)); return m; };
    const capsules = suite(6, () => ({ m: capsule(), actif: false })), prete = capsule(), bague = k.mobile(new T.CylinderGeometry(.19, .19, .15, 14).rotateX(PI / 2), 'blanc', undefined, undefined, SANS); prete.position.set(...aller.P[0].toArray());

    // ---- zones cliquables, jamais dessinées : au plus près des pièces, pour laisser entre elles de la plaque où attraper la maquette
    const invisible = new T.MeshBasicMaterial({ visible: false }), zone = (nom, g, x, y, z) => { const m = new T.Mesh(g, invisible); m.position.set(x, y, z); m.userData.touche = { nom }; k.corps.add(m); };
    pav.forEach(({ s, zi }, i) => { zone(i, coin(s.h + .5, LP + .16, LE, FAITE + .2), s.x, 0, s.z + DP / 2 + .15); zone(i, brique(.8, 1.1, .9), s.x, s.h + HE, zi + .15); });
    zone('passerelle', k.cylindre(1.6, 1.55, 2.05, 16), SX, 0, SZ); zone('guichet', coin(HG + .3, LG, LS, .5), 0, 0, ZG + .1); for (const c of [-1, 1]) zone('guichet', brique(1, 1.4, 2.25), c * 2.2, 0, 3.3);

    // ---- simulation
    let theta = 0, op = null, vise = 0, file = [], ordre = 0, suivie = null, tSim = -1, ageTrappe = 9, rythme = 1, muet = 0, prochain = 0, appui = null, agi = false, info = 0;   // agi : le visiteur a lancé quelque chose ; info : durée d'une consigne
    const enRoute = q => capsules.filter(c => c.actif && c.q === q).length, dire = (c, m) => { if (c.main && c === suivie && muet <= 0) k.dire(m); };
    const tour = x => x - 2 * PI * Math.round(x / (2 * PI)), libres = () => suite(8, i => i).filter(i => !capsules.some(c => c.actif && c.place === i));
    const debuter = () => {
      capsules.forEach(c => c.actif = false); pav.forEach((v, i) => Object.assign(v, { n: i, q: 9, lit: 0, coupe: false, f: 0, dans: null, libre: true })); cases.forEach((c, i) => Object.assign(c, { plein: true, e: 1, n: i, q: 9 }));
      agi = false; theta = vise = 0; op = suivie = null; file = []; ordre = 0; ageTrappe = 9; rythme = 1; muet = 0; aiguille.rotation.y = 0;
    };
    const prendre = () => {                          // première action : les capsules de la démonstration s'effacent, la place est libre pour celle du visiteur
      if (agi) return; agi = true; info = 0; file = []; op = null; ageTrappe = 9; pav.forEach(x => x.libre = true); cases.forEach(x => x.plein = true);
      for (const c of capsules) if (c.actif) { c.actif = c.etat !== 'dedans'; Object.assign(c, { etat: 'efface', a: 0, p: -1, place: -1, q: null, reste: [] }); }
    };
    const demander = (q, main) => { if (file.length >= FILE) return false; file.push({ q, main }); return true; };
    const lancer = () => {                           // la première demande possible part ; les autres patientent au guichet
      const c = capsules.find(x => !x.actif), i = file.findIndex(d => enRoute(d.q) < MAX); if (ageTrappe < .42 || !c || i < 0 || !agi && capsules.filter(x => x.actif).length > 1) return;
      const [d] = file.splice(i, 1);
      Object.assign(c, { actif: true, q: d.q, main: d.main, reste: [...DEMANDES[d.q].par], etat: 'aller', s: 0, a: 0, place: -1, p: -1, rang: ++ordre, dit: false }); ageTrappe = 0;
      const e = cases[SORTES.indexOf(d.q)]; if (d.main) { e.plein = false; suivie = c; }
    };
    const rentrer = c => {                           // la réponse arrive : la case de l'écran se remplit
      c.actif = false; const e = cases[SORTES.indexOf(c.q)], D = DEMANDES[c.q], n = D.par.length; e.plein = c.main || !capsules.some(o => o.actif && o.main && o.q === c.q); e.n++; e.q = 0;
      if (c === suivie) suivie = capsules.filter(o => o.actif && o.main).sort((a, b) => a.rang - b.rang)[0] || null;
      if (c.main) { muet = 0; k.dire({ fr: `${D.fr} ${NB.fr[n]} travaillé, vous n’avez vu qu’un écran.`, en: `${D.en} ${NB.en[n]} worked, but you only saw one screen.` }); }
    };
    const choisir = () => {                          // le plateau sert une capsule à la fois, la plus ancienne d'abord
      const l = capsules.filter(c => c.actif && (c.etat === 'bouche' || c.etat === 'posee')).sort((a, b) => a.rang - b.rang);
      for (const c of l.sort((a, b) => (b.etat === 'bouche') - (a.etat === 'bouche'))) {
        let port, i = c.place;
        if (c.etat === 'bouche') { port = c.p < 0 ? ENTREE : c.p; const L = libres(); if (!L.length) continue; i = L.reduce((a, b) => Math.abs(tour(ANGLES[port] - b * PI / 4 - theta)) < Math.abs(tour(ANGLES[port] - a * PI / 4 - theta)) ? b : a); }
        else if (!c.reste.length) port = SORTIE;
        else { port = c.reste.find(p => !pav[p].coupe); if (port !== undefined && !pav[port].libre) continue; if (port === undefined) { if (!c.dit) { c.dit = true; const s = pav[c.reste[0]].s; if (c.main) { muet = 2; k.dire({ fr: `La capsule attend dans la passerelle : il manque ${s.fr}. Rouvrez la vanne.`, en: `The capsule waits in the gateway: ${s.en} is shut off. Reopen the valve.` }); } } continue; } }
        const d = tour(ANGLES[port] - i * PI / 4 - theta); op = { c, port, i, de: theta, d, dur: .12 + Math.abs(d) / 4.6, a: 0 }; vise = port; if (c.etat === 'bouche') c.place = i; else if (port < 6) pav[port].libre = false; return;
      }
    };
    const avancer = dt => {
      const nb = capsules.filter(c => c.actif).length, but = !agi ? .95 : nb + file.length > 3 ? 1.5 : 1.12; rythme += (but - rythme) * Math.min(1, 4 * dt); const d = dt * rythme;
      ageTrappe += d; muet -= dt; lancer(); if (!op) choisir();
      if (op) {
        op.a += d; const { c } = op; theta = op.de + op.d * doux(op.a / op.dur);
        if (op.a >= op.dur && !op.va) { op.va = true; if (c.etat === 'bouche') c.etat = 'entre'; else { c.etat = op.port === SORTIE ? 'retour' : 'va'; c.p = op.port; c.s = 0; c.dit = false; if (op.port === SORTIE && !agi) cases[SORTES.indexOf(c.q)].plein = false; } }   // en démonstration, la case ne se vide qu'au retour : l'écran reste parlant
        if (op.va && (c.etat === 'posee' || (c.etat === 'va' || c.etat === 'retour') && c.s > BOUCHE)) { if (c.etat !== 'posee') c.place = -1; op = null; }
      }
      for (const c of capsules) {
        if (!c.actif) continue; const v = c.p < 0 ? null : pav[c.p];
        if (c.etat === 'aller') { let max = aller.L - BOUCHE; for (const o of capsules) if (o.actif && o !== c && o.p < 0 && o.rang < c.rang && (o.etat === 'aller' || o.etat === 'bouche' || o.etat === 'entre')) max = Math.min(max, o.s - ECART); c.a += d; c.s = Math.max(c.s, Math.min(max, c.s + V * d * doux(c.a, -.1, .5))); if (c.s >= aller.L - BOUCHE - .001) c.etat = 'bouche'; }
        else if (c.etat === 'entre') { if (c.p < 0 ? (c.s += 3 * d) >= aller.L : (c.s -= 3 * d) <= 0) { c.etat = 'posee'; if (v) v.libre = true; c.p = -1; } }
        else if (c.etat === 'va') { if ((c.s += V * d) >= routes[c.p].L) { c.etat = 'dedans'; c.a = 0; v.lit = 1; v.q = 0; v.n++; const D = DEMANDES[c.q]; dire(c, D.dit[D.par.indexOf(c.p)]); } }
        else if (c.etat === 'dedans') { v.lit = 1; if ((c.a += d) >= TRAVAIL) { c.reste = c.reste.filter(p => p !== c.p); c.etat = 'revient'; c.s = routes[c.p].L; } }
        else if (c.etat === 'revient') { if ((c.s -= V * d) <= BOUCHE) { c.s = BOUCHE; c.etat = 'bouche'; } }
        else if (c.etat === 'retour') { if ((c.s += V * d * (1 - .75 * doux(c.s, retour.L - 1.4, retour.L))) >= retour.L - .01) { c.etat = 'fin'; c.a = 0; } }
        else if (c.etat === 'fin') { if ((c.a += d) > .3) rentrer(c); }
        else if (c.etat === 'efface' && (c.a += dt) > .3) c.actif = false;
      }
      for (const v of pav) { v.q += d / .8; v.lit = Math.max(0, v.lit - d / .7); v.f += (((v.coupe && v.libre) ? 1 : 0) - v.f) * Math.min(1, 9 * dt); }   // une capsule engagée finit son trajet avant que la vanne ne se ferme
      for (const e of cases) { e.q += d / .8; e.e += ((e.plein ? 1 : 0) - e.e) * Math.min(1, 9 * dt); }
      aiguille.rotation.y += tour(ANGLES[vise] - aiguille.rotation.y) * Math.min(1, 9 * dt);
    };

    const p = new T.Vector3(), v = new T.Vector3();
    const montrer = t => {
      plateau.rotation.y = theta;
      for (const c of capsules) {
        const m = c.m; if (!(m.visible = c.actif)) continue; let e = 1;
        if (c.etat === 'efface') { e = 1 - doux(c.a, 0, .3); p.copy(m.position); v.set(0, 0, 1).applyQuaternion(m.quaternion); }
        else if (c.etat === 'posee') { const a = theta + c.place * PI / 4; p.set(...port(a, RB)); v.set(Math.sin(a), 0, Math.cos(a)); }
        else { const dehors = c.p < 0 && c.etat !== 'retour' && c.etat !== 'fin'; lire(c.etat === 'fin' || c.p === SORTIE ? retourInverse : dehors ? aller : routes[c.p], c.s, p, v); if (c.etat === 'fin') e = 1 - doux(c.a, .05, .3); }
        m.visible = c.etat !== 'dedans' && e > .02; m.position.copy(p); m.quaternion.setFromUnitVectors(axeZ, v); m.scale.setScalar(Math.max(e, .01));
      }
      if (bague.visible = !!suivie?.actif && suivie.m.visible) { bague.position.copy(suivie.m.position); bague.quaternion.copy(suivie.m.quaternion); bague.scale.copy(suivie.m.scale); }      // la demande suivie porte une bague claire
      const e = doux(ageTrappe, .35, .7); prete.visible = e > .02; prete.scale.setScalar(Math.max(e, .01));
      for (const x of pav) {
        x.lueur.material = x.lit > 0 ? accent : sombre; x.motif.material = x.f > .5 ? beton : accent; x.d.pose(x.motif, x.n, x.q, x.d.haut); x.motif.scale.z = 1 - .6 * x.f;
        x.volet.visible = x.f > .02; x.volet.scale.y = Math.max(.02, x.f); x.levier.rotation.z = -PI / 2 * x.f; x.levier.material = x.f > .5 ? blanc : accent;
      }
      cases.forEach((x, i) => { x.g.visible = x.e > .03; x.g.scale.set(.54 * x.e, .54 * x.e, 1); x.d.pose(x.motif, x.n, x.q); x.attente.visible = x.e < .5; });
    };
    // le tube de retour est tracé du bac vers la passerelle : la capsule le lit à l'envers
    const retourInverse = { L: retour.L, m: retour.m, P: [...retour.P].reverse() };

    // ---- ce que fait le visiteur
    const boutonVanne = () => { const F = pav.filter(x => x.coupe); k.regler('couper', !F.length ? COUPER : F.length > 1 ? { fr: 'Tout rouvrir', en: 'Reopen all' } : { fr: `Rouvrir ${F[0].s.fr}`, en: `Reopen ${F[0].s.en}` }); };
    const envoyer = q => {
      prendre(); muet = 0; if (!demander(q, true)) return k.dire({ fr: 'Le guichet est plein : laissez revenir une capsule.', en: 'The desk is full: let a capsule come back first.' });
      const bloque = DEMANDES[q].par.some(i => pav[i].coupe), n = enRoute(q) + file.filter(d => d.q === q).length;
      k.dire(n > MAX && bloque ? { fr: 'Demande gardée au guichet : deux capsules pareilles attendent déjà.', en: 'Request kept at the desk: two like it are already waiting.' } : DEMANDES[q].part);
    };
    // À la réouverture, la première demande qui attendait redevient celle que l'on suit : le panneau raconte la suite.
    const attente = F => { const l = capsules.filter(c => c.actif && c.main && c.reste.some(i => F.includes(i))).sort((a, b) => a.rang - b.rang); if (l.length) suivie = l[0]; muet = 1; return l.length; };
    const vanne = i => {
      prendre(); const x = pav[i], n = x.coupe ? attente([i]) : 0, vide = !capsules.some(c => c.actif && c.main); x.coupe = !x.coupe; boutonVanne(); if (x.coupe) { muet = 2.4; capsules.forEach(c => c.dit = false); }
      k.dire(pav.every(v => v.coupe) ? { fr: 'Tous les modules sont coupés. Rouvrez une vanne pour relancer.', en: 'Every module is shut off. Reopen a valve to get going again.' } : x.coupe ? vide ? { fr: `Vanne fermée sur ${x.s.fr}. Envoyez une demande : les autres modules continuent.`, en: `Valve closed on ${x.s.en}. Send a request: the other modules keep running.` }
        : { fr: `Vanne fermée sur ${x.s.fr}. Les autres modules continuent.`, en: `Valve closed on ${x.s.en}. The other modules keep running.` }
        : { fr: `Vanne rouverte sur ${x.s.fr}.${['', ' La demande repart.'][n] ?? ' Les demandes repartent.'}`, en: `Valve reopened on ${x.s.en}.${['', ' The request moves on.'][n] ?? ' The requests move on.'}` });
    };
    const couper = () => {
      const F = pav.map((x, i) => i).filter(i => pav[i].coupe); if (F.length < 2) return vanne(F[0] ?? TACHES);
      const n = attente(F); F.forEach(i => pav[i].coupe = false); boutonVanne(); k.dire(n ? { fr: 'Toutes les vannes sont rouvertes. Ce qui attendait repart.', en: 'All valves are open again. Whatever was waiting moves on.' } : { fr: 'Toutes les vannes sont rouvertes.', en: 'All valves are open again.' });
    };
    const conseil = m => { if (agi) muet = 2.4; else { k.enMain = false; info = 7; } k.dire(m); };                     // un simple mot : la démonstration garde la main
    const demoAller = (t, dt) => { const a = Math.floor(t / PAS), b = Math.floor((t - dt) / PAS); if (!agi && a !== b && !file.length) demander(SORTES[a % 3], false); };

    return {
      maj(t, dt) {
        if (info > 0 && (info -= dt) <= 0) k.dire(null);
        if (agi && calme.matches) {             // mouvement réduit : on passe d'un coup au résultat, puis plus rien ne bouge
          for (let i = 0; i < 1500 && (i < 40 || op || file.length || capsules.some(c => c.actif && (c.etat !== 'posee' || !c.reste.every(p => pav[p].coupe)))); i++) { avancer(.05); if (i > 40 && !op && file.every(d => enRoute(d.q) >= MAX) && capsules.every(c => !c.actif || c.etat === 'posee' && c.reste.length && c.reste.every(p => pav[p].coupe))) break; }
        } else {
          const T = t + PHASE + 3 * PAS * 9;
          if (!agi && Math.abs(t - tSim - dt) > .002) { debuter(); for (let i = AVANCE / .05; i > 0; i--) { demoAller(T - dt - (i - 1) * .05, .05); avancer(.05); } }
          demoAller(T, dt); avancer(dt);
        }
        tSim = t; montrer(t);
      },
      agir(id) { id === 'couper' ? couper() : envoyer(id); },
      // On agit au relâchement, si le doigt n'a pas glissé : un défilement de page n'envoie rien. Le dernier doigt posé compte seul.
      toucher(piece, point, phase, id = 0) {
        if (phase === 'bas') { appui = { nom: piece.userData.touche.nom, p: point, id }; return true; }
        if (appui?.id !== id) return;
        if (phase === 'glisse') { if (!point || point.distanceTo(appui.p) > .5) { appui = null; conseil({ fr: 'Pour tourner la maquette, faites-la glisser par la plaque, entre les pavillons.', en: 'To turn the model, drag it by its base plate, between the pavilions.' }); } return; }
        if (phase === 'haut') {
          const { nom } = appui;
          if (nom === 'guichet') envoyer(SORTES[prochain++ % 3]);
          else if (nom === 'passerelle') conseil({ fr: 'La passerelle lit chaque demande et l’envoie au bon module.', en: 'The gateway reads each request and sends it to the right module.' });
          else vanne(nom);
        }
        appui = null;
      },
      repos() { debuter(); tSim = -1; appui = null; info = prochain = 0; boutonVanne(); k.dire(null); },   // la démonstration reprend de zéro, écran complet
    };
  },
};
