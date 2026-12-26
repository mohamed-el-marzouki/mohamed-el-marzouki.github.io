// Rōnin : un col en carton découpé, une moto que l'on conduit, sa trace GPS qui s'enregistre derrière elle.
// Distance, vitesse et inclinaison viennent de la géométrie de la route (longueur, courbure), à une échelle de démonstration.
const PAS = .42, NIV = 10, SOMMET = PAS * NIV;           // épaisseur d'une couche, nombre de couches
const L = .64;                                           // largeur de la chaussée
const lisse = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

// Tracé vu de dessus, du garage au sommet.
const LACETS = [[-5, 3.45], [-3.2, 3.45], [-1.6, 3.5], [.6, 3.55], [2.9, 3.25], [4.2, 2.75], [4.35, 1.95], [3.3, 1.55], [1.2, 1.75], [-1, 1.8],
  [-2.8, 1.5], [-3.65, .9], [-3.1, .2], [-1.6, .15], [.4, .4], [1.9, .15], [2.6, -.5], [2, -1.15], [.4, -1.15], [-1.3, -1.05], [-2.5, -1.45], [-2.75, -2.2], [-2.1, -2.75], [-1, -2.75]];

// Échantillonne la route tous les ~0,13 : x, z, altitude, tangente. Le lissage arrondit les épingles.
function tracer(T) {
  const c = new T.CatmullRomCurve3(LACETS.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal');
  const n = 210; let q = c.getSpacedPoints(n);
  for (let k = 0; k < 14; k++) q = q.map((p, i) => i && i < n ? new T.Vector3((q[i - 1].x + 2 * p.x + q[i + 1].x) / 4, 0, (q[i - 1].z + 2 * p.z + q[i + 1].z) / 4) : p);
  const S = [0]; for (let i = 1; i <= n; i++) S.push(S[i - 1] + q[i].distanceTo(q[i - 1]));
  const long = S[n], R = q.map((p, i) => {
    const a = q[Math.max(0, i - 1)], b = q[Math.min(n, i + 1)], l = a.distanceTo(b);
    return { x: p.x, z: p.z, y: SOMMET * Math.min(1, Math.max(0, (S[i] - 3.4) / (long - 5.1))), dx: (b.x - a.x) / l, dz: (b.z - a.z) / l };
  });
  return { R, long };
}

// Altitude du terrain : massif à deux sommets, recalé sur la route là où elle passe.
function relief(R) {
  const bosse = (x, z, a, b, r, h) => h * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (r * r));
  const base = (x, z) => bosse(x, z, -.9, -3, 2.7, 4.3) + bosse(x, z, 3.9, -3.8, 1.9, 2.75) + bosse(x, z, -4.9, -3.4, 1.7, 1.5) + bosse(x, z, 1, .2, 3.4, .9)
    + .16 * Math.sin(x * 1.9 + z * .8) + .13 * Math.sin(z * 2.3 - x * 1.1 + 1) - .1;
  const ecart = R.map(p => p.y - base(p.x, p.z));
  return (x, z) => {
    let sw = .06, sv = 0, plafond = 1e9;                   // plafond : le terrain ne recouvre jamais la chaussée
    for (let i = 0; i < R.length; i++) {
      const d = (R[i].x - x) ** 2 + (R[i].z - z) ** 2, w = 1 / (d * d + .002);
      sw += w; sv += w * ecart[i];
      plafond = Math.min(plafond, R[i].y + 7 * Math.max(0, Math.sqrt(d) - L * .5 - .06) ** 2);
    }
    let h = Math.min(base(x, z) + sv / sw, plafond);
    h = Math.max(h, (SOMMET + .02) * (1 - lisse(.95, 1.9, Math.hypot(x + 1.1, z + 2.8))));   // plateau du sommet
    const g = Math.hypot(Math.max(0, x + 1.7), Math.max(0, 2.4 - z));                        // terrain plat devant le garage
    h -= 3 * (1 - lisse(0, .9, g));
    return h - bosse(x, z, -.5, 2.45, .6, .45) - bosse(x, z, 4.75, 2.3, .4, .3) + .001;       // deux creux : évite des miettes de couche contre la route
  };
}

