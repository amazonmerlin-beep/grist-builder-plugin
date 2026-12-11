'use strict';
// Fenêtre modale (core.fenetre) testée sans navigateur, sur un faux document minimal : panneau latéral et sa croix,
// rappel après ouverture, fermeture par Échap et par la croix, focus jamais laissé derrière la fenêtre.
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.Formulaire = { CONFIG: { tablesModule: [] } };   // core.js lit la configuration dès le chargement

const doc = { clavier: null, ajoutes: [] };
function element() {
  // .fenetre : seul élément trouvé dans le voile ; garde ses attributs et compte ses prises de focus
  const f = { attributs: {}, focalise: 0, setAttribute(k, v) { this.attributs[k] = String(v); }, focus() { this.focalise += 1; } };
  return {
    className: '', innerHTML: '', ecouteurs: {}, retire: false, f,
    addEventListener(type, fn) { this.ecouteurs[type] = fn; },
    querySelector(s) { return s === '.fenetre' ? f : null; },
    querySelectorAll() { return []; },
    remove() { this.retire = true; },
  };
}
globalThis.document = {
  activeElement: null,
  body: { appendChild(el) { doc.ajoutes.push(el); } },
  createElement: () => element(),
  getElementById: () => null,
  querySelector: () => null,
  addEventListener(type, fn) { if (type === 'keydown') doc.clavier = fn; },
  removeEventListener(type, fn) { if (type === 'keydown' && doc.clavier === fn) doc.clavier = null; },
};
require('../src/core.js');
const C = globalThis.Formulaire.core;
const voile = () => doc.ajoutes[doc.ajoutes.length - 1];
// Valeur de la fenêtre, ou « ouverte » si elle n'est pas fermée : un test qui échoue n'attend pas sans fin
const valeur = p => Promise.race([p, new Promise(r => setTimeout(() => r('ouverte'), 50))]);

test('panneau latéral : voile et fenêtre « cote », croix de fermeture nommée', async () => {
  const p = C.fenetre('Aide', '<p>x</p>', { cote: true });
  const v = voile();
  assert.equal(v.className, 'voile voile-cote');
  assert.match(v.innerHTML, /class="fenetre cote"/);
  assert.match(v.innerHTML, /<button type="button" class="fenetre-croix" aria-label="Fermer">/);
  doc.clavier({ key: 'Escape' });
  assert.equal(await valeur(p), null);
});

test('apresOuverture : appelé une fois avec le voile et une fonction qui ferme avec une valeur', async () => {
  const appels = [];
  const p = C.fenetre('T', '<p>x</p>', { apresOuverture: (v, fermer) => appels.push([v, fermer]) });
  assert.equal(appels.length, 1);
  const [v, fermer] = appels[0];
  assert.equal(v, voile());
  assert.equal(typeof fermer, 'function');
  fermer('x');
  assert.equal(await valeur(p), 'x');
  assert.equal(v.retire, true, 'voile retiré');
  assert.equal(doc.clavier, null, 'écouteur clavier retiré');
});

test('Échap et croix ferment sans valeur', async () => {
  const p = C.fenetre('T', '<p>x</p>');
  doc.clavier({ key: 'Escape' });
  assert.equal(await valeur(p), null);
  const q = C.fenetre('T', '<p>x</p>', { cote: true });
  voile().ecouteurs.click({ target: { closest: s => (s === '.fenetre-croix' ? {} : null) } });
  assert.equal(await valeur(q), null);
  assert.equal(voile().retire, true);
});

test('sans bouton : actions vides, focus sur la fenêtre elle-même', async () => {
  const p = C.fenetre('T', '<p>x</p>', { boutons: [] });
  const v = voile();
  assert.match(v.innerHTML, /<div class="actions"><\/div>/);
  assert.equal(v.f.attributs.tabindex, '-1');
  assert.equal(v.f.focalise, 1);
  doc.clavier({ key: 'Escape' });
  assert.equal(await valeur(p), null);
});
