'use strict';
// Relecture automatique des règles d'accès, sans Grist (npm test). Ne remplace ni la compilation par le moteur
// (appliquerRegles le contrôle) ni les tests par compte (tests-e2e/acces.test.js) : il attrape les oublis
// de forme et les motifs de faille connus avant tout essai.
const test = require('node:test');
const assert = require('node:assert/strict');
const { jeux, CONNU, ANON } = require('./acces');
const { TABLES, PARAMETRES } = require('./modele');
const { roles, parametresPublics } = require('../projet.config');

const toutes = () => jeux().flatMap(j => j.regles.map(([f, p, memo]) => ({ table: j.table, colonnes: j.colonnes, f, p, memo })));
const accorde = (p, bit) => new RegExp(`\\+[CRUDS]*${bit}`).test(p);
const libre = f => !f || /^user\.Access in \[OWNER\]$/.test(f) || /^user\.Moi\.Role_effectif == "admin"$/.test(f);
const colonnesDe = t => ((TABLES.find(x => x.id === t) || {}).colonnes || []);

test('règles : permissions bien formées, formules à la syntaxe Python (pas de &&, ||, ===, !x)', () => {
  for (const r of toutes()) {
    assert.match(r.p, /^([+-][CRUDS]+){1,2}$/, `${r.table} : ${r.p}`);
    const lettres = r.p.replace(/[+-]/g, '');
    assert.equal(new Set(lettres).size, lettres.length, `${r.table} : lettre répétée dans ${r.p}`);
    assert.doesNotMatch(r.f, /&&|\|\||===|!==|![^=]|\btrue\b|\bfalse\b|\bnull\b/, `${r.table} : ${r.f}`);
    const sans = r.f.replace(/"[^"]*"|'[^']*'/g, '');
    assert.ok(!/["']/.test(sans), `${r.table} : guillemets déséquilibrés dans ${r.f}`);
    for (const [o, fe] of [['(', ')'], ['[', ']']]) assert.equal(sans.split(o).length, sans.split(fe).length, `${r.table} : ${o}${fe} déséquilibrés dans ${r.f}`);
  }
});

test('règles : newRec seulement dans des règles de création ou de modification', () => {
  for (const r of toutes().filter(x => /\bnewRec\b/.test(x.f))) assert.doesNotMatch(r.p, /[RS]/, `${r.table} : ${r.f} → ${r.p}`);
});

test('règles : toute création ouverte hors administration contraint la ligne créée (newRec ou rec)', () => {
  for (const r of toutes().filter(x => accorde(x.p, 'C') && !libre(x.f) && x.f !== 'user.ShareRef')) {
    assert.match(r.f, /\b(newRec|rec)\./, `${r.table} : « ${r.f} » ouvre +C sans condition sur la ligne`);
  }
});

test('règles : une modification (+U) basée sur rec. protège les colonnes de lien ou entité (newRec ou -U)', () => {
  // En modification (+U), rec désigne la ligne avant écriture : si Entite/Ref sont modifiables (absents des règles -U)
  // et que +U ne contraint pas newRec., UpdateRecord peut rattacher la ligne à une autre entité.
  const verrouilleesU = table => new Set(
    jeux()
      .filter(j => j.table === table && j.colonnes !== '*' && j.regles.some(([f, p]) => (!f || f === 'user.Access != OWNER') && /-[CRUDS]*U/.test(p)))
      .flatMap(j => j.colonnes.split(',').map(s => s.trim()))
  );
  for (const j of jeux().filter(x => x.colonnes === '*')) {
    const verrous = verrouilleesU(j.table);
    const liensOuverts = colonnesDe(j.table).filter(c =>
      (!c.formule || c.declencheur)
      && (c.id === 'Entite' || c.id === 'Departement' || /^Ref(List)?:/.test(c.type))
      && !verrous.has(c.id)
    );
    if (!liensOuverts.length) continue;
    for (const [f, p] of j.regles) {
      if (!accorde(p, 'U') || libre(f) || !/\brec\./.test(f)) continue;
      assert.match(f, /\bnewRec\./, `${j.table} : « ${f} » ouvre +U avec rec. sans newRec. alors que ${liensOuverts.map(c => c.id).join(', ')} est modifiable`);
    }
  }
});

test('règles : statut borné avant toute modification ouverte hors administration', () => {
  for (const j of jeux().filter(x => x.colonnes === '*' && colonnesDe(x.table).some(c => c.id === 'Statut' && c.type === 'Choice'))) {
    const i = j.regles.findIndex(([f, p]) => accorde(p, 'U') && !libre(f));
    if (i < 0) continue;
    assert.ok(j.regles.slice(0, i).some(([f, p]) => /newRec\.Statut not in/.test(f) && /-[CRUDS]*U/.test(p)), `${j.table} : pas de « newRec.Statut not in […] → -U » avant « ${j.regles[i][0]} »`);
  }
});

test('règles : la garde de doublon passe avant la règle d’administration', () => {
  for (const j of jeux().filter(x => colonnesDe(x.table).some(c => c.id === 'Doublon'))) {
    const iAdmin = j.regles.findIndex(([f, p]) => /== "admin"$/.test(f) && accorde(p, 'C'));
    if (iAdmin < 0) continue;
    assert.ok(j.regles.slice(0, iAdmin).some(([f, p]) => /newRec\.Doublon/.test(f) && /-[CRUDS]*C/.test(p)), `${j.table} : [ADMIN and newRec.Doublon, -C] manquant avant [ADMIN, +CRUD]`);
  }
});

test('modèle : colonnes réservées ramenées à leur défaut lors d’un dépôt par le formulaire public', () => {
  const res = TABLES.flatMap(t => t.colonnes.filter(c => c.reservee).map(c => ({ t: t.id, c })));
  assert.ok(res.length > 0, 'au moins une colonne réservée (statut des réponses)');
  for (const { t, c } of res) {
    assert.deepEqual(c.declencheur, [c.id], `${t}.${c.id} : déclencheur sur la colonne elle-même`);
    assert.match(c.formule, /^\S.* if user\.ShareRef else (value|\(value or .+\))$/, `${t}.${c.id} : ${c.formule}`);
  }
});

test('règles : « même entité » exige une entité non vide', () => {
  for (const r of toutes()) {
    for (const [, o] of r.f.matchAll(/(\w+)\.Entite == user\.Moi\.Entite/g)) {
      assert.ok(r.f.includes(`${o}.Entite and ${o}.Entite == user.Moi.Entite`), `${r.table} : « ${r.f} » : une ligne sans entité serait lue par un compte sans entité`);
    }
  }
});

test('règles : aucune condition vide sur la table *', () => {
  for (const j of jeux().filter(x => x.table === '*')) {
    for (const [f, p] of j.regles) assert.ok(f, `* : « ${p} » sans condition, l'éditeur des règles de Grist refuserait d'enregistrer`);
  }
});

test('règles : le rôle effectif n’est jamais testé seul', () => {
  for (const r of toutes()) {
    assert.doesNotMatch(r.f, /user\.Moi\.Role_effectif(?!\s*(==|!=|in\b|not in\b))/, `${r.table} : « ${r.f} » : un rôle effectif testé seul reconnaît tout rôle non vide, même retiré de projet.config.js : utiliser CONNU`);
  }
});

test('modèle : rôle effectif vide pour un rôle à entité sans entité connue', () => {
  const c = TABLES.find(t => t.id === 'Annuaire').colonnes.find(x => x.id === 'Role_effectif');
  assert.ok(c.formule.includes('Entites.lookupOne(Code=$Entite)'), c.formule);
  assert.ok(c.formule.includes(JSON.stringify(Object.keys(roles).filter(r => roles[r].entite))), c.formule);
});

// Règle « ouverte » : accorde un droit sans dépendre du rôle, du propriétaire ni du partage (formule vide, ou qui
// ne lit ni Role_effectif, ni OWNER, ni ShareRef, ni l'adresse du visiteur sans compte, ou qui commence par
// « not user.Moi.Role_effectif » : comptes non reconnus)
const ouverte = ([f, p]) => /\+/.test(p)
  && (!f || !/Role_effectif|OWNER|ShareRef|anon@getgrist\.com/.test(f) || f.startsWith('not user.Moi.Role_effectif'));

test('visiteur sans compte : refusé avant toute règle ouverte aux comptes non reconnus', () => {
  for (const j of jeux()) {
    j.regles.forEach((r, i) => {
      if (!ouverte(r)) return;
      assert.ok(j.regles.slice(0, i).some(([f, p]) => f === ANON && p === '-CRUD'),
        `${j.table} (${j.colonnes}) : « ${r[0]} » (${r[1]}) ouverte au visiteur sans compte : [ANON, '-CRUD'] manquant avant`);
    });
  }
  // Exception attendue : les paramètres publics, lus avant ce refus
  const p = jeux().find(j => j.table === 'Parametres' && j.colonnes === '*').regles;
  const iPublic = p.findIndex(([f, x]) => f === `${ANON} and rec.Cle in ${JSON.stringify(parametresPublics)}` && x === '+R-CUD');
  const iRefus = p.findIndex(([f, x]) => f === ANON && x === '-CRUD');
  assert.ok(iPublic >= 0, 'Parametres : lecture des paramètres publics par le visiteur sans compte');
  assert.ok(iRefus > iPublic, 'Parametres : paramètres publics ouverts avant le refus du visiteur sans compte');
});

test('paramètres publics', () => {
  assert.ok(parametresPublics.includes('titre'), 'le titre est public');
  for (const k of parametresPublics) assert.ok(PARAMETRES.some(([c]) => c === k), `paramètre public « ${k} » absent de PARAMETRES`);
  assert.ok(PARAMETRES.some(([k]) => !parametresPublics.includes(k)), 'sans clé non publique, un compte connecté qui ne peut pas écrire sa connexion serait pris pour un visiteur sans compte');
});

test('règles : Ma_ligne lisible sur sa seule ligne', () => {
  const js = jeux();
  const i = js.findIndex(j => j.table === 'Annuaire' && j.colonnes === 'Ma_ligne');
  const iTout = js.findIndex(j => j.table === 'Annuaire' && j.colonnes === '*');
  assert.ok(i >= 0, 'jeu Annuaire / Ma_ligne absent');
  assert.ok(i < iTout, 'le jeu Annuaire / Ma_ligne précède Annuaire / *');
  assert.deepEqual(js[i].regles.map(([f, p]) => [f, p]), [
    ['user.Access in [OWNER]', '+R'],
    [`${CONNU} and rec.Email == user.Email`, '+R'],
    ['', '-R'],
  ]);
});
