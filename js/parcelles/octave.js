// Octave : les notes descendent un plan incliné vers la touche à jouer. Le visiteur joue lui-même (souris, doigt,
// clavier de l'ordinateur ou clavier MIDI) ; justesse, tempo et rythme sont mesurés sur ce qu'il joue vraiment.
import { AIRS } from '../airs.js';

const PAS = .56, X0 = -4.5;                    // largeur d'une touche, bord gauche du clavier (Fa → Mi, 14 blanches)
const A = .434, S = Math.sin(A), C = Math.cos(A), L = 7.48;   // pente et longueur du plan
const Y0 = .98, Z0 = 1.42, ZT = 1.55;          // bas du plan : la « ligne de jeu » ; arrière des touches
const VUS = 6, U = L / VUS, V = L / 12;        // exercice : temps visibles sur le plan, longueur d'un temps ; airs : longueur d'une double croche
const LENT = .3;                               // démonstration muette : secondes par double croche
const xT = i => X0 + (i + .5) * PAS;
const borne = x => Math.min(1, Math.max(0, x)), doux = x => (x = borne(x), x * x * (3 - 2 * x));

// Démonstration, retour par note : [justesse, tempo, rythme]. Une note un peu moins bien jouée de temps en temps.
const RETOUR = [[.86, .7, .62], [.92, .78, .7], [.95, .74, .8], [.62, .58, .66], [.8, .7, .74], [.93, .82, .7], [.97, .88, .82], [1, .84, .9],
  [.94, .9, .84], [.7, .72, .6], [.84, .66, .72], [.92, .78, .84], [.96, .86, .78], [.98, .8, .88], [1, .9, .92], [1, .9, .92]];

