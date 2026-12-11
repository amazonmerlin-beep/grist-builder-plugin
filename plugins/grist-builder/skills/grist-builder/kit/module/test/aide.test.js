'use strict';
// Onglet Aide (vue-aide.js) testé sans navigateur : captures gardées avec leurs dimensions, guide ouvert en fenêtre.
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = {};
globalThis.Formulaire = { CONFIG: { tablesModule: [], roles: {}, onglets: {} } };
require('../src/core.js');
require('../src/app.js');
require('../src/markdown.js');
require('../src/vue-aide.js');
const L = globalThis.Formulaire;

test('captures : place réservée avant le premier chargement, puis adresse et dimensions gardées', () => {
  assert.match(L.aide.rendreGuide({ Contenu: '![Écran](a.png)' }), /<img data-image="a\.png" alt="Écran" class="attente">/);
  L.aide.captures.set('a.png', { url: 'blob:x', l: 800, h: 500 });
  try {
    assert.match(L.aide.rendreGuide({ Contenu: '![Écran](a.png)' }), /src="blob:x" width="800" height="500"/);
  } finally { L.aide.captures.clear(); }
});

test('guide ouvert en fenêtre : ses captures sont résolues une fois la fenêtre ouverte', () => {
  const C = L.core, fenetre = C.fenetre, guides = C.etat.doc.Guides;
  let options = null;
  C.fenetre = (titre, contenu, o) => { options = o; return Promise.resolve(null); };
  try {
    C.etat.doc.Guides = [{ id: 1, Cle: 'confidentialite', Titre: 'Confidentialité', Contenu: '![Écran](a.png)', Images: [] }];
    L.app.actions['voir-guide']({ dataset: { cle: 'confidentialite' } });
    assert.equal(options.large, true);
    assert.equal(typeof options.apresOuverture, 'function');
  } finally { C.fenetre = fenetre; C.etat.doc.Guides = guides; }
});
