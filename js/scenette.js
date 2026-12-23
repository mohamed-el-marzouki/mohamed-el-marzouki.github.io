// Petite scène 3D posée dans une section de texte : mêmes matières et même lumière que les maquettes, son propre canevas.
// Elle ne calcule que si elle est à l'écran et que quelque chose bouge.
import * as THREE from '../vendor/three.min.js';
import { Parcelle, PALETTES, TABLE, creerGrain, creerLumieres, creerReflets, creerReleve } from './kit.js';

const RAD = Math.PI / 180;

// def : une parcelle (voir kit.js), avec taille, socle et vue(l, h, nuit) → { c: [x, y, z], az, el, f, l, h } : point visé, direction, focale, largeur et hauteur à cadrer.
// etat() : appelé à chaque image avec (temps, dt) ; renvoie true si la scène a bougé.
export function creerScenette(toile, def, o) {
  const calme = matchMedia('(prefers-reduced-motion: reduce)');
  const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'high-performance' });
  rendu.shadowMap.enabled = true; rendu.shadowMap.type = THREE.PCFShadowMap; rendu.shadowMap.autoUpdate = false; rendu.toneMapping = THREE.CustomToneMapping; rendu.setClearColor(0, 0);
  const monde = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, 3, 200), { cle, contre, ciel } = creerLumieres(monde), relever = creerReleve(rendu, monde), propres = { uGrain: { value: null }, uPlat: { value: 0 } };
  cam.layers.enable(1); creerGrain(rendu, propres); let reflets = creerReflets(rendu);
  const p = new Parcelle({ ...def, uniformes: propres }), bas = -.36 - def.socle; monde.add(p.group); p.vu = p.lum = 1; p.lever(calme.matches ? 1 : 0, calme.matches ? 1 : 0); p.maj(0, 0);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ transparent: true })); sol.receiveShadow = true; sol.layers.set(1); monde.add(sol);

  let nuit = o.sombre, P, L = 1, H = 1, visible = false, sale = true, arret = false, mort = false, avant = 0, temps = 0, demande = 0, perime = true, V = null, tour = 0, bascule = 0, tourC = 0, basculeC = 0, qualite = 1;
  const vers = new THREE.Vector3(), etroit = Math.max(...def.taille) / 2 + 1.5;
  function eclairer() {
    const la = P.cleAz * .55 * RAD, le = (P.cleEl + 6) * RAD, s = etroit, sc = cle.shadow.camera; vers.set(Math.sin(la) * Math.cos(le), Math.sin(le), Math.cos(la) * Math.cos(le));
    cle.position.copy(vers).multiplyScalar(40); cle.target.position.set(0, 0, 0); sc.left = sc.bottom = -s; sc.right = sc.top = s; sc.near = 10; sc.far = 80; sc.updateProjectionMatrix();
    cle.color.set(P.cle); cle.intensity = P.cleI; cle.shadow.radius = P.flou; contre.color.set(P.contre); contre.intensity = P.contreI; contre.position.set(-16, 22, -36); ciel.color.set(P.ciel); ciel.intensity = P.cielI; if (P.sol) ciel.groundColor.set(P.sol);
  }
  function theme(n) {
    nuit = n; const nom = n ? 'nuit' : 'jour'; P = { ...PALETTES[nom], ...(o.palette?.[nom]) }; PALETTES[nom].fond;
    monde.environment = reflets[nom]; monde.environmentIntensity = P.env; sol.position.y = n ? bas : TABLE; sol.material.opacity = n ? .5 : .2;
    p.changer(PALETTES[nom]); p.habiller(PALETTES[nom]); def.theme?.(p, n, P); eclairer(); V = null; perime = true; reveiller();
  }
  function mesurer() {
    L = toile.clientWidth; H = toile.clientHeight; if (!L || !H) return;
    rendu.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(2.2e6 / (L * H))) * qualite); rendu.setSize(L, H, false); cam.aspect = L / H; V = null; sale = true;
  }
  function viser() {
    V ||= def.vue(L, H, nuit); const az = (V.az + tour) * RAD, el = Math.min(88, Math.max(6, V.el + bascule)) * RAD, d = Math.max(V.l / L, V.h / H) * H / (2 * Math.tan(V.f / 2 * RAD));
    cam.fov = V.f; cam.position.set(V.c[0] + Math.sin(az) * Math.cos(el) * d, V.c[1] + Math.sin(el) * d, V.c[2] + Math.cos(az) * Math.cos(el) * d); cam.lookAt(...V.c); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  let aMesurer = true, somme = 0, images = 0, longue = false;
  function image(ts) {
    demande = 0; if (!visible || document.hidden || arret) return;
    const brut = ts - avant, dt = avant ? Math.min(brut / 1000, .05) : .016; avant = ts; temps += dt;
    if (aMesurer) { aMesurer = false; mesurer(); }
    const k = calme.matches ? 1 : 1 - Math.exp(-8 * dt); let bouge = sale; sale = false;
    if (Math.abs(tourC - tour) + Math.abs(basculeC - bascule) > .01) { tour += (tourC - tour) * k; bascule += (basculeC - bascule) * k; bouge = true; }
    if (p.leve < 1) { const t = calme.matches ? 1 : Math.min(1, p.u.uTrace.value + dt / .8); p.lever(calme.matches ? 1 : Math.min(1, p.leve + (t > .7 ? dt / 1.7 : 0)), t); p.habiller(PALETTES[nuit ? 'nuit' : 'jour']); def.theme?.(p, nuit, P); bouge = perime = true; }
    if (p.maj(temps, dt)) bouge = perime = true;
    if (bouge) {
      viser(); monde.updateMatrixWorld(); def.suivre?.(p, cam, L, H);
      if (perime) { perime = false; sol.visible = false; relever(p); sol.visible = true; rendu.shadowMap.needsUpdate = true; }
      rendu.render(monde, cam); toile.classList.add('prete');
      const seule = brut > 200 && !longue; longue = brut > 200;                    // une image longue isolée ne compte pas
      if (!seule && brut < 3000) { somme += brut; if (++images === 60 || somme > 2500 && images > 2) { if (somme / images > 27 && qualite > .6) { qualite = somme / images > 120 ? .6 : qualite - .2; aMesurer = true; } somme = images = 0; } }
      demande = requestAnimationFrame(image);
    } else { avant = 0; if (def.veille !== false) return; demande = requestAnimationFrame(image); }
  }
  const reveiller = () => { sale = true; if (!demande && visible && !arret) { avant = 0; demande = requestAnimationFrame(image); } };
  const oeil = new IntersectionObserver(l => { visible = l[l.length - 1].isIntersecting; if (visible) reveiller(); }, { rootMargin: '40px' }); oeil.observe(toile);
  const taille = new ResizeObserver(() => { aMesurer = true; reveiller(); }); taille.observe(toile);
  document.addEventListener('visibilitychange', reveiller);
  toile.addEventListener('webglcontextlost', e => { if (mort) return; e.preventDefault(); arret = true; o.perdu?.(true); });
  toile.addEventListener('webglcontextrestored', () => { arret = false; creerGrain(rendu, propres); reflets = creerReflets(rendu); o.perdu?.(false); aMesurer = true; theme(nuit); });

  const rayon = new THREE.Raycaster(), pt = new THREE.Vector2(); rayon.layers.enable(1);
  theme(nuit);
  return {
    p, cam, theme, reveiller,
    detruire() { mort = arret = true; cancelAnimationFrame(demande); oeil.disconnect(); taille.disconnect(); document.removeEventListener('visibilitychange', reveiller); rendu.dispose(); rendu.forceContextLoss(); },
    calme, THREE,
    get nuit() { return nuit; },
    // Rayon sous le pointeur ; `sur(objets)` = premier objet touché ; `plan(y)` = point du plan horizontal à cette hauteur
    lancer(ev) { const r = toile.getBoundingClientRect(); pt.set((ev.clientX - r.left) / r.width * 2 - 1, 1 - (ev.clientY - r.top) / r.height * 2); rayon.setFromCamera(pt, cam); return { sur: l => rayon.intersectObjects(l, false)[0] || null, plan: y => { const { origin: a, direction: d } = rayon.ray, t = (y - a.y) / d.y; return t > 0 ? [a.x + d.x * t, a.z + d.z * t] : null; } }; },
    tourner(a, b) { tourC = a; basculeC = b; reveiller(); }, get angle() { return [tourC, basculeC]; },
  };
}
