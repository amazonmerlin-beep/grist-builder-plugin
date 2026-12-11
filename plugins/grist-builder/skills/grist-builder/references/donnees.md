# Données : modèle, formules, déclencheurs, API

## Le modèle dans le kit

`schema/modele.js` décrit chaque table : `{ id, colonnes: [{ id, type, label, formule?, declencheur?, options?, description? }] }`.
- Colonne **calculée** : `formule` sans `declencheur` (recalculée en permanence).
- Colonne **à déclencheur** : `formule` + `declencheur` : `'ajout'` (à la création), `'modif'` (à chaque
  modification de la ligne) ou une liste de colonnes. Sert à tracer (`user.Email`, `NOW()`) et à normaliser.
- Types : `Text`, `Int`, `Numeric`, `Bool`, `Date`, `DateTime:Europe/Paris`, `Choice`, `ChoiceList`,
  `Ref:Table`, `RefList:Table`, `Attachments`.
- Garder le socle (Parametres, Entites, Annuaire, Connexions, Guides) ; remplacer Reponses par le modèle du projet.

Construction (`outils/construire.js`, quelques secondes) : passe 1 tables et colonnes de données, données
de base, guides ; passe 2 formules ; passe 3 déclencheurs, descriptions, libellés découplés ; page du
widget ; règles ; partage. Le document est **jetable** : on le reconstruit plutôt que de le réparer.

## Ordre de saisie : rien ne s'appuie sur plus loin

Une question ne s'appuie jamais sur une information demandée plus loin dans le formulaire : condition
d'affichage, liste de choix tirée d'une autre table, rattachement à une entité (système, site, lot) déclarée
dans une partie suivante, contrôle de cohérence avec une réponse à venir. Sinon, la personne qui suit l'ordre
répond sans pouvoir répondre juste, puis doit revenir corriger. Constat d'une mission : les lecteurs se
rattachaient en partie 2 à des systèmes déclarés en partie 4.
- **Au cadrage et à chaque ajout** : pour chaque question, noter ce qu'elle utilise et vérifier que c'est
  demandé avant elle (`cadrage.md`).
- **Correction** : déclarer l'entité là où elle sert pour la première fois, par une **vraie question** :
  numérotée, obligatoire, comptée au récapitulatif, saisie sur place (pas de fenêtre pour nommer). La suite se
  range selon cette réponse (grille groupée par entité, bouton d'ajout dans chaque groupe) ; les parties
  suivantes décrivent ce qui a été déclaré, sans proposer de le redéclarer. Un encart ajouté à côté de la
  question ne corrige rien.
- Une réponse et les entités qu'elle commande restent cohérentes (« plusieurs » si et seulement si au moins
  deux) : chaque action qui change l'une met l'autre à jour ; un retour en arrière se confirme, en disant ce
  qu'il retire. Les données d'essai respectent la même règle.
- Si la correction change l'ordre ou la numérotation de questions validées par le client : **remonter au
  cadrage**. Un ajout rattaché à un numéro existant (« Ajout à valider ») ne renumérote rien.

## Pièges de l'API (vérifiés)

