// Le découpage : pour chaque étape, une suite de cadrages. q = moment du défilement dans la section (0 → 1).
// c : point visé (repère de la parcelle) ; az, el : direction de la caméra en degrés (az 0 = de face, el 0 = au ras du sol) ;
// f : focale, en angle vertical ; l, h : largeur et hauteur à faire tenir dans la zone libre ; e : étiquettes montrées, t : au téléphone ; nuit : ce qui change avec les socles.
export const PLANS = {
  accueil: [{ q: 0, c: [.4, .9, .6], az: 32, el: 28, f: 20, l: 44, h: 26, nuit: { c: [.4, .2, .4], l: 50, h: 26 } }],
  focale: [
    { q: 0, c: [-.1, 1, .1], az: 32, el: 25, f: 24, l: 17, h: 11, e: [0, 1, 2], t: [0, 2] },
    { q: .42, c: [-.5, 1.75, -.4], az: 27, el: 10, f: 26, l: 6.4, h: 5.2, e: [] },                  // l'objectif, en gros plan
    { q: 1, c: [-1.1, 1, 3.1], az: -20, el: 15, f: 28, l: 6, h: 4.8, e: [0] },                     // la pièce, dans le coffre
  ],
  logareth: [
    { q: 0, c: [0, .5, .1], az: -24, el: 45, f: 28, l: 16, h: 13, e: [0, 1, 2], t: [1, 2] },                  // plongée
    { q: 1, c: [0, 1.5, -1], az: 24, el: 19, f: 34, l: 7.4, h: 6, e: [2] },                        // on descend dans l'arène
  ],
  atrium: [
    { q: 0, c: [0, 1.4, -.1], az: 24, el: 28, f: 24, l: 16, h: 11.4, e: [0, 1, 2], t: [0, 1] },
    { q: .45, c: [0, 1.9, -1.5], az: 18, el: 34, f: 28, l: 8.2, h: 6, e: [] },                     // la passerelle, en gros plan
    { q: 1, c: [0, 1.6, -.1], az: 11, el: 21, f: 30, l: 11.6, h: 7.8, e: [] },                      // de face : l'écran unique et les services derrière
  ],
  vinbot: [
    { q: 0, c: [0, 1.5, -.1], az: -28, el: 27, f: 24, l: 16, h: 11.4, e: [0, 1, 2], t: [0, 2] },
    { q: .4, c: [-1.7, 2.2, 1.4], az: -30, el: 17, f: 30, l: 9.6, h: 7.2, e: [] },                   // travelling le long du tapis
    { q: 1, c: [1.7, 2.3, .8], az: -24, el: 17, f: 30, l: 8.6, h: 6.6, e: [] },
  ],
  ronin: [
    { q: 0, c: [0, 1.8, 0], az: 42, el: 21, f: 24, l: 16.6, h: 11.4, e: [0, 1, 2], t: [0, 1] },
    { q: .5, c: [.7, 2.2, .3], az: 52, el: 14, f: 34, l: 9.6, h: 7.6, e: [] },
    { q: 1, c: [1.1, 2.5, .4], az: 48, el: 1, f: 44, l: 8, h: 6.4, e: [0] },                       // au ras de la route, dans le virage
  ],
  octave: [
    { q: 0, c: [-.1, 1.5, -.3], az: -27, el: 27, f: 24, l: 16.6, h: 11.6, e: [0, 1, 2], t: [1, 2] },
    { q: 1, c: [.2, 1.1, 2], az: -52, el: 13, f: 30, l: 7.4, h: 5.4, e: [] },                      // au ras du clavier
  ],
  centi: [
    { q: 0, c: [0, 2.15, 0], az: 30, el: 24, f: 24, l: 16.4, h: 12.2, e: [0, 1, 2], t: [0, 1] },
    { q: 1, c: [-.1, 2.75, -.6], az: 19, el: 12, f: 30, l: 10.4, h: 7.6, e: [] },                  // face au mur, à hauteur du téléphone
  ],
  get bureau() {                                                                                   // au téléphone, serré sur la coupe et le tableau : les pièces restent lisibles, le bord de la plaque sort
    const petit = matchMedia('(max-width:860px) and (min-height:501px)').matches ? { c: [.05, 2.75, -.4], l: 11.4, h: 7.4, nuit: { c: [.05, 3, -.4] } } : {};
    return [
      { q: 0, c: [.1, 2.1, 0], az: 26, el: 17, f: 24, l: 15.6, h: 10.6, e: [0, 1, 2], t: [0, 1], ...petit },
      { q: 1, c: [-.6, 2.8, -.5], az: 15, el: 10, f: 30, l: 10.2, h: 7.6, e: [] },                   // face à la coupe, pièce par pièce
    ];
  },
  libre: [{ q: 0, c: [.2, 3.8, -.3], az: 26, el: 15, f: 26, l: 15.5, h: 13.4 }],
};
// La nuit, le cadre large descend jusqu'au pied du socle et à son filet lumineux.
const SOCLE_VU = { c: [0, -.75, 0], l: 1.8, h: 1.5 };
export const cadrage = (k, nuit, large) => {
  if (!nuit) return k;
  if (k.nuit) return { ...k, ...k.nuit };
  return large ? { ...k, c: k.c.map((v, i) => v + SOCLE_VU.c[i]), l: k.l + SOCLE_VU.l, h: k.h + SOCLE_VU.h } : k;
};
// Cadre demandé par une parcelle pour la manipulation : mêmes clés que ci-dessus, avec des valeurs par défaut.
export const cadreDe = c => c && { c: c.c || c.cible || [c.x || 0, c.y || 1, c.z || 0], az: c.az ?? 26, el: c.el ?? 26, f: c.f || 26, l: (c.l || c.w || 14) * 1.1, h: (c.h || 10) * 1.12, e: c.e || [] };
