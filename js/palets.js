// Les compétences en palets : 30 technologies en relief sur un plateau, à prendre, lancer, et poser sur le socle du projet qui les utilise.
// Un seul maillage par matière : la place de chaque palet est lue dans un tableau (uPal), donc 30 palets coûtent trois dessins.
import * as THREE from '../vendor/three.min.js';
import { creerScenette } from './scenette.js';
import { creerMatieres, PALETTES } from './kit.js';
import { galette } from './geometries.js';
import { LOGOS as MARQUES } from './logos.js';
import { TECHNOS } from './textes.js';

const PROJETS = [
  { id: 'focale', nom: 'Focale', accent: '#ff6a2b', stack: ['Next.js', 'React', 'NestJS', 'PostgreSQL', 'Redis', 'APISIX'] },
  { id: 'logareth', nom: 'Logareth', accent: '#12b76a', stack: ['Next.js', 'React', 'NestJS', 'PostgreSQL', 'APISIX', 'Docker'] },
  { id: 'atrium', nom: 'Atrium', accent: '#c2388f', stack: ['Next.js', 'NestJS', 'PostgreSQL', 'APISIX', 'Docker'] },
  { id: 'vinbot', nom: 'VinBOT', accent: '#2f7bff', stack: ['NestJS', 'PostgreSQL', 'Redis', 'APISIX'] },
  { id: 'ronin', nom: 'Rōnin', accent: '#f0a500', stack: ['Flutter', 'NestJS', 'PostgreSQL'] },
  { id: 'octave', nom: 'Octave', accent: '#8455e0', stack: ['Next.js', 'NestJS', 'PostgreSQL'] },
  { id: 'centi', nom: 'Centi décode', accent: '#0fa3b8', stack: ['TypeScript', 'React', 'Python'] },
  { id: 'bureau', nom: 'Bureau des Énigmes', accent: '#d62f4c', stack: ['TypeScript', 'React', 'Python'] },
];
const MOTS = {
  fr: { legende: 'Projet', question: n => `Quelles technos sont citées pour ${n} ?`, debut: (s, n) => (s ? 'Touchez un palet pour le poser sur le socle ' : 'Cliquez sur un palet, ou faites-le glisser jusqu’au socle ') + (/^[aeiou]/i.test(n) ? 'd’' : 'de ') + n + '.', sur: (a, b) => `${a} sur ${b}`,
    juste: t => `${t} est en place.`, faux: (t, n) => `${t} n’est pas cité dans la fiche ${/^[aeiou]/i.test(n) ? 'd’' : 'de '}${n}.`, appui: (t, n, b) => `${t} n’est pas cité, mais ${b} s’appuie dessus.`, retire: t => `${t} quitte le socle.`, fin: (n, l) => `${n} tourne avec ${l}.`, et: ' et ',
    voir: n => `Voir ${n}`, reponse: 'Voir la réponse', ranger: 'Ranger', clavier: 'Palets : flèches pour choisir, Entrée pour poser ou retirer' },
  en: { legende: 'Project', question: n => `Which technologies are listed for ${n}?`, debut: (s, n) => s ? `Tap a tile to place it on the ${n} tray.` : `Click a tile, or drag it onto the ${n} tray.`, sur: (a, b) => `${a} of ${b}`,
    juste: t => `${t} is in place.`, faux: (t, n) => `${t} is not listed on the ${n} project.`, appui: (t, n, b) => `${t} is not listed, but ${b} is built on it.`, retire: t => `${t} leaves the tray.`, fin: (n, l) => `${n} runs on ${l}.`, et: ' and ',
    voir: n => `View ${n}`, reponse: 'Show the answer', ranger: 'Tidy up', clavier: 'Tiles: arrow keys to choose, Enter to place or remove' },
};
const APPUIS = { React: ['Next.js', 'React Native'], 'Node.js': ['NestJS', 'Express', 'Next.js'], TypeScript: ['NestJS'], JavaScript: ['Next.js', 'React'] };   // techno absente de la fiche, mais dont une autre dépend
const descendre = (l, d) => ({ ...l, f: l.f.map(c => Math.max(...c[0].filter((_, i) => i % 2)) < 0 ? c.map(t => t.map((v, i) => i % 2 ? v - d : v)) : c) });
const LOGOS = { ...MARQUES, PostgreSQL: descendre(MARQUES.PostgreSQL, 70), 'React Native': MARQUES.React };   // deux lignes mieux séparées ; React Native porte le vrai logo de React : réduite dans un téléphone, l'orbite devenait une tache
const NOMS = TECHNOS.flatMap(([, l]) => l), N = NOMS.length;

const C = 1.22, D = C / 2, R = .17, EP = .3;             // palet : côté, demi-côté, rayon des coins, épaisseur
const SOL = .08, CASES = 6, A = N + 1, B = A + CASES, NB = B + CASES;   // hauteur du socle ; rangs des cadres neutres (A) et allumés (B) dans uPal

// Plateau large : une famille par rangée, le socle du projet à droite. Plateau haut (téléphone) : 5 colonnes, le socle devant.
function plan(haut) {
  const P = haut ? 1.33 : 1.34, l = haut ? 7.1 : 13.4, p = haut ? 11.3 : 7.24, z0 = -p / 2 + .3 + D, x0 = haut ? -2 * P : -4.28, places = [];
  if (haut) NOMS.forEach((_, i) => places.push([x0 + i % 5 * P, z0 + (i / 5 | 0) * P]));
  else TECHNOS.forEach(([, t], r) => t.forEach((_, c) => places.push([x0 + c * P, z0 + r * P])));
  const s = haut ? { x0: -l / 2 + .3, x1: l / 2 - .3, z0: z0 + 5 * P + D + .2, z1: p / 2 - .3 } : { x0: 3.32, x1: l / 2 - .3, z0: z0 + P - D, z1: p / 2 - .3 };
  const nom = haut ? { x: s.x0 + 1.26, z: (s.z0 + s.z1) / 2, l: 2.08, h: .8 } : { x: (s.x0 + s.x1) / 2, z: s.z0 + .56, l: 2.8, h: .9 };
  const cases = n => { const cx = haut ? s.x1 - 2.13 : nom.x, cz = haut ? nom.z : s.z1 - 2.12, q = 1.31, k = haut ? (n === 4 ? 2 : 3) : n === 3 ? 1 : 2, r = Math.ceil(n / k); return Array.from({ length: n }, (_, i) => [cx + (i % k - (k - 1) / 2) * q, cz + ((i / k | 0) - (r - 1) / 2) * q]); };
  return { haut, l, p, P, x0, z0, places, s, nom, cases, bx: l / 2 - .16 - D, bz: p / 2 - .16 - D };
}

