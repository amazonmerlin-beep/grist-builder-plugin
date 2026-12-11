'use strict';
// Modèle du document. Socle, à garder : Parametres, Entites, Annuaire, Connexions, Guides.
// Reponses : exemple d'une réponse par entité, à remplacer par le modèle du projet.
// Colonne : { id, type, label, formule?, declencheur? ('ajout' | 'modif' | [colonnes]), options?, description? }
const { roles, titre, contactEmail } = require('../projet.config');

const ROLES = Object.keys(roles);
const ROLES_ENTITE = ROLES.filter(r => roles[r].entite);
const TZ = 'DateTime:Europe/Paris';
const STATUTS = ['Brouillon', 'Transmis'];
const DATETIME = { dateFormat: 'DD/MM/YYYY', isCustomDateFormat: true, timeFormat: 'HH:mm', isCustomTimeFormat: true };

// Colonne réservée (statut de contrôle, notes internes, publication, rattachement à une référence, origine,
// identifiant de reprise…) d'une table qui reçoit un formulaire public. Un dépôt par la clé de partage du
// formulaire passe outre les règles d'accès du document (même une règle « user.ShareRef → -C » placée avant,
// même des règles de colonne) : il peut écrire n'importe quelle colonne. Un déclencheur sur la colonne
// elle-même rend la valeur par défaut quand user.ShareRef est posé (ce dépôt seulement) ; les autres
// écritures (administration, reprise, module) sont gardées. Une date fournie au dépôt reste falsifiable.
// Le kit l'applique au statut des réponses ; outils/appliquer-regles.js aligne ces déclencheurs sur un
// document existant.
const reservee = (c, defaut = 'None') => ({
  ...c, reservee: true, declencheur: [c.id],
  formule: `${defaut} if user.ShareRef else ${['None', 'False'].includes(defaut) ? 'value' : `(value or ${defaut})`}`,
});