// Courbes de niveau : marching squares sur une grille, puis simplification.
const X0 = -5.4, Z0 = -5.4, D = .12, NX = 91, NZ = 79;            // bloc découpé net, comme une vraie maquette de relief
function courbes(G, niveau) {
  const v = (i, j) => (i < 0 || j < 0 || i >= NX || j >= NZ ? -1e6 : G[j * NX + i]) - niveau;
  const suite = new Map(), pts = new Map();
  const croise = (i, j, ax) => {                           // point de passage sur une arête de la grille
    const id = ax + ',' + i + ',' + j;
    if (!pts.has(id)) { const a = v(i, j), b = ax ? v(i, j + 1) : v(i + 1, j), t = a / (a - b); pts.set(id, [X0 + D * (i + (ax ? 0 : t)), Z0 + D * (j + (ax ? t : 0))]); }
    return id;
  };
  for (let j = -1; j < NZ; j++) for (let i = -1; i < NX; i++) {
    const c = [v(i, j) >= 0, v(i + 1, j) >= 0, v(i + 1, j + 1) >= 0, v(i, j + 1) >= 0];
    const A = [[i, j, 0], [i + 1, j, 1], [i, j + 1, 0], [i, j, 1]], entre = [], sort = [];
    for (let e = 0; e < 4; e++) { const a = c[e], b = c[(e + 1) % 4]; if (a && !b) sort.push(e); if (!a && b) entre.push(e); }
    for (const s of sort) { const e = entre.length > 1 ? entre.find(q => q === (s + 1) % 4) ?? entre[0] : entre[0]; suite.set(croise(...A[s]), croise(...A[e])); }
  }
  const boucles = [];
  while (suite.size) {
    const b = []; let id = suite.keys().next().value;
    while (suite.has(id)) { b.push(pts.get(id)); const n = suite.get(id); suite.delete(id); id = n; }
    boucles.push(b);
  }
  return boucles;
}
const aire = b => b.reduce((s, p, i) => { const q = b[(i + 1) % b.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
function simplifier(b, tol) {
  const garde = (i, j) => {                                // Douglas-Peucker
    const [ax, ay] = b[i], [bx, by] = b[j % b.length], l = Math.hypot(bx - ax, by - ay) || 1e-9; let m = 0, k = -1;
    for (let q = i + 1; q < j; q++) { const d = l < 1e-6 ? Math.hypot(b[q][0] - ax, b[q][1] - ay) : Math.abs((bx - ax) * (b[q][1] - ay) - (by - ay) * (b[q][0] - ax)) / l; if (d > m) { m = d; k = q; } }
    return m > tol ? [...garde(i, k), ...garde(k, j)] : [b[i]];
  };
  const mi = b.length >> 1; return [...garde(0, mi), ...garde(mi, b.length)];
}
const dedans = ([x, y], b) => { let r = false; for (let i = 0, j = b.length - 1; i < b.length; j = i++) if ((b[i][1] > y) !== (b[j][1] > y) && x < (b[j][0] - b[i][0]) * (y - b[i][1]) / (b[j][1] - b[i][1]) + b[i][0]) r = !r; return r; };

// Tranches courbes sans facettes : moyenne les normales voisines quand l'angle est faible.
function adoucir(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array, M = new Map(), r = n.slice();
  const cle = i => Math.round(p[i] * 1e3) + ',' + Math.round(p[i + 1] * 1e3) + ',' + Math.round(p[i + 2] * 1e3);
  for (let i = 0; i < p.length; i += 3) { const c = cle(i); M.has(c) ? M.get(c).push(i) : M.set(c, [i]); }
  for (const l of M.values()) for (const i of l) {
    let x = 0, y = 0, z = 0;
    for (const j of l) if (r[i] * r[j] + r[i + 1] * r[j + 1] + r[i + 2] * r[j + 2] > .75) { x += r[j]; y += r[j + 1]; z += r[j + 2]; }
    const d = Math.hypot(x, y, z) || 1; n[i] = x / d; n[i + 1] = y / d; n[i + 2] = z / d;
  }
  return g;
}

// Ruban posé sur la route ; `bas` > 0 ajoute des joues verticales (le remblai), `joues` ne garde qu'elles.
function ruban(T, R, larg, haut, bas, joues) {
  const v = [], bord = (p, s, y) => [p.x - p.dz * s * larg / 2, y, p.z + p.dx * s * larg / 2];
  const quad = (a, b, c, d) => v.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i + 1 < R.length; i++) {
    const p = R[i], q = R[i + 1], yp = p.y + haut, yq = q.y + haut;
    if (!joues) quad(bord(p, 1, yp), bord(q, 1, yq), bord(q, -1, yq), bord(p, -1, yp));
    if (bas) for (const s of [1, -1]) {
      const a = bord(p, s, Math.max(0, p.y - bas)), b = bord(q, s, Math.max(0, q.y - bas)), c = bord(q, s, yq), d = bord(p, s, yp);
      s > 0 ? quad(a, b, c, d) : quad(b, a, d, c);
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g;
}

// Fusionne des pièces d'une même matière : [géométrie, position, rotation].
function fondre(T, liste) {
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), un = new T.Vector3(1, 1, 1), P = [], N = [];
  for (const [geo, pos = [0, 0, 0], rot = [0, 0, 0]] of liste) {
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m.compose(new T.Vector3(...pos), q.setFromEuler(e.set(...rot)), un));
    for (const x of g.attributes.position.array) P.push(x); for (const x of g.attributes.normal.array) N.push(x);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); return g;
}

// Clé plate, dessinée debout dans (x, y), hauteur ~1,5.
function cle(T, ep) {
  const s = new T.Shape(), r = Math.PI / 180, trou = new T.Path();
  s.absarc(0, -.55, .16, 118 * r, 422 * r, false); s.absarc(0, .6, .24, -72 * r, 60 * r, false);
  s.lineTo(.1, .62); s.lineTo(0, .55); s.lineTo(-.1, .62); s.absarc(0, .6, .24, 120 * r, 252 * r, false);
  trou.absarc(0, -.55, .075, 0, Math.PI * 2, true); s.holes.push(trou);
  return new T.ExtrudeGeometry(s, { depth: ep, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelOffset: -.015, bevelSegments: 1, curveSegments: 5 }).translate(0, 0, -ep / 2);
}

// Chiffre à sept segments, à plat (x à droite, z vers le bas), 0,28 × 0,5.
function chiffre(T, n) {
  const H = [.2, .03, .055], V = [.055, .03, .18], S = [[0, -.22, H], [.115, -.11, V], [.115, .11, V], [0, .22, H], [-.115, .11, V], [-.115, -.11, V], [0, 0, H]];
  return fondre(T, S.filter((_, i) => [63, 6, 91, 79, 102, 109, 125, 7, 127, 111][n] >> i & 1).map(([x, z, d]) => [new T.BoxGeometry(...d), [x, 0, z]]));
}

// Moto sans pilote, de profil dans le plan (x, y), avant vers +x, pneus posés à y = 0, roues en ±E.
const E = .43, RR = .27, PNEU = .06, TAILLE = 1.35;       // dessinée à l'échelle 1, agrandie à la pose
function moto(k) {
  const T = k.T, V = (x, y, z = 0) => new T.Vector3(x, y, z), QX = [Math.PI / 2, 0, 0];
  const profil = (pts, ep, r = .02) => {                  // silhouette arrondie, extrudée en largeur
    const s = new T.Shape(); s.moveTo(...pts[0]); s.splineThru(pts.slice(1).concat([pts[0]]).map(p => new T.Vector2(...p)));
    return adoucir(new T.ExtrudeGeometry(s, { depth: ep - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelOffset: -r, bevelSegments: 2, curveSegments: 3 }).translate(0, 0, r - ep / 2));
  };
  const tube = (pts, r, n = 8, c = 6) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), n, r, c);
  const barre = (a, b, r) => tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], r, 1, 6);
  const rond = (r, l, n = 14) => new T.CylinderGeometry(r, r, l, n), paire = f => [f(1), f(-1)].flat(1);
  const ailes = (r, l, ep, a, b) => new T.TorusGeometry(r, ep, 4, 9, b - a).rotateZ(a).scale(1, 1, l);   // garde-boue
  const poser = (parent, liste, m) => { const p = k.piece(fondre(T, liste), m, { angle: 40 }); parent.add(p); return p; };

  const frein = new T.TorusGeometry(.082, .018, 3, 16).scale(1, 1, .3);

  // cadre, moteur et selle : la pièce racine, celle que l'on saisit
  const corps = k.mobile(fondre(T, [
    [profil([[-.2, .25], [-.08, .17], [.12, .18], [.17, .3], [.1, .42], [-.14, .42]], .19)],
    [profil([[-.5, .63], [-.3, .61], [-.08, .6], [-.03, .65], [-.1, .69], [-.3, .67], [-.49, .7], [-.53, .67]], .17)],
    ...paire(z => [[tube([[-.12, .33, .1 * z], [-.27, .29, .1 * z], [-.43, .3, .1 * z]], .009, 2, 3)], [tube([[-.12, .24, .1 * z], [-.27, .24, .1 * z], [-.43, .24, .1 * z]], .009, 2, 3)]].slice(0, z > 0 ? 2 : 0)),   // chaîne
    [rond(.075, .05), [-.16, .55, 0], QX],
    ...paire(z => [[rond(.014, .09, 8), [-.1, .24, .15 * z], QX], [rond(.012, .07, 8), [-.27, .33, .14 * z], QX]]),   // repose-pieds
  ]), 'sombre', undefined, undefined, { angle: 40 });
  poser(corps, [
    ...paire(z => [
      [tube([[.27, .74, .05 * z], [.1, .5, .1 * z], [-.12, .44, .1 * z], [-.13, .27, .1 * z]], .017)],                 // berceau
      [tube([[.27, .68, .04 * z], [.22, .42, .08 * z], [.13, .2, .085 * z], [-.08, .16, .085 * z]], .015)],
      [barre([-.06, .57, .085 * z], [-.5, .63, .07 * z], .013)], [barre([-.13, .38, .09 * z], [-.42, .62, .08 * z], .012)],
      [barre([-.13, .28, .1 * z], [-E - .02, RR, .085 * z], .021)],                                                  // bras oscillant
      [barre([-.35, .31, .11 * z], [-.36, .6, .09 * z], .013)],                                                     // combinés
      [rond(.085, .035, 22), [-.09, .27, .1 * z], QX], [rond(.055, .035, 18), [.07, .28, .1 * z], QX],
    ]),
    ...[0, 1, 2, 3, 4].map(i => [new T.BoxGeometry(.17, .014, .2), [.05 + i * .012, .425 + i * .026, 0], [0, 0, -.35]]),   // ailettes du cylindre
    [tube([[.13, .5, .03], [.24, .44, .06], [.2, .22, .11], [.02, .15, .13], [-.2, .19, .135]], .02, 14, 6)],          // échappement
    [barre([-.2, .19, .135], [-.52, .3, .14], .037)], [frein, [-E, RR, .052]],
    ...paire(z => [[tube([[-.35 + .02, .33, .11 * z], [-.35, .4, .108 * z], [-.355, .47, .104 * z], [-.36, .55, .1 * z]], .024, 1, 7)]]),
  ], 'beton');
  poser(corps, [
    [profil([[-.07, .63], [-.05, .56], [.12, .53], [.25, .59], [.27, .69], [.2, .75], [.06, .74]], .21, .055)],          // réservoir
    [profil([[-.62, .72], [-.56, .67], [-.4, .67], [-.41, .73], [-.5, .77], [-.6, .765]], .16, .045)],                  // coque arrière
    [ailes(RR + .035, 1.7, .02, 1.35, 2.5), [-E, RR, 0]],
  ], 'accent');
  poser(corps, [[rond(.03, .02, 16), [.13, .752, 0], [0, 0, -.05]], [new T.BoxGeometry(.012, .035, .1), [-.625, .715, 0]], [rond(.028, .012, 14), [-.09, .27, .121], QX],
    ...paire(z => [[rond(.055, .012, 18), [-.27, .5, .1 * z], QX]])], 'blanc');

  // train avant : pivote avec la route
  const train = new T.Group(), CH = [.27, .72], AXE = V(CH[0] - E, CH[1]).normalize(); corps.add(train); train.position.set(...CH, 0);
  const f = (x, y, z = 0) => [x - CH[0], y - CH[1], z];
  poser(train, [
    ...paire(z => [[barre(f(.3, .66, .075 * z), f(.245, .81, .075 * z), .017)], [barre(f(E, RR, .075 * z), f(.36, .47, .075 * z), .025)]]),
    [new T.BoxGeometry(.05, .02, .19), f(.297, .665), [0, 0, .36]], [new T.BoxGeometry(.05, .02, .19), f(.257, .775), [0, 0, .36]],
    [tube([f(.21, .83, -.27), f(.24, .85, -.14), f(.25, .82, -.05), f(.25, .82, .05), f(.24, .85, .14), f(.21, .83, .27)], .012, 10, 5)],
    [new T.TorusGeometry(.07, .01, 4, 14), f(.392, .69), [0, Math.PI / 2, 0]],
    [rond(.02, .19, 12), f(E, RR), QX], ...paire(z => [[frein, f(E, RR, .052 * z)]]),
  ], 'beton');
  poser(train, [
    ...paire(z => [[barre(f(.355, .487, .075 * z), f(.3, .66, .075 * z), .017)], [rond(.019, .09, 10), f(.213, .832, .235 * z), [Math.PI / 2 - .12 * z, 0, 0]],
      [barre(f(.23, .85, .17 * z), f(.2, .93, .2 * z), .007)], [rond(.034, .012, 16), f(.2, .945, .205 * z), [0, 0, Math.PI / 2 - .2]],                // rétroviseurs
      [barre(f(.25, .835, .15 * z), f(.262, .81, .25 * z), .006)]]),
    [new T.SphereGeometry(.072, 14, 4, 0, Math.PI * 2, 0, Math.PI / 2), f(.388, .69), [0, 0, Math.PI / 2]],
  ], 'sombre');
  poser(train, [[new T.SphereGeometry(.063, 14, 2, 0, Math.PI * 2, 0, 1), f(.36, .69), [0, 0, -Math.PI / 2]]], 'blanc');  // phare
  poser(train, [[ailes(RR + .035, 1.7, .018, .75, 2.35), f(E, RR)]], 'accent');
  poser(train, [[k.boite(.13, .016, .075), f(.22, .865), [0, 0, .5]]], 'ecran');                                          // l'application, au guidon

  // roues : pneu, jante à cinq bâtons, disque de frein
  const pneu = new T.TorusGeometry(RR - PNEU, PNEU, 7, 24), jante = fondre(T, [
    [new T.TorusGeometry(RR - .105, .018, 4, 20)], [rond(.04, .11, 10), undefined, QX],
    ...[0, 1, 2, 3, 4].map(i => { const a = i * Math.PI * .4; return [new T.BoxGeometry(.026, .15, .035), [-Math.sin(a) * .1, Math.cos(a) * .1, 0], [0, 0, a]]; }),
  ]);
  const roue = (parent, pos) => { const p = k.piece(pneu, 'sombre', { traits: false }); p.add(k.piece(jante, 'blanc', { angle: 40 })); p.position.set(...pos); parent.add(p); return p; };
  return { corps, train, AXE, roues: [roue(corps, [-E, RR, 0]), roue(train, f(E, RR))] };
}

