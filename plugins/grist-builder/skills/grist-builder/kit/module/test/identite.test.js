'use strict';
// Identité du module (core.identifier) testée sans Grist : connexion écrite, replis quand elle ne peut pas l'être
// (« Voir en tant que », lecture seule), visiteur sans compte.
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.Formulaire = { CONFIG: { tablesModule: ['Parametres', 'Annuaire', 'Connexions'], parametresPublics: ['titre', 'contact_nom', 'contact_email', 'lien_document'] } };
require('../src/core.js');
const C = globalThis.Formulaire.core;

// Lignes → colonnes, comme fetchTable
const colonnes = lignes => {
  const cles = [...new Set(['id', ...lignes.flatMap(Object.keys)])];
  return Object.fromEntries(cles.map(k => [k, lignes.map(l => l[k])]));
};
// tables : { Table: [lignes] } ; une table absente est refusée (403). ecriture : réponse de applyUserActions, sinon refus.
function poser({ tables = {}, ecriture = null }) {
  globalThis.grist = {
    docApi: {
      applyUserActions: async () => { if (!ecriture) throw new Error('access denied'); return ecriture; },
      fetchTable: async t => { if (!(t in tables)) throw new Error(`403 : ${t}`); return colonnes(tables[t]); },
    },
  };
}
async function identite(o) {
  poser(o);
  await C.charger(['Parametres']);
  return C.identifier('t');
}
const publics = [{ id: 1, Cle: 'titre' }, { id: 2, Cle: 'contact_nom' }, { id: 3, Cle: 'contact_email' }, { id: 4, Cle: 'lien_document' }];
const tous = [...publics, { id: 5, Cle: 'date_cloture' }];

test('visiteur sans compte : écriture refusée et paramètres publics seulement', async () => {
  const m = await identite({ tables: { Parametres: publics } });
  assert.equal(m.anonyme, true);
  assert.equal(m.connu, false);
});

test('pas visiteur : un paramètre non public lisible, ou Parametres illisible', async () => {
  assert.equal((await identite({ tables: { Parametres: tous } })).anonyme, false, 'une clé de plus : compte connecté non reconnu');
  assert.equal((await identite({ tables: {} })).anonyme, false, 'Parametres illisible');
});

test('sans connexion écrite : la ligne de l’annuaire dont Ma_ligne est lisible', async () => {
  const annuaire = [
    { id: 3, Email: 'autre@exemple.org', Nom: 'Autre', Entite: 'E02', Role_effectif: 'repondant', Ma_ligne: ['C'] },
    { id: 7, Email: 'moi@exemple.org', Nom: 'Moi', Entite: 'E01', Role_effectif: 'repondant', Ma_ligne: true },
  ];
  const m = await identite({ tables: { Parametres: tous, Annuaire: annuaire } });
  assert.equal(m.email, 'moi@exemple.org');
  assert.equal(m.role, 'repondant');
  assert.equal(m.entite, 'E01');
  assert.equal(m.connu, true);
  assert.equal(m.compte, 7);
  assert.equal(m.ligne, null, 'pas de ligne de connexion');
  assert.equal(m.anonyme, false);
  annuaire[1].Role_effectif = '';
  const n = await identite({ tables: { Parametres: tous, Annuaire: annuaire } });
  assert.equal(n.connu, false, 'rôle effectif vide : compte non reconnu');
  assert.equal(n.entite, '');
});

test('compte absent de l’annuaire : sa dernière connexion, s’il n’y a qu’une adresse visible', async () => {
  const cx = [{ id: 4, Email: 'x@exemple.org', Le: 100 }, { id: 6, Email: 'x@exemple.org', Le: 200 }];
  assert.equal((await identite({ tables: { Parametres: tous, Connexions: cx } })).ligne, 6);
  const deux = [{ id: 4, Email: 'x@exemple.org', Le: 100 }, { id: 6, Email: 'y@exemple.org', Le: 200 }];
  assert.equal((await identite({ tables: { Parametres: tous, Connexions: deux } })).email, '', 'deux adresses : identité inconnue');
});

test('connexion écrite : sa ligne fait l’identité', async () => {
  const cx = [{ id: 9, Email: 'moi@exemple.org', Nom: 'Moi', Role: 'pilote', Entite: '', Connu: true, Compte: 2 }];
  const m = await identite({ tables: { Parametres: tous, Connexions: cx }, ecriture: { retValues: [9] } });
  assert.equal(m.ligne, 9);
  assert.equal(m.role, 'pilote');
  assert.equal(m.connu, true);
  assert.equal(m.anonyme, false);
});