const TABLES = [
  {
    id: 'Parametres',
    colonnes: [
      { id: 'Cle', type: 'Text', label: 'Clé' },
      { id: 'Valeur', type: 'Text', label: 'Valeur', options: { wrap: true } },
      { id: 'Libelle', type: 'Text', label: 'À quoi ça sert', options: { wrap: true } },
    ],
  },
  {
    id: 'Entites',
    colonnes: [
      { id: 'Code', type: 'Text', label: 'Code' },
      { id: 'Libelle', type: 'Text', label: 'Libellé' },
    ],
  },
  {
    id: 'Annuaire',
    colonnes: [
      // Grist compare user.Email en minuscules : l'adresse est ramenée en minuscules à la saisie
      { id: 'Email', type: 'Text', label: 'Adresse', formule: 'value.strip().lower() if value else value', declencheur: ['Email'] },
      { id: 'Nom', type: 'Text', label: 'Nom' },
      { id: 'Entite', type: 'Text', label: 'Entité', description: 'Code de l’entité, pour les rôles qui en ont une.' },
      { id: 'Role', type: 'Choice', label: 'Rôle', options: { choices: ROLES } },
      { id: 'Actif', type: 'Bool', label: 'Actif', options: { widget: 'Switch' } },
      // Lu par les règles d'accès. Aucune formule de l'annuaire ne doit dépendre de Connexions :
      // chaque ouverture recalculerait les droits et rechargerait la page de tout le monde.
      // Elle lit Entites, qui change rarement : modifier Entites recalcule l'attribut des règles.
      {
        id: 'Role_effectif', type: 'Text', label: 'Rôle effectif',
        formule: `$Role if $Actif and $Email and ($Role not in ${JSON.stringify(ROLES_ENTITE)} or Entites.lookupOne(Code=$Entite)) else ""`,
        description: 'Lu par les règles d’accès : vide si le compte est désactivé, ou si son rôle demande une entité absente du référentiel (vide ou mal saisie).',
      },
      { id: 'Ma_ligne', type: 'Bool', label: 'Ma ligne', formule: 'True', description: 'Lisible sur sa seule ligne : identité du module quand il ne peut pas écrire sa connexion (« Voir en tant que »).' },
    ],
  },
  {
    // Identité dans le widget : le module ajoute une ligne à l'ouverture, Grist y inscrit user.Email
    id: 'Connexions',
    colonnes: [
      { id: 'Email', type: 'Text', label: 'Adresse', formule: 'user.Email', declencheur: 'ajout' },
      { id: 'Nom', type: 'Text', label: 'Nom', formule: 'user.Name', declencheur: 'ajout' },
      { id: 'Le', type: TZ, label: 'Le', formule: 'NOW()', declencheur: 'ajout', options: DATETIME },
      { id: 'Version', type: 'Text', label: 'Version du module' },
      { id: 'Compte', type: 'Ref:Annuaire', label: 'Compte', formule: 'Annuaire.lookupOne(Email=$Email) if $Email else None' },
      { id: 'Role', type: 'Text', label: 'Rôle', formule: '$Compte.Role_effectif if $Compte else ""' },
      { id: 'Entite', type: 'Text', label: 'Entité', formule: '$Compte.Entite if $Compte and $Compte.Role_effectif else ""' },
      { id: 'Connu', type: 'Bool', label: 'Compte reconnu', formule: 'bool($Compte and $Compte.Role_effectif)' },
    ],
  },
  {
    id: 'Reponses',
    colonnes: [
      { id: 'Entite', type: 'Text', label: 'Entité' },
      // Statut initial imposé à un dépôt par le formulaire public (schema/formulaire.js), sinon il arriverait
      // déjà « Transmis » ; les valeurs hors liste sont refusées par les règles (acces.js)
      reservee({ id: 'Statut', type: 'Choice', label: 'Statut', options: { choices: STATUTS } }, '"Brouillon"'),
      { id: 'Q1_Nom', type: 'Text', label: '1. Nom du répondant' },
      { id: 'Q2_Effectif', type: 'Int', label: '2. Effectif' },
      { id: 'Modifie_par', type: 'Text', label: 'Modifié par', formule: 'user.Email', declencheur: 'modif' },
    ],
  },
  {
    // Guides de l'onglet Aide : chaque rôle ne lit que ceux de son public (règles d'accès)
    id: 'Guides',
    colonnes: [
      { id: 'Cle', type: 'Text', label: 'Clé' },
      { id: 'Titre', type: 'Text', label: 'Titre' },
      { id: 'Public', type: 'ChoiceList', label: 'Public', options: { choices: [...ROLES, 'inconnu'] } },
      { id: 'Ordre', type: 'Numeric', label: 'Ordre' },
      { id: 'Resume', type: 'Text', label: 'En une phrase', options: { wrap: true } },
      { id: 'Contenu', type: 'Text', label: 'Contenu (Markdown)', options: { wrap: true } },
      { id: 'Images', type: 'Attachments', label: 'Captures' },
      { id: 'Modifie_le', type: TZ, label: 'Modifié le', formule: 'NOW()', declencheur: 'modif', options: DATETIME },
    ],
  },
];

const PARAMETRES = [
  ['titre', titre, 'Titre affiché en haut du module'],
  ['contact_nom', 'Équipe du projet', 'Nom du contact affiché aux répondants'],
  ['contact_email', contactEmail, 'Adresse de contact affichée aux comptes non reconnus'],
  ['lien_document', '', 'Adresse du document donnée aux répondants, terminée par ?style=singlePage (P majuscule) : sert au lien « Se connecter » du visiteur sans compte'],
  // Textes fournis et validés par le client (son délégué à la protection des données) ; vides, ils ne s'affichent pas
  ['mention_coordonnees', '', 'Mention courte affichée à côté des coordonnées demandées : qui les voit, combien de temps elles sont gardées. Vide : rien ne s’affiche'],
  ['consigne_champs_libres', '', 'Rappel affiché sous chaque zone de texte libre (par exemple : n’y écrivez ni nom ni donnée sensible). Vide : rien ne s’affiche'],
  ['consigne_pieces_jointes', '', 'Rappel affiché en tête des pièces jointes. Vide : rien ne s’affiche'],
];

module.exports = { TABLES, PARAMETRES, ROLES, STATUTS, reservee };