const carre = (c, r) => { const f = new THREE.Shape(), h = c / 2; f.moveTo(-h + r, -h); f.lineTo(h - r, -h); f.absarc(h - r, -h + r, r, -Math.PI / 2, 0); f.lineTo(h, h - r); f.absarc(h - r, h - r, r, 0, Math.PI / 2); f.lineTo(-h + r, h); f.absarc(-h + r, h - r, r, Math.PI / 2, Math.PI); f.lineTo(-h, -h + r); f.absarc(-h + r, -h + r, r, Math.PI, Math.PI * 1.5); return f; };
const chemin = (t, s, dx, dy) => { const a = []; for (let i = 0; i < t.length; i += 2) a.push(new THREE.Vector2((t[i] - dx) * s, (t[i + 1] - dy) * s)); return a; };

// Relief d'un logo, posé à plat : flancs droits, petit chanfrein, dessus triangulé d'après le contour rentré (ExtrudeGeometry bouche des lettres quand il chanfreine).
function relief(formes, h, b) {
  const pos = [], nor = [], pt = (x, y, z, n) => { pos.push(x, y, -z); nor.push(n[0], n[1], -n[2]); };
  for (const contours of formes) {
    const rentres = contours.map((c, k) => {
      const n = c.length, aire = c.reduce((s, p, i) => s + p.x * c[(i + 1) % n].y - c[(i + 1) % n].x * p.y, 0), g = (aire > 0) === (k === 0) ? 1 : -1;   // matière à gauche du tracé
      const ar = c.map((p, i) => { const q = c[(i + 1) % n], x = q.x - p.x, y = q.y - p.y, d = Math.hypot(x, y) || 1; return [y / d * g, -x / d * g]; });                // normale sortante de chaque côté
      const som = c.map((p, i) => { const u = ar[(i + n - 1) % n], v = ar[i], e = 1 + u[0] * v[0] + u[1] * v[1], m = Math.min(1 / Math.max(e, .01), 1.6); return new THREE.Vector2(p.x - (u[0] + v[0]) * b * m, p.y - (u[1] + v[1]) * b * m); });
      const lisse = (i, j) => { const u = ar[i], v = ar[j]; if (u[0] * v[0] + u[1] * v[1] < .8) return u; const x = u[0] + v[0], y = u[1] + v[1], d = Math.hypot(x, y); return [x / d, y / d]; };
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, na = lisse(i, (i + n - 1) % n), nb = lisse(i, j), A = [c[i].x, c[i].y], B = [c[j].x, c[j].y], C = [som[i].x, som[i].y], E = [som[j].x, som[j].y], bas = v => [v[0], 0, v[1]], pan = v => [v[0] * .7, .7, v[1] * .7];
        const quad = (P, y0, Q, y1, f) => { const l = [[P[0], y0, f(na)], [P[1], y0, f(nb)], [Q[1], y1, f(nb)], [Q[0], y1, f(na)]]; for (const t of g > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) pt(l[t][0][0], l[t][1], l[t][0][1], l[t][2]); };
        quad([A, B], 0, [A, B], h - b, bas); quad([A, B], h - b, [C, E], h, pan);
      }
      return som;
    });
    const S = rentres.flat(); for (const f of THREE.ShapeUtils.triangulateShape(rentres[0], rentres.slice(1))) { const [p, q, r] = f.map(i => S[i]), o = (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x) > 0; for (const v of o ? [p, q, r] : [p, r, q]) pt(v.x, h, v.y, [0, 1, 0]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
}

// Assemble des géométries en un seul maillage : aN = rang dans uPal, aD = tour de montée ; couleur ou uv si présents.
function fondre(liste, extra) {
  const g = new THREE.BufferGeometry(), nb = liste.reduce((s, x) => s + x.g.attributes.position.count, 0), noms = { position: 3, normal: 3, ...extra };
  for (const a in noms) { const t = new Float32Array(nb * noms[a]); let o = 0; for (const x of liste) { t.set(x.g.attributes[a].array, o); o += x.g.attributes[a].array.length; } g.setAttribute(a, new THREE.BufferAttribute(t, noms[a])); }
  const n = new Float32Array(nb), d = new Float32Array(nb); let o = 0; for (const x of liste) { const c = x.g.attributes.position.count; n.fill(x.n, o, o + c); d.fill(x.d, o, o + c); o += c; }
  g.setAttribute('aN', new THREE.BufferAttribute(n, 1)); g.setAttribute('aD', new THREE.BufferAttribute(d, 1)); return g;
}

// Couleur de marque ajustée jusqu'à 3:1 sur le palet : on garde la teinte, on change la clarté.
const FONDS = { JavaScript: ['#17191c', '#17191c'], TypeScript: ['#ffffff', '#ffffff'], HTML: ['#ffffff', '#ffffff'], CSS: ['#ffffff', '#ffffff'], 'Next.js': ['#f6f4ef', '#17191c'], Symfony: ['#f6f4ef', '#17191c'], PHP: ['#f6f4ef', '#24262b'] };   // [jour, nuit]
const lum = c => .2126 * c.r + .7152 * c.g + .0722 * c.b, contraste = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
function lisible(hex, fond, nuit) {
  const c = new THREE.Color(hex), f = lum(new THREE.Color(fond)), q = {};
  for (let i = 0; i < 60 && contraste(lum(c), f) < (nuit ? 3.6 : 3.1); i++) { c.getHSL(q); c.setHSL(q.h, q.s, q.l + (nuit ? .012 : -.012)); }
  return c;
}

// Le plateau change de forme quand la largeur passe le seuil (téléphone tourné) : on le remonte avec le même projet et les mêmes palets posés.
export async function creer(boite, o) {
  let m = await monter(boite, o), occupe = false; const parent = boite.parentElement;
  const verifier = async () => {
    const l = parent.clientWidth; if (occupe || !l || (l < 640) === m.haut) return; occupe = true;
    try { const e = m.etat(); m.detruire(); m = await monter(boite, e); } finally { occupe = false; } verifier();
  };
  new ResizeObserver(verifier).observe(parent);
  return { theme: n => m.theme(n), langue: l => m.langue(l) };
}

async function monter(boite, { sombre, langue, choisi, poses = [] }) {
  await Promise.all(['Aé', 'ō'].map(t => document.fonts.load('600 40px "Funnel Display"', t))).catch(() => {});
  const haut = boite.parentElement.clientWidth < 640, G = plan(haut), doigt = matchMedia('(hover:none)').matches;
  let lg = langue, projet = PROJETS.find(p => p.id === choisi) || PROJETS.find(p => p.id === 'octave'), places = G.cases(projet.stack.length), S = null, nuit = sombre;

  // ---------- HTML
  const el = (nom, props = {}, ...enfants) => { const e = Object.assign(document.createElement(nom), props); e.append(...enfants); return e; };
  const toile = el('canvas'), titre = el('p', { className: 'essaiTitre' }), dit = el('output', { className: 'essaiDit' }), compte = el('b'), phrase = el('span'), lien = el('a', { hidden: true });
  toile.setAttribute('aria-hidden', 'true'); dit.setAttribute('aria-live', 'polite'); dit.append(compte, ' ', phrase);
  const legende = el('legend', { className: 'vh' }), choix = el('fieldset', {}, legende);
  const radios = PROJETS.map(p => { const r = el('input', { type: 'radio', name: 'palets-projet', value: p.id, checked: p === projet }); r.onchange = () => choisir(p); choix.append(el('label', {}, r, el('span', { textContent: p.nom }))); return r; });
  const bRep = el('button', { type: 'button', onclick: () => repondre() }), bRang = el('button', { type: 'button', onclick: () => { ranger(); parler('debut'); } });
  const clavier = el('div', { className: 'palClavier' }); clavier.setAttribute('role', 'group');
  const touches = NOMS.map((n, i) => { const b = el('button', { type: 'button', tabIndex: i ? -1 : 0 }); b.setAttribute('aria-label', n); b.onclick = () => jouer(T[i]); b.onfocus = () => { foyer = b.matches(':focus-visible') ? T[i] : null; montrer = !!foyer; touches.forEach(x => x.tabIndex = x === b ? 0 : -1); S.reveiller(); }; b.onblur = () => { foyer = null; S.reveiller(); }; clavier.append(b); return b; });
  clavier.onkeydown = e => {
    const i = touches.indexOf(document.activeElement), [x, z] = G.places[i] || []; if (i < 0) return;
    const rangee = s => { const l = G.places.map((p, j) => [j, p]).filter(([, p]) => (p[1] - z) * s > .5); if (!l.length) return i; const zz = s > 0 ? Math.min(...l.map(q => q[1][1])) : Math.max(...l.map(q => q[1][1])); return l.filter(q => Math.abs(q[1][1] - zz) < .1).sort((a, b) => Math.abs(a[1][0] - x) - Math.abs(b[1][0] - x))[0][0]; };
    const j = { ArrowRight: Math.min(N - 1, i + 1), ArrowLeft: Math.max(0, i - 1), ArrowDown: rangee(1), ArrowUp: rangee(-1), Home: 0, End: N - 1 }[e.key];
    if (j !== undefined) { e.preventDefault(); touches[j].focus({ preventScroll: true }); }
  };
  boite.classList.toggle('haut', haut);
  boite.replaceChildren(el('div', { className: 'commandes palTete' }, titre, choix), el('div', { className: 'palVue' }, toile, clavier), el('div', { className: 'commandes palPied' }, dit, lien, bRep, bRang));

  let mot = ['debut'];
  const parler = (...m) => {
    mot = m; const q = MOTS[lg], [k, t] = m, n = projet.nom, l = projet.stack; const poses = T.filter(p => p.etat === 'loge' || p.but >= 0).length; compte.textContent = q.sur(poses, l.length);
    phrase.textContent = k === 'debut' ? q.debut(doigt, n) : k === 'fin' ? q.fin(n, l.slice(0, -1).join(', ') + q.et + l.at(-1)) : q[k](t, n, projet.stack.find(x => APPUIS[t]?.includes(x)));
    lien.hidden = poses < l.length; touches.forEach((b, i) => b.setAttribute('aria-pressed', T[i].but >= 0));
  };
  const ecrire = () => { const q = MOTS[lg]; titre.textContent = q.question(projet.nom); legende.textContent = q.legende; bRep.textContent = q.reponse; bRang.textContent = q.ranger; lien.textContent = q.voir(projet.nom); lien.href = '#' + projet.id; clavier.setAttribute('aria-label', q.clavier); boite.style.setProperty('--teinte', projet.accent); parler(...mot); };

  // ---------- État et physique. Tous les palets restent droits : le contact se calcule entre carrés arrondis de même orientation.
  const T = NOMS.map((nom, i) => ({ nom, i, x: G.places[i][0], z: G.places[i][1], y: 0, vx: 0, vz: 0, etat: 'libre', chute: 0, lance: false, but: -1, g: null }));   // but = case du socle visée ou occupée
  const pal = Array.from({ length: NB }, () => new THREE.Vector4(0, 0, 0, 1)), uPal = { value: pal }, feux = new Float32Array(CASES);
  let montrer = false, tenu = null, foyer = null, survol = null, reste = 0;
  const moins = matchMedia('(prefers-reduced-motion: reduce)'), calme = () => moins.matches, juste = p => projet.stack.includes(p.nom), dansSocle = (x, z, m = 0) => x > G.s.x0 - m && z > G.s.z0 - m;

  const mener = (p, etapes, fin) => { p.etat = 'guide'; p.chute = 0; p.vx = p.vz = 0; p.g = { l: etapes, t: 0, de: [p.x, p.y, p.z], fin }; if (p === tenu) tenu = null; S.reveiller(); };
  const chezLui = (p, delai = 0, h = .5, d = .62) => { p.but = -1; const [x, z] = G.places[p.i]; if (p.etat === 'libre' && Math.hypot(p.x - x, p.z - z) < .004) { p.x = x; p.z = z; return; } mener(p, [{ x, z, y: 0, h, d, delai }], () => { p.etat = 'libre'; p.chute = .001; }); };
  const caseLibre = (x, z) => { let m = -1, d = 1e9; places.forEach((c, i) => { if (T.some(p => p.but === i)) return; const e = x === undefined ? i : Math.hypot(c[0] - x, c[1] - z); if (e < d) { d = e; m = i; } }); return m; };
  function loger(p, i, delai = 0, h = .6) {
    p.but = i; const [x, z] = places[i];
    mener(p, [{ x, z, y: SOL, h, d: .42, delai }], () => { p.etat = 'loge'; });
  }
  // Un palet arrive sur le socle : le bon s'enclenche, l'autre repart à sa place.
  function juger(p, x, z) {
    if (juste(p)) {
      loger(p, caseLibre(x, z), 0, x === undefined ? .6 : .05);
      const fini = projet.stack.every(n => T[NOMS.indexOf(n)].but >= 0); parler(fini ? 'fin' : 'juste', p.nom); if (fini) saluer();
    } else {
      const i = caseLibre(x, z), c = i >= 0 ? places[i] : [G.nom.x, G.nom.z], [hx, hz] = G.places[p.i]; p.but = -1;
      mener(p, [{ x: c[0], z: c[1], y: SOL + .12, h: x === undefined ? .6 : .05, d: .4 }, { x: hx, z: hz, y: 0, h: .5, d: .8, delai: .28 }], () => { p.etat = 'libre'; p.chute = .001; }); parler(projet.stack.some(x => APPUIS[p.nom]?.includes(x)) ? 'appui' : 'faux', p.nom);
    }
  }
  const jouer = p => { if (p.but >= 0 && p.etat === 'guide') return; if (p.but >= 0) {   // en vol vers sa case : un double clic ne le retire pas
    chezLui(p); parler('retire', p.nom); } else if (p.etat !== 'guide') juger(p); };
  // Stack complète : les palets du socle se soulèvent l'un après l'autre.
  function saluer() { attente = calme() ? 0 : .62; }
  let attente = 0;
  const ranger = (tout = true) => T.filter(p => p !== tenu && (tout || p.etat === 'libre')).sort((a, b) => a.i - b.i).forEach((p, k) => chezLui(p, k * .012, .42 + .36 * (k % 3), .7));
  function repondre() { projet.stack.map(n => T[NOMS.indexOf(n)]).filter(p => p.but < 0).forEach((p, k) => loger(p, caseLibre(), k * .16, .75)); parler('fin'); saluer(); attente += attente ? projet.stack.length * .16 : 0; }
  function choisir(p) { T.forEach(t => t.but >= 0 && chezLui(t)); projet = p; places = G.cases(p.stack.length); mot = ['debut']; attente = 0; colorer(); ecrire(); S.reveiller(); }

  function pas(h) {
    const L = T.filter(p => p.etat === 'libre'); let actif = false;
    for (const p of L) {
      const v = Math.hypot(p.vx, p.vz); if (v) { const f = Math.max(0, v * Math.exp(-1.5 * h) - 2.6 * h) / v; p.vx *= f; p.vz *= f; p.x += p.vx * h; p.z += p.vz * h; if (v * f < .02) p.vx = p.vz = 0; actif = true; }
      if (p.lance && dansSocle(p.x + D * .6, p.z + D * .6)) { p.lance = false; juger(p, p.x, p.z); return true; }
      if (!p.vx && !p.vz) p.lance = false; p.dessus = false;
    }
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const a = L[i], b = L[j]; if (a.etat !== 'libre' || b.etat !== 'libre') continue;
        const dx = b.x - a.x, dz = b.z - a.z, ax = Math.abs(dx) - C + 2 * R, az = Math.abs(dz) - C + 2 * R; if (ax >= 2 * R || az >= 2 * R) continue;
        const coin = ax > 0 && az > 0, q = coin ? Math.hypot(ax, az) : Math.max(ax, az), e = 2 * R - q; if (e <= .0004) continue;
        let nx = 0, nz = 0; if (coin) { nx = ax / q * Math.sign(dx); nz = az / q * Math.sign(dz); } else if (ax > az) nx = Math.sign(dx) || 1; else nz = Math.sign(dz) || 1;
        actif = true;
        if (a.chute || b.chute) {                      // un palet tombe sur les autres : ils s'écartent, il descend ensuite entre eux
          const m = Math.min(e, 4.6 * h / 5), ka = a.chute && !b.chute ? .2 : b.chute && !a.chute ? .8 : .5; a.x -= nx * m * ka; a.z -= nz * m * ka; b.x += nx * m * (1 - ka); b.z += nz * m * (1 - ka);
          if (e > .02) { if (a.chute) a.dessus = true; else if (b.chute) b.dessus = true; }
          const f = Math.hypot(a.chute ? a.vx : b.vx, a.chute ? a.vz : b.vz); if (!k && f > 1.5) { const o = a.chute ? b : a, s = a.chute ? 1 : -1, w = Math.max(0, f * .55 - s * (o.vx * nx + o.vz * nz)); o.vx += s * nx * w * .35; o.vz += s * nz * w * .35; }
          continue;
        }
        const m = Math.min(e, .05) * .5, u = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; a.x -= nx * m; a.z -= nz * m; b.x += nx * m; b.z += nz * m;
        if (u < 0) { const w = -u * (u < -.4 ? .78 : .5); a.vx -= nx * w; a.vz -= nz * w; b.vx += nx * w; b.vz += nz * w; }
      }
      for (const p of L) {                             // bords du plateau et du socle
        if (p.etat !== 'libre') continue; const r = .55;
        if (Math.abs(p.x) > G.bx) { p.x = Math.sign(p.x) * G.bx; if (p.vx * p.x > 0) p.vx *= -r; }
        if (Math.abs(p.z) > G.bz) { p.z = Math.sign(p.z) * G.bz; if (p.vz * p.z > 0) p.vz *= -r; }
        const ex = p.x + D + .04 - G.s.x0, ez = p.z + D + .04 - G.s.z0;
        if (ex > 0 && ez > 0) { if (ex < ez && !haut) { p.x -= ex; if (p.vx > 0) p.vx *= -r; } else { p.z -= ez; if (p.vz > 0) p.vz *= -r; } }
      }
    }
    for (const p of L) if (p.chute) {
      actif = true; if (p.dessus) { p.chute += h; p.y += (EP + .06 - p.y) * Math.min(1, 14 * h); } else { p.vy = (p.vy || 0) + 26 * h; p.y -= p.vy * h; if (p.y <= 0) { p.y = p.chute = p.vy = 0; } }
      if (p.dessus) p.vy = 0;
      if (p.chute > 1.8) { p.vy = 0; const c = G.places[p.i]; if (T.some(q => q !== p && q.etat === 'libre' && Math.abs(q.x - c[0]) < C && Math.abs(q.z - c[1]) < C)) ranger(false); else chezLui(p); return true; }   // plus de place : on range
    }
    return actif;
  }

  const bond = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2, doux = t => t * t * (3 - 2 * t);
  function maj(t, dt) {
    let bouge = false; const vif = calme();
    if (attente > 0 && (attente -= dt) <= 0) T.filter(p => p.etat === 'loge').sort((a, b) => a.but - b.but).forEach((p, k) => mener(p, [{ x: p.x, z: p.z, y: SOL, h: .34, d: .42, delai: k * .09 }], () => { p.etat = 'loge'; }));
    if (attente > 0) bouge = true;
    for (const p of T) if (p.etat === 'guide') {
      bouge = true; const g = p.g; g.t += dt;
      while (g.l.length) {
        const e = g.l[0], [x, y, z] = g.de, u = vif ? 1 : Math.min(1, Math.max(0, (g.t - (e.delai || 0)) / e.d)), s = doux(u); if (g.t < (e.delai || 0) && !vif) break;
        p.x = x + (e.x - x) * s; p.z = z + (e.z - z) * s; p.y = y + (e.y - y) * s + Math.sin(Math.PI * Math.min(1, u * 1.04)) * e.h * (u < 1);
        if (u < 1) break; g.l.shift(); g.t = 0; g.de = [e.x, e.y, e.z];
      }
      if (!g.l.length && p.g === g) { p.g = null; g.fin(); }
    }
    if (tenu) {
      const k = vif ? 1 : 1 - Math.exp(-26 * dt), x = p0(tenu.cx, G.bx + .1), z = p0(tenu.cz, G.bz), ax = tenu.x, az = tenu.z; tenu.x += (x - ax) * k; tenu.z += (z - az) * k; tenu.y += (.56 - tenu.y) * (vif ? 1 : 1 - Math.exp(-14 * dt));
      const w = 1 - Math.exp(-18 * dt); tenu.vx += ((tenu.x - ax) / dt - tenu.vx) * w; tenu.vz += ((tenu.z - az) / dt - tenu.vz) * w;
      if (Math.hypot(tenu.x - x, tenu.z - z) + Math.abs(.56 - tenu.y) > .002) bouge = true;
    }
    if (vif) { for (let i = 0; i < 600 && pas(1 / 120); i++) bouge = true; }
    else { reste = Math.min(reste + dt, .05); while (reste >= 1 / 120) { reste -= 1 / 120; if (pas(1 / 120)) bouge = true; } }
    for (const p of T) if (p.etat === 'libre' && !p.chute) { const c = p === foyer ? .22 : p === survol ? .09 : 0; if (Math.abs(p.y - c) > .001) { p.y += (c - p.y) * (vif ? 1 : 1 - Math.exp(-16 * dt)); bouge = true; } else p.y = c; }
    T.forEach((p, i) => pal[i + 1].set(p.x, p.y, p.z, 1));
    for (let i = 0; i < CASES; i++) {
      const c = places[i], plein = T.some(p => p.but === i && p.etat === 'loge' || p.but === i && p.y < .2 && p.etat === 'guide' && dansSocle(p.x, p.z)) ? 1 : 0;
      if (Math.abs(feux[i] - plein) > .002) { feux[i] += (plein - feux[i]) * (vif ? 1 : 1 - Math.exp(-13 * dt)); bouge = true; } else feux[i] = plein;
      pal[A + i].set(c?.[0] || 0, SOL, c?.[1] || 0, c ? 1 : 0); pal[B + i].set(c?.[0] || 0, SOL - (1 - feux[i]) * .2, c?.[1] || 0, c && feux[i] > .01 ? 1 : 0);
    }
    return bouge;
  }
  const p0 = (v, b) => Math.max(-b, Math.min(b, v));

  // ---------- Dessins : noms, familles, projet
  const texture = (l, h) => { const c = el('canvas', { width: l, height: h }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c: c.getContext('2d'), l, h, t }; };
  const FONTE = '"Funnel Display","Avenir Next",sans-serif', noms = texture(1920, 576), plateau = texture(Math.round(G.l * 150), Math.round(G.p * 150)), marque = texture(Math.round(G.nom.l * 260), Math.round(G.nom.h * 260));
  NOMS.forEach((n, i) => { const c = noms.c, u = 384 / 1.16; let t = haut ? .2 : .178; c.font = `600 ${t * u}px ${FONTE}`; t *= Math.min(1, 1.07 * u / c.measureText(n).width); c.font = `600 ${t * u}px ${FONTE}`; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillText(n, i % 5 * 384 + 192, (i / 5 | 0) * 96 + 64); });
  function dessinerPlateau() {
    const { c, l, h, t } = plateau, u = 150; c.clearRect(0, 0, l, h); c.fillStyle = c.strokeStyle = '#fff'; c.lineWidth = 2.4; c.globalAlpha = .4;
    for (const [x, z] of G.places) { c.beginPath(); c.roundRect((x + G.l / 2 - D + .05) * u, (z + G.p / 2 - D + .05) * u, (C - .1) * u, (C - .1) * u, (R - .04) * u); c.stroke(); }
    c.globalAlpha = 1; c.textBaseline = 'middle';
    if (!haut) {
      const L = TECHNOS.map(([f]) => f[lg === 'fr' ? 0 : 1].split(/ (?=et |and )/)); c.font = `600 100px ${FONTE}`; const q = Math.min(.245, 1.29 / Math.max(...L.flat().map(m => c.measureText(m).width / 100))); c.font = `600 ${q * u}px ${FONTE}`;
      L.forEach((m, r) => m.forEach((s, i) => c.fillText(s, .36 * u, (G.z0 + r * G.P + G.p / 2 + (i - (m.length - 1) / 2) * .29) * u)));
    }
    t.needsUpdate = true;
  }
  function dessinerMarque() { const { c, l, h, t } = marque; c.clearRect(0, 0, l, h); c.fillStyle = '#fff'; c.font = `600 ${(haut ? .56 : .66) * 260}px ${FONTE}`; const w = c.measureText(projet.nom).width, s = Math.min(1, l * .98 / w); c.save(); c.translate(haut ? 0 : l / 2, h / 2); c.scale(s, s); c.textAlign = haut ? 'left' : 'center'; c.textBaseline = 'middle'; c.fillText(projet.nom, 0, 0); c.restore(); t.needsUpdate = true; }

  // ---------- Matières qui suivent uPal : celles du kit, avec un déplacement par palet
  const DECLARE = `attribute float aN; uniform vec4 uPal[${NB}];\n`, PLACE = 'transformed = transformed * uPal[int(aN + .5)].w + uPal[int(aN + .5)].xyz;';
  const mobiliser = m => { const avant = m.onBeforeCompile, cle = m.customProgramCacheKey?.() || ''; m.onBeforeCompile = s => { avant(s); s.uniforms.uPal = uPal; s.vertexShader = DECLARE + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + PLACE); }; m.customProgramCacheKey = () => 'palets-' + cle; return m; };
  let K, teintes;

  function construire(k) {
    K = k; const M = creerMatieres(projet.accent, k.u, { beton: 'carton', sombre: 'carton', ecran: 'carton', tranche: 'metal' }), sans = { traits: false };
    const mat = k.mat; mat.palet = mobiliser(M.blanc); mat.logo = mobiliser(M.beton); mat.texte = mobiliser(M.sombre); mat.cadre = mobiliser(M.tranche); mat.allume = mobiliser(M.accent); mat.encre = M.ecran; mat.marque = M.plaque; mat.logo.vertexColors = true;
    for (const [m, t] of [[mat.texte, noms], [mat.encre, plateau], [mat.marque, marque]]) { m.map = t.t; m.transparent = true; m.depthWrite = false; m.polygonOffset = false; }
    const ombre = mobiliser(Object.assign(new THREE.MeshDepthMaterial(), { onBeforeCompile: s => k.ombre.onBeforeCompile(s) }));
    k.releve.uniforms.uPal = uPal; k.releve.vertexShader = DECLARE + k.releve.vertexShader.replace('vec3 transformed = position;', 'vec3 transformed = position;' + PLACE);
    const poser = (g, m) => { const o = k.piece(g, m, sans); o.customDepthMaterial = ombre; o.frustumCulled = false; k.corps.add(o); return o; };
    const decalque = (g, m, y = 0) => { const o = k.piece(g, m, sans); o.castShadow = false; o.layers.set(1); o.position.y = y; o.frustumCulled = false; k.corps.add(o); return o; };

    // Palets et reliefs
    const corps = galette(carre(C, R), EP, 8), tour = i => .04 + .62 * i / N, L = [], Q = []; teintes = [];
    poser(fondre(T.map((p, i) => ({ g: corps, n: i + 1, d: tour(i) }))), 'palet');
    NOMS.forEach((n, i) => {
      const { f } = LOGOS[n]; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [q] of f) for (let j = 0; j < q.length; j += 2) { a = Math.min(a, q[j]); b = Math.max(b, q[j]); c = Math.min(c, q[j + 1]); d = Math.max(d, q[j + 1]); }
      const s = Math.min(.94 / (b - a), .68 / (d - c)), X = (a + b) / 2, Y = (c + d) / 2, z = -.125;
      const g = relief(f.map(c => c.map(t => chemin(t, s, X, Y))), .1, .006).translate(0, EP - .004, z);
      const pose = (g, encre) => { const nb = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(nb * 3), 3)); L.push({ g, n: i + 1, d: tour(i) }); teintes.push({ n, nb, encre }); };
      pose(g);
      if (FONDS[n]) pose(new THREE.ExtrudeGeometry(new THREE.Shape(chemin(f[0][0], s * .985, X, Y)), { depth: .055, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, EP - .002, z), FONDS[n]);   // fond des lettres en creux : moins profond, donc lisible de biais
      const t = new THREE.PlaneGeometry(1.16, .29).rotateX(-Math.PI / 2).translate(0, EP + .003, .425).toNonIndexed(), uv = t.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setXY(j, (i % 5 + uv.getX(j)) / 5, 1 - ((i / 5 | 0) + 1 - uv.getY(j)) / 6); Q.push({ g: t, n: i + 1, d: tour(i) });
    });
    k.logos = poser(fondre(L, { color: 3 }), 'logo'); k.logos.castShadow = false;
    const tx = poser(fondre(Q, { uv: 2 }), 'texte'); tx.castShadow = false; tx.layers.set(1);

    // Rebord, socle du projet et ses cases
    const { s } = G, h = .13, e = .13; for (const z of [-1, 1]) k.fixe(k.boite(G.l, h, e), 'tranche', [0, 0, z * (G.p - e) / 2]); for (const x of [-1, 1]) k.fixe(k.boite(e, h, G.p - 2 * e), 'tranche', [x * (G.l - e) / 2, 0, 0]);
    k.fixe(galette((q => { q.moveTo(-1, -1); return carre2(s.x1 - s.x0, s.z1 - s.z0, .14); })(new THREE.Shape()), SOL, 8), 'sombre', [(s.x0 + s.x1) / 2, 0, (s.z0 + s.z1) / 2]);
    const cadre = (c, h) => { const f = carre(c, R + .04); f.holes.push(carre(C + .015, R)); return galette(f, h, 8); };
    const rang = (g, b) => Array.from({ length: CASES }, (_, i) => ({ g, n: b + i, d: .9 }));
    poser(fondre(rang(cadre(1.302, .07), A)), 'cadre'); poser(fondre(rang(cadre(1.306, .15), B)), 'allume');
    decalque(new THREE.PlaneGeometry(G.l, G.p).rotateX(-Math.PI / 2), 'encre', .004);
    decalque(new THREE.PlaneGeometry(G.nom.l, G.nom.h).rotateX(-Math.PI / 2).translate(G.nom.x, 0, G.nom.z), 'marque', SOL + .004);
    return maj;
  }
  function carre2(l, p, r) { const f = new THREE.Shape(), a = l / 2, b = p / 2; f.moveTo(-a + r, -b); f.lineTo(a - r, -b); f.absarc(a - r, -b + r, r, -Math.PI / 2, 0); f.lineTo(a, b - r); f.absarc(a - r, b - r, r, 0, Math.PI / 2); f.lineTo(-a + r, b); f.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); f.lineTo(-a, -b + r); f.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return f; }

  const TON = { jour: { palet: '#f6f4ef', encre: '#17191c', bord: '#4a3420', cadre: '#6b6f75' }, nuit: { palet: '#24262b', encre: '#f1efe9', bord: '#e6e4de', cadre: '#7d8087' } };
  function habiller(p, n) {
    nuit = n; const m = p.mat, c = TON[n ? 'nuit' : 'jour'];
    m.palet.color.set(c.palet); m.palet.roughness = n ? .42 : .8; m.logo.color.set('#fff'); m.logo.roughness = n ? .4 : .5; m.logo.metalness = m.palet.metalness = 0;
    for (const t of [m.texte, m.encre, m.marque]) { t.metalness = 0; t.roughness = .8; } m.texte.color.set(c.encre); m.encre.color.set(c.bord); m.marque.color.set('#f1efe9'); m.cadre.color.set(c.cadre); m.cadre.metalness = .5; m.cadre.roughness = .45;
    m.allume.color.copy(m.accent.color); m.allume.emissive.set(projet.accent); m.allume.emissiveIntensity = n ? .55 : .05; m.allume.roughness = .3;
    if (habiller.n !== n) { habiller.n = n; const t = p.logos.geometry.attributes.color; let o = 0; for (const { n: nom, nb, encre } of teintes) { const q = encre ? new THREE.Color(encre[n ? 1 : 0]) : nom === 'JavaScript' ? new THREE.Color(LOGOS[nom].c) : lisible(LOGOS[nom].c || c.encre, c.palet, n); for (let i = 0; i < nb; i++) q.toArray(t.array, (o + i) * 3); o += nb; } t.needsUpdate = true; }
  }
  function colorer() {                                  // le socle prend la teinte et le nom du projet
    const p = S.p, a = new THREE.Color(projet.accent); p.def.accent = projet.accent; p.u.uTeinte.value.copy(a); p.mat.accent.emissive.copy(a); p.mat.accent.jourC.setRGB(...[a.r, a.g, a.b].map(v => .86 * v ** 1.15)); p.habiller(PALETTES[nuit ? 'nuit' : 'jour']); habiller(p, nuit); dessinerMarque();
  }

  // Cadrage : la plus petite distance qui montre tout le plateau, quelle que soit la forme du canevas
  function vue(L, H, n) {
    const az = 0, el = haut ? 66 : 62, f = 15, r = Math.PI / 180, ca = Math.cos(az * r), sa = Math.sin(az * r), ce = Math.cos(el * r), se = Math.sin(el * r), t = Math.tan(f / 2 * r), bas = n ? -1.05 : -.66, X = G.l / 2 + .08, Z = G.p / 2 + .08, P = [];
    for (const x of [-X, X + (haut ? .1 : .22)]) for (const z of [-Z, Z]) for (const y of [bas, .16]) P.push([x, y, z]); P.push([0, .95, -Z]);   // marge haute : un palet soulevé au dernier rang reste entier
    let c = [0, 0, 0], d = 30, mg = 1.012;
    for (let i = 0; i < 14; i++) {
      let gx = [1e9, -1e9], gy = [1e9, -1e9]; for (const p of P) { const q = p.map((v, k) => v - c[k]), u = q[0] * ca - q[2] * sa, w = q[0] * sa * ce + q[1] * se + q[2] * ca * ce, v = -q[0] * sa * se + q[1] * ce - q[2] * ca * se, k = 1 / ((d - w) * t); gx = [Math.min(gx[0], u * k * H / L), Math.max(gx[1], u * k * H / L)]; gy = [Math.min(gy[0], v * k), Math.max(gy[1], v * k)]; }
      const mx = (gx[0] + gx[1]) / 2 * d * t * L / H, my = (gy[0] + gy[1]) / 2 * d * t; c = [c[0] + mx * ca - my * sa * se, c[1] + my * ce, c[2] - mx * sa - my * ca * se]; d *= Math.max((gx[1] - gx[0]) / 2, (gy[1] - gy[0]) / 2) * mg;
    }
    return { c, az, el, f, l: 2 * d * t * L / H, h: 2 * d * t };
  }

  dessinerPlateau();
  S = creerScenette(toile, { id: 'palets', accent: projet.accent, taille: [G.l, G.p], socle: .69, peaux: { plaque: 'bois' }, construire, vue, theme: habiller, suivre }, { sombre, perdu: v => boite.classList.toggle('perdu', v) });
  boite.hidden = false; dessinerMarque(); ecrire(); boite.closest('section').classList.add('avec3d');

  // Contour du palet choisi au clavier
  function suivre(p, cam, L, H) {
    if (!foyer) return; const { x, y, z } = foyer, q = [[-D, -D], [D, -D], [-D, D], [D, D]].map(([a, b]) => p.ecran([x + a, y + EP, z + b], cam, L, H)), X = q.map(v => v[0]), Y = q.map(v => v[1]), s = touches[foyer.i].style;
    s.left = Math.min(...X) + 'px'; s.top = Math.min(...Y) + 'px'; s.width = Math.max(...X) - Math.min(...X) + 'px'; s.height = Math.max(...Y) - Math.min(...Y) + 'px';
    if (montrer) { montrer = false; touches[foyer.i].scrollIntoView({ block: 'nearest' }); }      // le palet choisi reste à l'écran
  }

  // ---------- Souris et doigt
  const sous = ev => { const r = S.lancer(ev), m = ev.pointerType === 'touch' ? .06 : 0; let mieux = null; for (const y of [EP + .07, .1]) { const q = r.plan(y); if (!q) continue; for (const p of T) if (p !== tenu && Math.abs(p.x - q[0]) < D + m && Math.abs(p.z - q[1]) < D + m && (!mieux || p.y > mieux.y)) mieux = p; if (mieux) break; } return mieux; };
  let geste = null;
  const prendre = ev => {
    const p = geste.p; if (tenu || p.etat === 'guide' && p.but < 0 && p.g?.l.length > 1) return; geste.pris = true; p.quitte = p.but >= 0; p.but = -1; p.g = null; p.chute = 0; p.vx = p.vz = p.vy = 0; p.etat = 'tenu'; tenu = p;
    const q = S.lancer(geste.ev).plan(p.y + EP); geste.o = [p.x - q[0], p.z - q[1]]; if (geste.doigt) geste.o[1] -= .55; clearTimeout(geste.minuterie); try { toile.setPointerCapture(ev.pointerId); } catch { /* pointeur déjà levé */ } toile.style.cursor = 'grabbing'; survol = null; viser(ev);
  };
  const viser = ev => { const q = S.lancer(ev).plan(tenu.y + EP); if (q) { tenu.cx = q[0] + geste.o[0]; tenu.cz = q[1] + geste.o[1]; } S.reveiller(); };
  toile.addEventListener('pointerdown', ev => {
    if (geste || ev.button) return; const p = sous(ev); geste = { p, ev, x: ev.clientX, y: ev.clientY, id: ev.pointerId, t: performance.now(), doigt: ev.pointerType === 'touch' };
    if (p && geste.doigt) geste.minuterie = setTimeout(() => geste?.p === p && prendre(ev), 280);
    if (!p && !geste.doigt) { geste.a = true; toile.setPointerCapture(ev.pointerId); }
  });
  toile.addEventListener('pointermove', ev => {
    if (!geste) { if (ev.pointerType !== 'touch') { const p = sous(ev), q = p?.etat === 'guide' ? null : p; if (q !== survol) { survol = q; toile.style.cursor = p ? 'grab' : ''; S.reveiller(); } } return; }
    if (ev.pointerId !== geste.id) return; const dx = ev.clientX - geste.x, dy = ev.clientY - geste.y;
    if (geste.pris && tenu) viser(ev); else if (geste.p && !geste.pris) {
      if (Math.hypot(dx, dy) < (geste.doigt ? 8 : 4)) return;
      if (geste.doigt && Math.abs(dy) > Math.abs(dx) * .9) { clearTimeout(geste.minuterie); geste = null; }   // geste vertical : la page défile
      else prendre(ev);
    } 
    else if (geste.a) S.tourner(p0(-dx * .04, 5), p0(dy * .05, 7));
  });
  const lacher = (ev, perdu) => {
    if (!geste || ev.pointerId !== geste.id) return; const { p, pris, a } = geste; clearTimeout(geste.minuterie); geste = null; toile.style.cursor = ''; if (a) return S.tourner(0, 0);
    if (!p) return; if (!pris) { if (!perdu) jouer(p); return; }
    if (tenu !== p) return; tenu = null; const v = Math.hypot(p.vx, p.vz), s = calme() || v < 1.2 ? 0 : Math.min(1, 17 / v) * .95; p.vx *= s; p.vz *= s; p.vy = 0;
    if (dansSocle(p.x + .25, p.z + .25)) { if (juste(p) && p.quitte) { loger(p, caseLibre(p.x, p.z), 0, .05); p.quitte = false; parler(...(projet.stack.every(n => T[NOMS.indexOf(n)].but >= 0) ? ['fin'] : ['juste', p.nom])); } else juger(p, p.x, p.z); }
    else { p.etat = 'libre'; p.chute = .001; p.lance = s > 0; if (p.quitte) parler('retire', p.nom); }
    S.reveiller();
  };
  toile.addEventListener('pointerup', ev => lacher(ev)); toile.addEventListener('pointercancel', ev => lacher(ev, true)); toile.addEventListener('lostpointercapture', ev => lacher(ev, true));
  toile.addEventListener('pointerleave', () => { if (!geste && survol) { survol = null; S.reveiller(); } });
  toile.addEventListener('touchmove', ev => { if (geste?.pris) ev.preventDefault(); }, { passive: false }); toile.addEventListener('contextmenu', ev => { if (geste?.doigt) ev.preventDefault(); });

  for (const n of poses) { const p = T[NOMS.indexOf(n)], i = caseLibre(); if (i < 0) break; p.but = i; [p.x, p.z] = places[i]; p.y = SOL; p.etat = 'loge'; }
  if (poses.length) parler(poses.length === projet.stack.length ? 'fin' : 'juste', poses.at(-1));
  return { haut, theme: n => S.theme(n), langue(l) { lg = l; dessinerPlateau(); ecrire(); S.reveiller(); }, detruire: () => S.detruire(), etat: () => ({ sombre: nuit, langue: lg, choisi: projet.id, poses: T.filter(p => p.but >= 0).map(p => p.nom) }) };
}
