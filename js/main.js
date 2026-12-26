import { EN, MOTS, TECHNOS, GALERIES, TAILLES } from './textes.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], racine = document.documentElement;
const lire = k => { try { return localStorage.getItem(k); } catch { return null; } }, garder = (k, v) => { try { localStorage.setItem(k, v); } catch { /* stockage indisponible */ } };
// Une adresse en ?lang=en ouvre directement la version anglaise, et le choix est gardé
const voulue = new URLSearchParams(location.search).get('lang'); if (voulue === 'en' || voulue === 'fr') garder('maem_lang', voulue);
let langue = (voulue === 'en' || voulue === 'fr' ? voulue : lire('maem_lang')) === 'en' ? 'en' : 'fr', scene = null, pause = lire('maem_pause') === 'oui';
const petites = [];        // scènes 3D du parcours et des compétences

// Pause : fige la démonstration des maquettes ; celle que le visiteur manipule répond toujours
const PAUSE = { fr: [['Pause', 'Mettre l’animation en pause'], ['Lecture', 'Lecture de l’animation']], en: [['Pause', 'Pause the animation'], ['Play', 'Play the animation']] };
function ecrirePause() { const b = $('#pause'), [mot, phrase] = PAUSE[langue][+pause]; b.classList.toggle('arret', pause); b.lastElementChild.textContent = mot; b.ariaLabel = b.title = phrase; }
$('#pause').onclick = () => { pause = !pause; garder('maem_pause', pause ? 'oui' : 'non'); ecrirePause(); scene?.pause(pause); };

