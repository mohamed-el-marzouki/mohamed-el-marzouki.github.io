// Le parcours en volume : une règle d'architecte, une division par mois, un bloc par période, un portique à la date choisie.
// Les périodes, les intitulés et les dates viennent des <article> de la page : rien n'est recopié ici.
import * as THREE from '../vendor/three.min.js';
import { creerScenette } from './scenette.js';

const AN0 = 2022, FIN = Math.max(2026, new Date().getFullYear()), ANS = FIN - AN0 + 1, N = ANS * 12, M = 12.6 / N, X0 = -N * M / 2, xM = m => X0 + m * M;     // la règle s'allonge d'un an chaque 1er janvier
const BASE = 60, SERRE = M / .21;                                              // les --d et --l de la page sont comptés sur 60 mois ; objets dessinés pour 0,21 unité par mois
const VOIES = [-2.02, -1.01, 0, 1.01], PR = .93, HB = .34, LEVEE = .28, BAS = .15;  // axes des voies, profondeur et hauteur d'un bloc, levée d'un bloc en cours, hauteur relative à venir
const DEVANT = { soft: 'formateur', formateur: 'atos', atos: 'etna', freelance: 'etna' };          // le bloc qui, une voie plus près du visiteur, peut cacher le nom
const RETRAIT = { atos: .4, formateur: .55, freelance: .4 };                    // de quoi dégager le début du nom des objets posés devant
const VOIE = { fixers: 3, atos: 2, formateur: 1, etna: 3, soft: 0, freelance: 2 };
const ZR = 1.68, PRR = .95, HR = .22, BR = .06, PENTE = Math.atan2(HR - BR, PRR), LR = Math.hypot(PRR, HR - BR);   // la règle : face inclinée vers le visiteur
const ZAV = 2.68, ZAR = -2.62, HP = 1.86, DUREE = 8, ENCRE = '#17191c', PAPIER = '#f1efe9';
const GRIS = new THREE.Color('#a4a8ae');
const POLICE = '"Funnel Display","Avenir Next",sans-serif';
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), doux = x => (x = borne(x), x * x * (3 - 2 * x));
const el = (nom, props = {}, ...enfants) => { const e = Object.assign(document.createElement(nom), props); e.append(...enfants); return e; };

const MOTS = {
  fr: { titre: 'Remonter le temps', lire: 'Lecture', pause: 'Pause', auj: 'Aujourd’hui', vide: 'La frise commence en mars 2022.', scene: `Frise du parcours, de 2022 à ${FIN}`, encours: 'En cours : ' },
  en: { titre: 'Travel through time', lire: 'Play', pause: 'Pause', auj: 'Today', vide: 'The timeline starts in March 2022.', scene: `Career timeline, 2022 to ${FIN}`, encours: 'In progress: ' },
};

/* ---------- Géométries ---------- */
// Rassemble les pièces d'un objet : un seul maillage par matière.
function etabli(k) {
  const lots = new Map(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
  const o = {
    base: new THREE.Matrix4(),
    poser(geo, mat, pos = [0, 0, 0], rot = [0, 0, 0]) {
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m4.compose(p.set(...pos), q.setFromEuler(e.set(...rot)), s)).applyMatrix4(o.base);
      if (!lots.has(mat)) lots.set(mat, []); lots.get(mat).push(g); return o;
    },
    // Repère incliné ou tourné pour les pièces suivantes
    repere(pos = [0, 0, 0], rot = [0, 0, 0]) { o.base.compose(p.set(...pos), q.setFromEuler(e.set(...rot)), s); return o; },
    finir(ou, details = [], lourd = false) {          // details : petites pièces plates, sans ombre propre ; calque 1 : absent de la carte d'occlusion
      const r = {};
      for (const [mat, l] of lots) {
        const g = new THREE.BufferGeometry();
        for (const a of ['position', 'normal']) { const t = new Float32Array(l.reduce((n, x) => n + x.attributes[a].array.length, 0)); let i = 0; for (const x of l) { t.set(x.attributes[a].array, i); i += x.attributes[a].array.length; } g.setAttribute(a, new THREE.BufferAttribute(t, 3)); }
        const m = r[mat] = k.piece(g, mat, { traits: false }); if (details.includes(mat)) m.castShadow = false; if (!m.castShadow || mat === 'sombre' && !lourd) m.layers.set(1); ou.add(m);
      }
      return r;
    },
  };
  return o;
}
const arrondi = (l, h, r, queue) => {           // rectangle arrondi, posé sur y = 0 ; queue : pointe de bulle
  const f = new THREE.Shape(), a = l / 2; f.moveTo(-a + r, 0);
  if (queue) { f.lineTo(-a + r + .04, 0); f.lineTo(-a + r - .02, -queue); f.lineTo(-a + r + .24, 0); }
  f.lineTo(a - r, 0); f.quadraticCurveTo(a, 0, a, r); f.lineTo(a, h - r); f.quadraticCurveTo(a, h, a - r, h); f.lineTo(-a + r, h); f.quadraticCurveTo(-a, h, -a, h - r); f.lineTo(-a, r); f.quadraticCurveTo(-a, 0, -a + r, 0);
  return f;
};

