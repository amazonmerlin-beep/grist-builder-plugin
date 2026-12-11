'use strict';
// Construit de zéro le document du projet : tables, formules, déclencheurs, données de base, guides,
// page du module (widget personnalisé), formulaire public (si schema/formulaire.js), règles d'accès, partage. Tout vient de projet.config.js et schema/.
// Usage : node outils/construire.js [--nom "…"] [--adresse urlId] [--partage lien|invitations] [--proprietaire adresse]…
// Par défaut : Grist local. Sur un autre serveur : GRIST_URL=… GRIST_API_KEY=… GRIST_ORG=… node outils/construire.js
// ATTENTION : tout document de même nom dans l'espace est d'abord supprimé. Sur une instance réelle, toujours
// un nom et une adresse (--adresse) distincts de la production, et DOC_COURANT vers un fichier à part.
const fs = require('fs');
const path = require('path');
const { client, ecrireDocCourant, ADMIN, BASE } = require('./lib/cles');
const config = require('../projet.config');
const { TABLES, PARAMETRES } = require('../schema/modele');
const { appliquerRegles } = require('../schema/acces');
const { chargerGuides, DOSSIER: DOSSIER_GUIDES } = require('./lib/guides');
const ENTITES = require('../schema/entites.json');

const crypto = require('crypto');
const { execFileSync } = require('child_process');
// Chargeur du widget : public (github.io) pour l'instance du client ; servi par Grist lui-même en local, sinon
// Chrome bloque les appels du widget vers localhost (protection « réseau local »). --chargeur public|local|<url>.
const CHARGEUR_PUBLIC = 'https://gristlabs.github.io/grist-widget/custom-widget-builder/index.html';
const CHARGEUR_LOCAL = `${BASE}/v/local/chargeur/custom-widget-builder/index.html`;
// Formulaire public facultatif : schema/formulaire.js exporte { TABLE, TITRE, SECTIONS } (references/donnees.md)
const { formulaire: lireFormulaire, champsFormulaire, actionColonnes, mise_en_page } = require('./lib/formulaire');
const FORMULAIRE = lireFormulaire();

function args() {
  const a = process.argv.slice(2);
  const o = { nom: config.nom, espace: config.espace, partage: 'lien', proprietaires: [], urlId: config.urlId, chargeur: /localhost|127\.0\.0\.1/.test(BASE) ? 'local' : 'public' };
  for (let i = 0; i < a.length; i++) {
    if (a[i] === '--nom') o.nom = a[++i];
    else if (a[i] === '--espace') o.espace = a[++i];
    else if (a[i] === '--adresse') o.urlId = a[++i];   // adresse fixe distincte (document d'essai sur une instance réelle)
    else if (a[i] === '--partage') o.partage = a[++i];
    else if (a[i] === '--proprietaire') o.proprietaires.push(a[++i].toLowerCase());
    else if (a[i] === '--chargeur') o.chargeur = a[++i];
  }
  return o;
}

/** Adresse publique du formulaire : la clé de partage n'est connue que de la base de l'instance (ici, Grist local). */
function lienFormulaire(docId, sectionId) {
  try {
    const compose = fs.readFileSync(path.join(__dirname, '..', 'grist-local', 'docker-compose.yml'), 'utf8');
    const conteneur = `${(/^name:\s*(\S+)/m.exec(compose) || [])[1] || 'grist-projet'}-grist-1`;
    const code = `const s=require('/grist/node_modules/@gristlabs/sqlite3');new s.Database('/persist/home.sqlite3').get("select key from shares where doc_id=?",["${docId}"],(e,r)=>console.log(r?r.key:''))`;
    const cle = execFileSync('docker', ['exec', conteneur, 'node', '-e', code], { encoding: 'utf8' }).trim();
    return cle ? `${BASE}/forms/${cle}/${sectionId}` : '';
  } catch (e) { return ''; }
}

