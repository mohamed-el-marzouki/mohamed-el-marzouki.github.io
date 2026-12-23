// Ce qui traîne sur la table du maquettiste : un réglet, un crayon, le nuancier de plexi des projets. Ça donne l'échelle.
import * as THREE from '../vendor/three.min.js';
import { creerMatieres, TABLE, PALETTES } from './kit.js';
import { boite, cylindre, galette } from './geometries.js';

export function creerAtelier(accents, carteVide) {
  const V = v => ({ value: v }), group = new THREE.Group(), vu = V(0); group.position.set(0, 0, 19.5);
  const jeu = c => { const m = creerMatieres(c, { uCentre: V(new THREE.Vector2(0, 900)), uEclat: V(1), uAmb: V(1), uBrume: vu, uDiffus: V(1), uLueur: V(0), uPeau: V(1), uLeve: V(1), uTrace: V(1), uTeinte: V(new THREE.Color(c)), uFond: V(new THREE.Color(PALETTES.jour.fond).convertLinearToSRGB()), uH: V(carteVide) });
    for (const q of Object.values(m)) if (q.peau) { q.defines.JOUR = 1; q.emissiveIntensity = 0; q.color.copy(q.jourC); } return m; };
  const m0 = jeu('#0c8f63'), pose = (g, m, p, r = 0, ou = group) => { const o = new THREE.Mesh(g, m); o.position.set(...p); o.rotation.y = r; o.castShadow = o.receiveShadow = true; ou.add(o); return o; };
  m0.beton.color.set('#fff'); m0.beton.roughness = .6;
  // réglet en acier, gradué
  Object.assign(m0.sombre, { roughness: .42, metalness: .55 }).color.set('#d9dadb');
  const reglet = new THREE.Group(); reglet.position.set(-1.6, TABLE, -2.6); reglet.rotation.y = .1; group.add(reglet); pose(boite(13, .05, 1.05), m0.sombre, [0, 0, 0], 0, reglet);
  const P = []; for (let i = 0; i <= 120; i++) { const h = i % 10 ? i % 5 ? .18 : .27 : .4, x = -6 + i * .1, e = i % 10 ? .012 : .018, z = -.5; P.push(x - e, 0, z, x - e, 0, z + h, x + e, 0, z + h, x - e, 0, z, x + e, 0, z + h, x + e, 0, z); }
  const t = new THREE.BufferGeometry(); t.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); t.computeVertexNormals();
  const grad = new THREE.Mesh(t, new THREE.MeshBasicMaterial({ color: '#3a3d41' })); grad.position.y = .054; reglet.add(grad);
  // crayon : fût hexagonal laqué, cône de bois, mine
  const crayon = new THREE.Group(); crayon.position.set(8.6, TABLE + .17, -2.2); crayon.rotation.y = -.42; group.add(crayon);
  const couche = g => g.rotateY(Math.PI / 6).rotateZ(-Math.PI / 2); m0.accent.roughness = .28;
  pose(couche(cylindre(.18, .18, 6.2, 6)), m0.accent, [-3.4, 0, 0], 0, crayon); pose(couche(cylindre(.165, .05, .62, 24)), m0.beton, [2.8, 0, 0], 0, crayon); pose(couche(cylindre(.05, .006, .2, 12)), m0.ecran, [3.42, 0, 0], 0, crayon);
  // nuancier : une plaquette de plexi par projet, en éventail
  const s = new THREE.Shape(), l = .72, h = 1.35, r = .16;
  s.moveTo(-l + r, -h); s.lineTo(l - r, -h); s.absarc(l - r, -h + r, r, -Math.PI / 2, 0); s.lineTo(l, h - r); s.absarc(l - r, h - r, r, 0, Math.PI / 2); s.lineTo(-l + r, h); s.absarc(-l + r, h - r, r, Math.PI / 2, Math.PI); s.lineTo(-l, -h + r); s.absarc(-l + r, -h + r, r, Math.PI, Math.PI * 1.5);
  s.holes.push(new THREE.Path().absarc(0, -h + .3, .1, 0, Math.PI * 2, true));
  const plaquette = galette(s, .13, 10).translate(0, 0, -h + .3);
  accents.forEach((c, i) => { const m = jeu(c).accent; m.roughness = .12; pose(plaquette, m, [-5.8, TABLE + .002 + i * .135, 1.2], .95 - i * .42); });
  return { group, montrer(v) { vu.value = 1 - v; group.visible = v > .004; } };
}
