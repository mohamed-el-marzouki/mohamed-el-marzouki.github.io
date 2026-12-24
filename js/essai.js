// « À essayer » : les commandes HTML de chaque maquette (boutons, choix, curseur), reliées à la 3D.
// Une parcelle déclare def.essai = { titre: {fr, en}, commandes: [...], cadre? } et construire() renvoie
// { maj(t, dt), agir(id, valeur), toucher(piece, point, phase, id), touche(code, bas), repos() } (tout est facultatif sauf maj).
// toucher : phase 'bas', 'glisse', 'haut', ou 'annule' (geste repris par le navigateur : oublier l'appui sans agir) ; id : le doigt.
// Types de commande : bouton | bascule (vrai/faux) | choix (options: [{v, fr, en}]) | curseur (min, max, pas, valeur).
export function creerEssais(lots, reveiller) {
  const petit = matchMedia('(max-width:860px),(max-height:500px)');              // téléphone, debout ou couché : les commandes vont dans le texte
  const large = matchMedia('(min-width:861px) and (min-height:720px)');
  let lg = 'fr', actif = null, cache = false;
  const el = (nom, props = {}, ...enfants) => { const e = Object.assign(document.createElement(nom), props); e.append(...enfants); return e; };

  for (const p of lots) {
    p.enMain = false; p.dire = () => {}; p.regler = () => {};
    const E = p.def.essai; if (!E) continue;
    const agir = (id, v) => { p.enMain = p.eveil = true; p.jeu.agir?.(id, v); reveiller(); };
    const titre = el('p', { className: 'essaiTitre' }), dit = el('output', { className: 'essaiDit' }), C = {}; let mot = null;
    dit.setAttribute('aria-live', 'polite');
    const barre = el('div', { className: 'commandes' });
    for (const c of E.commandes || []) {
      const o = C[c.id] = { c, t: { fr: c.fr, en: c.en } };
      if (c.type === 'choix') {
        o.e = el('div', { className: 'choix' }, o.nom = el('span', { className: 'intitule', id: `nom-${p.def.id}-${c.id}` })); o.e.setAttribute('role', 'radiogroup'); o.e.setAttribute('aria-labelledby', o.nom.id); if (c.discret) o.nom.classList.add('vh');   // pas de fieldset : Safari met sa légende seule sur une ligne
        o.opts = c.options.map((x, i) => { const r = el('input', { type: 'radio', name: `${p.def.id}-${c.id}`, value: x.v, checked: x.v === (c.valeur ?? c.options[0].v) }), s = el('span'); r.onchange = () => agir(c.id, x.v); o.e.append(el('label', {}, r, s)); return { x, r, s }; });
      } else if (c.type === 'curseur') {
        o.i = el('input', { type: 'range', min: c.min, max: c.max, step: c.pas ?? 'any' }); o.i.value = c.valeur ?? c.min; o.i.oninput = () => agir(c.id, +o.i.value);
        o.e = el('label', { className: 'curseur' }, o.nom = el('span'), o.i);
      } else {
        o.e = o.nom = el('button', { type: 'button' }); if (c.type === 'bascule') o.e.setAttribute('aria-pressed', !!c.valeur);
        // Double-clic sur un bouton dont le mot vient de changer (« Écouter » devenu « Arrêter ») : le second clic visait l'ancien mot, on l'ignore
        o.e.onclick = ev => { const nom = o.nom.textContent; if (ev.detail > 1 && nom !== o.lu && ev.timeStamp - o.a < 400) return; o.lu = nom; o.a = ev.timeStamp; if (c.type !== 'bascule') return agir(c.id); const v = o.e.getAttribute('aria-pressed') !== 'true'; o.e.setAttribute('aria-pressed', v); agir(c.id, v); };
      }
      barre.append(o.e);
    }
    const boite = el('section', { className: 'essai' }, titre, dit, barre); boite.dataset.essai = p.def.id; boite.style.setProperty('--teinte', p.def.accent);
    // Au clavier, on peut entrer dans le panneau d'un projet qui n'est pas encore à l'écran : la page y va.
    boite.addEventListener('focusin', () => { if (!petit.matches && !boite.classList.contains('ici')) boite.closest('.s3d').scrollIntoView(); });
    // Au départ, sur grand écran, `essai.invite` dit que la maquette elle-même se clique
    const ecrireDit = () => { const i = !mot && large.matches && E.invite; dit.classList.toggle('invite', !!i); dit.textContent = (mot || i)?.[lg] || ''; }; large.addEventListener('change', ecrireDit);
    // Message lu à l'écran et par les lecteurs d'écran : k.dire({fr, en}) ; k.regler(id, {fr, en, actif, valeur}) change une commande.
    p.dire = m => { mot = m; ecrireDit(); };
    p.regler = (id, r) => { const o = C[id]; if (r.fr) { o.t = r; o.nom.textContent = r[lg]; } if ('actif' in r) (o.opts ? o.opts.map(q => q.r) : [o.i || o.e]).forEach(x => x.disabled = !r.actif);
      if ('valeur' in r) { if (o.i) o.i.value = r.valeur; else if (o.opts) o.opts.forEach(q => q.r.checked = q.x.v === r.valeur); else o.e.setAttribute('aria-pressed', r.valeur); } };
    const ecrire = () => { titre.textContent = E.titre[lg]; boite.setAttribute('aria-label', E.titre[lg]); ecrireDit(); for (const o of Object.values(C)) { o.nom.textContent = o.t[lg]; o.opts?.forEach(q => q.s.textContent = q.x[lg]); } };
    p.essai = { boite, ecrire }; ecrire();
  }

  // Toujours dans la section du projet, pour que Tab y mène. Écran large : après le texte, fixé au pied de la maquette. Téléphone : sous la description, ou sous les coordonnées dans Contact.
  const placer = () => lots.forEach(p => { if (!p.essai) return; const t = document.querySelector(`[data-lot="${p.def.id}"] .txt`); if (!petit.matches) return t.after(p.essai.boite); const a = t.querySelector(p.def.id === 'libre' ? '.canaux' : 'p:not(.genre):not(.stack)'); a.after(p.essai.boite); });
  petit.addEventListener('change', placer); placer();

  // Clavier : seulement sur le projet affiché, panneau visible, sans raccourci système ni saisie en cours. Un relâchement passe toujours : rien ne reste enfoncé.
  const occupe = ev => ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat || cache && !petit.matches || document.querySelector('dialog[open]') || ev.target.matches?.('input[type=range],textarea,select') || ev.target.type === 'radio' && ev.code?.startsWith('Arrow');
  for (const [type, bas] of [['keydown', true], ['keyup', false]]) addEventListener(type, ev => {
    if (!actif?.jeu.touche || bas && (!actif.enMain || occupe(ev))) return;                 // le clavier ne sert qu'après une première action sur la maquette
    if (!actif.jeu.touche(ev.code, bas)) return; reveiller(); if (bas) { actif.eveil = true; ev.preventDefault(); }
  });

  let haut = 0; const mesurer = () => haut = petit.matches ? 0 : actif?.essai?.boite.offsetHeight || 0, mesure = new ResizeObserver(mesurer); lots.forEach(p => p.essai && mesure.observe(p.essai.boite));
  const reposer = () => { if (actif?.enMain) { actif.enMain = actif.eveil = false; actif.repose = true; actif.jeu.repos?.(); } };
  return {
    haut: () => haut,                                        // place prise au pied de l'image : la caméra cadre au-dessus
    cacher(v) { if (v !== cache) { cache = v; lots.forEach(p => p.essai?.boite.classList.toggle('cache', v)); } },
    ranger() { if (!petit.matches) reposer(); },             // le panneau disparaît (Plan 2D) : la maquette reprend sa démonstration
    langue(l) { lg = l; lots.forEach(p => p.essai?.ecrire()); },
    montrer(p) {                                             // appelé à chaque changement d'étape
      if (p === actif) return;
      reposer(); actif = p; lots.forEach(q => q.essai?.boite.classList.toggle('ici', q === p)); mesurer();
    },
  };
}
