'use strict';
// Règles d'accès. Pour chaque permission, la première règle qui s'applique décide : l'ordre compte.
// user.Moi = la ligne de l'annuaire dont l'adresse est user.Email (attribut posé sur la table par défaut).
// Un rôle vide ou absent de la configuration (compte inconnu, désactivé, ou répondant sans entité connue) ne voit rien, sauf Parametres, ses connexions et les guides « inconnu ».
// Une création se contrôle par la règle de TABLE (newRec) : les règles de colonne ne décident que R et U.
// Toute règle qui ouvre +C contraint donc newRec (statut initial, auteur = user, nom = user.Name). Les colonnes
// à déclencheur gardent la valeur fournie à la création : la vérifier, ou la savoir falsifiable (dates).
// Écrire = être l'auteur ET encore autorisé : un rôle désactivé ou une entité changée retire le droit d'écrire.
// Exception : un dépôt par le formulaire public passe outre ces règles (voir modele.js, « reservee »).
// Une règle d'administration placée en premier court-circuite les gardes d'intégrité (doublons) qui suivent :
// [`${ADMIN} and newRec.Doublon`, '-C'] AVANT [ADMIN, '+CRUD'] quand une table en a.
const { STATUTS, ROLES } = require('./modele');
const { parametresPublics = [] } = require('../projet.config');
const PROPRIO = 'user.Access in [OWNER]';
const ROLE = 'user.Moi.Role_effectif';
// Un rôle de la configuration : un compte désactivé (rôle effectif vide) ou porteur d'un rôle retiré de projet.config.js est inconnu
const CONNU = `${ROLE} in ${JSON.stringify(ROLES)}`;
const ADMIN = `${ROLE} == "admin"`;
const PILOTE = `${ROLE} in ["pilote", "admin"]`;
const REP = `${ROLE} == "repondant"`;
// Une ligne sans entité n'appartient à personne : sans le premier terme, vide égale vide, et un compte sans entité
// lirait les lignes sans entité, dépôts du formulaire public compris
const MEME = 'rec.Entite and rec.Entite == user.Moi.Entite';
// Visiteur sans compte : il ne lit ni n'écrit rien, même dans les tables ouvertes aux comptes non reconnus, sauf les
// paramètres publics (sinon Grist masque la page du widget)
const ANON = 'user.Email == "anon@getgrist.com"';
const ATTRIBUT_MOI = { name: 'Moi', tableId: 'Annuaire', lookupColId: 'Email', charId: 'Email' };