/** Crée et publie le formulaire décrit par schema/formulaire.js ; renvoie { sectionRef, lien }. */
async function construireFormulaire(g, doc, ref) {
  const { TABLE, TITRE } = FORMULAIRE;
  const [t] = await g.sql(doc, 'select id from _grist_Tables where tableId = ?', [TABLE]);
  const rf = await g.appliquer(doc, [['CreateViewSection', t.id, 0, 'form', null, null]]);
  const form = rf.retValues[0];
  const anciens = await g.sql(doc, 'select id from _grist_Views_section_field where parentId = ?', [form.sectionRef]);
  if (anciens.length) await g.appliquer(doc, [['BulkRemoveRecord', '_grist_Views_section_field', anciens.map(x => x.id)]]);
  const champs = champsFormulaire();
  // Réglages des questions sur les colonnes, champs sans réglages propres (voir lib/formulaire.js)
  await g.appliquer(doc, [actionColonnes(ref)]);
  const rc = await g.appliquer(doc, [['BulkAddRecord', '_grist_Views_section_field', champs.map(() => null), {
    parentId: champs.map(() => form.sectionRef), colRef: champs.map(e => ref(TABLE, e.col)),
    parentPos: champs.map((_, i) => i + 1), widgetOptions: champs.map(() => ''),
  }]]);
  const ids = Object.fromEntries(champs.map((e, i) => [e.col, rc.retValues[0][i]]));
  const uid = () => crypto.randomUUID();
  const mise = mise_en_page(ids);
  // Publication : ligne de partage, page rattachée, section marquée formulaire publié
  const rs = await g.appliquer(doc, [['AddRecord', '_grist_Shares', null, { linkId: uid(), options: '{"publish":true}' }]]);
  const [page] = await g.sql(doc, 'select id from _grist_Pages where viewRef = ?', [form.viewRef]);
  await g.appliquer(doc, [
    ['UpdateRecord', '_grist_Views', form.viewRef, { name: TITRE }],
    ['UpdateRecord', '_grist_Views_section', form.sectionRef, { title: TITRE, layoutSpec: JSON.stringify(mise), shareOptions: '{"publish":true,"form":true}' }],
    ['UpdateRecord', '_grist_Pages', page.id, { shareRef: rs.retValues[0] }],
  ]);
  return { sectionRef: form.sectionRef, lien: lienFormulaire(doc, form.sectionRef), questions: champs.length };
}