// Langue
const FR = {}; $$('[data-i]').forEach(e => FR[e.dataset.i] = e.innerHTML);
function traduire() {
  racine.lang = langue;
  $$('[data-i]').forEach(e => { const v = EN[e.dataset.i]; e.innerHTML = langue === 'fr' || !v ? FR[e.dataset.i] : Array.isArray(v) ? v.map(x => `<li>${x}</li>`).join('') : v; });
  const b = $('#langue'), m = MOTS[langue]; b.textContent = langue === 'fr' ? 'EN' : 'FR'; b.lang = langue === 'fr' ? 'en' : 'fr'; b.ariaLabel = langue === 'fr' ? 'Switch to English' : 'Passer en français';
  $('#theme').ariaLabel = m.theme; document.title = m.titre; $('#reperes').ariaLabel = m.vue; $('.portrait').alt = m.portrait;
  $$('.ecrans').forEach(e => { const g = GALERIES[e.dataset.projet]; e.innerHTML = `<i>${g.vues.slice(0, 3).map(v => `<img src="assets/ecrans/${v[0]}-mini.webp" alt="" width="92" height="54" loading="lazy">`).join('')}</i>${g.recit ? m.etude : m.ecrans}<span class="vh"> ${g.nom}</span>`; });
  const n = langue === 'fr' ? 0 : 1;
  $('#technos').innerHTML = TECHNOS.map(([t, l]) => `<div><h3>${t[n]}</h3><ul>${l.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('');
  ecrirePause(); scene?.langue(langue, m.libre); petites.forEach(p => p.langue(langue));
}
$('#langue').onclick = () => { langue = langue === 'fr' ? 'en' : 'fr'; garder('maem_lang', langue); const u = new URL(location); if (u.searchParams.has('lang')) { u.searchParams.set('lang', langue); history.replaceState(history.state, '', u); } traduire(); };

// Thème : choix enregistré, sinon réglage du système
const systeme = matchMedia('(prefers-color-scheme: dark)');
const sombre = () => racine.dataset.theme ? racine.dataset.theme === 'dark' : systeme.matches;
$('#theme').onclick = () => { racine.dataset.theme = sombre() ? 'light' : 'dark'; garder('maem_theme', racine.dataset.theme); };
const teinter = () => [scene, ...petites].forEach(x => x?.theme(sombre()));
new MutationObserver(teinter).observe(racine, { attributeFilter: ['data-theme'] });
systeme.addEventListener('change', teinter);

// Menu des petits écrans
const nav = $('#nav'), menu = $('#menu'), ouvrir = v => { nav.classList.toggle('ouvert', v); menu.setAttribute('aria-expanded', v); };
menu.onclick = () => { const v = !nav.classList.contains('ouvert'); ouvrir(v); if (v) nav.querySelector('a').focus({ preventScroll: true }); };
$('header').addEventListener('focusout', e => { if (e.relatedTarget && !e.relatedTarget.closest('header')) ouvrir(false); });
nav.onclick = e => e.target.closest('a') && ouvrir(false);
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('ouvert')) { ouvrir(false); menu.focus(); } });
document.addEventListener('pointerdown', e => e.target.closest('header') || ouvrir(false));

// Galerie d'écrans
const gal = $('#galerie'), bande = $('#gBande'); let rang = 0;
const aller = i => { const f = bande.children[(i + bande.children.length) % bande.children.length]; bande.scrollTo({ left: f.offsetLeft - bande.offsetLeft, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
const compter = () => { rang = Math.round(bande.scrollLeft / (bande.clientWidth + 16)); const t = `${rang + 1} ${MOTS[langue].sur} ${bande.children.length}`, c = $('#gCompte'); if (c.textContent !== t) c.textContent = t; };          // lu à voix haute : n'écrire que ce qui change
$$('.ecrans').forEach(b => b.onclick = () => {
  const g = GALERIES[b.dataset.projet], n = langue === 'fr' ? 1 : 2;
  $('#gTitre').textContent = g.nom;
  bande.innerHTML = g.vues.map(v => { const [l, h] = TAILLES[v[0]] || [924, 540]; return `<figure style="--l:${l};--h:${h}"><a href="assets/ecrans/${v[0]}.webp" target="_blank" rel="noopener" aria-label="${MOTS[langue].agrandir}${v[n]}"><img src="assets/ecrans/${v[0]}.webp" alt=""></a><figcaption>${v[n]}<a class="loupe" href="assets/ecrans/${v[0]}.webp" target="_blank" rel="noopener" aria-hidden="true" tabindex="-1">${MOTS[langue].loupe}</a></figcaption></figure>`; }).join('');
  $('#gRecit').innerHTML = (g.recit?.[langue] || []).map(([t, p]) => `<div><h3>${t}</h3><p>${p}</p></div>`).join('');
  gal.classList.toggle('recit', !!g.recit); $('.gNav').hidden = g.vues.length < 2;
  gal.showModal(); gal.scrollTop = 0; bande.scrollLeft = 0; compter();
  bande.querySelectorAll('figure').forEach(f => f.classList.toggle('pleine', f.querySelector('img').clientWidth > f.style.getPropertyValue('--l') - 3));      // déjà en taille réelle : rien à agrandir
});
bande.onscroll = compter; $('#gPrec').onclick = () => aller(rang - 1); $('#gSuiv').onclick = () => aller(rang + 1); $('#gFermer').onclick = () => gal.close();
gal.onclick = e => { if (e.target === gal) gal.close(); };
gal.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); aller(rang + d); } };

traduire();

// Section courante dans le menu
const liens = $$('nav a'), vu = new IntersectionObserver(l => l.forEach(e => {
  if (!e.isIntersecting) return; const id = e.target.closest('#projets') ? 'focale' : e.target.id;
  liens.forEach(a => a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  $('header').dataset.toit = e.target.dataset.lot || '';     // le toit du logo prend la couleur du projet
}), { rootMargin: '-55% 0px -44% 0px' });
$$('main section').forEach(s => vu.observe(s));

// La 3D arrive après le texte ; sans WebGL, la page reste complète.
try {
  const { demarrer } = await import('./scene.js');
  scene = await demarrer({ sombre: sombre(), langue, libre: MOTS[langue].libre, pause });
  scene.langue(langue, MOTS[langue].libre); scene.theme(sombre()); scene.pause(pause);                                     // le bouton a pu servir pendant la construction
} catch (e) { console.warn('3D indisponible', e); racine.classList.add('sans3d'); }
// Défilement doux seulement maintenant : au chargement, il pouvait s'arrêter avant l'ancre demandée
if (/^#[\w-]+$/.test(location.hash) && racine.classList.contains('sans3d')) document.getElementById(location.hash.slice(1))?.scrollIntoView();
racine.classList.add('pret');

// Une scène qui apparaît change la hauteur de la page : la section demandée (menu, lien) reste visée jusqu'au premier geste du visiteur.
// Au rechargement ou au retour, le navigateur remet lui-même le visiteur où il était.
let geste = -1e4, defile = 0;      // derniers instants : un geste du visiteur, un défilement
let visee = performance.getEntriesByType('navigation')[0]?.type === 'navigate' ? location.hash.slice(1) : '';
// Page rechargée, ou retour depuis le CV : la frise et les palets changent la hauteur après coup, on retrouve la section lue au même endroit
let lieu = null; try { if (performance.getEntriesByType('navigation')[0]?.type !== 'navigate') lieu = JSON.parse(sessionStorage.getItem('maem_lieu')); } catch {}
addEventListener('pagehide', () => { try { const s = $$('main section[id]').filter(s => s.getBoundingClientRect().top <= innerHeight / 2).at(-1); sessionStorage.setItem('maem_lieu', JSON.stringify(s && scrollY > 4 ? { id: s.id, haut: s.getBoundingClientRect().top } : null)); } catch {} });
document.addEventListener('click', e => { const l = e.target.closest('a[href^="#"]'); if (l) visee = l.hash.slice(1); });
addEventListener('popstate', () => { if (visee !== location.hash.slice(1)) visee = ''; });
for (const g of ['wheel', 'touchmove', 'pointerdown', 'keydown']) addEventListener(g, e => { lieu = null; geste = performance.now(); if (!e.target.closest?.('header') && !(g === 'keydown' && e.key === 'Enter')) visee = ''; }, { passive: true, capture: true });
// Touche Fin (Cmd + bas sur Mac) : on vise Contact comme depuis le menu, même si la page grandit en route
addEventListener('keydown', e => { if ((e.key === 'End' || e.metaKey && e.key === 'ArrowDown') && !e.target.closest?.('input,select,textarea,dialog,[role]')) visee = 'contact'; });
new ResizeObserver(() => {
  if (visee) return document.getElementById(visee)?.scrollIntoView({ behavior: 'instant' });
  const s = lieu && document.getElementById(lieu.id); if (s) return scrollBy({ top: s.getBoundingClientRect().top - lieu.haut, behavior: 'instant' });
  tenir();
}).observe($('#plat'));

// Zoom, plein écran, rotation : la hauteur des projets change avec la fenêtre ; on reste au même endroit de la même section.
// Hauteur de page inchangée (barre d'adresse du téléphone qui se replie) : on ne touche à rien.
const racineH = () => document.documentElement.scrollHeight; let repere = null;
const marge = s => parseFloat(getComputedStyle(s).scrollMarginTop) || 0;      // au téléphone, la maquette fixe occupe le haut
const noter = () => { const s = $$('main section[id]').filter(s => s.getBoundingClientRect().top <= innerHeight / 2).at(-1), r = s?.getBoundingClientRect(); repere = s && scrollY > 4 ? { s, haut: r.top, y: scrollY, part: (marge(s) - r.top) / r.height, h: racineH() } : null; };
// Arrivé en bas d'un trait (touche Fin, barre de défilement) : ce qui grandit plus haut ne doit pas chasser la section lue.
// Jamais pendant ni juste après un geste : le visiteur garde la main.
const tenir = () => {
  const bouge = repere && Math.abs(scrollY - repere.y) >= 1, t = performance.now();
  if (repere && racineH() !== repere.h) { const d = repere.s.getBoundingClientRect().top - repere.haut; if (Math.abs(d) > 1 && (!bouge || t - defile > 100) && !visee && t - geste > 1500) scrollBy({ top: d, behavior: 'instant' }); }
  else if (bouge) defile = t;
  noter();
};
addEventListener('scroll', tenir, { passive: true }); noter();
addEventListener('resize', () => { if (!repere || racineH() === repere.h) return noter(); const r = repere.s.getBoundingClientRect(); scrollBy({ top: r.top - marge(repere.s) + repere.part * r.height, behavior: 'instant' }); noter(); });

// Les deux petites scènes ne se chargent qu'à l'approche de leur section ; en cas d'échec, la section garde sa version 2D.
if (!racine.classList.contains('sans3d')) for (const nom of ['frise', 'palets']) {
  const boite = $('#' + nom), section = boite.closest('section'), guet = new IntersectionObserver(async l => {
    if (!l.some(e => e.isIntersecting) || racine.classList.contains('sans3d')) return; guet.disconnect();
    try { const { creer } = await import(`./${nom}.js`); const p = await creer(boite, { sombre: sombre(), langue }); petites.push(p); p.theme(sombre()); p.langue(langue); }
    catch (e) { console.warn(nom + ' indisponible', e); boite.hidden = true; section.classList.remove('avec3d'); }
  }, { rootMargin: '120% 0px' }); guet.observe(section);
}
