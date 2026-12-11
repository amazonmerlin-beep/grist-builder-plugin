'use strict';
// Clés API du Grist LOCAL, par compte de test, mises en cache dans
// grist-local/.cles-test.json (fichier ignoré par git, jamais livré).
const fs = require('fs');
const path = require('path');
const { cleApiTest, Grist } = require('./grist');

const BASE = process.env.GRIST_URL || `http://localhost:${process.env.GRIST_PORT || 8484}`;
const CACHE = path.join(__dirname, '..', '..', 'grist-local', '.cles-test.json');
// Document visé par les outils et les tests ; DOC_COURANT=grist-local/doc-essais.json pour tester sans toucher au document consulté
const DOC_COURANT = process.env.DOC_COURANT ? path.resolve(process.env.DOC_COURANT) : path.join(__dirname, '..', '..', 'grist-local', 'doc-courant.json');
const ADMIN = process.env.GRIST_ADMIN || 'proprietaire@projet.test';

function lireCache() {
  try { return JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch (e) { return {}; }
}

// Cache indexé par instance et par compte : avec deux Grist locaux (GRIST_PORT), la clé de l'un n'est plus envoyée
// à l'autre (401). Les anciennes entrées, indexées par adresse seule, sont ignorées et recréées.
async function cle(email, nom) {
  const cache = lireCache();
  const id = `${BASE}|${email}`;
  if (cache[id]) return cache[id];
  const k = await cleApiTest(BASE, email, nom);
  cache[id] = k;
  fs.writeFileSync(CACHE, JSON.stringify(cache, null, 1));
  return k;
}

/** Client Grist au nom d'un compte de test (local). */
async function client(email = ADMIN, nom) {
  return new Grist({ base: BASE, apiKey: process.env.GRIST_API_KEY && email === ADMIN ? process.env.GRIST_API_KEY : await cle(email, nom) });
}

function docCourant() {
  try { return JSON.parse(fs.readFileSync(DOC_COURANT, 'utf8')); } catch (e) { return null; }
}
function ecrireDocCourant(info) {
  fs.writeFileSync(DOC_COURANT, JSON.stringify(info, null, 1));
}

module.exports = { cle, client, docCourant, ecrireDocCourant, BASE, ADMIN };
