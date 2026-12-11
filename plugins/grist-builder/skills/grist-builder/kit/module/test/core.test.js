'use strict';
// Fonctions pures de core.js testées sans navigateur : lien de connexion, libellé d'onglet, messages d'erreur, export CSV.
const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.Formulaire = { CONFIG: { tablesModule: [] } };
require('../src/core.js');
const C = globalThis.Formulaire.core;

test('lien « Se connecter » : connexion au niveau de l’organisation, next relatif à l’organisation, requête comprise', () => {
  assert.equal(C.lienConnexion('https://grist.exemple.org/o/equipe/doc/abc123?style=singlePage'), 'https://grist.exemple.org/o/equipe/login?next=%2Fdoc%2Fabc123%3Fstyle%3DsinglePage');
  assert.equal(C.lienConnexion('https://docs.exemple.org/doc/abc'), 'https://docs.exemple.org/login?next=%2Fdoc%2Fabc');
  assert.equal(C.lienConnexion(''), '', 'adresse vide : pas de lien');
});

test('libellé d’onglet : largeur en gras réservée, texte échappé une seule fois', () => {
  assert.equal(C.libelleOnglet('Aide'), '<span class="lib-onglet" data-lib="Aide"><span>Aide</span></span>');
  assert.ok(C.libelleOnglet('R&D').includes('data-lib="R&amp;D"><span>R&amp;D</span>'));
});

test('message d’erreur : refus, connexion interrompue, autre', () => {
  assert.match(C.messageErreur(new Error('Failed to fetch')), /connexion a été interrompue/);
  assert.equal(C.messageErreur(new Error('access denied')), "Cette modification n'est pas autorisée pour votre compte.");
  assert.ok(C.messageErreur(new Error('Invalid column')).startsWith('Enregistrement impossible : '));
});

test('export CSV : formules neutralisées, guillemets, listes, nombres à virgule', () => {
  assert.equal(
    C.csv(['A'], [['=HYPERLINK("http://x")'], ['+1'], ['-2+3'], ['@SOMME(A1)'], [-5], ['texte']]),
    '﻿A\r\n"\'=HYPERLINK(""http://x"")"\r\n\'+1\r\n\'-2+3\r\n\'@SOMME(A1)\r\n-5\r\ntexte\r\n',
  );
  const t = C.csv(['A', 'B'], [['x;y', 'il dit "oui"'], [['a', 'b'], 12.5]]);
  assert.ok(t.includes('"x;y";"il dit ""oui"""'), t);
  assert.ok(t.includes('a | b;12,5\r\n'), t);
  assert.equal(C.csv(['A'], [[null], [undefined]]), '﻿A\r\n\r\n\r\n', 'cellule vide');
});