const OBJETS = {
  // Bulle de discussion (chatbot) et tableau de bord (back-office)
  fixers(k, o, debout) {
    o.repere([-.56, .14, -.26], [-.06, .1, 0]).poser(debout(arrondi(.96, .66, .17, .15), .17), 'beton');
    for (const x of [-.24, 0, .24]) o.poser(k.cylindre(.07, .07, .05, 20).rotateX(Math.PI / 2), 'accent', [x, .33, .165]);
    o.repere([.56, 0, -.2], [0, -.08, 0]).poser(k.boite(.5, .05, .3), 'sombre').poser(k.boite(.1, .2, .08), 'sombre', [0, .04, -.06]);
    o.repere([.56, .16, -.17], [-.12, -.08, 0]).poser(k.boite(1.02, .72, .08), 'sombre').poser(k.boite(.92, .62, .02), 'ecran', [0, .05, .045]);
    [.16, .28, .22, .4].forEach((h, i) => o.poser(k.boite(.1, h, .03), i === 3 ? 'accent' : 'beton', [-.34 + i * .15, .11, .06]));
    o.poser(k.boite(.2, .16, .03), 'beton', [.3, .42, .06]); for (const y of [.12, .21, .3]) o.poser(k.boite(.2, .035, .03), 'beton', [.3, y, .06]);
  },
  // Téléphone et cadenas : messagerie sécurisée
  atos(k, o, debout) {
    o.repere([1.53, 0, -.24]).poser(k.boite(.42, .07, .34), 'beton');
    o.repere([1.53, .05, -.2], [-.16, .12, 0]).poser(debout(arrondi(.62, 1.14, .09), .09), 'sombre').poser(debout(arrondi(.54, 1.06, .06), .012), 'ecran', [0, .04, .086]);
    [[-.07, .84, .32, 0], [.08, .68, .3, 1], [.05, .52, .36, 1], [-.09, .36, .28, 0], [.1, .2, .26, 1]].forEach(([x, y, l, a]) => o.poser(debout(arrondi(l, .11, .04), .03), a ? 'accent' : 'beton', [x, y, .09]));
    o.repere([2.24, 0, -.22], [0, -.14, 0]).poser(k.boite(.66, .5, .28), 'beton');
    const anse = new THREE.CatmullRomCurve3([[-.2, .44, 0], [-.2, .68, 0], [-.14, .82, 0], [0, .88, 0], [.14, .82, 0], [.2, .68, 0], [.2, .44, 0]].map(v => new THREE.Vector3(...v)));
    o.poser(new THREE.TubeGeometry(anse, 28, .05, 10), 'sombre').poser(k.cylindre(.075, .075, .04, 20).rotateX(Math.PI / 2), 'accent', [0, .29, .13]).poser(k.boite(.055, .16, .04), 'accent', [0, .12, .15]);
  },
  // Tableau, tables de travaux pratiques et pile de livres
  formateur(k, o) {
    o.repere([-2.55, .1, -.22], [-.14, .1, 0]).poser(k.boite(1.66, 1, .08), 'beton').poser(k.boite(1.54, .88, .02), 'ecran', [0, .06, .04]).poser(k.boite(1.5, .05, .12), 'sombre', [0, -.02, .06]);
    [[-.42, .74, .5, 1], [-.32, .6, .5, 0], [-.22, .46, .62, 0], [-.32, .32, .34, 1], [-.46, .18, .42, 0]].forEach(([x, y, l, a]) => o.poser(k.boite(l, .055, .02), a ? 'accent' : 'beton', [x, y, .06]));
    o.poser(k.boite(.34, .3, .02), 'beton', [.46, .5, .06]).poser(k.boite(.26, .22, .02), 'ecran', [.46, .54, .07]).poser(k.boite(.34, .055, .02), 'accent', [.46, .32, .06]);
    o.repere(); for (const x of [-3.18, -1.92]) o.poser(k.boite(.06, .42, .06), 'sombre', [x, 0, -.32]).poser(k.boite(.06, .04, .4), 'sombre', [x, 0, -.26]);
    for (const x of [-1.3, -.5]) {
      o.repere([x, 0, -.2]).poser(k.boite(.74, .05, .42), 'beton', [0, .3, 0]); for (const a of [-.32, .32]) o.poser(k.boite(.05, .3, .36), 'sombre', [a, 0, 0]);
      o.poser(k.boite(.36, .025, .24), 'sombre', [0, .35, .03]); o.repere([x, .37, -.28], [-.3, 0, 0]).poser(k.boite(.36, .24, .025), 'sombre').poser(k.boite(.3, .18, .01), 'accent', [0, .03, .014]);
    }
    [['beton', .74, .13, .06], ['sombre', .7, .1, -.12], ['accent', .66, .12, .1], ['beton', .56, .09, -.2]].reduce((y, [m, l, h, r]) => {
      o.repere([.26, y, -.2], [0, r, 0]).poser(k.boite(l, .025, .46), m).poser(k.boite(l - .05, h - .04, .41), 'beton', [.015, .02, .01]).poser(k.boite(l, .025, .46), m, [0, h - .025, 0]).poser(k.boite(.03, h, .46), m, [-l / 2 + .015, 0, 0]); return y + h;
    }, 0);
  },
  // Toque de diplômé posée sur deux livres
  etna(k, o) {
    o.repere([.3, 0, -.24], [0, .06, 0]).poser(k.boite(1.2, .03, .52), 'sombre').poser(k.boite(1.15, .1, .47), 'beton', [.02, .025, .01]).poser(k.boite(1.2, .03, .52), 'sombre', [0, .12, 0]).poser(k.boite(.035, .15, .52), 'sombre', [-.59, 0, 0]);
    o.repere([.33, .15, -.24], [0, -.1, 0]).poser(k.boite(1.02, .03, .48), 'accent').poser(k.boite(.97, .08, .43), 'beton', [.02, .025, .01]).poser(k.boite(1.02, .03, .48), 'accent', [0, .1, 0]).poser(k.boite(.035, .13, .48), 'accent', [-.5, 0, 0]);
    o.repere([.3, .28, -.26], [.06, 0, -.05]).poser(k.cylindre(.27, .3, .2, 32), 'sombre').poser(k.boite(.74, .05, .74), 'sombre', [0, .19, 0], [0, .72, 0]).poser(k.cylindre(.045, .045, .04, 16), 'accent', [0, .235, 0]);
    o.poser(k.boite(.4, .018, .025), 'accent', [.2, .245, .06], [0, -.3, 0]).poser(k.cylindre(.014, .014, .22, 8), 'accent', [.4, .035, .125]).poser(k.cylindre(.05, .028, .13, 12), 'accent', [.4, -.07, .125]);
  },
  // Équerre d'architecte et pile de modules
  soft(k, o, debout) {
    const f = new THREE.Shape(); f.moveTo(0, 0); f.lineTo(.72, 0); f.lineTo(0, 1.02); f.closePath(); const t = new THREE.Path(); t.moveTo(.13, .13); t.lineTo(.13, .62); t.lineTo(.475, .13); t.closePath(); f.holes.push(t);
    o.repere([-.64, 0, -.34], [-.1, .06, 0]).poser(debout(f, .07), 'beton'); for (let i = 0; i < 8; i++) o.poser(k.boite(i % 2 ? .035 : .055, .014, .01), 'sombre', [.03, .14 + i * .1, .068]);
    o.repere([.3, 0, -.2], [0, .22, 0]).poser(k.boite(.34, .34, .34), 'beton', [-.18, 0, .02]).poser(k.boite(.34, .34, .34), 'sombre', [.18, 0, .02]).poser(k.boite(.34, .34, .34), 'accent', [-.02, .35, 0], [0, .16, 0]);
  },
  // Ordinateur portable et petite grue : ce qui se construit en ce moment
  freelance(k, o) {
    o.repere([-.72, 0, -.22], [0, .07, 0]).poser(k.boite(1.16, .06, .6), 'beton').poser(k.boite(1, .012, .3), 'sombre', [0, .058, -.08]).poser(k.boite(.34, .01, .16), 'sombre', [0, .058, .18]);
    o.repere([-.74, .05, -.5], [-.26, .07, 0]).poser(k.boite(1.16, .76, .05), 'beton').poser(k.boite(1.08, .67, .015), 'ecran', [0, .05, .022]);
    [[-.3, .58, .3, 1], [-.2, .47, .36, 0], [-.16, .36, .28, 1], [-.2, .25, .42, 0], [-.34, .14, .2, 1]].forEach(([x, y, l, a]) => o.poser(k.boite(l, .05, .015), a ? 'accent' : 'beton', [x, y, .034]));
    o.poser(k.boite(.32, .46, .015), 'accent', [.3, .15, .034]);
    const mat = .86, h = .9, c = .09, tige = .026;                                      // la grue : mât et flèche en treillis
    o.repere([mat, 0, -.24]).poser(k.boite(.46, .08, .46), 'sombre'); for (const x of [-c, c]) for (const z of [-c, c]) o.poser(k.boite(tige, h, tige), 'accent', [x, .06, z]);
    for (let i = 0; i < 6; i++) { const y = .14 + i * .137, s = i % 2 ? 1 : -1; for (const z of [-c, c]) o.poser(k.boite(.24, .018, .018), 'accent', [0, y + .07, z], [0, 0, s * .7]); for (const x of [-c, c]) o.poser(k.boite(.018, .018, .24), 'accent', [x, y + .07, 0], [s * .7, 0, 0]); }
    o.poser(k.boite(.26, .1, .26), 'sombre', [0, h + .04, 0]).poser(k.boite(tige, .2, tige), 'accent', [0, h + .13, 0]);
    const y = h + .14; for (const z of [-.05, .05]) o.poser(k.boite(1.75, tige, tige), 'accent', [-.42, y, z]); o.poser(k.boite(1.3, tige, tige), 'accent', [-.6, y + .11, 0]);
    for (let i = 0; i < 9; i++) o.poser(k.boite(.018, .15, .018), 'accent', [-1.2 + i * .145, y - .01, 0], [0, 0, i % 2 ? .55 : -.55]);
    o.poser(k.boite(.2, .17, .2), 'sombre', [.38, y - .11, 0]).poser(k.boite(.1, .05, .14), 'sombre', [-.62, y - .04, 0]).poser(k.cylindre(.009, .009, .42, 6), 'sombre', [-.62, y - .46, 0]);
    o.poser(k.boite(.3, .2, .26), 'accent', [-.62, y - .65, 0], [0, .3, 0]).poser(k.boite(.3, .2, .26), 'beton', [-.42, 0, .06], [0, .1, 0]).poser(k.boite(.3, .2, .26), 'beton', [.42, 0, .08], [0, -.1, 0]);
  },
};

