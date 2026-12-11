# Le MCP Grist

Le connecteur Grist de claude.ai (outils `grist_*`) agit **au nom du compte connecté** sur son instance
(getgrist.com par défaut). Commencer par `grist_help`.

## Ce qu'il fait bien

- Explorer : organisations, espaces, documents, tables, colonnes, pages, widgets ; requêtes SQL en lecture (`grist_query_document`).
- Construire : documents, tables, colonnes (types, formules, choix), enregistrements, pages et widgets,
  options et réglages d'un widget personnalisé (`grist_set_custom_widget_options` : on peut y poser le
  code du module, `_html` et `_js`, comme le fait `deployer-module.js`).
- Règles d'accès : `grist_get_grist_access_rules_reference` donne la syntaxe ; les règles sont des lignes
  des tables `_grist_ACLResources` et `_grist_ACLRules` (même format que `schema/acces.js`).
- Un document POC complet a été construit par MCP en une vingtaine de minutes.

## Ses limites

- Il agit sous **un seul compte** : impossible de tester les droits rôle par rôle. « Voir en tant que » de
  Grist montre les droits d'un autre compte, mais le module n'y peut pas écrire sa connexion : il n'y reconnaît
  la personne que par `Annuaire.Ma_ligne` (kit 0.11, `widget.md`, « Identité »), et affiche sinon « compte non
  reconnu ». Mieux : construire et tester sur le **Grist local** du kit (connexion de test).
- Il ne voit que **son instance** : un document d'une autre instance répond « document not found ». Passer
  alors par l'API REST avec une clé de cette instance (`reprise.md`).
- Pas de renommage de document observé, pas de création de graphiques natifs (les faire dans le module).
- Pas d'export `.grist` : le télécharger depuis l'interface (menu du document).
- Gros volumes (des centaines de colonnes, de règles) : les scripts du kit sont plus sûrs et rejouables.

## Quand l'utiliser

| Situation | Choix |
|---|---|
| Maquette rapide, démonstration au client, exploration d'un document existant | MCP |
| Petite correction sur le document du client (paramètre, guide, ligne d'annuaire) | MCP |
| Construction du formulaire livré, règles d'accès, tests | Scripts du kit sur Grist local, puis `.grist` importé chez le client |
| Instance sans accès API (pas de clé) | Construire en local, livrer le `.grist` ; le MCP ou l'interface pour les retouches |
| Pas de MCP, une clé d'API du client | API REST avec la clé (clé hors du dépôt, `reprise.md`). Sur getgrist.com gratuit, **3 000 appels par mois** : cloner en deux appels, étudier la copie hors ligne (`reprise.md`) |