// Échelle de démonstration : la route représente 1,2 km, le temps passe quatre fois plus vite.
const KM = 1.2, REVISION = .8, COMPTEUR = 11999.2, VITE = 4, G = 9.81;
const nb = (x, d, l) => x.toLocaleString(l, { minimumFractionDigits: d, maximumFractionDigits: d }).replace(/\s/g, '\u00a0');

export default {
  id: 'ronin', accent: '#f0a500',
  etiquettes: [
    { p: [4.35, 1.1, 2.2], fr: 'Trace GPS', en: 'GPS track' },
    { p: [-5.35, 1.55, 4.3], plan: [-4.7, 0, 2.35], fr: 'Carnet d’entretien', en: 'Service log' },
    { p: [2.95, .15, 5.6], plan: [5.1, 0, 4.2], fr: 'Cartes hors ligne', en: 'Offline maps' },
  ],
  essai: {
    titre: { fr: 'Conduire la moto (1,2\u00a0km de démonstration)', en: 'Ride the bike (1.2\u00a0km demo road)' },
    invite: { fr: 'Cliquez sur la route, ou lancez la moto.', en: 'Click the road, or start the bike.' },
    commandes: [
      { id: 'avancer', type: 'curseur', fr: 'Avancer (km)', en: 'Position (km)', min: 0, max: KM, pas: .01, valeur: 0 },
      { id: 'rouler', type: 'bouton', fr: 'Rouler', en: 'Ride' },
      { id: 'reviser', type: 'bouton', fr: 'Noter la révision', en: 'Log the service' },
    ],
    cadre: { c: [0, .7, .5], az: 27, el: 31, f: 24, l: 15, h: 9.6 },
  },
  construire(k) {
    const T = k.T, { R, long } = tracer(T), h = relief(R), N = R.length - 1;

    // --- le relief, couche par couche
    const H = new Float32Array(NX * NZ);
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) H[j * NX + i] = h(X0 + i * D, Z0 + j * D);
    for (let n = 1; n <= NIV; n++) {
      const B = courbes(H, n * PAS).map(b => simplifier(b, .024)).filter(b => b.length > 2 && Math.abs(aire(b)) > .25);
      const chemin = b => b.map(([x, z]) => new T.Vector2(x, -z));
      const s0 = Math.sign(aire(B.reduce((a, b) => Math.abs(aire(b)) > Math.abs(aire(a)) ? b : a)));
      const pleins = B.filter(b => Math.sign(aire(b)) === s0), trous = B.filter(b => Math.sign(aire(b)) !== s0);
      for (const b of pleins) {
        const f = new T.Shape(chemin(b));
        for (const t of trous) if (dedans(t[0], b)) f.holes.push(new T.Path(chemin(t)));
        k.fixe(adoucir(k.galette(f, PAS, 1)), n === 5 ? 'beton' : 'blanc', [0, (n - 1) * PAS, 0], [0, 0, 0], { angle: 40 });
      }
    }

    // --- ce que la géométrie dit de la conduite : courbure, vitesse tenable, temps de passage
    const A = .95, Z = long - 1, ds = long / N, ECH = KM * 1000 / (Z - A);        // ECH : mètres par unité de maquette
    const courbure = new Float32Array(N + 1), vit = new Float32Array(N + 1), temps = new Float32Array(N + 1), W = 5;
    for (let i = 0; i <= N; i++) {
      const a = R[Math.max(0, i - W)], b = R[Math.min(N, i + W)], n = Math.min(N, i + W) - Math.max(0, i - W);
      courbure[i] = Math.asin(Math.max(-1, Math.min(1, a.dx * b.dz - a.dz * b.dx))) / (n * ds * ECH);                  // 1/m, positive à droite
      const s = i * ds; vit[i] = s < A || s > Z ? 0 : Math.min(80 / 3.6, Math.sqrt(.65 * G / Math.max(1e-6, Math.abs(courbure[i]))));
    }
    for (let i = 1; i <= N; i++) vit[i] = Math.min(vit[i], Math.sqrt(vit[i - 1] ** 2 + 2 * 2.5 * ds * ECH));       // accélère à 2,5 m/s²
    for (let i = N; i--;) vit[i] = Math.min(vit[i], Math.sqrt(vit[i + 1] ** 2 + 2 * 3.5 * ds * ECH));               // freine à 3,5 m/s²
    const allure = i => Math.max(3, vit[i]);                                                                        // de quoi démarrer
    for (let i = 1; i <= N; i++) temps[i] = temps[i - 1] + (i * ds < A || i * ds > Z ? 0 : ds * ECH / allure(i) / VITE);
    const lire = (t, s) => { const f = Math.min(N - .001, Math.max(0, s / ds)), i = f | 0; return t[i] + (t[i + 1] - t[i]) * (f - i); };
    const vitesse = s => s < A + .01 || s > Z - .01 ? 0 : lire(vit, s), pencher = s => Math.atan(vitesse(s) ** 2 * lire(courbure, s) / G);

    // --- la route : chaussée sur remblai, lignes de rive, itinéraire prévu, glissières et bornes
    const route = k.mobile(adoucir(fondre(T, [[ruban(T, R, L, .06, 0)], [ruban(T, R.filter((_, i) => i % 2 === 0), L, .06, 2 * PAS, true)]])), 'beton', undefined, undefined, { angle: 40 });
    const cote = (d, haut = 0) => R.map(p => ({ ...p, x: p.x - p.dz * d, z: p.z + p.dx * d, y: p.y + haut }));       // d > 0 : à droite
    for (const d of [-.27, .27]) k.fixe(ruban(T, cote(d).filter((_, i) => i % 2 === 0), .022, .067, 0), 'blanc', undefined, undefined, { traits: false });
    for (let i = 14; i < N - 1; i += 4) k.fixe(ruban(T, R.slice(i, i + 3), .06, .068, 0), 'accent', undefined, undefined, { traits: false });
    for (const g of [1, -1]) for (let i = 16, C = cote(-g * .335); i < N - 6; i++) {                                   // glissière à l'extérieur des virages serrés
      let n = 0; while (i + n < N - 6 && courbure[i + n] * g * ECH > .55) n++;
      if (n > 7) { k.fixe(adoucir(ruban(T, C.slice(i, i + n + 1), .03, .24, -.1)), 'blanc', undefined, undefined, { traits: false });
        for (let q = i; q <= i + n; q += 5) k.fixe(new T.BoxGeometry(.04, .3, .04), 'sombre', [C[q].x, C[q].y + .07, C[q].z], [0, Math.atan2(-C[q].dz, C[q].dx), 0], { traits: false }); }
      i += n;
    }
    for (let n = 1; n < 6; n++) {
      const q = cote(-.29)[Math.round((A + n * 200 / ECH) / ds)], r = [0, Math.atan2(-q.dz, q.dx), 0];
      k.fixe(k.boite(.13, .2, .09), 'blanc', [q.x, q.y + .06, q.z], r); k.fixe(k.boite(.13, .07, .09), 'accent', [q.x, q.y + .26, q.z], r, { traits: false });
    }
    const trace = k.mobile(ruban(T, R, .3, .074, 0), 'accent', undefined, undefined, { traits: false });
    trace.castShadow = false; trace.frustumCulled = false;

    // --- l'épingle au sommet
    const S = [-.35, SOMMET, -2.8];
    const goutte = [new T.Vector2(0, 0)], al = Math.asin(.38 / 1);   // cône tangent à une sphère de rayon .38
    for (let i = 0; i <= 9; i++) { const a = -al + (Math.PI / 2 + al) * i / 9; goutte.push(new T.Vector2(i === 9 ? 0 : .38 * Math.cos(a), 1 + .38 * Math.sin(a))); }
    const epingle = k.mobile(new T.LatheGeometry(goutte, 22), 'accent', S, undefined, { traits: false });
    const onde = k.mobile(new T.RingGeometry(.4, .5, 40).rotateX(-Math.PI / 2), 'voile', [S[0], S[1] + .03, S[2]], undefined, { traits: false });

    // --- le garage, ouvert sur l'avant et vers la route ; son toit est la fiche d'entretien
    const [gx, gz] = [-4.4, 3.4], net = { traits: false };
    k.fixe(k.boite(2, .05, 1.9), 'beton', [gx, 0, gz]);
    k.fixe(k.boite(.1, 1.4, 1.9), 'blanc', [gx - .95, .05, gz]);
    k.fixe(k.boite(1.9, 1.4, .1), 'blanc', [gx + .05, .05, gz - .9]);
    k.fixe(k.boite(.1, 1.4, .1), 'blanc', [gx + .95, .05, gz + .9]);
    k.fixe(k.boite(2.1, .1, 2), 'sombre', [gx, 1.45, gz]);
    k.fixe(k.boite(1.8, .04, 1.7), 'blanc', [gx, 1.55, gz]);
    k.fixe(k.boite(.6, .06, .16), 'sombre', [gx, 1.59, gz - .78]);                                    // la pince de la fiche
    for (let i = 0; i < 3; i++) {
      const z = gz - .42 + i * .5;
      if (i === 1) k.fixe(k.boite(.28, .012, .28), 'sombre', [gx - .6, 1.59, z]); else k.fixe(k.boite(.26, .04, .26), 'accent', [gx - .6, 1.59, z]);
      k.fixe(k.boite(i === 1 ? .7 : .95, .03, .09), 'sombre', [gx + (i === 1 ? .1 : .22), 1.59, z], undefined, net);
    }
    k.fixe(k.boite(1.1, .5, .35), 'beton', [gx + .1, .05, gz - .65]); k.fixe(k.boite(1.16, .04, .4), 'sombre', [gx + .1, .55, gz - .65]);   // établi à tiroirs
    for (let i = 0; i < 6; i++) k.fixe(k.boite(.3, .16, .02), 'blanc', [gx - .25 + (i % 3) * .35, .12 + (i / 3 | 0) * .21, gz - .465], undefined, net);
    k.fixe(k.boite(1.1, .5, .03), 'sombre', [gx + .1, .8, gz - .84]);                                 // panneau d'outils
    for (let i = 0; i < 5; i++) k.fixe(k.boite(.035, .2 + (i % 3) * .07, .03), i % 2 ? 'accent' : 'beton', [gx - .28 + i * .19, .88, gz - .815], undefined, net);
    for (let i = 0; i < 3; i++) k.fixe(new T.TorusGeometry(.17, .068, 5, 14).rotateX(Math.PI / 2), 'sombre', [gx - .62, .118 + i * .137, gz + .55], undefined, net);
    // l'alerte : la case se remplit, une clé se dresse au-dessus du garage
    const coche = k.mobile(k.boite(.26, .04, .26), 'accent', [gx - .6, 1.595, gz + .08], undefined, net);
    const rappel = k.mobile(cle(T, .11), 'accent', [gx + .6, 2.55, gz - .1], undefined, { angle: 40 });
    let large = true, ample = 1; onde.onBeforeRender = (r, sc, cam) => { if (cam.isPerspectiveCamera) large = cam.fov < 29; };   // plan rapproché (focale plus ouverte) : le garage passe sous le texte, la clé se range
    const halo = k.mobile(new T.RingGeometry(.42, .52, 40).rotateX(-Math.PI / 2), 'voile', [gx + .6, 1.63, gz - .1], undefined, net);

    // --- le téléphone, sur son pupitre : la carte, la vitesse, l'inclinaison
    const PH = [4.3, 4.98], INC = .3;
    k.fixe(new T.ExtrudeGeometry(new T.Shape([[.62, 0], [.62, .37], [-.6, 0]].map(p => new T.Vector2(...p))), { depth: 2.3, bevelEnabled: false }).translate(0, 0, -1.15).rotateY(Math.PI / 2), 'blanc', [PH[0], 0, PH[1]]);
    const tel = k.mobile(k.boite(2.9, .11, 1.5), 'sombre', [PH[0], .22, PH[1]], [INC, 0, 0]);
    const Y = .125, sur = (geo, m, x, z, o = net) => { const p = k.piece(geo, m, o); p.position.set(x, Y, z); p.castShadow = false; tel.add(p); return p; };
    sur(new T.BoxGeometry(2.72, .012, 1.32), 'ecran', 0, 0).position.y = .113;
    const mini = R.filter((_, i) => i % 3 === 0).map(p => ({ ...p, x: (p.x + .33) * .128, z: (p.z - .4) * .128, y: 0 })), cx = -.66;
    sur(ruban(T, mini, .06, 0, 0), 'beton', cx, 0);
    const suivi = sur(ruban(T, mini, .06, .004, 0), 'accent', cx, 0); suivi.frustumCulled = false;
    const point = sur(new T.CylinderGeometry(.065, .065, .03, 20), 'blanc', cx, 0);
    const CH = [...Array(10)].map((_, i) => chiffre(T, i)), dizaine = sur(CH[0], 'accent', .5, -.3), unite = sur(CH[0], 'accent', .84, -.3);
    sur(fondre(T, [-45, -30, -15, 0, 15, 30, 45].map(a => { const r = a * Math.PI / 180; return [new T.BoxGeometry(a ? .02 : .03, .02, a % 45 ? .06 : .1), [Math.sin(r) * .46, 0, -Math.cos(r) * .46], [0, -r, 0]]; })), 'beton', .67, .56);
    const aiguille = sur(fondre(T, [[new T.BoxGeometry(.045, .025, .36), [0, 0, -.2]], [new T.CylinderGeometry(.05, .05, .03, 16)]]), 'accent', .67, .56);
    const alerte = sur(cle(T, .02).rotateX(-Math.PI / 2).rotateY(-.7).scale(.3, 1, .3), 'accent', 1.17, .42);   // de biais, loin du compteur : elle ne se lit pas comme un chiffre

    // --- la moto ; le doigt attrape un volume plus large qu'elle, et la route quand on tire
    const M = moto(k), m = M.corps; m.scale.setScalar(TAILLE); m.rotation.order = 'YZX';
    const boite = new T.Box3(new T.Vector3(-.8, -.05, -.3), new T.Vector3(.8, 1.05, .3)), ray = new T.Ray(), inv = new T.Matrix4(), q = new T.Vector3();
    m.raycast = (rc, liste) => {
      if (tire || !ray.copy(rc.ray).applyMatrix4(inv.copy(m.matrixWorld).invert()).intersectBox(boite, q)) return;
      const p = q.clone().applyMatrix4(m.matrixWorld); liste.push({ distance: rc.ray.origin.distanceTo(p), point: p, object: m });
    };
    const normal = route.raycast;
    route.raycast = function (rc, liste) {                 // moto tenue : le point de la route le plus proche du pointeur, sans sauter d'un lacet à l'autre
      if (!tire) return normal.call(this, rc, liste);
      ray.copy(rc.ray).applyMatrix4(inv.copy(route.matrixWorld).invert());
      let mieux = 1e9, j = 0; const c = cible / ds;
      for (let i = Math.max(0, c - 22 | 0); i <= Math.min(N, c + 22); i++) { const p = R[i], e = ray.distanceSqToPoint(q.set(p.x, p.y + .3, p.z)); if (e < mieux) { mieux = e; j = i; } }
      liste.push({ distance: 0, point: new T.Vector3(R[j].x, R[j].y, R[j].z).applyMatrix4(route.matrixWorld), object: route });
    };
    m.userData.touche = route.userData.touche = true;

    // --- l'état : s = place sur la route ; en démonstration il vient du temps, sinon du visiteur
    const calme = matchMedia('(prefers-reduced-motion: reduce)');
    const MONTE = temps[N], PAUSE = 2.4, RETOUR = 6, CYCLE = MONTE + RETOUR + 2 * PAUSE, borne = s => Math.min(Z, Math.max(A, s)), km = s => (s - A) * ECH / 1000;
    let s = A, main = false, cible = A, tire = false, roule = false, pousse = 0, fait = false, du = false, leve = 0, muet = 0, bouge = false, premier = true, regle = -1, avant = null, halte = false;      // halte : arrêtée en route, donc 0 km/h
    const lieu = (s, o) => {
      const f = Math.min(1, Math.max(0, s / long)) * N, i = Math.min(N - 1, f | 0), u = f - i, a = R[i], b = R[i + 1];
      o.x = a.x + (b.x - a.x) * u; o.y = a.y + (b.y - a.y) * u; o.z = a.z + (b.z - a.z) * u; o.dx = a.dx + (b.dx - a.dx) * u; o.dz = a.dz + (b.dz - a.dz) * u;
    };
    const av = { x: 0, y: 0, z: 0, dx: 0, dz: 0 }, ar = { ...av };

    const poser = t => {
      const phi = pencher(s);
      lieu(s + E * TAILLE, av); lieu(s - E * TAILLE, ar);
      const dx = av.x - ar.x, dz = av.z - ar.z, dy = av.y - ar.y, l = Math.hypot(dx, dz), r = PNEU * TAILLE, cap = Math.atan2(-dz, dx);
      // le pneu est rond : penchée, la moto roule sur son flanc, on la recale pour qu'il touche toujours la chaussée
      const d = -r * Math.sin(phi);
      m.position.set((av.x + ar.x) / 2 + Math.sin(cap) * d, (av.y + ar.y) / 2 + .068 + r * (1 - Math.cos(phi)), (av.z + ar.z) / 2 + Math.cos(cap) * d);
      m.rotation.set(phi, cap, Math.atan2(dy, l));
      M.train.quaternion.setFromAxisAngle(M.AXE, Math.max(-.5, Math.min(.5, (av.dx * dz - av.dz * dx) / l)));   // la roue avant suit la route
      M.roues[0].rotation.z = M.roues[1].rotation.z = -s / (RR * TAILLE);

      // trace enregistrée, sur la route et sur le téléphone
      const fin = Math.round(s / ds);
      trace.geometry.setDrawRange(0, fin * 6); suivi.geometry.setDrawRange(0, (fin / 3 | 0) * 6);
      lieu(s, av); point.position.x = cx + (av.x + .33) * .128; point.position.z = (av.z - .4) * .128;
      const v = halte ? 0 : Math.round(vitesse(s) * 3.6); dizaine.visible = v > 9; dizaine.geometry = CH[v / 10 | 0]; unite.geometry = CH[v % 10]; aiguille.rotation.y = -pencher(s);

      // carnet d'entretien
      const e = Math.max(.001, leve), g = Math.max(.001, leve * ample), b = calme.matches ? .5 : (t * .7) % 1;
      alerte.visible = leve > .01; rappel.visible = halo.visible = leve * ample > .01; rappel.scale.setScalar(g); rappel.position.y = 1.7 + .85 * g; rappel.rotation.y = calme.matches ? .5 : .5 + Math.sin(t * 1.3) * .5;
      alerte.scale.setScalar(e); halo.scale.set(1 + b * .7, 1, 1 + b * .7); coche.visible = du || fait; coche.scale.y = 1 + 2.5 * leve;
      const p = calme.matches ? .5 : (t * .5) % 1; onde.scale.set(1 + p * .9, 1, 1 + p * .9);
      epingle.position.y = S[1] + .04 + (calme.matches ? 0 : Math.abs(Math.sin(t * 1.2)) * .1);
    };

    // --- ce qui est dit : la même chose que la maquette, en une phrase
    const mesures = () => {
      const x = km(s), v = Math.round(vitesse(s) * 3.6), a = Math.round(pencher(s) * 180 / Math.PI), g = Math.abs(a), fin = s > Z - .01;
      if (fin) {
        let vm = 0, am = 0; for (let i = 0; i < N; i++) { vm = Math.max(vm, vit[i]); am = Math.max(am, Math.abs(pencher(i * ds))); }
        vm = Math.round(vm * 3.6); am = Math.round(am * 180 / Math.PI);
        return { fr: `Au col\u00a0: ${nb(KM, 1, 'fr')}\u00a0km, ${vm}\u00a0km/h et ${am}° au maximum.${du ? ' Révision à prévoir.' : ''}`, en: `At the pass: ${KM}\u00a0km, top speed ${vm}\u00a0km/h, max lean ${am}°.${du ? ' Service due.' : ''}` };
      }
      if (halte) return { fr: `Arrêt à ${nb(x, 2, 'fr')}\u00a0km.${du ? ' Révision à prévoir.' : ''}`, en: `Stopped at ${nb(x, 2, 'en')}\u00a0km.${du ? ' Service due.' : ''}` };
      return { fr: `${nb(x, 2, 'fr')}\u00a0km, ${v}\u00a0km/h, ${g < 3 ? 'moto droite' : `inclinée de ${g}° à ${a > 0 ? 'droite' : 'gauche'}`}.${du ? ' Révision à prévoir.' : ''}`, en: `${nb(x, 2, 'en')}\u00a0km, ${v}\u00a0km/h, ${g < 3 ? 'upright' : `leaning ${g}° ${a > 0 ? 'right' : 'left'}`}.${du ? ' Service due.' : ''}` };
    };
    // Pendant le trajet, les mesures changent chaque seconde : elles s'affichent sans être lues par les lecteurs d'écran.
    // Restent annoncés le départ, la révision et la mesure finale.
    let sortie = null;
    const dire = (msg, duree, muette) => { sortie ||= document.querySelector('[data-essai="ronin"] output'); sortie?.setAttribute('aria-live', muette ? 'off' : 'polite'); k.dire(msg); muet = duree; };
    const rouler = v => { if (v !== roule) k.regler('rouler', v ? { fr: 'Arrêter', en: 'Stop' } : { fr: 'Rouler', en: 'Ride' }); roule = v; };
    const prendre = () => { if (main) return; main = true; cible = s; bouge = true; regle = -1; };

    addEventListener('blur', () => { pousse = 0; });          // fenêtre quittée, flèche encore enfoncée : son relâchement n'arrivera jamais

    return {
      maj(t, dt) {
        if (!main) {                                       // démonstration : la sortie s'enregistre, puis l'enregistrement se rembobine jusqu'au garage
          const c = (((t + 5.6) % CYCLE) + CYCLE) % CYCLE; fait = false;
          if (c < MONTE) { let i = 1; while (i < N && temps[i] < c) i++; s = borne((i - 1 + (c - temps[i - 1]) / Math.max(1e-6, temps[i] - temps[i - 1])) * ds); }
          else s = Z - (Z - A) * lisse(0, RETOUR, c - MONTE - PAUSE);
          du = km(s) >= REVISION;
        } else {
          const net = calme.matches, s0 = s;
          if (pousse) cible = borne(cible + pousse * dt * 2.4);
          if (roule) { cible = net ? (km(s) < REVISION - .01 ? A + REVISION * 1000 / ECH : Z) : borne(s + allure(Math.min(N, Math.round(s / ds))) * VITE * dt / ECH); s = cible; if (net || s >= Z) rouler(false); }
          else { const e = cible - s; s = net || Math.abs(e) < .004 ? cible : s + Math.sign(e) * Math.min(Math.abs(e) * (1 - Math.exp(-8 * dt)), 11 * dt); }
          if (km(s) < REVISION - .001) du = fait = false;
          else if (!du && !fait) { du = true; dire({ fr: `${nb(COMPTEUR + REVISION, 0, 'fr')}\u00a0km de démonstration\u00a0: le carnet signale une révision.`, en: `${nb(COMPTEUR + REVISION, 0, 'en')}\u00a0demo\u00a0km: the log says a service is due.` }, 3); }
          const x = Math.round(km(cible) * 100) / 100; if (x !== regle) { regle = x; k.regler('avancer', { valeur: x }); }
          muet -= dt; if (s !== s0) bouge = true;
          if (bouge && muet <= 0) { bouge = s !== cible || roule; dire(mesures(), 1, bouge || tire || !!pousse); }
        }
        ample += ((large ? 1 : 0) - ample) * (1 - Math.exp(-5 * dt));
        leve = calme.matches ? +du : leve + ((du ? 1 : 0) - leve) * (1 - Math.exp(-7 * dt));
        poser(t); m.visible = !premier; premier = false;    // absente de la carte d'ombres de contact, calculée après le premier appel
      },
      agir(id, v) {
        const reprise = main; prendre(); if (id !== 'reviser') halte = false;
        if (id === 'rouler') { if (roule) { halte = true; cible = s; rouler(false); muet = 0; bouge = true; return; }
          if (!reprise || s > Z - .01) s = cible = A;     // nouvelle sortie : on repart du garage
          rouler(true); dire({ fr: `Départ\u00a0: temps accéléré ${VITE}\u00a0fois.`, en: `Off you go: time runs ${VITE} times faster.` }, calme.matches ? 0 : 2); }
        else if (id === 'avancer') { rouler(false); cible = borne(A + v * 1000 / ECH); regle = Math.round(v * 100) / 100; bouge = true; muet = Math.min(muet, .1); }
        else if (du) { du = false; fait = true; dire({ fr: `Révision notée au carnet à ${nb(COMPTEUR + km(s), 1, 'fr')}\u00a0km de démonstration.`, en: `Service logged at ${nb(COMPTEUR + km(s), 1, 'en')} demo\u00a0km.` }, 3); }
        else dire(fait ? { fr: 'La révision est déjà notée au carnet.', en: 'The service is already in the log.' } : { fr: `Rien à noter\u00a0: le rappel arrive après ${nb(REVISION, 1, 'fr')}\u00a0km de route.`, en: `Nothing to log yet: the reminder comes after ${REVISION}\u00a0km.` }, 3);
      },
      toucher(piece, p, phase, id = 0) {
        if (phase === 'bas') { avant = { main, cible, roule, halte, ...avant, id }; prendre(); halte = false; rouler(false); cible = s; tire = true; if (piece === m) return; }
        else if (avant?.id !== id) return;                 // le dernier doigt posé compte seul
        if (phase === 'annule') {                          // c'était un défilement de page : la moto reprend ce qu'elle faisait
          const a = avant; tire = false; avant = null; if (!a.main) return this.repos();
          cible = a.cible; halte = a.halte; rouler(a.roule); bouge = true; return;
        }
        if (phase === 'haut') { tire = false; avant = null; muet = Math.min(muet, .3); bouge = true; return; }
        if (!p) return;
        let mieux = 1e9, j = 0; for (let i = 0; i <= N; i++) { const d = (R[i].x - p.x) ** 2 + (R[i].z - p.z) ** 2; if (d < mieux) { mieux = d; j = i; } }
        cible = borne(j * ds); bouge = true;
      },
      touche(code, bas) {                                  // flèches gauche et droite : reculer, avancer
        const d = { ArrowRight: 1, ArrowLeft: -1 }[code]; if (!d) return false;
        if (bas) { rouler(false); halte = false; cible = s; pousse = d; } else if (pousse === d) { pousse = 0; bouge = true; }
        return true;
      },
      repos() {
        rouler(false); main = tire = du = fait = halte = false; avant = null; pousse = muet = 0; s = cible = A; regle = -1;
        k.regler('avancer', { valeur: 0 }); k.dire(null);
      },
    };
  },
};