// Exercice : le début de l'air choisi au ralenti, une note par seconde. Une note compte si elle est jouée à moins de 0,6 s de son temps.
const FENETRE = .6, DEPART = -4;
const GRAVE = 53;                              // numéro MIDI de la première touche (Fa) ; pour Mozart, le clavier est réglé une octave plus haut
// Airs prêts à jouer : [début, durée, n° MIDI, touche ou -1 si la note sort du clavier, main gauche ?], dans l'ordre
const lireAir = a => ({ ...a, exo: a.exercice.map(n => n - a.octave - GRAVE), notes: Array.from({ length: a.tours }, (_, r) => a.notes.flatMap((l, main) => {
  const v = l.split(' ').map(Number), o = []; for (let i = 0; i < v.length; i += 3) { const s = v[i + 2] - a.octave - GRAVE; o.push([v[i] + r * a.tour, v[i + 1], v[i + 2], s >= 0 && s < 24 && v[i + 1] > .3 ? s : -1, main]); } return o;
})).flat().sort((x, y) => x[0] - y[0]) });
const MORCEAUX = { elise: lireAir(AIRS.elise), turque: lireAir(AIRS.turque) };
const TITRE = { elise: { fr: 'Lettre à Élise, de Beethoven', en: 'Für Elise, by Beethoven' }, turque: { fr: 'Marche turque, de Mozart', en: 'Turkish March, by Mozart' } };
const BLANC = [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 23];   // demi-tons de chaque touche blanche, comptés depuis ce Fa
const FR = ['Do', 'Do dièse', 'Ré', 'Ré dièse', 'Mi', 'Fa', 'Fa dièse', 'Sol', 'Sol dièse', 'La', 'La dièse', 'Si'];
const EN = ['C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'A sharp', 'B'];
const JAUGES = { fr: ['Justesse', 'Tempo', 'Rythme'], en: ['Accuracy', 'Tempo', 'Rhythm'] };

// Clavier de l'ordinateur, par position physique : identique en AZERTY et en QWERTY, seules les lettres affichées changent.
const CODES = { KeyA: 7, KeyS: 9, KeyD: 11, KeyF: 12, KeyG: 14, KeyH: 16, KeyJ: 18, KeyK: 19, KeyL: 21, Semicolon: 23,
  KeyW: 8, KeyE: 10, KeyT: 13, KeyY: 15, KeyU: 17, KeyO: 20, KeyP: 22, KeyZ: 0, KeyX: 2, KeyC: 4, KeyV: 6, Digit1: 1, Digit2: 3, Digit3: 5 };
const azerty = /^fr(?!-c[ah])/i.test(navigator.language), AZ = { KeyA: 'Q', KeyQ: 'A', KeyW: 'Z', KeyZ: 'W', Semicolon: 'M' };
const lettres = {}; for (const c in CODES) lettres[CODES[c]] = azerty && AZ[c] || (c === 'Semicolon' ? ';' : c.at(-1));
const rangee = noires => Object.values(CODES).filter(s => s > 6 && BLANC.includes(s) !== noires).map(s => lettres[s]).join(' ');

const tactile = matchMedia('(hover:none)').matches, midi = !tactile && !!navigator.requestMIDIAccess;
const calme = matchMedia('(prefers-reduced-motion: reduce)');

// Cadre de manipulation : le nom reste au-dessus du panneau. La nuit, il est sur la face avant du caisson, donc plus bas ; au téléphone, le panneau est ailleurs.
let socle = null, serre = 0; const etroit = matchMedia('(max-width:860px) and (min-height:501px)'), couche = matchMedia('(max-height:500px)');

export default {
  id: 'octave', accent: '#8455e0',
  etiquettes: [
    { p: [-5.5, .82, 2], fr: 'Clavier MIDI', en: 'MIDI keyboard' },
    { p: [-2.6, 4.7, -5.4], fr: 'Notes à jouer', en: 'Notes to play' },
    { p: [4.9, 3.5, -3.95], fr: 'Retour en temps réel', en: 'Real-time feedback' },
  ],
  essai: {
    titre: { fr: 'Jouez sur les touches du piano', en: 'Play the piano keys' },
    get cadre() { const [y, h] = etroit.matches ? [1.45, 10] : socle?.visible ? [.1, 11.9] : [1, 10.5]; const m = (a, b) => a + (b - a) * serre; return { c: [m(.3, -.55), m(y, 1), m(-.15, 1.7)], az: m(-20, -4), el: m(37, 44), f: 26, l: m(13.4, 7.7), h: m(h, 5) }; },   // au téléphone, pendant l'exercice, le clavier remplit la largeur
    commandes: [
      { id: 'air', type: 'choix', fr: 'Air', en: 'Tune', options: [{ v: 'elise', fr: 'Lettre à Élise', en: 'Für Elise' }, { v: 'turque', fr: 'Marche turque', en: 'Turkish March' }] },
      { id: 'ecouter', type: 'bouton', fr: 'Écouter', en: 'Listen' },
      { id: 'gamme', type: 'bouton', fr: 'À vous de jouer', en: 'Your turn' },
      { id: 'son', type: 'bascule', valeur: false, fr: 'Son', en: 'Sound' },
      ...midi ? [{ id: 'midi', type: 'bouton', fr: 'Clavier MIDI', en: 'MIDI keyboard' }] : [],
    ],
  },
  construire(k) {
    const { T } = k; socle = k.nuit;
    // Repère du plan incliné : d = distance à la ligne de jeu, h = hauteur au-dessus de la surface.
    const sur = (x, d, h = 0) => [x, Y0 + d * S + h * C, Z0 - d * C + h * S], P = [A, 0, 0];
    const lame = (l, h, p) => k.boite(l, h, p).translate(0, 0, -p / 2);   // part de la ligne et remonte la pente
    const larg = 14 * PAS, xc = X0 + larg / 2, sans = { traits: false };

    // --- Clavier : caisse, molettes, boutons d'octave, voyant
    k.fixe(k.boite(9, .26, 2.6), 'beton', [xc - .405, .06, 2.86]);
    for (const x of [-4.2, 3.4]) for (const z of [1.9, 3.8]) k.fixe(k.cylindre(.16, .16, .08, 16), 'sombre', [xc - .405 + x, 0, z], undefined, sans);
    k.fixe(k.boite(1, .72, 2.95), 'blanc', [X0 - .54, .1, 2.87]);
    k.fixe(k.boite(.2, .72, 2.95), 'blanc', [X0 + larg + .13, .1, 2.87]);
    for (const x of [-.24, .24]) {
      k.fixe(k.boite(.3, .03, 1.1), 'beton', [X0 - .54 + x, .82, 2.5]);
      k.fixe(k.cylindre(.4, .4, .18, 28).translate(0, -.09, 0).rotateZ(Math.PI / 2), 'sombre', [X0 - .54 + x, .62, 2.5]);
      k.fixe(k.boite(.3, .06, .22), 'beton', [X0 - .54 + x, .81, 3.62]);
    }
    k.fixe(k.boite(.12, .04, .12), 'accent', [X0 - .54, .81, 4.02]);

    // --- Touches : t.s = demi-tons depuis le premier Fa ; pivot à l'arrière, dessus des blanches à 0
    const LT = 2.7, gB = k.boite(PAS - .04, .36, LT).translate(0, -.36, LT / 2), gN = k.boite(.32, .62, 1.65).translate(0, -.3, .825);
    for (const g of [gN, gN.vif]) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) * .8), p.getZ(i) > 1 && p.setZ(i, p.getZ(i) - .1); }   // dessus effilé
    const touches = Array.from({ length: 24 }, (_, s) => {
      const i = BLANC.indexOf(s), noire = i < 0, j = noire ? BLANC.indexOf(s - 1) : i, n = j % 7, mat = noire ? 'sombre' : 'blanc';
      const x = noire ? xT(j + .5) + [-.05, 0, .05, 0, -.04, .04][n] : xT(i);
      const m = k.mobile(noire ? gN : gB, mat, [x, .8, ZT]), t = { s, noire, x, m, repos: m.material, tenue: 0, f: 0, juste: true };
      return m.userData.touche = t;
    });
    const enfoncer = (t, f, juste) => { t.f = f; t.m.rotation.x = f * (t.noire ? .1 : .075); t.m.material = f > .3 ? juste ? k.mat.accent : k.mat.beton : t.repos; };

    // --- Plan incliné, couloirs, structure
    k.fixe(lame(larg, .16, L).translate(0, -.16, 0), 'blanc', sur(xc, 0), P);
    for (let i = 1; i < 14; i++) k.fixe(lame(.05, .03, L), 'beton', sur(X0 + i * PAS, 0), P, sans);
    for (const x of [X0 - .08, X0 + larg + .08]) k.fixe(lame(.12, .3, L).translate(0, -.2, 0), 'beton', sur(x, 0), P);
    k.fixe(k.boite(larg + .28, .42, .14), 'sombre', [xc, .8, Z0 + .05]);                 // ligne de jeu
    k.fixe(k.boite(larg, .03, .05), 'accent', [xc, 1.215, Z0 + .05], undefined, sans);
    k.fixe(lame(larg + .28, .5, .24).translate(0, -.16, 0), 'beton', sur(xc, L), P);      // départ des notes
    for (let i = 0; i < 14; i++) k.fixe(lame(PAS - .16, .012, .08), 'sombre', sur(xT(i), L + .08, .34), P, sans);
    const poteau = (x, d) => { const y = Y0 + d * S - .17, z = Z0 - d * C; k.fixe(k.boite(.16, y, .16), 'beton', [x, 0, z]); k.fixe(k.boite(.44, .05, .44), 'sombre', [x, 0, z], undefined, sans); };
    for (const d of [2.6, 5, 7.3]) {
      for (const x of [X0 + .3, xc, X0 + larg - .3]) poteau(x, d);
      k.fixe(k.boite(larg - .6, .09, .09), 'beton', [xc, Y0 + d * S - .42, Z0 - d * C], undefined, sans);
    }

    // --- Écran de retour, dans le même plan : trois jauges, leur nom et leur valeur
    const xe = 4.74, d0 = 1.5, LE = 4.4, dJ = d0 + .82, LJ = LE - 1.08;
    k.fixe(lame(2.3, .18, LE).translate(0, -.18, 0), 'blanc', sur(xe, d0), P);
    k.fixe(lame(2.12, .02, LE - .18), 'ecran', sur(xe, d0 + .09), P);
    for (const d of [d0 + .5, d0 + LE - .5]) poteau(xe, d);
    const jauges = [-.62, .08, .78].map(x => {
      k.fixe(lame(.34, .02, LJ), 'sombre', sur(xe + x, dJ, .02), P);
      for (const q of [.25, .5, .75, 1]) k.fixe(lame(.34, .008, .02), 'beton', sur(xe + x, dJ + q * LJ - .02, .035), P, sans);
      return k.mobile(lame(.3, .04, 1), 'accent', sur(xe + x, dJ, .03), P);
    });
    const tuyau = new T.CatmullRomCurve3([[3.5, .3, 3.5], [3.95, .12, 3.5], [4.5, .06, 3.1], [5, .06, 2], [4.5, .06, .9], [4.74, .06, .1], [4.74, .12, -.3]].map(p => new T.Vector3(...p)));
    k.fixe(new T.TubeGeometry(tuyau, 40, .055, 8), 'sombre', undefined, undefined, sans);   // le clavier est branché à l'écran
    k.fixe(k.boite(.3, .2, .26), 'beton', [3.68, .22, 3.5]);

    // --- Textes imprimés : une image pour l'écran, une pour les pastilles posées sur les touches
    const imprimer = (l, h, geo) => {
      const cv = document.createElement('canvas'); cv.width = l; cv.height = h;
      const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
      const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.raycast = () => {}; k.corps.add(m);
      return { m, map, c: cv.getContext('2d') };
    };
    const POLICE = '"Funnel Display","Avenir Next",sans-serif', mesures = [0, 0, 0], lus = [false, false, false];
    const ecran = imprimer(530, 1055, new T.PlaneGeometry(2.12, 4.22).translate(0, 2.11, 0).rotateX(-Math.PI / 2)); ecran.m.position.set(...sur(xe, d0 + .09, .03)); ecran.m.rotation.x = A;
    let lg = 'fr';
    const ecrireEcran = () => {
      const { c } = ecran; c.clearRect(0, 0, 530, 1055); c.fillStyle = '#f1efe9'; c.textBaseline = 'middle';
      JAUGES[lg].forEach((nom, j) => {
        const x = 110 + j * 175; c.textAlign = 'center'; c.font = `600 92px ${POLICE}`; if (k.enMain) c.fillText(lus[j] ? Math.round(mesures[j] * 100) : '–', x, 958);
        c.save(); c.translate(x - 80, 868); c.rotate(-Math.PI / 2); c.textAlign = 'left'; c.font = `600 56px ${POLICE}`; c.fillText(nom, 0, 0); c.restore();
      });
      ecran.map.needsUpdate = true;
    };
    // Pastilles : un seul maillage, dont les quatre coins suivent la touche enfoncée
    const RP = t => t.noire ? 1.32 : 2.3, TP = t => t.noire ? .125 : .2, gp = new T.PlaneGeometry(1, 1, 1, 1), pos = new Float32Array(24 * 12), uv = new Float32Array(24 * 8), idx = [];
    touches.forEach(({ s }) => { const u = s % 6 / 6, v = 1 - (s / 6 | 0) / 4; uv.set([u, v, u + 1 / 6, v, u, v - .25, u + 1 / 6, v - .25], s * 8); idx.push(...[0, 2, 1, 2, 3, 1].map(q => q + s * 4)); });
    gp.setAttribute('position', new T.BufferAttribute(pos, 3)); gp.setAttribute('uv', new T.BufferAttribute(uv, 2)); gp.deleteAttribute('normal'); gp.setIndex(idx);
    const pastilles = imprimer(768, 512, gp); pastilles.m.frustumCulled = false;
    const suivre = t => {
      const h = (t.noire ? .32 : 0) + .012, e = TP(t), a = t.m.rotation.x, ca = Math.cos(a), sa = Math.sin(a);
      for (let q = 0; q < 4; q++) { const r = RP(t) + (q < 2 ? -e : e), o = t.s * 12 + q * 3; pos[o] = t.x + (q % 2 ? e : -e); pos[o + 1] = .8 + h * ca - r * sa; pos[o + 2] = ZT + r * ca + h * sa; }
    };
    const ecrirePastilles = () => {
      const { c } = pastilles; c.clearRect(0, 0, 768, 512); c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const t of touches) {
        const x = t.s % 6 * 128, y = (t.s / 6 | 0) * 128, mot = tactile ? t.noire ? '' : (lg === 'fr' ? FR : EN)[(GRAVE + t.s) % 12] : lettres[t.s]; if (!mot) continue;
        c.fillStyle = t.noire ? '#f1efe9' : '#1b1d20'; c.beginPath(); c.roundRect(x + 5, y + 5, 118, 118, 22); c.fill();
        c.fillStyle = t.noire ? '#1b1d20' : '#f1efe9'; c.font = `600 ${mot.length > 1 ? 58 : 88}px ${POLICE}`; c.fillText(mot, x + 64, y + 68);
      }
      pastilles.map.needsUpdate = true;
    };
    touches.forEach(suivre); ecrireEcran(); ecrirePastilles(); pastilles.m.visible = false;
    navigator.keyboard?.getLayoutMap?.().then(m => { for (const c in CODES) { const l = m.get(c); if (l && !c.startsWith('Digit')) lettres[CODES[c]] = l.toUpperCase(); } ecrirePastilles(); }).catch(() => {});

    // --- Blocs-notes recyclés, barres de mesure, repère de la prochaine touche
    const bloc = lame(PAS - .12, .16, 1), notes = Array.from({ length: 14 }, () => k.mobile(bloc, 'accent', [0, 0, 0], P));
    const barre = lame(larg, .02, .05), barres = [0, 1].map(() => k.mobile(barre, 'beton', [0, 0, 0], P, sans));
    const repere = k.mobile(k.boite(.4, .04, .12).translate(0, 0, 1.92), 'accent', [0, .8, ZT], undefined, sans); repere.visible = false;
    const poser = (m, x, d, h) => m.position.set(x, Y0 + d * S + h * C, Z0 - d * C + h * S);
    const etendre = (m, t, a, z) => {           // un bloc de a à z le long du plan, rogné aux deux bouts
      a = Math.max(0, a); z = Math.min(L, z); m.visible = z - a > .01;
      if (m.visible) { poser(m, t.x, a, .035); m.scale.set(t.noire ? .6 : 1, 1, z - a); }
    };
    const mesurer = (b, m = 4, u = U) => { for (let j = 0; j < 2; j++) { const d = ((Math.floor(b / m) + 1 + j) * m - b) * u - .11; barres[j].visible = d > 0 && d < L; poser(barres[j], xc, d, .005); } };

    // Un air qui se joue tout seul, b en doubles croches depuis le début : les blocs descendent, chaque touche s'enfonce à l'heure
    const derouler = (a, b, fin = Infinity) => {
      let j = 0; for (const q of touches) q.auto = 0;
      for (const n of a.notes) {
        if (n[0] > b + 12 || n[0] >= fin) break; const z = n[0] + n[1] * .84; if (n[3] < 0 || z <= b) continue;
        const q = touches[n[3]]; if (n[0] <= b) q.auto = Math.min(doux((b - n[0]) / .4), doux((z - b) / .4));
        if (j < 14) etendre(notes[j++], q, (n[0] - b) * V, (z - b) * V);
      }
      while (j < 14) notes[j++].visible = false;
      mesurer(b - a.levee, a.mesure, V);
    };
    // --- Démonstration muette, au ralenti (fonction pure de t) : le thème de la Lettre à Élise, en boucle
    const demo = t => {
      const a = MORCEAUX.elise, b = t / LENT % a.tour, n = Math.floor(t / LENT / 6), r = RETOUR[n % 16], q = RETOUR[(n + 15) % 16], f = doux((t / LENT / 6 - n) * 5);
      derouler(a, b); for (const x of touches) if (x.f !== x.auto) enfoncer(x, x.auto, true);
      for (let j = 0; j < 3; j++) jauges[j].scale.z = LJ * (q[j] + (r[j] - q[j]) * f);          // les jauges glissent vers la mesure suivante
    };

    // --- Son : coupé par défaut, contexte créé au clic. Une onde douce par note, qui s'éteint comme une corde.
    let audio = null, sortie, onde, sonore = false; const voix = {};
    const allumer = () => {
      if (!audio) {
        audio = new AudioContext(); onde = audio.createPeriodicWave(new Float32Array(8), new Float32Array([0, 1, .4, .2, .1, .06, .03, .015]));
        const c = audio.createDynamicsCompressor(), salle = audio.createConvolver(), part = audio.createGain(), n = audio.sampleRate * 1.6 | 0, ir = audio.createBuffer(2, n, audio.sampleRate);
        for (let v = 0; v < 2; v++) { const d = ir.getChannelData(v); let p = 0; for (let i = 0; i < n; i++) d[i] = p += (((Math.random() * 2 - 1) * (1 - i / n) ** 3.2) - p) * .35; }   // l'écho d'une petite salle
        salle.buffer = ir; part.gain.value = .16; sortie = audio.createGain(); sortie.connect(c).connect(audio.destination); sortie.connect(salle).connect(part).connect(c);
      }
      sortie.gain.value = .17; audio.resume();
    };
    const corde = (f, fort, tenue, t = audio.currentTime) => {
      const o = audio.createOscillator(), p = audio.createBiquadFilter(), g = audio.createGain();
      o.setPeriodicWave(onde); o.frequency.value = f; tenue *= Math.min(1.5, (440 / f) ** .4);   // les graves résonnent plus longtemps
      p.frequency.setValueAtTime(Math.min(9000, f * 9), t); p.frequency.setTargetAtTime(f * 2.2, t, .35);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(fort, t + .006); g.gain.setTargetAtTime(0, t + .006, tenue);
      o.connect(p).connect(g).connect(sortie); o.start(t); o.stop(t + tenue * 7); return { o, g };
    };
    const hauteur = n => 440 * 2 ** ((n - 69) / 12);
    const etouffer = s => { const v = voix[s]; if (!v) return; const t = audio.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, .07); v.o.stop(t + .6); delete voix[s]; };

    // --- Jeu : mode « libre » (les notes jouées remontent le plan) ou exercice
    let enJeu = false, lecture = false, origine = NaN, prochaine = 0, air = 'elise', horloge = 0, vuA = 0, conseil = false, faux = 0, jugees = 0;
    const joues = notes.map(() => ({ t: null, a: 0, z: 0 })), ecarts = new Float32Array(16), etat = new Uint8Array(16);   // état d'une note : 0 attendue, 1 juste, 2 manquée
    let retard = 0;                               // au doigt, l'appui arrive un peu après le contact, le temps d'écarter un défilement de page
    const ici = () => horloge + Math.min(.05, (performance.now() - vuA) / 1000) - retard;   // l'instant exact de la frappe, entre deux images
    const cle = n => touches[MORCEAUX[air].exo[n]], combien = () => MORCEAUX[air].exo.length, nomFr = t => FR[(GRAVE + t.s) % 12], nomEn = t => EN[(GRAVE + t.s) % 12];
    const avec = t => tactile ? { fr: nomFr(t), en: nomEn(t) } : { fr: `${nomFr(t)} (touche ${lettres[t.s]})`, en: `${nomEn(t)} (${lettres[t.s]} key)` };
    const aide = () => tactile ? { fr: 'Glissez le doigt d’une touche à l’autre.', en: 'Slide your finger from key to key.' }
      : { fr: `Avec l’ordinateur\u00a0: ${rangee(false)} pour les blanches, ${rangee(true)} pour les noires.`, en: `On your computer: ${rangee(false)} for the white keys, ${rangee(true)} for the black ones.` };

    const evaluer = () => {
      let justes = 0, sn = 0, st = 0, snn = 0, snt = 0, ecart = 0;
      for (let n = 0; n < combien(); n++) if (etat[n] === 1) { const t = n + ecarts[n]; justes++; sn += n; st += t; snn += n * n; snt += n * t; ecart += Math.abs(ecarts[n]); }
      const pente = justes > 2 ? (justes * snt - sn * st) / (justes * snn - sn * sn) : 0;   // secondes par note, au plus juste (moindres carrés), dès trois notes
      const vitesse = pente > 0 ? 60 / pente : 0; ecart = justes ? ecart / justes : 0;
      mesures[0] = jugees + faux ? justes / (jugees + faux) : 0;       // justesse : bonnes notes sur notes demandées et fausses notes
      mesures[1] = vitesse ? borne(1 - 3 * Math.abs(vitesse / 60 - 1)) : 0;   // tempo : vitesse tenue, comparée à 60 à la minute
      mesures[2] = justes ? borne(1 - ecart / .4) : 0;                 // rythme : écart moyen de chaque note à son temps
      lus[0] = jugees + faux > 0; lus[1] = vitesse > 0; lus[2] = justes > 0; ecrireEcran();
      return { justes, vitesse: Math.round(vitesse), ecart: Math.round(ecart * 1000) };
    };
    const suite = () => { for (let n = 0; n < combien(); n++) if (!etat[n]) return n; return -1; };
    const annoncer = (fr, en) => { const n = suite(), a = n < 0 ? null : avec(cle(n)); k.dire({ fr: fr + (a ? ` Ensuite\u00a0: ${a.fr}.` : ''), en: en + (a ? ` Next: ${a.en}.` : '') }); };
    const vider = () => { for (const j of joues) j.t = null; };
    const zero = () => { faux = jugees = 0; etat.fill(0); lus.fill(false); mesures.fill(0); };
    const inviter = () => k.regler('gamme', { fr: 'À vous de jouer', en: 'Your turn' });
    const finir = () => { enJeu = false; repere.visible = false; vider(); inviter(); };
    const taire = () => { if (!lecture) return; lecture = false; for (const q of touches) q.auto = 0; k.regler('ecouter', { fr: 'Écouter', en: 'Listen' }); };
    const ecouterAir = () => {                  // « Écouter » demande du son : il s'allume avec
      if (enJeu) finir(); taire(); lacherTout(); vider(); zero(); ecrireEcran(); lecture = true; prochaine = 0; horloge = -1.4; origine = NaN; for (const q of touches) q.juste = true;
      try { allumer(); sonore = true; k.regler('son', { valeur: true }); } catch { sonore = false; }
      k.regler('ecouter', { fr: 'Arrêter', en: 'Stop' }); k.dire({ fr: `${TITRE[air].fr}. Regardez les notes descendre vers les touches.`, en: `${TITRE[air].en}. Watch the notes fall towards the keys.` });
    };
    const bilan = () => {
      const r = evaluer(), pc = j => Math.round(mesures[j] * 100); finir(); k.regler('gamme', { fr: 'Rejouer', en: 'Play again' });
      if (!r.justes) return k.dire({ fr: 'Bilan\u00a0: aucune note juste. Jouez chaque touche quand son bloc atteint la ligne.', en: 'Result: no correct note. Play each key when its block reaches the line.' });
      const f = faux ? { fr: `, ${faux} fausse${faux > 1 ? 's' : ''}`, en: `, ${faux} wrong` } : { fr: '', en: '' };
      k.dire({
        fr: `Bilan\u00a0: ${r.justes} note${r.justes > 1 ? 's' : ''} sur ${combien()}${f.fr}. Justesse ${pc(0)}\u00a0%, ${r.vitesse ? `tempo ${pc(1)}\u00a0% (${r.vitesse}\u00a0notes par minute, objectif\u00a060)` : 'tempo non mesuré'}, rythme ${pc(2)}\u00a0% (écart moyen ${r.ecart}\u00a0ms).`,
        en: `Result: ${r.justes} of ${combien()} notes${f.en}. Accuracy ${pc(0)}%, ${r.vitesse ? `tempo ${pc(1)}% (${r.vitesse} per minute, target 60)` : 'tempo not measured'}, rhythm ${pc(2)}% (${r.ecart} ms off on average).`,
      });
    };

    // Une frappe pendant l'exercice : la note attendue la plus proche sur cette touche, sinon une fausse note
    const juger = t => {
      const b = ici(); let n = -1, attendue = -1;
      for (let i = 0; i < combien(); i++) { const e = Math.abs(b - i); if (etat[i] || e > FENETRE) continue; if (attendue < 0) attendue = i; if (cle(i) === t && (n < 0 || e < Math.abs(b - n))) n = i; }
      if (b < -FENETRE) { const a = avec(cle(0)); k.dire({ fr: `Pas encore\u00a0: attendez que le bloc touche la ligne. Première note\u00a0: ${a.fr}.`, en: `Not yet: wait for the block to reach the line. First note: ${a.en}.` }); return true; }
      if (n < 0) { faux++; evaluer(); const a = attendue < 0 ? null : cle(attendue); annoncer(a ? `${nomFr(t)} au lieu de ${nomFr(a)}.` : `${nomFr(t)} en trop.`, a ? `${nomEn(t)} instead of ${nomEn(a)}.` : `Extra ${nomEn(t)}.`); return false; }
      etat[n] = 1; ecarts[n] = b - n; jugees++; evaluer();
      const ms = Math.round(Math.abs(b - n) * 1000), q = ms < 50 ? 0 : b < n ? -1 : 1;
      annoncer(`${nomFr(t)} juste, ${q ? `${ms}\u00a0ms ${q < 0 ? 'en avance' : 'en retard'}` : 'pile sur le temps'}.`, `${nomEn(t)} correct, ${q ? `${ms} ms ${q < 0 ? 'early' : 'late'}` : 'right on the beat'}.`); return true;
    };
    const decrire = t => {                      // jeu libre : la note, ou l'accord de trois sons reconnu
      const a = [...new Set(touches.filter(q => q.tenue).map(q => (GRAVE + q.s) % 12))], r = a.length === 3 ? a.find(x => a.includes((x + 7) % 12) && (a.includes((x + 4) % 12) || a.includes((x + 3) % 12))) : undefined;
      if (r !== undefined) { const M = a.includes((r + 4) % 12); return k.dire({ fr: `Accord de ${FR[r]} ${M ? 'majeur' : 'mineur'}.`, en: `${EN[r]} ${M ? 'major' : 'minor'} chord.` }); }
      if (!conseil) { conseil = true; const h = aide(); return k.dire({ fr: `${nomFr(t)}. ${h.fr}`, en: `${nomEn(t)}. ${h.en}` }); }
      k.dire({ fr: a.map(x => FR[x]).join(', ') + '.', en: a.map(x => EN[x]).join(', ') + '.' });
    };
    const presser = t => {
      if (t.tenue++) return;
      t.juste = !enJeu || juger(t);
      if (sonore) { etouffer(t.s); voix[t.s] = corde(hauteur(GRAVE + t.s + MORCEAUX[air].octave), .5, .75); }
      if (enJeu || lecture) return;
      const j = joues.reduce((x, y) => !y.t || x.t && y.a < x.a ? y : x); j.t = t; j.a = ici(); j.z = Infinity; decrire(t);
    };
    const relacher = t => { if (!t.tenue || --t.tenue) return; if (sonore) etouffer(t.s); for (const j of joues) if (j.t === t && j.z === Infinity) j.z = Math.max(j.a + .08, ici()); };

    // Qui tient quelle touche : le pointeur, une touche de l'ordinateur ou une note MIDI
    const tenues = new Map();
    const tenir = (qui, t) => { const a = tenues.get(qui); if (a === t && t) return; if (a) { tenues.delete(qui); relacher(a); } if (t) { tenues.set(qui, t); presser(t); } };
    // Au doigt, une touche fait à peine 13 px sur un téléphone : pendant l'exercice, la touche voisine de la note attendue compte pour elle.
    const survolees = new Map(); let doigt = false, contact = 0, neuf = false;
    addEventListener('pointerdown', ev => { doigt = ev.pointerType === 'touch'; contact = performance.now(); }, { capture: true, passive: true });
    const viser = (qui, t) => {
      if (!t || !enJeu || !doigt) return t;
      const b = ici(), pres = q => Math.abs(q.x - t.x) < PAS * 1.1, a = tenues.get(qui); let n = -1;
      for (let i = 0; i < combien(); i++) if (!etat[i] && pres(cle(i)) && Math.abs(b - i) <= FENETRE && (n < 0 || Math.abs(b - i) < Math.abs(b - n))) n = i;
      return n >= 0 ? cle(n) : a && pres(a) ? a : t;           // un doigt qui déborde sur la voisine ne fait pas de fausse note
    };
    const lacherTout = () => { survolees.clear(); for (const q of [...tenues.keys()]) tenir(q, null); };
    addEventListener('blur', lacherTout);

    // Clavier MIDI : seulement si le visiteur le demande
    let ports = null;
    const ecouter = ev => { const [s, n, v] = ev.data, o = s & 240; if (!k.enMain || o !== 144 && o !== 128) return; let q = n - GRAVE; while (q < 0) q += 12; while (q > 23) q -= 12; tenir('m' + n, null); if (o === 144 && v) tenir('m' + n, touches[q]); };
    const brancher = () => navigator.requestMIDIAccess().then(acces => {
      ports = acces; const voir = () => {
        if (!k.enMain) return; const l = [...acces.inputs.values()].filter(p => p.state === 'connected'); l.forEach(p => p.onmidimessage = ecouter);
        k.dire(l.length ? { fr: `Clavier MIDI prêt\u00a0: ${l[0].name || 'sans nom'}. Jouez.`, en: `MIDI keyboard ready: ${l[0].name || 'unnamed'}. Play.` } : { fr: 'Aucun clavier MIDI détecté. Branchez-le, il sera reconnu tout de suite.', en: 'No MIDI keyboard found. Plug one in and it will be picked up.' });
      }; acces.onstatechange = ev => { if (ev.port.type === 'input' && ev.port.state !== ev.port.vu) { ev.port.vu = ev.port.state; if (!enJeu) voir(); } }; voir();
    }).catch(() => k.enMain && k.dire({ fr: 'Le navigateur n’a pas donné accès au clavier MIDI.', en: 'The browser did not allow access to the MIDI keyboard.' }));

    return {
      maj(t, dt) {
        serre += ((enJeu && (etroit.matches || couche.matches) ? 1 : 0) - serre) * (1 - Math.exp(-3.5 * dt));
        const l = document.documentElement.lang === 'en' ? 'en' : 'fr'; if (l !== lg) { lg = l; ecrireEcran(); if (tactile) ecrirePastilles(); }
        if (pastilles.m.visible !== k.enMain) { pastilles.m.visible = !!k.enMain; ecrireEcran(); }
        if (!k.enMain) return demo(t);
        if ((lecture || enJeu) && document.querySelector('dialog[open]')) {      // la galerie s'ouvre par-dessus : rien ne continue derrière
          const e = enJeu; taire(); if (e) { finir(); zero(); ecrireEcran(); } vider();
          k.dire(e ? { fr: 'Exercice arrêté.', en: 'Exercise stopped.' } : { fr: 'Lecture arrêtée.', en: 'Playback stopped.' });
        }
        const net = calme.matches, avant = Math.floor(horloge), h = lecture && sonore && audio.state === 'running' ? audio.currentTime - origine : NaN;
        if (Math.abs(h - horloge) < .25) horloge = h;              // l'air suit l'horloge du son : une image en retard ne le ralentit pas
        else { horloge += dt; if (audio) origine = audio.currentTime - horloge; }   // sans son, au départ, ou au retour d'une pause
        vuA = performance.now();
        if (lecture) {
          const a = MORCEAUX[air], u = a.croche; derouler(a, net ? Math.floor(horloge / u) : horloge / u);
          for (let n; (n = a.notes[prochaine]) && n[0] * u < horloge + .16; prochaine++) if (sonore)    // son programmé un peu d'avance : le rythme ne dépend pas de l'image
            corde(hauteur(n[2]), (n[4] ? .2 : .4) * ((n[0] - a.levee) % a.mesure ? .85 : 1), n[4] ? .4 : .34 + n[1] * u * .7, audio.currentTime + Math.max(0, n[0] * u - horloge));
          if (horloge > a.tour * a.tours * u + .8) { taire(); inviter(); k.dire({ fr: 'Lancez «\u00a0À vous de jouer\u00a0»\u00a0: les premières notes descendront au ralenti.', en: 'Press “Your turn”: the first notes will fall slowly.' }); }
        }
        for (const q of touches) {
          const but = q.tenue ? 1 : lecture ? q.auto || 0 : 0; if (q.f === but) continue;
          enfoncer(q, net || Math.abs(but - q.f) < .02 ? but : q.f + (but - q.f) * Math.min(1, dt * (but ? 38 : 20)), q.juste); suivre(q); gp.attributes.position.needsUpdate = true;
        }
        for (let j = 0; j < 3; j++) { const m = jauges[j].scale, but = Math.max(.02, LJ * mesures[j]); m.z = net ? but : m.z + (but - m.z) * Math.min(1, dt * 9); }
        if (lecture) return;
        if (!enJeu) {
          barres[0].visible = barres[1].visible = false;
          for (let j = 0; j < 14; j++) { const q = joues[j], m = notes[j]; m.visible = false; m.material = k.mat.accent; if (q.t && !net) { const v = U * 1.8; etendre(m, q.t, (horloge - q.z) * v, (horloge - q.a) * v); if ((horloge - q.z) * v > L) q.t = null; } }
          return;
        }
        if (sonore && Math.floor(horloge) > avant && horloge < combien()) corde(horloge < 0 ? 1320 : 880, .1, .03);   // métronome
        const b = net ? Math.floor(horloge) : horloge;             // mouvement réduit : les blocs avancent d'un cran par temps
        for (let n = 0; n < 14; n++) {
          if (n >= combien()) { notes[n].visible = false; continue; }
          if (!etat[n] && horloge > n + FENETRE) { etat[n] = 2; jugees++; evaluer(); annoncer(`${nomFr(cle(n))} manqué.`, `Missed ${nomEn(cle(n))}.`); }
          etendre(notes[n], cle(n), (n - b) * U, (n + .82 - b) * U); notes[n].material = etat[n] === 2 ? k.mat.beton : k.mat.accent;
        }
        mesurer(b);
        const n = suite(); repere.visible = n >= 0;
        if (n >= 0) { const q = cle(n); repere.position.x = q.x; repere.rotation.x = q.m.rotation.x; }
        else if (horloge > combien() + .2) bilan();
      },
      agir(id, v) {
        if (id === 'air') {
          const suivait = lecture; if (enJeu) { finir(); zero(); ecrireEcran(); } air = v; inviter(); if (suivait) return ecouterAir();
          k.dire({ fr: `${TITRE[v].fr}. Écoutez, puis jouez le début.`, en: `${TITRE[v].en}. Listen, then play the opening.` });
        } else if (id === 'ecouter') {
          if (!lecture) return ecouterAir(); taire(); vider(); k.dire({ fr: 'Lecture arrêtée.', en: 'Playback stopped.' });
        } else if (id === 'gamme') {
          taire();
          if (enJeu) { finir(); zero(); ecrireEcran(); return k.dire({ fr: 'Exercice arrêté. Vous pouvez jouer librement.', en: 'Exercise stopped. You can play freely.' }); }
          lacherTout(); vider(); zero(); ecrireEcran(); enJeu = true; horloge = DEPART - .001; vuA = performance.now(); const a = avec(cle(0));
          k.regler('gamme', { fr: 'Arrêter', en: 'Stop' }); k.dire({ fr: `Jouez quand le bloc touche la ligne. Première\u00a0: ${a.fr}.`, en: `Play when the block reaches the line. First: ${a.en}.` });
        } else if (id === 'son') {
          try { if (v) allumer(); else { Object.keys(voix).forEach(etouffer); if (audio) sortie.gain.setTargetAtTime(0, audio.currentTime, .03); } sonore = v; } catch { sonore = false; k.regler('son', { valeur: false }); return k.dire({ fr: 'Le son n’est pas disponible ici. Tout reste jouable.', en: 'Sound is not available here. Everything still works.' }); }
          if (!enJeu && !lecture) { const h = aide(); k.dire(v ? { fr: `Son activé. ${h.fr}`, en: `Sound on. ${h.en}` } : { fr: 'Son coupé.', en: 'Sound off.' }); }
        } else if (id === 'midi') brancher();
      },
      // Chaque doigt tient sa touche : on peut plaquer un accord. Un geste annulé par le navigateur relâche la note et, si c'était le premier, rend la main à la démonstration.
      toucher(m, point, phase, id = 0) {
        const qui = 'p' + id, t = phase === 'bas' || phase === 'glisse' ? m?.userData.touche || null : null;
        if (phase === 'bas') { if (!tenues.size) neuf = !k.enMain; tenir(qui, null); retard = doigt ? Math.min(.1, (performance.now() - contact) / 1000) : 0; }
        else if (t && survolees.get(qui) === t) return;   // même touche sous le doigt : rien de neuf
        t ? survolees.set(qui, t) : survolees.delete(qui); tenir(qui, viser(qui, t)); retard = 0;
        if (phase === 'annule' && neuf && !tenues.size) this.repos();
      },
      touche(code, bas) { const s = CODES[code]; if (s === undefined) return false; if (bas) tenir(code, null); tenir(code, bas ? touches[s] : null); return true; },
      repos() {
        lacherTout(); finir(); taire(); zero(); air = 'elise'; k.regler('air', { valeur: 'elise' }); horloge = 0; conseil = false; sonore = false; audio?.suspend(); k.regler('son', { valeur: false }); k.dire(null);
        ports?.inputs.forEach(p => p.onmidimessage = null); for (const q of touches) { enfoncer(q, 0, true); suivre(q); } gp.attributes.position.needsUpdate = true; notes.forEach(m => m.material = k.mat.accent);
      },
    };
  },
};
