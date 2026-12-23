// Volumes aux arêtes adoucies. Une arête vive n'accroche pas la lumière : c'est ce qui fait « schéma ».
// Chaque volume garde sa version à arêtes vives (`vif`), qui sert à tracer les lignes du plan 2D.
import * as THREE from '../vendor/three.min.js';

class Volume extends THREE.BufferGeometry {
  applyMatrix4(m) { super.applyMatrix4(m); this.vif?.applyMatrix4(m); return this; }
  copy(s) { super.copy(s); this.vif = s.vif?.clone(); return this; }
}
const volume = (pos, nor, vif) => {
  const g = new Volume(); g.vif = vif;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g;
};
const dessus = (g, h) => g.translate(0, h / 2, 0);

// Boîte : 6 faces planes, 12 chanfreins et 8 coins dont les normales tournent d'une face à l'autre (44 triangles, aspect arrondi).
export function boite(l, h, p) {
  const vif = new THREE.BoxGeometry(l, h, p), m = Math.min(l, h, p);
  if (m < .05) return dessus(vif, h);
  const r = Math.min(.045, m * .2), D = [l / 2, h / 2, p / 2], pos = [], nor = [];
  const P = (s, a) => { const v = s.map((c, i) => c * (i === a ? D[i] : D[i] - r)), n = [0, 0, 0]; n[a] = s[a]; return { v, n }; };   // coin s, vu depuis la face d'axe a
  const tri = (A, B, C) => {
    const u = B.v.map((x, i) => x - A.v[i]), w = C.v.map((x, i) => x - A.v[i]);
    const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (c[0] * A.v[0] + c[1] * A.v[1] + c[2] * A.v[2] < 0) [B, C] = [C, B];
    for (const q of [A, B, C]) { pos.push(...q.v); nor.push(...q.n); }
  };
  const S = [-1, 1], coin = (a, x, b, y, c, z) => { const s = [0, 0, 0]; s[a] = x; s[b] = y; s[c] = z; return s; };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, c = (a + 2) % 3;
    for (const x of S) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([y, z]) => P(coin(a, x, b, y, c, z), a)); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }
    for (const x of S) for (const y of S) {                       // arête parallèle à c, entre les faces a et b
      const s0 = coin(a, x, b, y, c, -1), s1 = coin(a, x, b, y, c, 1), q = [P(s0, a), P(s1, a), P(s1, b), P(s0, b)]; tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
    }
  }
  for (const x of S) for (const y of S) for (const z of S) tri(P([x, y, z], 0), P([x, y, z], 1), P([x, y, z], 2));
  return dessus(volume(pos, nor, vif), h);
}

// Cylindre : anneaux successifs, bords arrondis. À moins de 13 côtés, les pans restent plats (hexagones, tiges).
export function cylindre(rBas, rHaut, h, seg = 32) {
  const vif = new THREE.CylinderGeometry(rHaut, rBas, h, seg);
  const r = Math.min(.045, h * .22, Math.min(rBas, rHaut) * .22), plat = seg < 13;
  if (r < .008) return dessus(vif, h);
  const pt = Math.atan2(rBas - rHaut, h), A = [[0, 0, -1], [rBas - r, 0, -1], [rBas, r, 0], [rHaut, h - r, 0], [rHaut - r, h, 1], [0, h, 1]], pos = [], nor = [];
  const V = ([ra, y, k], a, an) => ({ v: [Math.sin(a) * ra, y - h / 2, Math.cos(a) * ra], n: k ? [0, k, 0] : [Math.sin(an) * Math.cos(pt), Math.sin(pt), Math.cos(an) * Math.cos(pt)] });
  for (let i = 0; i < seg; i++) {
    const a = i / seg * 2 * Math.PI, b = (i + 1) / seg * 2 * Math.PI, m = (a + b) / 2;
    for (let j = 0; j < 5; j++) {
      const q = [V(A[j], a, plat ? m : a), V(A[j], b, plat ? m : b), V(A[j + 1], b, plat ? m : b), V(A[j + 1], a, plat ? m : a)];
      for (const t of [j > 0 && [0, 1, 2], j < 4 && [0, 2, 3]]) if (t) for (const e of t) { pos.push(...q[e].v); nor.push(...q[e].n); }
    }
  }
  return dessus(volume(pos, nor, vif), h);
}

// Forme extrudée posée à plat, bord supérieur chanfreiné (l'emprise au sol ne change pas).
export function galette(forme, h, seg = 16) {
  const plate = () => new THREE.ExtrudeGeometry(forme, { depth: h, bevelEnabled: false, curveSegments: seg }).rotateX(-Math.PI / 2);
  if (h < .05) return plate();
  const b = Math.min(.045, h * .2);
  let g = new THREE.ExtrudeGeometry(forme, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: seg }).translate(0, 0, b).rotateX(-Math.PI / 2);
  g = THREE.toCreasedNormals(g, .42);
  return volume(g.attributes.position.array, g.attributes.normal.array, plate());
}