const t0 = Date.now();
const etape = m => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)} s] ${m}`);

function infoColonne(c) {
  const info = { type: c.type, label: c.label || c.id };
  if (c.options) info.widgetOptions = JSON.stringify(c.options);
  return info;
}
const estFormule = c => !!c.formule;
const cibleRef = c => (/^Ref(List)?:(.+)$/.exec(c.type) || [])[2];

(async () => {
  const o = args();
  const g = await client(ADMIN, 'Propriétaire');
  const ws = (await g.espaceParNom(o.espace)) || { id: await g.creerEspace(o.espace), docs: [] };
  // Un seul document de ce nom : l'ancien est supprimé (données fictives, reconstruites à chaque fois)
  for (const d of (ws.docs || []).filter(d => d.name === o.nom)) {
    await g.supprimerDoc(d.id);
    etape(`Ancien document supprimé : ${d.id}`);
  }
  const doc = await g.creerDoc(ws.id, o.nom);
  etape(`Document créé : ${doc} dans l'espace « ${o.espace} »`);
  // Adresse fixe, conservée d'une reconstruction à l'autre : /o/docs/doc/<urlId>
  try { await g.req('PATCH', `/api/docs/${doc}`, { urlId: o.urlId }); } catch (e) { etape('Adresse fixe indisponible : ' + e.message); }

  // Réglages du document
  await g.appliquer(doc, [['UpdateRecord', '_grist_DocInfo', 1, { timezone: 'Europe/Paris', documentSettings: JSON.stringify({ locale: 'fr-FR', currency: 'EUR' }) }]]);

  // Passe 1 : tables avec leurs colonnes de données (hors formules)
  const creees = new Set();
  for (const t of TABLES) {
    // Colonnes de données, y compris celles à déclencheur (leur formule est posée en passe 3)
    const cols = t.colonnes.filter(c => (!estFormule(c) || c.declencheur) && (!cibleRef(c) || creees.has(cibleRef(c)) || cibleRef(c) === t.id));
    await g.appliquer(doc, [['AddTable', t.id, cols.map(c => ({ id: c.id, isFormula: false, ...infoColonne(c) }))]]);
    creees.add(t.id);
  }
  await g.appliquer(doc, [['RemoveTable', 'Table1']]);
  etape(`Passe 1 : ${TABLES.length} tables`);

  // Données de base (avant les déclencheurs, pour qu'ils restent vides)
  await g.ajouter(doc, 'Parametres', PARAMETRES.map(([Cle, Valeur, Libelle]) => ({ Cle, Valeur, Libelle })));
  await g.ajouter(doc, 'Entites', ENTITES);
  // Une réponse par entité ; les colonnes entières sont posées à null (sinon Grist met 0)
  const entiers = (TABLES.find(t => t.id === 'Reponses') || { colonnes: [] }).colonnes.filter(c => c.type === 'Int' || c.type === 'Numeric').map(c => c.id);
  if (TABLES.some(t => t.id === 'Reponses')) {
    await g.ajouter(doc, 'Reponses', ENTITES.map(e => ({ Entite: e.Code, Statut: 'Brouillon', ...Object.fromEntries(entiers.map(c => [c, null])) })));
  }
  await g.ajouter(doc, 'Annuaire', [ADMIN, ...o.proprietaires].map(e => ({ Email: e, Nom: e === ADMIN ? 'Propriétaire' : e, Role: 'admin', Actif: true })));
  etape(`Données de base : ${ENTITES.length} entités, paramètres, propriétaires dans l'annuaire`);
  const gd = fs.existsSync(DOSSIER_GUIDES) ? await chargerGuides(g, doc) : { guides: 0, images: 0, manquantes: [] };
  etape(`Guides de l'onglet Aide : ${gd.guides}, ${gd.images} capture(s)${gd.manquantes.length ? ' ; introuvables : ' + gd.manquantes.join(', ') : ''}`);

  // Passe 2 : colonnes Ref restantes, formules et déclencheurs
  const passe2 = [], tardives = [];
  for (const t of TABLES) {
    for (const c of t.colonnes) {
      if (estFormule(c) && !c.declencheur) (c.tard ? tardives : passe2).push(['AddColumn', t.id, c.id, { ...infoColonne(c), isFormula: true, formula: c.formule }]);
      else if (!estFormule(c) && cibleRef(c) && !TABLES.slice(0, TABLES.indexOf(t) + 1).some(x => x.id === cibleRef(c))) passe2.push(['AddColumn', t.id, c.id, { ...infoColonne(c), isFormula: false }]);
    }
  }
  await g.appliquer(doc, passe2);
  // Colonnes qui lisent les formules d'autres tables (systèmes) : ajoutées une fois celles-ci en place
  await g.appliquer(doc, tardives);
  etape(`Passe 2 : ${passe2.length + tardives.length} colonnes calculées ou déclenchées`);

  // Passe 3 : déclencheurs, descriptions, identifiants découplés des libellés
  const meta = await g.sql(doc, 'select c.id, c.colId, t.tableId from _grist_Tables_column c join _grist_Tables t on t.id = c.parentId');
  const ref = (table, col) => (meta.find(m => m.tableId === table && m.colId === col) || {}).id;
  const passe3 = [];
  for (const t of TABLES) {
    for (const c of t.colonnes) {
      const modif = { untieColIdFromLabel: true };
      if (c.description) modif.description = c.description;
      if (c.declencheur) modif.formula = c.formule;
      if (c.declencheur === 'modif') Object.assign(modif, { recalcWhen: 2, recalcDeps: null });
      else if (c.declencheur === 'ajout') Object.assign(modif, { recalcWhen: 0, recalcDeps: null });
      else if (Array.isArray(c.declencheur)) Object.assign(modif, { recalcWhen: 0, recalcDeps: c.declencheur.map(d => ref(t.id, d)) });
      passe3.push(['ModifyColumn', t.id, c.id, modif]);
    }
  }
  await g.appliquer(doc, passe3);
  etape(`Passe 3 : ${passe3.length} colonnes réglées`);

  // Pages : on retire toutes les pages créées avec les tables, on crée la page du module
  const vues = await g.sql(doc, 'select id from _grist_Views');
  if (vues.length) await g.appliquer(doc, vues.map(v => ['RemoveView', v.id]));
  // Le widget est rattaché à Parametres, lisible par tous (le visiteur sans compte n'en lit que les paramètres
  // publics) : Grist n'affiche pas un widget dont la table est entièrement fermée à l'utilisateur.
  const tSupport = (await g.sql(doc, "select id from _grist_Tables where tableId = 'Parametres'"))[0].id;
  const r = await g.appliquer(doc, [['CreateViewSection', tSupport, 0, 'custom', null, null]]);
  const { viewRef, sectionRef } = r.retValues[0];
  const BUILDER = o.chargeur === 'local' ? CHARGEUR_LOCAL : o.chargeur === 'public' ? CHARGEUR_PUBLIC : o.chargeur;
  const customView = { mode: 'url', url: BUILDER, widgetId: null, pluginId: '', widgetDef: null, access: 'full', columnsMapping: null, widgetOptions: { _html: '<p style="font-family:system-ui;padding:2em">Module en cours de déploiement…</p>', _js: '' } };
  await g.appliquer(doc, [
    ['UpdateRecord', '_grist_Views', viewRef, { name: config.titre }],
    ['UpdateRecord', '_grist_Views_section', sectionRef, { title: config.titre, options: JSON.stringify({ customView: JSON.stringify(customView) }) }],
  ]);
  etape(`Page unique « ${config.titre} » (widget ${sectionRef}, chargeur ${o.chargeur})`);

  // Formulaire public (facultatif) : créé avant les règles, qui lui ouvrent la création (user.ShareRef)
  let formulaire = null;
  if (FORMULAIRE) {
    formulaire = await construireFormulaire(g, doc, ref);
    etape(`Formulaire public : ${formulaire.questions} questions, section ${formulaire.sectionRef}${formulaire.lien ? ', ' + formulaire.lien : ''}`);
  }

  // Règles d'accès
  const acl = await appliquerRegles(g, doc);
  etape(`Règles d'accès : ${acl.ressources} ressources, ${acl.regles} règles, toutes compilées`);

  // Partage
  const partage = {};
  if (o.partage === 'lien') partage['everyone@getgrist.com'] = 'editors';
  for (const p of o.proprietaires) partage[p] = 'owners';
  if (Object.keys(partage).length) await g.partager(doc, partage);
  etape(`Partage : ${o.partage === 'lien' ? 'lien (tout compte connecté, et tout visiteur sans compte si l’instance l’admet : filtrés par l’annuaire et les règles d’accès)' : 'invitations nominatives'}`);

  // Contrôle
  const [nb] = await g.sql(doc, "select (select count(*) from _grist_Tables where tableId not like '_grist%') as tables, (select count(*) from _grist_Views) as pages, (select count(*) from _grist_ACLRules) as regles");
  etape(`Contrôle : ${JSON.stringify(nb)}`);

  ecrireDocCourant({ docId: doc, urlId: o.urlId, sectionId: sectionRef, viewId: viewRef, formSectionId: formulaire && formulaire.sectionRef, lienFormulaire: formulaire && formulaire.lien, nom: o.nom, base: BASE, construitLe: new Date().toISOString(), dureeSecondes: (Date.now() - t0) / 1000 });
  console.log(`\nTerminé en ${((Date.now() - t0) / 1000).toFixed(1)} s. Document : ${BASE}/o/${process.env.GRIST_ORG || 'docs'}/doc/${o.urlId || doc}`);
})().catch(e => { console.error('ÉCHEC :', e.message); if (e.corps) console.error(JSON.stringify(e.corps).slice(0, 2000)); process.exit(1); });
