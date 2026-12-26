// La maquette : neuf parcelles, une caméra de cinéma pilotée par le défilement, l'assemblage des pièces,
// deux mondes (la nuit, une galerie ; le jour, un atelier) et le passage plan 2D <-> maquette 3D.
import * as THREE from '../vendor/three.min.js';
import { Parcelle, PALETTES, SOL, SOCLE, commun, creerGrain, creerLumieres, creerReflets, creerReleve } from './kit.js';
import { creerSol } from './sol.js';
import { creerAtelier } from './atelier.js';
import { creerEssais } from './essai.js';
import { PLANS, cadrage, cadreDe } from './plans.js';
import focale from './parcelles/focale.js';
import logareth from './parcelles/logareth.js';
import atrium from './parcelles/atrium.js';
import vinbot from './parcelles/vinbot.js';
import ronin from './parcelles/ronin.js';
import octave from './parcelles/octave.js';
import centi from './parcelles/centi.js';
import bureau from './parcelles/bureau.js';
import libre from './parcelles/libre.js';

const RAD = Math.PI / 180, { lerp, clamp, smoothstep, smootherstep } = THREE.MathUtils;
// [définition, nom, colonne, rangée] : trois colonnes (-2, 0, 2), trois rangées (2 devant, -2 au fond). La visite serpente : elle monte à gauche, redescend au centre, remonte à droite.
const PLAN = [[focale, 'Focale', -2, 2], [logareth, 'Logareth', -2, 0], [atrium, 'Atrium', -2, -2], [vinbot, 'VinBOT', 0, -2], [ronin, 'Rōnin', 0, 0], [octave, 'Octave', 0, 2], [centi, 'Centi décode', 2, 2], [bureau, 'Bureau des Énigmes', 2, 0], [libre, '', 2, -2]];

const AU_REPOS = .5;                                              // part du tracé déjà posée sur les parcelles pas encore visitées
const CLES = ['x', 'y', 'z', 'az', 'el', 'f', 'd', 'b'];          // état de la caméra : cible, direction, focale, distance, rayon éclairé
const LARGE = 37;                                                 // rayon éclairé quand toute la table est visible
const VERS_CLE = new THREE.Vector3(), HAUT = new THREE.Vector3(0, 1, 0);