- `AddTable` ignore `description` et `untieColIdFromLabel` : les poser ensuite par `ModifyColumn`.
- `recalcDeps` se passe en **liste simple** d'identifiants de colonnes à `ModifyColumn` (`['L', …]` provoque une erreur).
- L'API REST renvoie les listes encodées `['L', …]` : décoder avant de comparer.
- `PATCH …/records` exige **les mêmes champs** sur toutes les lignes : grouper par jeu de colonnes.
- Une valeur posée explicitement **l'emporte sur un déclencheur** (utile pour des données de démonstration vraisemblables).
- Une ligne ajoutée sans valeur dans une colonne entière reçoit **0** : poser `null` explicitement.
- Adresse fixe : `PATCH /api/docs/<id>` avec `{ urlId }` ; le document s'ouvre à `/o/<org>/doc/<urlId>` (sans `/doc/` : 404).
- Colonne qui lit les formules d'une autre table encore absente : l'ajouter après (option `tard` du kit).
- Un déclencheur peut lire sa propre valeur (`value`) : normalisation à la saisie.
- **Deux déclencheurs en chaîne** : une colonne à déclencheur qui dépend d'une autre colonne à déclencheur
  (organisme cherché d'après le SIRET, lui-même normalisé) est recalculée à la création et **écrase la valeur
  posée**. Garder une donnée simple, et une colonne calculée « suggestion » à côté.
- Colonne calculée de type `RefList` : renvoyer une liste d'identifiants (`sorted(ids)`) ; `$Ref.RefList.id` donne
  la liste des identifiants.

## Évolution du schéma et du questionnaire

Quand un projet vit (question passée à `active: false`, colonne renommée, rôle retiré de l'annuaire), le
document continue de compiler alors que des formules Python, fiches d'indicateurs, exports ou tests deviennent
périmés. Ajouter des contrôles unitaires (`npm test`) dès le premier changement de schéma :
- **Formules et indicateurs ↔ colonnes** : extraire les `$Colonne` des formules Python du modèle et vérifier
  qu'aucune ne pointe une colonne absente, ni une question désactivée par défaut (formule périmée) ; vérifier
  que chaque `source` d'indicateur existe. Ne pas exiger qu'elle soit active quand l'administration active et
  désactive les questions depuis le module : l'indicateur retrouve sa source à la réactivation.
- **Exports, vues et jeux d'essai** : rechercher les identifiants renommés et rôles supprimés (`rg`) dans
  `schema/`, `module/`, `outils/`, `tests-e2e/` et les CSV modèles (un champ renommé non détecté en test
  exporte silencieusement une colonne vide).

**Nouvelle version du questionnaire du client** (document révisé) : 1. ranger le document daté, sans écraser le
précédent ; 2. en extraire le texte avec ses révisions et ses commentaires (`word/document.xml` et
`word/comments.xml` d'un `.docx`) ; 3. relever les écarts question par question entre ce document, le catalogue
et le document en service, en lecture seule ; 4. poser les décisions sur des planches (constat, options,
recommandation, `arbitrages.md`) ; 5. trancher : le consultant, puis le client ; 6. appliquer dans le catalogue,
seule source (sinon une reconstruction écrase la correction) ; 7. reconstruire et tester en local ; 8. livrer
après sauvegarde (`livraison.md`, « Mettre à jour un document déjà livré ») et mettre à jour le suivi. Rester
fidèle au document du client ; les écarts se proposent en option.

**Retirer une partie entière** : désactiver ses questions (colonnes et textes gardés, réactivables depuis
l'administration du questionnaire, qui signale une partie sans question active) ; synthèse, statistiques et
indicateurs ignorent les questions désactivées, et un indicateur sans source se retire. Renuméroter ensuite
l'**affichage** (parties restantes de 1 à N, parties retirées rangées après) sans toucher aux identifiants de
colonne (une colonne `P10_…` peut porter la partie 7). Les tests qui exerçaient une mécanique (classement,
note) dans une partie retirée passent sur une autre question ; ceux du questionnaire réactivent la partie
retirée le temps du test.

**Valeurs des choix gelées à l'ouverture** : les valeurs d'une liste de choix sont des données ; on les change
avant l'ouverture, jamais pendant la collecte. Renommer une valeur oblige aussi à reprendre les conditions qui
la testent (« Autre : précisez »). Pour reformuler sans toucher aux données : une table
`valeur → libellé affiché` dans le module (`widget.md`).

**Formule de manquants** : une colonne qui compte les réponses manquantes applique la même condition
d'affichage que le module ; sinon une question masquée par le parcours compte comme manquante.

**Textes réécrits en surcouche** : pour une réécriture des textes (intitulés, consignes, titres de groupe,
exemples, libellés), un CSV de relecture `cible, cle, champ, numero, actuel, propose, motif`, relu par le
consultant puis appliqué au catalogue par un script (une surcouche lue par le modèle). Les choix et les
conditions n'y passent pas : ce sont des données. **La colonne « actuel » se génère depuis l'état d'avant**
(commit précédent ou document en service), jamais en lisant le catalogue après application : elle vaudrait
« propose » partout. Contrôle : « actuel » diffère de « propose » sur chaque ligne. Constat : 78 lignes ainsi
faussées, révélées par la garde de la mise à jour distante (`livraison.md`).

## Formulaire natif publié (par script)

Un formulaire Grist est une section `form` sur la table cible. Il se publie sans l'interface, en trois étapes.
Le kit le fait d'après `schema/formulaire.js` (modèle : `schema/formulaire.exemple.js`) :
`{ TABLE, TITRE, SECTIONS }`, la première liste de `SECTIONS` étant l'en-tête, chacune des suivantes une partie ;
un élément vaut `{ texte }` (Markdown) ou `{ col, requis?, question?, lignes? }`.
**Le dépôt passe outre les règles d'accès** : aucune colonne réservée dans le formulaire, et chacune protégée
dans le modèle par `reservee()` (valeur par défaut quand `user.ShareRef`, `permissions.md`).

1. **Créer la section** : `['CreateViewSection', <tableRef>, 0, 'form', null, null]` → `{ viewRef, sectionRef }`.
   Supprimer les champs créés d'office, puis ajouter les siens :
   `BulkAddRecord _grist_Views_section_field` avec `parentId`, `colRef`, `parentPos` et `widgetOptions: ''`.
   **Les réglages des questions vont sur la colonne** (`widgetOptions` de `_grist_Tables_column`, avec ses
   `choices`), pas sur le champ :
   - `question` : libellé (sinon celui de la colonne) ;
   - `formRequired` ;
   - `formTextFormat: 'multiline'` et `formTextLineCount` ;
   - `formSelectFormat: 'radio'`.

   **La description d'une colonne ne s'affiche pas dans le formulaire publié** (vérifié sur captures) : une aide
   écrite là reste invisible au déposant. Ce qu'il doit lire passe par l'option `question` (le libellé : une
   case de consentement porte la phrase entière à laquelle on consent, pas « Autorisation * ○ Oui ») ou par un
   paragraphe `{ texte }` juste après le champ (à quoi sert la question, quelle pièce joindre). Une note vaut
   mieux qu'un libellé trop long sur une liste déroulante. Un renvoi (« voir les conditions ») porte un lien
   lisible sans compte, sinon il reste en attente dans les arbitrages. Pas de jargon redondant avec le titre de
   la partie (« (site) » sous « Publication sur le site »).
2. **Mise en page** (`layoutSpec`, en JSON) :
   `{type:'Layout', children:[{type:'Paragraph', text:'# Titre'}, {type:'Section', children:[{type:'Field', leaf:<id du champ>}, …]}, {type:'Submit'}]}`.
   Les paragraphes sont en Markdown.
3. **Publier** :
   - `AddRecord _grist_Shares {linkId: <uuid>, options: '{"publish":true}'}` ;
   - sur la page, `_grist_Pages.shareRef = <id>` ;
   - sur la section, `shareOptions = '{"publish":true,"form":true}'`.

L'adresse publique est `/forms/<clé>/<sectionRef>`. La clé n'est connue que de la base de l'instance : en
local, elle se lit dans `home.sqlite3`, table `shares` ; sur une instance distante, dans « Partager » du
formulaire. La noter dans `Parametres`. Elle change à chaque import.

**Règle d'accès** : `user.ShareRef` → `+C-RUD` sur la table cible (`permissions.md`).
**En local**, `GRIST_FORCE_LOGIN` impose par défaut une connexion même pour ouvrir le formulaire
(`GRIST_FORCE_LOGIN=false` pour l'essayer sans, `permissions.md`, « Tester ») ; sur l'instance, il est public.
Le formulaire n'a pas de questions conditionnelles : parcours linéaire, explications dans le texte.

**Piège : « Aucun choix configuré » dans l'éditeur du formulaire.** Un champ de formulaire qui porte ses
propres réglages (`formRequired`, `question`…, même `{}`) cesse de lire ceux de sa colonne, liste de choix
comprise. Le formulaire publié s'affiche bien, mais l'éditeur de Grist montre « Aucun choix configuré » sur
chaque question à choix, et le client croit le formulaire cassé. D'où la règle ci-dessus, qui est aussi ce que
fait Grist quand on règle une question à la main ; un choix ajouté plus tard à la colonne apparaît alors dans
le formulaire. Le kit l'applique (`outils/lib/formulaire.js`) ; `node outils/corriger-formulaire.js` corrige
un document déjà construit, repris ou livré, sans le reconstruire.

**Mention de confidentialité** : le formulaire public collecte des données personnelles. Mettre en fin de
formulaire une mention courte (finalité, contact pour les droits) et l'adresse de la notice complète, lisible
sans compte (site du client) : le guide « confidentialite » du document n'est pas accessible aux déposants
anonymes (`livraison.md`).

**Ne demander que ce qui sert.** Chaque question a un **usage** (évaluation au regard du référentiel du
client, instruction : identification, conflit d'intérêts, contact ; publication) et une **source** traçable
(formulaire déjà validé par le client, référentiel, demande écrite). Les champs « réflexes du métier »
(numéro de déclaration d'activité, tarif, téléphone, fonction, sessions, site web) sans usage dans l'outil
n'ont rien à y faire : ils allongent le dépôt et collectent des données pour rien. Méthode : partir du
formulaire que le client a validé, puis lui poser des **questions fermées**, bloc par bloc (garder / retirer /
réduire à un champ, avec la raison de chaque option), et noter la décision et sa date en tête de
`schema/formulaire.js`. Retirer une question : `node outils/corriger-formulaire.js` l'enlève du formulaire
publié d'un document déjà construit ou livré ; la colonne et ses données restent. Adapter l'affichage du
module : une déclaration vide ne doit pas s'afficher en liste de « — ».

**Collecter en une fois** : si les informations servent plus tard (publication sur un site, fiche), les
demander dès le formulaire de dépôt, dans une partie dédiée, plutôt que dans un second formulaire. Un second
formulaire qui doit retrouver le dossier obligerait à exposer la liste des dossiers.

## Données de démonstration et d'essai

- **Démonstration** (Grist local, atelier) : un script à part (à écrire par projet, par exemple
  `outils/jeu-demo.js`) ; données fictives, vraisemblables (auteurs, dates étalées), jamais touchées par les
  tests (qui ne remettent à zéro que leurs entités).
- **Essai sur une instance réelle** (getgrist.com, instance du client), avec de vrais comptes :
  `node outils/jeu-essai.js [--admin <adresse>] [--repondant <adresse>]`. Entités et lignes « ESSAI »
  inventées, PDF générés marqués « document fictif » (`outils/lib/pdf.js`, sans dépendance) si la table a une
  colonne de pièces jointes ; moins de dix appels ; rejouable, `--retirer` pour tout enlever. À adapter au
  modèle du projet (table, clé, valeurs). Jamais de données réelles dans un document d'essai.