/* ---------- La section ---------- */
export async function creer(boite, o) {
  const section = boite.closest('section'), cles = ['freelance', 'soft', 'formateur', 'atos', 'fixers', 'etna'];
  const P = [...section.querySelectorAll('.planning article')].map((art, i) => {
    const s = art.style, d = Math.round(parseFloat(s.getPropertyValue('--d')) * BASE / 100), l = art.classList.contains('encours') ? N - d : Math.round(parseFloat(s.getPropertyValue('--l')) * BASE / 100);
    return { i, art, cle: cles[i], d, f: d + l, titre: art.querySelector('h3'), lieu: art.querySelector('h3+p'), quand: art.querySelector('.quand'), voie: VOIE[cles[i]], e: 0, ve: 0, a: 0, va: 0, s: 0 };
  }).sort((a, b) => a.d - b.d);
  const calme = matchMedia('(prefers-reduced-motion: reduce)'), auj = new Date(), CEMOIS = borne((auj.getFullYear() - AN0) * 12 + auj.getMonth(), 0, N - 1);
  let lg = o.langue, intro = !calme.matches, mois = CEMOIS, pos = intro ? -1 : CEMOIS, enVue = false, lecture = false, pas = 0, zoom = null, survol = null, tire = null;
  await Promise.all(['500', '600'].map(g => document.fonts?.load(`${g} 40px "Funnel Display"`))).catch(() => {});
  const nomDate = m => new Intl.DateTimeFormat(lg === 'fr' ? 'fr-FR' : 'en-GB', { month: 'long', year: 'numeric' }).format(new Date(AN0, m, 1));
  const societe = p => p.lieu.textContent.replace(/,[^,]*$/, ''), nomBloc = p => p.cle === 'formateur' ? p.titre.textContent : societe(p);
  const actifs = m => P.filter(p => m >= p.d && m < p.f);

  /* Commandes HTML */
  const toile = el('canvas'); toile.setAttribute('aria-hidden', 'true');
  const bLire = el('button', { type: 'button', className: 'frLire' }), bAuj = el('button', { type: 'button', className: 'frAuj' });
  const nom = el('span'), regle = el('input', { type: 'range', min: 0, max: N - 1, step: 1, value: mois }), date = el('p', { className: 'frDate' }), fiche = el('ul', { className: 'frFiche' }), annonce = el('p', { className: 'vh' });
  annonce.setAttribute('aria-live', 'polite');
  const barre = el('div', { className: 'frBarre commandes' }, date, el('label', { className: 'curseur' }, nom, regle), el('div', { className: 'frBoutons' }, bLire, bAuj), fiche);
  boite.replaceChildren(toile, barre, annonce); boite.setAttribute('role', 'group');

  /* La maquette */
  const V = { c: [0, 0, 0], az: 0, el: 34, f: 11, l: 15, h: 6 }, but = { x: 0, y: 0, z: 0, az: 0, el: 34, l: 15, h: 6 };
  let L = 0, H = 0, suivi = false, nette = false, noms, plaque, annees, portique, blocs, prise;
  const cadrer = nuit => {                          // grand écran : toute la règle ; petit écran : en biais, centrée sur la date
    const bas = nuit ? .2 : 0, x = xM(intro ? CEMOIS : mois) + M / 2;              // pendant l'entrée, la caméra attend le portique à l'arrivée
    if (suivi) { const l = borne(L / 55, 7.5, 11), m = 7.9 - l * .56; Object.assign(but, { x: borne(x, -m, m), y: .58 - bas * .5, z: 0, az: -27, el: 35, l, h: 6.5 }); }
    else Object.assign(but, { x: 0, y: .35 - bas, z: 0, az: -7, el: 32, l: 15.5, h: 6.3 + bas });
    if (zoom) { const z = VOIES[zoom.voie], c = xM((zoom.d + zoom.f) / 2); Object.assign(but, suivi ? { l: but.l * .88, h: but.h * .9, z: z * .3, y: .68 - bas } : { x: borne(c, -1.9, 1.9), y: .52 - bas * .5, z: z * .2, az: -13, el: 32, l: 11.6, h: 5.9 }); }
    toile.classList.toggle('pres', !!zoom);
  };
  const viser = k => {
    let d = 0; const v = (o, c, b) => { const e = b - o[c]; d = Math.max(d, Math.abs(e)); o[c] += Math.abs(e) < .002 ? e : e * k; };
    v(V.c, 0, but.x); v(V.c, 1, but.y); v(V.c, 2, but.z); v(V, 'az', but.az); v(V, 'el', but.el); v(V, 'l', but.l); v(V, 'h', but.h); return d > .002;
  };

  const def = {
    id: 'frise', accent: '#0f9d6b', taille: [13.4, 5.7], socle: .62, peaux: { blanc: 'bois', beton: 'carton' },
    // La nuit, le métal du kit est trop sombre pour de petits objets clairs
    theme(k, nuit) { if (nuit) { const v = doux(k.leve), b = k.mat.beton; b.color.set('#24272c').lerp(GRIS, v); b.metalness = .25 * v; } },
    vue(l, h, nuit) { const s = l < 620; L = l; H = h; if (s !== suivi) { suivi = s; noms.ecrire(); } nette = false; cadrer(nuit); if (!tire) viser(1); return V; },
    suivre(k, cam) { noms.cadrer(cam); },
    construire(k) {
      const sans = { traits: false }, debout = (f, e) => k.galette(f, e).rotateX(Math.PI / 2), tournePente = [PENTE, 0, 0];
      const surRegle = (x, d, h = 0) => [x, HR - d * Math.sin(PENTE) + h * Math.cos(PENTE), ZR + d * Math.cos(PENTE) + h * Math.sin(PENTE)];
      // Règle : un prisme, sa face inclinée porte les graduations
      const coupe = new THREE.Shape(); coupe.moveTo(0, 0); coupe.lineTo(HR, 0); coupe.lineTo(BR, PRR); coupe.lineTo(0, PRR); coupe.closePath();
      k.fixe(k.galette(coupe, N * M + .3).applyMatrix4(new THREE.Matrix4().set(0, 1, 0, -(N * M + .3) / 2, 1, 0, 0, 0, 0, 0, -1, ZR, 0, 0, 0, 1)), 'blanc');
      for (let m = 0; m <= N; m++) { const an = m % 12 === 0, l = an ? LR - .1 : m % 3 ? .15 : .24; k.fixe(k.boite(an ? .034 : .018, .012, l).translate(0, -.004, l / 2), 'sombre', surRegle(xM(m), .035), tournePente, sans); }
      // Le plateau : une ligne par année, un sillon par voie, deux rails pour le portique
      for (let a = 0; a <= ANS; a++) k.fixe(k.boite(.02, .014, 4.1), 'sombre', [xM(a * 12), 0, -.42], undefined, sans);
      for (const z of [ZAR, ZAV]) k.fixe(k.boite(13, .07, .07), 'sombre', [0, 0, z]);

      // Un bloc par période : socle lumineux qui le soulève, corps, objet
      blocs = P.map(p => {
        const l = (p.f - p.d) * M - .05, g = new THREE.Group(), ob = new THREE.Group(), e = etabli(k); g.position.set(xM((p.d + p.f) / 2), 0, VOIES[p.voie]); k.corps.add(g);
        const lueur = k.piece(k.boite(l - .1, 1, PR - .1), 'accent', sans), corps = k.piece(k.boite(l, HB, PR), p.cle === 'etna' ? 'beton' : 'blanc'); lueur.visible = false; g.add(lueur, corps, ob);
        OBJETS[p.cle](k, e, debout); ob.scale.x = ob.scale.z = SERRE; const parts = e.finir(ob, p.cle === 'freelance' ? ['ecran'] : ['ecran', 'accent'], p.cle === 'etna'); g.traverse(m => { if (m.isMesh) m.userData.p = p; });
        return Object.assign(p, { g, l, lueur, corps, ob, accent: parts.accent, cibles: [corps, ...Object.values(parts)] });
      });

      // Portique : deux montants sur leurs chariots, une poutre, un index lumineux, un panneau avec la date
      portique = new THREE.Group(); k.corps.add(portique); const e = etabli(k), long = ZAV - ZAR, mi = (ZAV + ZAR) / 2;
      for (const z of [ZAR, ZAV]) e.poser(k.boite(.34, .13, .2), 'sombre', [0, .05, z]).poser(k.boite(.07, HP, .07), 'sombre', [0, .1, z]);
      e.poser(k.boite(.09, .11, long + .16), 'sombre', [0, HP + .04, mi]).poser(k.boite(.035, .03, long), 'accent', [0, HP + .135, mi]);
      e.poser(k.boite(.034, .02, LR - .02).translate(0, 0, LR / 2), 'accent', surRegle(0, 0, .012), tournePente).poser(k.boite(.016, HP - .15, .016), 'accent', [0, .15, ZAV + .042]).poser(k.boite(.03, .02, 4.1), 'accent', [0, .006, -.42]);
      e.finir(portique, ['accent']);
      plaque = new THREE.Group(); plaque.add(k.piece(k.boite(2, .46, .07).translate(0, 0, 0), 'sombre', sans)); plaque.position.set(0, HP - .4, ZAR + .1); plaque.rotation.x = -.18; portique.add(plaque);
      prise = new THREE.Mesh(new THREE.BoxGeometry(.7, HP, 1.3).translate(0, HP / 2, ZAV - .45)); prise.visible = false; portique.add(prise);

      // Textes imprimés
      const imprimer = (l, h, geo, ou) => { const cv = document.createElement('canvas'); cv.width = l; cv.height = h; const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })); m.layers.set(1); m.raycast = () => {}; ou.add(m); return { m, map, c: cv.getContext('2d') }; };
      const pa = imprimer(4096, 180, new THREE.PlaneGeometry(N * M, N * M * 180 / 4096).rotateX(-Math.PI / 2), k.corps); pa.m.position.set(...surRegle(0, .64, .012)); pa.m.rotation.x = PENTE;
      pa.c.fillStyle = ENCRE; pa.c.font = `600 142px ${POLICE}`; pa.c.textBaseline = 'middle'; for (let a = 0; a < ANS; a++) pa.c.fillText(AN0 + a, a * 4096 / ANS + 30, 98); annees = pa;
      const pd = imprimer(800, 184, new THREE.PlaneGeometry(2, .46), plaque); pd.m.position.set(0, .23, .038); plaque.ecrire = m => { const { c } = pd; c.clearRect(0, 0, 800, 184); c.fillStyle = PAPIER; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `600 96px ${POLICE}`; c.fillText(nomDate(m), 400, 98); pd.map.needsUpdate = true; }; plaque.texte = pd;
      // Noms des blocs : un seul maillage, dont les coins suivent les blocs
      const pt = new THREE.Vector3(), R = 400, LX = 5.12, HL = .4, gn = new THREE.PlaneGeometry(1, 1), po = new Float32Array(72), uv = new Float32Array(48), co = new Float32Array(96).fill(1), idx = [];
      blocs.forEach((p, i) => idx.push(...[0, 2, 1, 2, 3, 1].map(q => q + i * 4))); gn.setAttribute('position', new THREE.BufferAttribute(po, 3)); gn.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gn.setAttribute('color', new THREE.BufferAttribute(co, 4)); gn.deleteAttribute('normal'); gn.setIndex(idx);
      const pn = imprimer(LX * R, HL * R * 6, gn, k.corps); pn.m.frustumCulled = false; pn.m.material.vertexColors = true; for (const p of blocs) { p.dedans = true; p.nv = 1; p.devant = blocs.find(q => q.cle === DEVANT[p.cle]); }
      noms = {
        ...pn,
        ecrire() {
          const { c } = pn; c.clearRect(0, 0, LX * R, HL * R * 6); c.fillStyle = ENCRE; c.textBaseline = 'middle';
          blocs.forEach((p, i) => { const t = nomBloc(p), max = Math.min(p.l - .24, suivi ? 2.9 : p.cle === 'formateur' ? (p.devant.f - p.d) * M - (p.devant.l + .05) / 2 + 1.24 * SERRE - .145 : 9) * R;   // sur grand écran, le nom s'arrête au téléphone posé devant
            let s = suivi ? 114 : 128; c.font = `600 ${s}px ${POLICE}`; if (c.measureText(t).width > max) { s *= max / c.measureText(t).width; c.font = `600 ${s}px ${POLICE}`; } p.lt = c.measureText(t).width / R; c.fillText(t, 0, (i + .54) * HL * R);
            const u = p.lt / LX, v = 1 - i / 6; uv.set([0, v, u, v, 0, v - 1 / 6, u, v - 1 / 6], i * 8); });
          gn.attributes.uv.needsUpdate = true; pn.map.needsUpdate = true;
        },
        suivre() {
          blocs.forEach((p, i) => { const q = p.devant, a = xM(p.cle === 'freelance' ? q.f : p.d) + ((suivi || p.cle === 'freelance') && RETRAIT[p.cle] || .145), b = p.cle === 'formateur' ? xM((q.d + q.f) / 2) + 1.4 * SERRE : xM(p.f) - .145 - (p.cle === 'atos' ? (p.f - q.d) * M * borne(q.a) : 0), x = suivi ? borne(V.c[0] - p.lt / 2, a, Math.max(a, b - p.lt)) : a, y = p.haut + .012, z = p.g.position.z + PR / 2 - .22;
            for (let q = 0; q < 4; q++) { const j = i * 12 + q * 3; po[j] = x + (q % 2) * p.lt; po[j + 1] = y; po[j + 2] = z + (q < 2 ? -HL / 2 : HL / 2); } });
          gn.attributes.position.needsUpdate = true;
        },
        // Un nom qui déborderait du cadre, ou que masque un bloc levé devant lui, s'efface : la fiche le donne déjà
        cadrer(cam) {
          const mx = (zoom && !suivi ? .05 : .01) * L;
          blocs.forEach((p, i) => { const q = p.devant; p.dedans = !(q && q.cle !== 'etna' && q.a - p.a > .5) && [0, 1, 2, 3].every(q => { pt.fromArray(po, i * 12 + q * 3).project(cam); const x = (pt.x + 1) / 2 * L, y = (1 - pt.y) / 2; return x > mx && x < L - mx && y > .01 && y < .95; }); });
        },
        // Fondu, une image à la fois ; vrai tant qu'il reste à faire
        fondre(dt) {
          let b = false; blocs.forEach((p, i) => { const c = p.dedans ? 1 : 0; if (p.nv === c) return; p.nv = Math.abs(c - p.nv) <= dt * 6 ? c : p.nv + Math.sign(c - p.nv) * dt * 6; for (let q = 0; q < 4; q++) co[i * 16 + q * 4 + 3] = p.nv; b = true; });
          if (b) gn.attributes.color.needsUpdate = true; return b;
        },
      };
      noms.ecrire(); let ecrit = null;
      const ressort = (p, x, v, c, dt) => { const n = Math.ceil(dt / .012), h = dt / n; for (let i = 0; i < n; i++) { p[v] += ((c - p[x]) * 170 - p[v] * 19) * h; p[x] += p[v] * h; } if (Math.abs(c - p[x]) + Math.abs(p[v]) < .003) { p[x] = c; p[v] = 0; return false; } return true; };

      return {
        maj(t, dt) {
          const fixe = calme.matches; let bouge = !nette;
          if (intro) { if (enVue && k.leve > .62) { pas += dt / 3; pos = -1 + (CEMOIS + 1) * doux(pas); if (pas >= 1) { intro = false; pos = CEMOIS; } const m = Math.max(0, Math.round(pos)); if (m !== mois) { mois = m; ecrire(false); } } bouge = true; if (!enVue && k.leve >= 1) bouge = !nette; }
          else if (lecture && !fixe) { pos = Math.min(CEMOIS, pos + dt * (CEMOIS + 1) / DUREE); bouge = true; const m = Math.round(pos); if (m !== mois) { mois = m; cadrer(s.nuit); ecrire(); } if (pos >= CEMOIS) lire(false); }
          else if (pos !== mois) { const e = mois - pos; pos = fixe || Math.abs(e) < .01 ? mois : pos + e * (1 - Math.exp(-(tire ? 22 : 7) * dt)); bouge = true; }
          const m = Math.round(pos);
          for (const p of blocs) {
            const ce = pos < 0 || m < p.d ? 0 : 1, ca = ce && m < p.f ? 1 : 0, cs = survol === p ? 1 : 0;
            if (fixe) { if (p.e !== ce || p.a !== ca) bouge = true; p.e = ce; p.a = ca; p.s = 0; }
            else { if (p.e !== ce || p.ve) bouge = ressort(p, 'e', 've', ce, dt) || true; if (p.a !== ca || p.va) bouge = ressort(p, 'a', 'va', ca, dt) || true; if (p.s !== cs) { const d = cs - p.s; p.s = Math.abs(d) < .02 ? cs : p.s + d * (1 - Math.exp(-14 * dt)); bouge = true; } }
            const lev = Math.max(0, p.a) * LEVEE + p.s * .05, ep = BAS + (1 - BAS) * Math.max(0, p.e), oe = borne((p.e - .15) / .85, 0, 1.2);
            p.lueur.visible = lev > .004; p.lueur.scale.y = lev; p.corps.position.y = lev; p.corps.scale.y = ep; p.haut = lev + ep * HB; p.ob.visible = oe > .02; p.ob.position.y = p.haut - .004; p.ob.scale.y = oe * SERRE;
            if (p.accent) p.accent.material = p.a > .4 ? k.mat.accent : k.mat.sombre;
          }
          const x = xM(borne(pos, 0, N - 1) + .5); portique.position.x = x; plaque.position.x = 1.08 - 2.16 * doux(x + 4.6);
          const mm = borne(m, 0, N - 1); if (ecrit !== mm + lg) { ecrit = mm + lg; plaque.ecrire(mm); }
          if (!(tire?.prise && suivi) && viser(fixe ? 1 : 1 - Math.exp(-(tire ? 12 : 4.5) * dt))) bouge = true;
          if (noms.fondre(fixe ? 1 : dt)) bouge = true;
          if (bouge) { noms.suivre(); const v = doux((k.leve - .75) / .25); for (const q of [annees, noms, plaque.texte]) q.m.material.opacity = v; annees.m.visible = noms.m.visible = plaque.texte.m.visible = v > .01; }
          nette = k.leve >= 1; return bouge;
        },
      };
    },
  };
  const s = creerScenette(toile, def, { sombre: o.sombre, perdu: v => montrer(!v) });
  const montrer = v => { boite.hidden = !v; section.classList.toggle('avec3d', v); };

  /* État → page */
  let dernier = '', attente = 0;
  const dires = l => { const d = p => `${p.titre.textContent}, ${societe(p)}`, e = l.filter(p => p.cle !== 'etna'), t = l.find(p => p.cle === 'etna'); return [e.length && MOTS[lg].encours + e.map(d).join(' ; '), t && `${t.quand.textContent} : ${d(t)}`].filter(Boolean).join('. '); };   // le diplôme est une date, pas une période en cours
  function ecrire(dire = true) {
    const m = MOTS[lg], l = actifs(mois), d = nomDate(mois); date.textContent = d; regle.value = mois; regle.setAttribute('aria-valuetext', d); regle.style.setProperty('--p', mois / (N - 1));
    const cle = lg + l.map(p => p.i).join(); if (cle === dernier) return; dernier = cle;
    const foyer = fiche.contains(document.activeElement) ? document.activeElement.dataset.p : null;
    fiche.classList.toggle('serre', l.length > 2); fiche.replaceChildren(...l.length ? l.map(p => { const b = el('button', { type: 'button', onclick: () => choisir(p) }, el('b', { textContent: p.titre.textContent }), el('span', { textContent: societe(p) }), el('span', { textContent: p.quand.textContent })); b.dataset.p = p.i; return el('li', {}, b); }) : [el('li', { className: 'frVide', textContent: m.vide })]);
    if (foyer !== null) (fiche.querySelector(`[data-p="${foyer}"]`) || regle).focus({ preventScroll: true });
    P.forEach(p => { const a = l.includes(p); p.art.classList.toggle('actuel', a); a ? p.bouton.setAttribute('aria-current', 'true') : p.bouton.removeAttribute('aria-current'); });
    clearTimeout(attente); if (dire) attente = setTimeout(() => annonce.textContent = l.length ? dires(l) : m.vide, 700);
  }
  const agir = () => { if (intro) { intro = false; pos = Math.max(0, pos); } };
  function aller(m, z = null) { agir(); lire(false); mois = borne(Math.round(m), 0, N - 1); zoom = z; cadrer(s.nuit); ecrire(); s.reveiller(); }
  const choisir = p => aller(Math.min(CEMOIS, Math.floor((p.d + p.f - 1) / 2)), p);
  let minuteur = 0;
  function lire(v) {
    if (v === lecture) return; lecture = v; clearInterval(minuteur); bLire.textContent = v ? MOTS[lg].pause : MOTS[lg].lire; bLire.classList.toggle('joue', v); if (!v) { mois = borne(Math.round(pos), 0, N - 1); return; }
    zoom = null; if (mois >= CEMOIS) { mois = 0; if (calme.matches) pos = 0; } if (!calme.matches) pos = mois;
    // Mouvement réduit : on passe d'un début de période au suivant, sans animation
    if (calme.matches) minuteur = setInterval(() => { const n = [...P.map(p => p.d), CEMOIS].find(d => d > mois); mois = pos = n ?? CEMOIS; cadrer(s.nuit); ecrire(); s.reveiller(); if (mois >= CEMOIS) lire(false); }, 1300);
    cadrer(s.nuit); ecrire(); s.reveiller();
  }
  bLire.onclick = () => { agir(); lire(!lecture); }; bAuj.onclick = () => aller(CEMOIS); regle.oninput = () => aller(+regle.value);
  fiche.addEventListener('mousedown', () => { if (intro) { agir(); cadrer(s.nuit); s.reveiller(); } });      // sinon la fiche changerait entre l'appui et le clic
  barre.addEventListener('focusin', () => { if (intro) aller(CEMOIS); });            // au clavier, l'entrée s'arrête : un curseur qui bouge seul serait relu sans cesse

  /* Dans la 3D : toucher un bloc, toucher la règle, tirer le portique */
  const cibles = blocs.flatMap(p => p.cibles), viserBloc = r => { return r.sur(cibles.filter(m => m.parent.visible))?.object.userData.p || null; };
  const surPrise = r => { prise.visible = true; const t = r.sur([prise]); prise.visible = false; return !!t; };
  toile.addEventListener('pointerdown', ev => {
    if (ev.button || tire) return; const r = s.lancer(ev), q = r.plan(.2); tire = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, m: mois, px: q?.[0] ?? 0, parti: false, prise: surPrise(r), touche: ev.pointerType !== 'mouse' };
  });
  toile.addEventListener('pointermove', ev => {
    if (!tire) { if (ev.pointerType !== 'mouse') return; const r = s.lancer(ev), g = surPrise(r), p = g ? null : viserBloc(r); toile.style.cursor = g ? 'ew-resize' : p ? 'pointer' : ''; if (p !== survol) { survol = p; s.reveiller(); } return; }
    if (ev.pointerId !== tire.id) return; const dx = ev.clientX - tire.x;
    if (!tire.parti) { if (Math.abs(dx) < 6) return; tire.parti = true; tire.x = ev.clientX; toile.setPointerCapture(tire.id); agir(); lire(false); tire.m = mois; survol = null; if (!suivi && zoom) zoom = null; cadrer(s.nuit); toile.style.cursor = 'ew-resize'; return; }
    // Sur téléphone, la règle glisse sous le doigt ; ailleurs, et si l'on tient le portique, c'est lui qui suit.
    const pasPx = L / V.l * Math.cos(V.az * Math.PI / 180) * M, m = borne(Math.round(tire.m + (suivi && !tire.prise ? -dx : dx) / pasPx), 0, N - 1);
    if (m !== mois) { mois = m; zoom = null; cadrer(s.nuit); ecrire(); s.reveiller(); }
  });
  const lacher = ev => {
    if (!tire || ev.pointerId !== tire.id) return; const t = tire; tire = null; toile.style.cursor = ''; s.reveiller();
    if (ev.type === 'pointerup' && !t.parti) { const r = s.lancer(ev), p = viserBloc(r); if (p) return choisir(p); if (t.prise) return; const q = r.plan(.2); if (q && Math.abs(q[0]) < 6.7 && Math.abs(q[1]) < 3.1) aller((q[0] - X0) / M - .5); }
  };
  toile.addEventListener('pointerup', lacher); toile.addEventListener('pointercancel', lacher); toile.addEventListener('pointerleave', () => { if (survol && !tire) { survol = null; s.reveiller(); } });

  // Les intitulés deviennent des boutons ; la traduction suit parce que data-i passe sur le bouton
  for (const p of P) { const b = el('button', { type: 'button', innerHTML: p.titre.innerHTML, onclick: () => { choisir(p); const r = toile.getBoundingClientRect(); if (r.top < 40 || r.bottom > innerHeight) boite.scrollIntoView({ behavior: calme.matches ? 'auto' : 'smooth', block: 'start' }); } }); b.dataset.i = p.titre.dataset.i; delete p.titre.dataset.i; p.titre.replaceChildren(b); p.bouton = b; }
  // La date ne repart de 2022 qu'au moment où l'entrée se joue : qui arrive par le bas lit d'abord la période en cours
  new IntersectionObserver(l => { if (l.some(e => e.isIntersecting)) { if (intro && !enVue) { mois = 0; ecrire(false); } enVue = true; s.reveiller(); } }, { threshold: .4 }).observe(toile);

  const langue = l => { lg = l; const m = MOTS[l]; boite.setAttribute('aria-label', m.scene); nom.textContent = m.titre; bAuj.textContent = m.auj; bLire.textContent = lecture ? m.pause : m.lire; noms.ecrire(); nette = false; ecrire(false); s.reveiller(); };
  langue(lg); montrer(true);
  return { theme(n) { s.theme(n); nette = false; }, langue };
}