export async function demarrer(o) {
  const $ = s => document.querySelector(s), boite = $('#scene'), toile = $('#toile'), calque = $('#etiquettes'), reperes = $('#reperes'), plat = $('#plat'), galerie = $('#galerie');
  const calme = matchMedia('(prefers-reduced-motion: reduce)'), etroit = matchMedia('(max-width:860px) and (min-height:501px)');
  const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: false, powerPreference: 'high-performance' });
  // Pas de carte graphique (bureau à distance, machine virtuelle) : le processeur dessinerait tout et la page ramerait. main.js passe alors en version texte.
  const gl = rendu.getContext(), carte = gl.getExtension('WEBGL_debug_renderer_info');
  if (/swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(carte ? carte.UNMASKED_RENDERER_WEBGL : gl.RENDERER))) { rendu.dispose(); throw new Error('rendu logiciel'); }
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap; rendu.shadowMap.autoUpdate = false; rendu.toneMapping = THREE.CustomToneMapping;
  const monde = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 3, 400), { ciel, cle, contre } = creerLumieres(monde), relever = creerReleve(rendu, monde);
  cam.layers.enable(1); creerGrain(rendu); let reflets = creerReflets(rendu);

  await Promise.race([document.fonts.load('600 80px "Funnel Display"'), new Promise(r => setTimeout(r, 1500))]).catch(() => {});

  const lots = [], souffler = () => new Promise(r => setTimeout(r));
  for (const [i, [def, nom, col, ran]] of PLAN.entries()) {       // une parcelle à la fois : la page reste fluide pendant la construction
    const p = new Parcelle(def); Object.assign(p, { nom, i, col, ran, t: 0, trace: 0, perime: true }); monde.add(p.group); lots.push(p); p.maj(0, 0);
    const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 150;
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = rendu.capabilities.getMaxAnisotropy();
    const e = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 1.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, opacity: 0 }));
    e.position.set(0, .01, 5.25); e.layers.set(1); p.group.add(e); p.cv = cv; p.tx = tx; p.nomMat = e.material;
    // la nuit, le même nom sur la face avant du socle
    const g = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 1.2), e.material.clone()); g.position.set(0, SOL + .24 + (SOCLE - .34) / 2, 6.012); p.nuit.add(g); p.faceMat = g.material;
    const etiq = d => { const s = document.createElement('span'), b = document.createElement('b'); s.append(b); calque.append(s); return { d, s, b }; };
    p.etiq = (def.etiquettes || []).map(etiq); p.titre = etiq({ p: p.cime() }); p.titre.s.className = 'titre';
    await souffler();
  }

  const essais = creerEssais(lots, () => sale = true); essais.langue(o.langue);
  const salle = creerSol(lots), atelier = creerAtelier(PLAN.map(p => p[0].accent), new THREE.DataTexture(new Uint8Array(4), 1, 1)); monde.add(salle.sol, salle.table, atelier.group);

  // Plan de situation (2D) : les mêmes neuf parcelles, vues de dessus
  $('#situation').innerHTML = PLAN.map(([, , c, r], i) => `<rect data-case="${i}" x="${(c + 2) / 2 * 33 + .5}" y="${(r + 2) / 2 * 33 + .5}" width="29" height="29"/>`).join('');
  const cases = PLAN.map((_, i) => $(`#situation [data-case="${i}"]`));
  // Aller à une parcelle, depuis le plan ou la maquette. Contact passe par le lien du menu : main.js le garde en vue pendant que la page grandit.
  const allerA = id => id === 'libre' ? $('nav a[href="#contact"]').click() : document.getElementById(id).scrollIntoView();
  $('#situation').onclick = ev => { const c = ev.target.closest('rect')?.dataset.case; if (c) allerA(PLAN[c][0].id); };

  let nuit = o.sombre, lg = o.langue, nomLibre = o.libre, P;
  const ecrire = () => lots.forEach(p => {
    const c = p.cv.getContext('2d'); c.clearRect(0, 0, 1400, 150); c.fillStyle = P.encre;
    c.font = '600 104px "Funnel Display","Avenir Next",sans-serif'; c.textBaseline = 'middle'; c.fillText(p.nom || nomLibre, 6, 78); p.tx.needsUpdate = true;
    p.etiq.forEach(e => e.b.textContent = e.d[lg]); p.titre.b.textContent = p.nom || nomLibre; cases[p.i].innerHTML = `<title>${p.nom || nomLibre}</title>`;
  });
  function theme(n) {
    nuit = n; const nom = n ? 'nuit' : 'jour', u = salle.u; P = PALETTES[nom];
    monde.environment = reflets[nom]; monde.environmentIntensity = P.env; monde.background = new THREE.Color(P.fond);
    cle.color.set(P.cle); cle.shadow.radius = P.flou; contre.color.set(P.contre); ciel.color.set(P.ciel); ciel.intensity = P.cielI;
    if (n) { ciel.groundColor.set(P.sol); salle.sol.material.color.set(P.sol); salle.sol.material.roughness = P.rugosite; u.uFond.value.set(P.fond).convertLinearToSRGB(); u.uHalo.value = P.halo; u.uAmb.value = P.ambiance; u.uGrain.value = .28; }
    else salle.uT.uFond.value.set(P.fond);
    salle.sol.visible = n; salle.table.visible = !n;
    lots.forEach(p => { p.x = p.col * P.pas / 2; p.z = p.ran * P.pas / 2; p.group.position.set(p.x, 0, p.z); p.u.uCentre.value.set(p.x, p.z); salle.u.uLots.value[p.i].set(p.x, p.z, 0); p.changer(P); p.habiller(P); p.peint = false; }); ecrire(); sale = true;
  }

  // Étapes de la visite, dans l'ordre des sections
  const etapes = [...document.querySelectorAll('[data-lot]')].map(s => ({ s, lot: lots.find(p => p.def.id === s.dataset.lot) || null, tot: 'tot' in s.dataset }));
  // Téléphone : la maquette reste entière au-dessus du bouton de vue, on tourne seulement autour
  const planches = e => { const K = PLANS[e.s.dataset.lot], g = K[0]; return !etroit.matches ? K : e.lot ? e.lot.def.id === 'libre' ? K : [{ ...g, e: g.t }, { ...g, e: g.t, q: 1, az: g.az - Math.sign(g.az) * 20 }] : [{ ...g, l: g.l * 1.1, nuit: { ...g.nuit, l: g.nuit.l * 1.1 } }]; };
  const rangDe = p => etapes.findIndex(e => e.lot === p);
  let L = 1, H = 1, bord = 0, sale = true, dpr = 1, qualite = 1, miroir = true, aMesurer = false, densite = devicePixelRatio;
  function mesurer() {
    if (!boite.clientWidth) return;                             // scène masquée (contexte perdu)
    L = boite.clientWidth; H = boite.clientHeight; dpr = Math.min(devicePixelRatio, etroit.matches ? 2 : 1.75, Math.sqrt(3.1e6 / (L * H))) * qualite;
    rendu.setPixelRatio(dpr); rendu.setSize(L, H, false); salle.taille(L, H, dpr); cam.aspect = L / H; sale = true;
    etapes.forEach(e => e.plans = planches(e)); bord = etroit.matches ? 0 : etapes[0].s.firstElementChild.getBoundingClientRect().right; rendu.setScissorTest(!etroit.matches); rendu.setScissor(bord, 0, L - bord, H);        // sous le texte, rien à dessiner
  }
  new ResizeObserver(() => aMesurer = true).observe(boite); mesurer();                  // mesurer vide la toile : toujours juste avant un rendu

  // ---- Caméra. `cadrer` calcule l'état de la caméra pour un cadrage ; `aplat` le ramène vers la vue de dessus (1 = plan)
  let aplat = 1, plan2d = false, bas = 36;                                              // bas : hauteur prise en bas de l'image par le panneau d'essai
  const distance = (l, h, f, b = bas) => { const zl = etroit.matches ? L * .9 : (L - bord) * .9, zh = etroit.matches ? H - b - 26 : (H - 64 - b) * .94; return Math.max(l / zl, h / zh) * H / (2 * Math.tan(f / 2 * RAD)); };
  const cadrer = (e, k0, r = {}) => {
    const p = e.lot, px = p ? p.x : 0, pz = p ? p.z : 0, m = aplat, k = cadrage(k0, nuit, etroit.matches || k0 === e.plans[0]), T = p ? 13.4 : P.pas * 2 + 13.6;
    r.x = lerp(px + k.c[0], px, m); r.y = lerp(k.c[1], 0, m); r.z = lerp(pz + k.c[2], pz, m); r.az = lerp(k.az, 0, m); r.el = lerp(k.el, 89.9, m); r.f = lerp(k.f, 26, m);
    r.d = lerp(distance(k.l, k.h, k.f), distance(T, p ? 13.4 : P.pas * 2 + 13.6, 26), m); r.b = lerp(p ? clamp(k.l * .85, 9.5, 14) : LARGE, p ? 14 : LARGE, m); return r;
  };
  const T1 = {}, T2 = {}, VA = {}, VB = {}, VM = {}, G = {}, C = {}, ECART = {}, melange = (a, b, t, r) => { for (const c of CLES) r[c] = lerp(a[c], b[c], t); return r; };
  const plan = (e, q, r) => {                                 // à l'intérieur d'une section : d'un cadrage au suivant
    const K = e.plans; let i = 0; while (i < K.length - 2 && q > K[i + 1].q) i++;
    if (K.length < 2 || calme.matches) return cadrer(e, K[0], r);
    return melange(cadrer(e, K[i], T1), cadrer(e, K[i + 1], T2), smoothstep(q, K[i].q, K[i + 1].q), r);
  };
  let vol = 0, survole = 0; const RECUL = .9;                 // part du vol déjà faite vers l'étape suivante ; grande traversée de la table : on recule et les voisines se montrent
  function viserCadre(v, r) {                                 // v : i → i+0,5 dans la section i ; i+0,5 → i+1 en vol vers la suivante
    const i = clamp(Math.floor(v), 0, etapes.length - 1), f = v - i; vol = survole = 0;
    if (f <= .5 || i === etapes.length - 1) return plan(etapes[i], f * 2, r);
    const t = vol = smootherstep(f * 2 - 1, .04, .96), arc = Math.sin(Math.PI * t) * (1 - aplat), a = etapes[i].lot, b = etapes[i + 1].lot;
    survole = a && b ? smoothstep(Math.hypot(a.x - b.x, a.z - b.z) / P.pas, 1.6, 2.2) * arc : 0; melange(plan(etapes[i], 1, VA), plan(etapes[i + 1], 0, VB), t, r);
    r.d *= 1 + .16 * arc + RECUL * survole; r.el = Math.min(89.9, r.el + 9 * arc); return r;
  }
  let pos = -1, cible = 0, saut = 1, prises = 0, lotMain = null, tour = 0, bascule = 0, tourC = 0, basculeC = 0, actif = 0, sx = 0, sy = 0, sxC = 0, syC = 0, debut = Infinity;

  function defilement() {
    const b = etroit.matches ? boite.getBoundingClientRect().bottom : 0, m = innerHeight - b; let v = 0;
    etapes.forEach((e, i) => {
      const r = e.s.getBoundingClientRect(), s = b - r.top + (e.tot ? m * .6 : 0);
      if (s >= 0 || !i) v = i + clamp(s / Math.max(1, r.height - m - 90), 0, 1) * (r.height - m > 160 ? .5 : 0);
      else if (s > -m) v = i - .5 + (s + m) / m * .5;
    });
    if (calme.matches) v = Math.floor(v + .25);
    cible = v; const c = plat.getBoundingClientRect(); return c.top <= 0 && c.bottom >= innerHeight;   // la partie 2D couvre-t-elle tout ?
  }

  let avant = performance.now(), etat = '', compte = 0, survol = null, pause = o.pause, arret = false, derriere = 0;
  const dr = new THREE.Vector3(), ha = new THREE.Vector3(), vs = new THREE.Vector3();
  function image(ts) {
    if (arret) return; requestAnimationFrame(image);
    const brut = Math.max(0, ts - avant), dt = Math.min(brut / 1000, .05); avant = ts;
    if ((derriere = galerie.open ? derriere + 1 : 0) > 3) return;          // galerie ouverte : rien à dessiner derrière. Quelques images d'abord, pour qu'Octave arrête sa musique
    const couvert = defilement(), r = plat.getBoundingClientRect(), cache = etroit.matches ? r.top < innerHeight * .46 && r.bottom > innerHeight * .3 : r.top < innerHeight - 30 && r.bottom > innerHeight - 175;
    reperes.classList.toggle('cache', cache); essais.cacher(cache || plan2d);
    if (couvert || document.hidden) { if (couvert) essais.montrer(null); if (calme.matches) pos = cible; return; }
    if (devicePixelRatio !== densite) { densite = devicePixelRatio; aMesurer = true; }   // fenêtre passée sur un autre écran
    if (aMesurer) { aMesurer = false; mesurer(); }
    const fige = calme.matches, k = l => fige ? 1 : 1 - Math.exp(-l * dt), pret = ts > debut;
    aplat += ((plan2d || !pret ? 1 : 0) - aplat) * k(2.4); if (Math.abs(aplat - (plan2d ? 1 : 0)) < .0005 && pret) aplat = plan2d ? 1 : 0;
    const basV = etroit.matches ? 50 : H < 501 ? 66 : plan2d ? 134 : essais.haut() ? essais.haut() + 58 : 36, basC = etapes[actif].lot?.enMain && !etroit.matches ? Math.max(basV, bas) : basV; bas = Math.abs(basC - bas) < .5 ? basC : bas + (basC - bas) * k(5);
    // Le défilement donne la position dans le découpage ; un saut (menu, ancre) devient un vol direct au lieu de rejouer tous les plans
    if (pos < 0) pos = cible;
    else if (Math.abs(cible - pos) > .8) { pos = cible; viserCadre(pos, G); for (const c of CLES) ECART[c] = C[c] - G[c]; saut = fige ? 1 : 0; }
    else pos += (cible - pos) * k(9);
    const pi = Math.floor(pos), pf = pos - pi, n = clamp(pf > .75 ? pi + 1 : pi, 0, etapes.length - 1), montes = pf > .66 ? pi + 1 : pi;   // on change de projet à mi-vol ; le suivant commence à monter un peu avant
    if (n !== actif) { actif = n; tourC = basculeC = 0; sale = true; }
    const e = etapes[actif], toutes = !e.lot; essais.montrer(e.lot);
    // Prise en main : la caméra rejoint le cadre de la parcelle, puis ne bouge plus. Elle attend que la pièce tenue soit lâchée.
    const enMain = !!e.lot?.enMain && !plan2d; if (enMain && e.lot.def.essai?.cadre) lotMain = e;
    if (!tenus.size) { prises += ((enMain && lotMain === e ? 1 : 0) - prises) * k(3.2); if (prises < .001) prises = 0; }
    const respire = enMain || prise || fige || pause ? 0 : 1;
    tour += (tourC - tour) * k(8); bascule += (basculeC - bascule) * k(8); sx += (sxC * respire - sx) * k(3); sy += (syC * respire - sy) * k(3);
    viserCadre(pos, G); saut = Math.min(1, saut + dt / 1.5);
    if (prises && lotMain) melange(G, cadrer(lotMain, cadreDe(lotMain.lot.def.essai.cadre), VM), smoothstep(prises, 0, 1), G);
    const reste = 1 - smootherstep(saut, 0, 1); for (const c of CLES) C[c] = G[c] + (reste ? ECART[c] * reste : 0);
    if (reste) { const a = Math.sin(Math.PI * (1 - reste)); C.d *= 1 + .3 * a; C.el = Math.min(89.9, C.el + 10 * a); }
    const libreV = 1 - aplat, az = (C.az + tour + sx * 1.6 * libreV) * RAD, el = clamp(C.el + bascule - sy * 1.1 * libreV, Math.min(C.el, 4), 89.9) * RAD;
    cam.fov = C.f; cam.position.set(C.x + Math.sin(az) * Math.cos(el) * C.d, Math.max(.3, C.y + Math.sin(el) * C.d), C.z + Math.cos(az) * Math.cos(el) * C.d); cam.lookAt(C.x, C.y, C.z);
    cam.setViewOffset(L, H, -bord / 2, etroit.matches ? bas / 2 : (bas - 64) / 2, L, H); cam.updateMatrixWorld();

    // Les parcelles : le tracé se dessine, puis les volumes montent. Ce qui a été visité reste debout.
    // Pendant un projet, les voisines s'effacent ; elles reviennent le temps du vol : rien ne passe devant le sujet ni sous le texte.
    let bouge = false; const de = etapes[clamp(pi, 0, etapes.length - 1)], vers = etapes[Math.min(pi + 1, etapes.length - 1)], ensemble = (de.lot ? 0 : 1 - vol) + (vers.lot ? 0 : vol), ville = saut < .72;
    lots.forEach((p, j) => {
      const rg = rangDe(p), feu = pret && ts > debut + (toutes ? j * 130 : 0), debout = feu && !plan2d && (toutes || rg <= Math.max(actif, montes)), ici = toutes || e.lot === p, u = salle.u.uLots.value[j];
      const t0 = p.trace, l0 = p.leve, v0 = p.vu, n0 = p.lum, pas = fige ? 9 : dt;
      p.trace = clamp(p.trace + (plan2d || debout || (feu && ici) ? pas / .95 : p.leve > 0 || p.trace <= AU_REPOS ? 0 : -pas / .7), 0, 1);
      const leve = clamp(p.leve + (debout ? (p.trace > .8 || fige ? pas / 1.9 : 0) : -pas / .8), 0, 1);
      const poids = Math.max(ensemble, (de.lot === p && !(de !== vers && r.top < 0 && vers.lot?.def.id === 'libre') ? 1 - vol : 0) + (vers.lot === p ? vol : 0), survole), vuC = ville || plan2d && toutes ? 1 : smoothstep(poids, .06, .4); p.vu += (vuC - p.vu) * k(6); if (Math.abs(vuC - p.vu) < .004) p.vu = vuC;
      const lumC = !feu ? 0 : ici || plan2d ? 1 : Math.max(P.ombre, smoothstep(poids, .1, .6)); p.lum += (lumC - p.lum) * k(lumC > p.lum ? 3.4 : 2.6); if (Math.abs(lumC - p.lum) < .002) p.lum = lumC;
      p.lever(leve, p.trace); p.group.visible = p.vu > (vuC ? 0 : .15);     // presque effacée, elle masquerait encore ce qui est derrière
      u.z = (nuit ? p.lum : 1) * p.vu;
      if (p.leve !== l0 || p.trace !== t0 || p.vu !== v0 || p.lum !== n0 || !p.peint) { p.habiller(P); p.peint = bouge = true; if (p.leve !== l0) p.perime = true; }
      const aplati = plan2d && (toutes || e.lot === p);
      for (const [q, bN] of [[p.nomMat, aplati || !nuit && e.lot === p ? 1 : 0], [p.faceMat, nuit && !plan2d && e.lot === p ? .92 * (pf > .75 || calme.matches || etroit.matches || e.plans.length < 2 ? 1 : 1 - smoothstep(pf * 2, .2, .45)) : 0]]) { const oN = q.opacity; if (oN !== bN) { q.opacity = Math.abs(bN - oN) < .01 ? bN : oN + (bN - oN) * k(5); q.visible = q.opacity > 0; bouge = true; } }
      // Mouvement réduit : pose fixe, prise à 4 s. En pause : l'image du moment, sauf si le visiteur a relancé la maquette lui-même.
      const gele = pause && !(p.enMain && p.eveil);
      if (fige && !p.enMain ? p.t !== 4 : gele && ici && (!p.t || p.repose)) { for (let t = 0; t <= 4; t += .05) p.maj(t, .05); p.t = 4; p.repose = false; bouge = p.perime = true; }
      else if (fige && !p.enMain || gele) { /* rien ne bouge */ }
      else if (ici && (p.leve > .02 || plan2d)) { p.repose = false; p.t += dt; p.maj(p.t, dt); bouge = p.perime = true; }
      else if (p.t && !p.leve) p.t = 0;
    });
    if (!nuit) atelier.montrer(ensemble > .02 && !plan2d ? smoothstep(ensemble, .1, .7) * smoothstep(1 - aplat, .05, .6) : 0); else atelier.group.visible = false;

    // Étiquettes : seulement quand la caméra est posée, jamais sur le texte, le panneau ou les repères
    const pose = saut > .97 && !prises && (pf <= .54 || pf > .97), kq = pf <= .54 ? Math.min(1, pf * 2) : 0, ici = etapes[clamp(pf > .97 ? pi + 1 : pi, 0, etapes.length - 1)];
    const cl = ici.plans.reduce((a, b) => Math.abs(b.q - kq) < Math.abs(a.q - kq) ? b : a), pres = fige || Math.abs(cl.q - kq) < .16 || ici.plans.length < 2, places = [];
    lots.forEach(p => [...p.etiq, p.titre].forEach((q, i) => {
      let vu = pose && (q === p.titre ? toutes && !plan2d && p.leve > .95 : e.lot === p && (plan2d ? aplat > .9 : p.leve > .95 && pres && (cl.e || []).includes(i)));
      if (vu) {
        const [x, y] = p.ecran(plan2d && q.d.plan || q.d.p, cam, L, H), m = q.b.offsetWidth / 2 + 8, g = bord + m, hb = q.b.offsetHeight, T = q === p.titre ? 14 : etroit.matches ? 20 : H < 501 ? 16 : 36, toit = etroit.matches ? 6 : H < 501 ? 60 : 72;
        // une voisine ou l'en-tête gêne : l'étiquette glisse au bout de sa tige, puis la tige change de longueur ; on garde la place trouvée tant qu'elle convient
        const libre = ([t, d]) => { const bx = clamp(x + d * (m - 14), g, L - m), by = y - t; return by - hb >= toit && !places.some(z => Math.abs(z[0] - bx) < z[2] + m - 12 && Math.abs(z[1] - by) < hb + 4) && [bx, by]; };
        const pl = [...(q.pl ? [q.pl] : []), ...(q.d.cote ? [[T, q.d.cote]] : []), ...[T, 8, T + hb + 6].flatMap(t => [[t, 0], [t, -.5], [t, .5], [t, -1], [t, 1]])].find(libre);
        if (x < g - m * .7 || x > L - 12 || !pl || y > H - (etroit.matches ? 50 : Math.max(bas + 6, 96))) vu = false;
        else { const [bx, by] = libre(pl); places.push([bx, by, m]); if (pl !== q.pl) { q.pl = pl; q.s.style.setProperty('--tige', pl[0] + 'px'); } q.s.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; q.b.style.translate = `${bx - x}px`; }
      }
      if (!vu) q.pl = null; q.s.classList.toggle('vu', vu);
    }));
    cases.forEach((c, j) => c.style.fill = e.lot === lots[j] ? lots[j].def.accent : '');
    if (survol && !prise && !tenus.size && compte % 3 === 0) { const s = saisir(survol), p = s ? null : viser(survol); survol = null; toile.classList.toggle('touche', !!s); toile.classList.toggle('lien', !!p && p !== e.lot); }

    compte++; const e2 = [C.x, C.y, C.z, C.az, C.el, C.d, tour, bascule, bas, aplat, sx.toFixed(3), sy.toFixed(3)].join();
    if (!bouge && !sale && etat === e2) return; etat = e2;     // rien n'a changé : on ne redessine pas
    dessiner(az); sale = false; surveiller(brut, pret);
  }

  function dessiner(az) {
    // Projecteur principal : il tourne avec le plan, pas avec la main. Cadre recentré par pas entiers de texel : les ombres ne scintillent pas.
    const la = (C.az * .85 + P.cleAz) * RAD, le = lerp(P.cleEl, 64, aplat) * RAD; VERS_CLE.set(Math.sin(la) * Math.cos(le), Math.sin(le), Math.cos(la) * Math.cos(le)); dr.crossVectors(HAUT, VERS_CLE).normalize(); ha.crossVectors(VERS_CLE, dr);
    const s = C.b, tx = 2 * s / cle.shadow.mapSize.x, sc = cle.shadow.camera, q = v => Math.round(v / tx) * tx;
    vs.set(C.x, 0, C.z); const va = q(vs.dot(dr)), vb = q(vs.dot(ha)), vc = vs.dot(VERS_CLE); vs.set(0, 0, 0).addScaledVector(dr, va).addScaledVector(ha, vb).addScaledVector(VERS_CLE, vc);
    cle.target.position.copy(vs); cle.position.copy(vs).addScaledVector(VERS_CLE, 60); if (sc.right !== s) { sc.left = sc.bottom = -s; sc.right = sc.top = s; sc.near = 10; sc.far = 120; sc.updateProjectionMatrix(); }
    contre.target.position.copy(vs); contre.position.set(C.x + Math.sin(az + 2.6) * 40, 22, C.z + Math.cos(az + 2.6) * 40);        // liseré froid, toujours derrière la maquette
    const u = salle.u; u.uPente.value.set(VERS_CLE.x / VERS_CLE.y, VERS_CLE.z / VERS_CLE.y); u.uFondu.value.set(C.x, C.z, lerp(15, 30, smoothstep(C.b, 14, LARGE)), lerp(32, 66, smoothstep(C.b, 14, LARGE))); u.uReflet.value = miroir ? P.reflet * (1 - aplat) : 0; u.uPool.value = 1 - aplat; commun.uPlat.value = aplat;
    salle.uT.uVise.value.set(C.x, C.z, lerp(13, 26, smoothstep(C.b, 14, LARGE))); salle.uT.uClair.value = 1 - aplat;
    cle.intensity = P.cleI * (1 - (nuit ? .35 : .3) * aplat); contre.intensity = P.contreI * (1 - aplat);
    // une carte de hauteurs par image au plus : la parcelle regardée, ou chacune son tour
    if (compte % 2 || sale) { const p = [...lots].sort((a, b) => (a.releveA || 0) - (b.releveA || 0)).find(p => p.perime && p.vu); if (p) { p.releveA = compte; p.perime = false; monde.updateMatrixWorld(); relever(p); } }
    rendu.shadowMap.needsUpdate = cle.castShadow;
    if (nuit && miroir && aplat < .98) salle.refleter(rendu, monde, cam);
    rendu.render(monde, cam);
  }

  // Machine lente : moins de définition, puis sans reflet, encore moins de définition, ombres allégées puis coupées.
  // Un écran réglé à 30 images/s ne compte pas comme lent : si baisser la définition n'y change rien, on la rend.
  // Si tout est coupé et que la page rame encore, la version texte vaut mieux.
  let somme = 0, images = 0, palier = 0, moyAvant = 0, longue = false, echecs = 0;
  const PALIERS = [() => qualite = .8, () => miroir = false, () => qualite = .62, () => { cle.shadow.mapSize.set(1024, 1024); cle.shadow.map?.dispose(); cle.shadow.map = null; cle.shadow.radius = 1.4; }, () => cle.castShadow = false];
  function surveiller(brut, pret) {
    const seule = brut > 200 && !longue; longue = brut > 200;     // une image longue isolée (compilation, réveil) ne compte pas
    if (seule || !pret || palier < 0) return;
    somme += brut; if (++images < 70 && (somme < 2500 || images < 3)) return;
    const moy = somme / images; somme = images = 0;
    if (palier === 1 && Math.abs(moy - 33.3) < 1.2 && Math.abs(moyAvant - 33.3) < 1.2) { palier = -1; qualite = 1; aMesurer = true; }
    else if (palier === PALIERS.length) { echecs = moy > 120 ? echecs + 1 : 0; if (echecs > 1) { arret = true; texteSeul(true); } }
    else if (moy > 26) { moyAvant = moy; do PALIERS[palier++](); while (moy > 250 && palier < PALIERS.length); aMesurer = true; }     // très lent : tout d'un coup
  }

  // Tourner la maquette, ou cliquer une parcelle
  const rayon = new THREE.Raycaster(), pt = new THREE.Vector2(); let prise = null; const tenus = new Map(); rayon.layers.enable(1);
  const lancer = ev => { const r = toile.getBoundingClientRect(); pt.set((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2); rayon.setFromCamera(pt, cam); return rayon; };
  const lotDe = g => { while (g && !lots.some(p => p.group === g)) g = g.parent; return lots.find(p => p.group === g); };
  // Le nom affiché passe avant le volume qui est derrière lui : cliquer une étiquette ouvre le projet qu'elle nomme.
  const nomme = ev => lots.find(p => { if (!p.titre.s.classList.contains('vu')) return false; const r = p.titre.b.getBoundingClientRect(); return ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom; });
  const viser = ev => { const n = nomme(ev); if (n) return n; const h = lancer(ev).intersectObjects(lots.flatMap(p => p.vu < .5 ? [] : p.leve > .5 ? [p.plaque, ...p.corps.children.filter(m => m.isMesh)] : [p.plaque]), false)[0]; return h ? lotDe(h.object) : null; };
  // Pièce manipulable sous le pointeur : un Mesh marqué `userData.touche`, dans la parcelle affichée et levée
  const saisir = ev => { const p = etapes[actif].lot; if (!p?.jeu.toucher || plan2d || p.leve < .85) return null;
    const h = lancer(ev).intersectObjects(p.corps.children.filter(m => m.isMesh && m.visible), false).find(x => x.object.material !== p.mat.verre && x.object.material !== p.mat.voile); return h?.object.userData.touche ? { p, m: h.object, point: p.corps.worldToLocal(h.point.clone()) } : null; };
  addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse' && !prise && !tenus.size) { sxC = ev.clientX / innerWidth * 2 - 1; syC = ev.clientY / innerHeight * 2 - 1; } }, { passive: true });   // la caméra suit à peine la souris
  // La pièce tenue par un pointeur. La souris appuie tout de suite ; le doigt après 80 ms sans glissé vertical, ou au relâchement : faire défiler la page ne déclenche rien.
  const appuyer = (id, t) => { clearTimeout(t.attente); t.avant = [...tenus.values()].find(x => x.bas)?.avant ?? t.p.enMain; t.bas = t.p.jeu.toucher(t.m, t.point, 'bas', id) !== false; if (t.bas) t.p.enMain = t.p.eveil = sale = true; else tenus.delete(id); return t.bas; };
  const lever = (id, phase) => {
    const t = tenus.get(id); if (!t) return false; clearTimeout(t.attente); if (phase === 'haut' && !t.bas) appuyer(id, t);
    tenus.delete(id); if (!t.bas) return true;
    t.p.jeu.toucher(null, null, phase, id); if (phase === 'annule' && !t.avant && ![...tenus.values()].some(x => x.bas)) t.p.enMain = false;
    return sale = true;
  };
  toile.onpointerdown = ev => {
    if (ev.button || ev.ctrlKey || prise) return; const id = ev.pointerId, t = saisir(ev);   // ni clic droit, ni deuxième doigt pendant qu'on tourne
    if (t) { Object.assign(t, { x: ev.clientX, y: ev.clientY }); tenus.set(id, t); if (ev.pointerType === 'touch') { t.attente = setTimeout(appuyer, 80, id, t); return; } if (appuyer(id, t)) { toile.setPointerCapture(id); return; } }
    if (tenus.size) return;
    prise = { id, x: ev.clientX, y: ev.clientY, t: tourC, b: basculeC, loin: 0 }; toile.setPointerCapture(id); toile.classList.add('saisi'); };
  toile.onpointermove = ev => {
    const id = ev.pointerId, t = tenus.get(id);
    if (t) {
      if (!t.bas) { const x = Math.abs(ev.clientX - t.x), y = Math.abs(ev.clientY - t.y); if (y > 8 && y > x) { lever(id, 'annule'); return; } if (x < 8 || !appuyer(id, t)) return; }
      const h = saisir(ev), ici = h?.p === t.p ? h : null; t.p.jeu.toucher(ici?.m || null, ici?.point || null, 'glisse', id); sale = true; return;
    }
    if (!prise) { if (ev.pointerType === 'mouse') survol = { clientX: ev.clientX, clientY: ev.clientY }; return; }
    if (id !== prise.id) return; const x = ev.clientX - prise.x, y = ev.clientY - prise.y; prise.loin = Math.max(prise.loin, Math.hypot(x, y));
    if (!plan2d) { tourC = clamp(prise.t - x * .28, -75, 75); if (ev.pointerType === 'mouse') basculeC = clamp(prise.b + y * .15, -16, 40); }
  };
  const poser = () => { prise = null; toile.classList.remove('saisi'); };
  toile.onpointerup = ev => { if (lever(ev.pointerId, 'haut') || prise?.id !== ev.pointerId) return; if (prise.loin < 6) { const p = viser(ev); if (p && p !== etapes[actif].lot) allerA(p.def.id); } poser(); };
  toile.onpointercancel = toile.onlostpointercapture = ev => { lever(ev.pointerId, 'annule'); if (prise?.id === ev.pointerId) poser(); };
  toile.onpointerleave = () => { survol = null; };
  document.querySelectorAll('[name=vue]').forEach(r => { r.onchange = () => { plan2d = r.value === 'plan' && r.checked; tourC = basculeC = 0; if (plan2d) essais.ranger(); sale = true; }; if (r.checked && r.value === 'plan') plan2d = true; });
  addEventListener('visibilitychange', () => { avant = performance.now(); somme = images = 0; sale = true; });

  // Contexte WebGL perdu (veille, pilote) : la page passe en version texte, puis la maquette revient
  const texteSeul = v => {                                      // la hauteur de page change : on garde la section lue à sa place
    const s = [...document.querySelectorAll('main section')].find(s => s.getBoundingClientRect().bottom > innerHeight / 2), y = s && s.getBoundingClientRect().top;
    document.documentElement.classList.toggle('sans3d', v);
    const tete = $('header').offsetHeight, mini = v ? tete : etroit.matches ? boite.getBoundingClientRect().bottom : 0;
    if (s) scrollBy({ top: s.getBoundingClientRect().top - ('lot' in s.dataset ? y > tete ? Math.max(y, mini) : mini : y), behavior: 'instant' });
  };
  toile.addEventListener('webglcontextlost', ev => { ev.preventDefault(); texteSeul(true); });
  toile.addEventListener('webglcontextrestored', () => { if (arret) return; texteSeul(false); creerGrain(rendu); reflets = creerReflets(rendu); lots.forEach(p => p.perime = true); theme(nuit); aMesurer = true; });
  document.fonts.ready.then(() => { ecrire(); sale = true; });

  // Mise en route : nuanceurs compilés avant la première image, puis l'autre thème à un moment calme. Aucune compilation pendant le défilement.
  const compiler = async n => { theme(n); lots.forEach(p => p.group.visible = p.nuit.visible = p.jour.visible = true); atelier.group.visible = !n; const fini = rendu.compileAsync(monde, cam); lots.forEach(p => p.changer(P)); return fini; };
  await Promise.race([compiler(nuit), new Promise(r => setTimeout(r, 4000))]);
  theme(nuit); defilement(); pos = cible; viserCadre(pos, C); monde.updateMatrixWorld();
  for (const p of lots) {                                       // premier rendu, une parcelle à la fois, avant de montrer la toile
    lots.forEach(q => q.group.visible = q === p); cam.position.set(p.x, 40, p.z + 20); cam.lookAt(p.x, 0, p.z); cam.updateMatrixWorld(); cle.position.set(p.x, 60, p.z + 9); cle.target.position.set(p.x, 0, p.z);
    p.vu = 1; relever(p); p.vu = 0; rendu.shadowMap.needsUpdate = true; rendu.render(monde, cam); await souffler();
  }
  if (rendu.getContext().isContextLost()) texteSeul(true);      // perdu pendant la construction
  toile.classList.add('prete'); debut = performance.now() + (calme.matches ? 0 : 450); avant = performance.now(); requestAnimationFrame(image);
  setTimeout(() => (window.requestIdleCallback || setTimeout)(() => { const n = nuit; compiler(!n); theme(n); }), 2600);
  return { theme, pause(v) { pause = v; if (v) lots.forEach(p => p.eveil = false); sale = true; }, langue(l, t) { lg = l; nomLibre = t; ecrire(); essais.langue(l); sale = true; } };
}