function jeux() {
  return [
    {
      table: '*', colonnes: '*', attribut: ATTRIBUT_MOI,
      regles: [
        [PROPRIO, '+CRUDS', 'Propriétaires : tout'],
        // L'éditeur des règles de Grist ajoute ses règles intégrées après celles-ci : une condition vide n'y serait
        // plus la dernière et l'écran refuserait d'enregistrer (« Condition cannot be blank »)
        ['user.Access != OWNER', '-CRUDS', 'Tous les autres : rien par défaut (chaque table ouvre ce qu’il faut)'],
      ],
    },
    {
      table: 'Parametres', colonnes: '*',
      regles: [
        [PROPRIO, '+CRUD'],
        [ADMIN, '+CRUD', 'Admin : paramètres'],
        [`${ANON} and rec.Cle in ${JSON.stringify(parametresPublics)}`, '+R-CUD', 'Visiteur sans compte : titre, contact et lien du document (message « connectez-vous »)'],
        [ANON, '-CRUD', 'Visiteur sans compte : rien d’autre'],
        ['', '+R-CUD', 'Tous les comptes connectés, même inconnus : lecture (le widget est rattaché à cette table)'],
      ],
    },
    {
      table: 'Entites', colonnes: '*',
      regles: [[PROPRIO, '+CRUD'], [CONNU, '+R-CUD', 'Comptes reconnus : lecture'], ['', '-CRUD']],
    },
    // Chacun lit Ma_ligne sur sa propre ligne seulement, pilotage et administration compris (ils lisent tout
    // l'annuaire : sans cette règle, le module prendrait la première ligne lue pour la leur). Le propriétaire lit
    // toutes les lignes, mais il écrit toujours sa connexion.
    {
      table: 'Annuaire', colonnes: 'Ma_ligne',
      regles: [
        [PROPRIO, '+R'],
        [`${CONNU} and rec.Email == user.Email`, '+R', 'Chaque compte reconnu : sa propre ligne'],
        ['', '-R', 'Les autres lignes : jamais'],
      ],
    },
    {
      table: 'Annuaire', colonnes: '*',
      regles: [
        [PROPRIO, '+CRUD'],
        [ADMIN, '+CRUD', 'Admin : gère les comptes'],
        [`${ROLE} == "pilote"`, '+R-CUD', 'Pilotage : lecture'],
        [`${REP} and ${MEME}`, '+R-CUD', 'Répondant : les comptes de son entité'],
        ['', '-CRUD'],
      ],
    },
    {
      table: 'Connexions', colonnes: '*',
      regles: [
        [PROPRIO, '+CRUD'],
        ['newRec.Nom != user.Name', '-C', 'Le nom vient de la session, pas de la saisie'],
        [PILOTE, '+R-UD', 'Pilotage : lit toutes les connexions'],
        [ANON, '-CRUD', 'Visiteur sans compte : ni lecture ni écriture du journal'],
        ['rec.Email == user.Email', '+CR-UD', 'Chacun crée et lit ses propres connexions (identité du module)'],
        ['', '-CRUD'],
      ],
    },
    {
      table: 'Reponses', colonnes: 'Entite,Modifie_par',
      regles: [[PROPRIO, '+RU'], ['', '-U', 'Colonnes système : jamais modifiées à la main']],
    },
    // Formulaire public (schema/formulaire.js) sur une table fermée : ajouter à cette table, avant la règle finale,
    // [ 'user.ShareRef', '+C-RUD', 'Formulaire public : création seulement, sans rien lire' ]
    // Cette règle ferme la lecture ; elle ne filtre PAS ce qui est déposé (ni newRec, ni les règles de colonne) :
    // les colonnes réservées se protègent dans le modèle (modele.js, « reservee »).
    {
      table: 'Reponses', colonnes: '*',
      regles: [
        [PROPRIO, '+CRUD'],
        [PILOTE, '+R-CUD', 'Pilotage : lit toutes les réponses'],
        [`${REP} and newRec.Statut not in [${STATUTS.map(s => `"${s}"`).join(", ")}]`, '-U', 'Statut : valeurs de la liste seulement'],
        [`${REP} and ${MEME} and rec.Statut == "Brouillon"`, '+RU-CD', 'Répondant : modifie la réponse de son entité tant qu’elle est en brouillon'],
        [`${REP} and ${MEME}`, '+R-CUD', 'Répondant : lit sa réponse transmise'],
        ['', '-CRUD'],
      ],
    },
    {
      table: 'Guides', colonnes: '*',
      regles: [
        [PROPRIO, '+CRUD'],
        [ADMIN, '+CRUD', 'Admin : lit et modifie tous les guides'],
        [ANON, '-CRUD', 'Visiteur sans compte : rien'],
        [`${CONNU} and ${ROLE} in rec.Public`, '+R-CUD', 'Chaque rôle lit les guides de son public'],
        [`not ${CONNU} and "inconnu" in rec.Public`, '+R-CUD', 'Comptes non reconnus : guide « obtenir un accès »'],
        ['', '-CRUD'],
      ],
    },
  ];
}

/**
 * Remplace toutes les règles du document par celles de jeux().
 * Deux lots : les ressources (tables × colonnes), puis les règles qui s'y rattachent.
 */
async function appliquerRegles(g, docId) {
  const js = jeux();
  const anciennes = await g.sql(docId, 'select id from _grist_ACLRules');
  const anciennesRes = await g.sql(docId, 'select id from _grist_ACLResources');
  const nettoyage = [];
  if (anciennes.length) nettoyage.push(['BulkRemoveRecord', '_grist_ACLRules', anciennes.map(r => r.id)]);
  if (anciennesRes.length) nettoyage.push(['BulkRemoveRecord', '_grist_ACLResources', anciennesRes.map(r => r.id)]);
  if (nettoyage.length) await g.appliquer(docId, nettoyage);

  const r = await g.appliquer(docId, [['BulkAddRecord', '_grist_ACLResources', js.map(() => null), {
    tableId: js.map(j => j.table), colIds: js.map(j => j.colonnes),
  }]]);
  const idsRes = r.retValues[0];
  const regles = { resource: [], aclFormula: [], permissionsText: [], rulePos: [], memo: [], userAttributes: [] };
  let pos = 0;
  js.forEach((j, i) => {
    if (j.attribut) {
      regles.resource.push(idsRes[i]); regles.aclFormula.push(''); regles.permissionsText.push('');
      regles.rulePos.push(++pos); regles.memo.push(''); regles.userAttributes.push(JSON.stringify(j.attribut));
    }
    for (const [formule, perms, memo] of j.regles) {
      regles.resource.push(idsRes[i]); regles.aclFormula.push(formule); regles.permissionsText.push(perms);
      regles.rulePos.push(++pos); regles.memo.push(memo || ''); regles.userAttributes.push('');
    }
  });
  await g.appliquer(docId, [['BulkAddRecord', '_grist_ACLRules', regles.resource.map(() => null), regles]]);
  // Contrôle : le moteur doit avoir compilé chaque formule
  const ko = await g.sql(docId, "select id, aclFormula from _grist_ACLRules where aclFormula != '' and (aclFormulaParsed is null or aclFormulaParsed = '')");
  if (ko.length) throw new Error('Règles non compilées : ' + JSON.stringify(ko));
  return { ressources: idsRes.length, regles: regles.resource.length };
}

module.exports = { jeux, appliquerRegles, ATTRIBUT_MOI, CONNU, MEME, ANON };
