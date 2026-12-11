# Tests, documentation, livraison

## Tests (phase 5)

- `npm test` : fonctions pures du module et contrôles statiques du schéma. `npm run test:acces` : droits rôle
  par rôle. `npm run test:parcours` : parcours dans Chrome (inconnu, chaque rôle, action principale de chacun).
- **Lancer les suites E2E en séquentiel** (`node --test --test-concurrency=1`, ou fichier par fichier) : plusieurs
  fichiers de test écrivent et réinitialisent les mêmes entités de test dans le même document ; les exécuter
  en parallèle provoque des collisions d'état.
- Rejouables : remise à zéro des seules entités de test, attentes calculées, jamais de données de
  démonstration effacées.
- Captures en série de tous les écrans (Playwright) : elles servent aux guides et à l'atelier, et révèlent
  les défauts d'affichage (textes coupés, fenêtres qui débordent, libellés incohérents). **Les regarder**,
  écran par écran, avant de montrer quoi que ce soit : colonnes qui ne vont pas jusqu'en bas, styles écrasés,
  couleurs trop fortes, boutons de tailles différentes. `npm run captures` (`tests-e2e/captures-guides.js`,
  lecture seule, Grist local) prend un écran par onglet de chaque rôle, plus les écrans déclarés dans `EN_PLUS`,
  ne capture que le contenu (sous l'en-tête : une image de guide ne se confond pas avec la vraie interface) et
  remplace à l'écran les noms et adresses réels par des noms fictifs. Après une nouvelle série : `npm run guides`,
  sinon le document garde les anciennes images (en local comme sur l'instance).
- **Chrome par défaut** : aucune option qui lève la protection « réseau local » (`widget.md`). Un test qui
  passe avec ces options échoue chez l'utilisateur.
- **Où tester** : sur le Grist local, sur un **document d'essais** dès que quelqu'un consulte le document de
  travail (`DOC_COURANT=grist-local/doc-essais.json`). Les tests refusent une instance distante. Chaque
  reconstruction ou écriture recharge la page de la personne qui regarde.
- **Mesurer la fluidité** : compter les relectures (`fetchTable`) et les redessins, au repos et après un clic.
  Au repos : zéro. Après une saisie : la ou les tables concernées, sans redessin.
- **Nettoyer ou réorganiser le CSS sans rien changer** : `node outils/styles/releve.js avant.json`, modifier,
  déployer, `releve.js apres.json`, puis `node outils/styles/comparer.js avant.json apres.json` : zéro différence
  attendue (styles calculés de chaque élément, onglet par onglet, rôle par rôle). Les survols ne sont pas relevés.
- **Accessibilité sommaire** : `node tests-e2e/rgaa.js` (axe-core sur les onglets de chaque rôle) et
  `node tests-e2e/zoom.js` (zoom à 200 %, `widget.md`). Viser zéro violation et zéro débordement. Consigner les
  points qu'un outil automatique ne voit pas (lecteur d'écran, clavier seul).
- **Tester à la taille du cadre**, pas de la fenêtre (`widget.md`, « Stabilité de la mise en page et taille du
  cadre ») : mesurer `getBoundingClientRect()` de l'`iframe` du widget, et régler la fenêtre (ou la taille de
  l'`iframe` dans la page de test) pour obtenir le cadre de référence. Playwright masque les barres de
  défilement (15 px) : les montrer (`chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] })`) pour voir
  les décalages qu'elles causent.
- **Stabilité de la mise en page** (motif, non fourni par le kit) : un contrôle automatique dans la vraie page
  Grist, rôle par rôle et écran par écran : 1. défilement par pas de 20 px : un élément collant ne bouge pas d'un
  pixel ; 2. pour chaque interaction représentative (cocher « Autre », choisir dans une liste, ouvrir un guide),
  positions avant et après (défilement, bandeau, colonnes, élément actionné), focus resté sur l'élément,
  décalages relevés par un `PerformanceObserver` de type `layout-shift` au-dessus de l'élément actionné ;
  3. action principale visible, ou en fin d'étape après défilement jusqu'en bas pour un parcours sans barre
  collée ; 4. une quarantaine de tabulations : le focus n'est jamais caché sous une barre. Remettre en état les
  données touchées (lues par l'API avant, réécrites après). Prévoir un filtre par rôle et par contrôle :
  l'exécution est longue (près de 500 contrôles sur un projet) et donne quelques échecs intermittents à relire.
  Constat : 190 échecs avant correction, 0 après.
- **Déplier avant de mesurer** : un test qui mesure un élément replié (hauteur, débordement, contraste) passe
  toujours.
- **Quand la navigation change**, les contrôles transversaux (`rgaa.js`, `zoom.js`, captures, stabilité)
  parcourent les écrans par les onglets de `projet.config.js` : un rôle sans onglets (parcours en étapes) n'y a
  plus qu'un écran. Leur donner une liste d'écrans de repli (point d'entrée, chaque étape, envoi), contrôler
  l'action de fin d'étape après défilement, reprendre les sélecteurs des captures, puis les guides et la
  documentation de conception (un paragraphe sur une barre retirée reste faux sinon).
- **Lire les résultats** : Node 24 n'écrit plus en TAP (`ok` / `not ok`) mais avec `✔` / `✖` et un bilan
  `ℹ tests`, `ℹ pass`, `ℹ fail` : filtrer sur ces lignes, pas sur `^ok`.
- **Précédent et suivant du navigateur** (obligatoires, `widget.md`) : un parcours dédié, avec
  `page.evaluate(() => history.back())` et `history.forward()` ; le `goBack()` de Playwright attend un
  chargement qui n'arrive pas (le module change d'écran sans charger de page).
- **Attendre le module prêt** (`etat.vue` posé, comme `trouverModule` du kit), jamais l'absence d'un texte de
  chargement : le HTML du widget s'affiche avant son code, et le texte de chargement n'apparaît qu'après.

## Mettre à niveau un projet commencé avec une version antérieure du kit

Un projet ne reçoit pas tout seul les nouveautés du kit : à chaque nouvelle version, et avant une revue ou une
livraison, reprendre cette liste. Constat d'une mission (projet commencé avant le kit) : pas d'historique,
chargeur public en local, tests lancés avec des options de Chrome, et une table d'indicateurs lisible par tous.
- Précédent et suivant du navigateur, avec leur test (`widget.md`).
- Chargeur du widget servi par le Grist local (`grist-local/chargeur`, `construire.js --chargeur`) et tests dans
  Chrome par défaut : sinon pièces jointes et captures des guides sont illisibles en local, sans qu'un test le voie.
  Le fichier livré garde le chargeur public (`livrer.js`).
- Tests qui attendent le module prêt (ci-dessus).
- Relecture des droits, table par table et rôle par rôle, tables calculées comprises (`permissions.md`).
- Ordre de saisie : aucune question ne s'appuie sur une réponse demandée plus loin (`donnees.md`).
- Formulaires (kit 0.9) : `module/src/fiche.js` (ajouté à `build.js`), section « formulaires » et jetons
  `--c-texte-3`, `--c-filet`, `--c-action-clair` de `ui.css`, `vue.titre` et `--h-fiche` dans `app.js`
  (`widget.md`, « Formulaires et fiches de saisie »).
- Droits et identité (kit 0.11) : `schema/acces.js` (entité non vide dans `MEME`, `CONNU` tiré des rôles de la
  configuration, défaut `user.Access != OWNER`, visiteur sans compte `ANON`, règle de colonne
  `Annuaire.Ma_ligne`) ; `schema/modele.js` (`Role_effectif` qui exige une entité connue, colonne `Ma_ligne`,
  paramètres `lien_document`, `mention_coordonnees`, `consigne_champs_libres`, `consigne_pieces_jointes`) ;
  `parametresPublics` dans `projet.config.js` et `module/build.js` ; `identifier()` et `lienConnexion()` de
  `core.js` ; écran du visiteur sans compte dans `app.js` ; message du partage dans `outils/construire.js`. Sur
  un document existant : `npm run regles` ajoute `Ma_ligne` et pose les règles ; la nouvelle formule de
  `Annuaire.Role_effectif` se reporte à la main (`npm run regles` n'aligne que les colonnes à déclencheur).
  Avant de la reporter, lister par `/sql` les comptes à rôle d'entité dont l'entité manque :
  `select Email, Role, Entite from Annuaire where Actif and Role in (<rôles à entité>) and Entite not in (select Code from Entites)` ;
  les corriger d'abord, sinon ils perdent l'accès. Les nouveaux paramètres se créent à la main ou par l'API
  (`npm run parametres` les signale sans les créer, puis aligne leurs libellés). Sans eux, le document n'a que
  des paramètres publics : un compte connecté qui ne peut pas écrire sa connexion serait pris pour un visiteur
  sans compte.
- Interface (kit 0.11) : `fenetre()` (panneau `cote`, croix, `apresOuverture`, corps qui défile, focus de repli)
  et ses styles ; captures d'un guide ouvert en fenêtre ; `libelleOnglet` et `.lib-onglet` ; captures gardées
  avec leurs dimensions ; consigne sous le champ (`fiche.js`) ; `core.csv` pour tout export CSV ; message
  d'erreur réseau (`widget.md`).
- Poste (kit 0.11) : Node 20 ou plus ; Grist local lié à `127.0.0.1` et connexion forcée réglable
  (`GRIST_FORCE_LOGIN`, `grist-local/docker-compose.yml`) ; `livrables/sauvegardes/` ignoré par git ; cache des
  clés de test par instance (`outils/lib/cles.js`).

## Revue design (avant une recette ou une livraison)

Une revue complète des écrans, menée par plusieurs agents, trouve en une session ce que des recettes successives
laissent passer (écran figé après un choix, focus perdu, boutons pleins en concurrence, textes de développeur,
champs illisibles au zoom). Méthode :
1. **Préparer d'abord les captures de tous les écrans sur un document de test** : jeu d'essai fictif couvrant
   chaque état (vide, en cours, terminé, erreur), `npm run captures -- --dossier tests-e2e/captures/revue
   --entier`, plus les écrans hors onglets (`EN_PLUS`), les fenêtres et une série à 640 px de large (zoom à
   200 %). Leçon : sans captures, les agents relisent le code et devinent l'écran ; un état non capturé (première
   connexion, liste vide, lecture seule) n'est pas revu du tout.
2. **Une zone par agent** (accueil et listes, fiches, parcours d'un rôle, socle : en-tête, champs, aide) : chacun
   lit ses captures et le code, et rend des constats `[gravité/effort] écran | constat | correctif proposé`
   (fichier, ligne, code), RGAA cité quand il s'applique. Deux contrôles de parcours à chaque revue : l'ordre de
   saisie (rien ne s'appuie sur plus loin, `donnees.md`) et précédent / suivant du navigateur.
3. **Un vérificateur adverse** relit chaque constat contre le code et contre **les décisions du client**
   (arbitrages notés, guides validés) : il confirme, corrige (le constat était faux sur un point, le correctif
   casserait autre chose), ou **écarte** ce qui contredit une décision (« pas de fil d'Ariane », « pas de
   règle métier inventée ») ou qui n'est que cosmétique. Les écartés sont gardés, avec leur raison.
4. **Synthèse** : une liste unique, triée par gravité, avec les dépendances entre correctifs (le champ fichier
   rendu focalisable exige d'abord le redessin après un choix) ; le consultant la valide avant tout correctif.
5. **Correctifs en parallèle sans conflit** : un fichier de retouche CSS par zone (`retouche-<zone>.css`, chargés
   en dernier, `widget.md`) ; le JavaScript partagé (`app.js`, `core.js`) par un seul agent. Puis tests,
   captures reprises et relues, guides rechargés.

## Essayer sur une instance réelle (getgrist.com, instance du client)

- `construire.js` **supprime d'abord tout document de même nom** dans l'espace. Sur une instance réelle :
  toujours un nom et une adresse distincts de la production (`--nom "… (essai)" --adresse <urlId>-essai`), un
  espace d'essai, et `DOC_COURANT=grist-local/doc-<instance>.json` pour que le Grist local reste branché sur
  son document.
- Données : `outils/jeu-essai.js` (fictives, rejouables, `--retirer` ; `donnees.md`).
- **Compter les appels** : `node -r ./outils/lib/compteur-appels.js outils/construire.js …` (et de même pour
  chaque outil) affiche le nombre d'appels et tient le journal `grist-local/appels.log`, avec le total du mois.
  Le plan gratuit de getgrist.com est limité à **3 000 appels par mois** ; une construction en coûte une
  cinquantaine, un jeu d'essai moins de dix.
- **Espace d'équipe de getgrist.com** :
  - un document y **hérite des droits de l'espace** : tous les membres de l'équipe l'ouvrent. Absents de
    l'annuaire, ils ne voient que l'écran d'accès ; le dire au client, ou retirer l'héritage (Gérer les
    utilisateurs) ;
  - **l'accueil de l'équipe est refusé aux invités** (« Accès refusé, vous n'avez pas accès aux documents de
    cette organisation ») : toujours donner le **lien direct du document**, dans le message d'invitation et
    dans le guide « obtenir un accès ».
- **Visiteur sans compte** : ouvrir le lien du document en navigation privée, sans se connecter : page
  « Connectez-vous » attendue, jamais une page vide ni le contenu des tables (`permissions.md` ; essai local :
  `permissions.md`, « Tester »).
- **Envoi de fichiers** : avant l'ouverture, essayer avec un compte de test des envois de tailles croissantes
  (30, 100, 500 Ko). Une instance peut couper les envois (fin de connexion inattendue au-delà de quelques
  dizaines de Ko) : cela touche les pièces jointes des répondants et le chargement des captures des guides. Le
  signaler à l'hébergeur. En attendant, mettre à jour le texte des guides seul (`Contenu`, par clé), sans
  redéposer les captures : `npm run guides` les redépose toutes et échoue en entier.
- **Instance que le connecteur MCP ne voit pas** (« document not found ») : API REST avec une clé de cette
  instance (`reprise.md`).

## Documentation dans le document (phase 6)

**Notice de confidentialité : un livrable à ne pas oublier.** Dès qu'il y a des comptes ou un formulaire
public, il y a des données personnelles. Le kit en donne le gabarit (`guides/confidentialite.md` : responsable,
finalités, données, base légale, durées, droits, destinataires, sous-traitants ; valeurs « à fixer ») ; le
client (son délégué à la protection des données) la valide. Elle s'affiche dans la rubrique « Informations »
de l'onglet Aide (`guidesEnFin` : confidentialité, puis les CGU en dernier) et en lien sur l'écran d'accès
(`data-action="voir-guide"`). Le formulaire public porte une mention courte et l'adresse de la notice lisible
sans compte (`donnees.md`). Dans un guide, `{{contact_email}}` (toute clé de Parametres) est remplacé par sa
valeur, ou par « [contact_email à fixer] ».

**La notice dans le produit** : un guide lisible par tous les publics, compte non reconnu compris
(`public: inconnu, …`), modifiable par le client ; mention courte et consignes de minimisation en paramètres,
affichées près des champs (`widget.md`, « Parcours d'un répondant ») ; les prestataires ne sont nommés que dans
la notice.

**Relire la notice contre le produit** avant la livraison, et après chaque changement des règles ou des
écrans : ce que lit chaque rôle (dans le kit, un répondant lit les noms et adresses des comptes de son entité :
le dire, ou fermer l'annuaire aux répondants) ; ce qui est noté sur les comptes non reconnus (nom, adresse et
date de chaque ouverture, dans Connexions : la notice s'affiche donc aussi sur leur écran) ; chaque promesse
(suppression à une date) : une promesse sans outil pour la tenir est un écart à signaler au client.

- Guides en Markdown (`guides/*.md`, en-tête `titre`, `public`, `ordre`, `resume`), chargés dans la table
  **Guides** (`npm run guides`), affichés dans l'onglet **Aide** ; chaque rôle ne lit que les guides de son
  public (règle d'accès). Les captures sont des pièces jointes du guide.
- Guides types : obtenir un accès (inconnu) ; l'essentiel en une page (par public) ; guide du répondant ;
  guide du pilotage ; administration (comptes, paramètres, droits) ; guide technique. La façon de modifier les
  guides (table Guides, Markdown, captures en pièces jointes) va dans le guide technique, pas à l'écran de
  l'administration ; les guides des utilisateurs nomment les paramètres par leur libellé, jamais par leur clé.
- Support d'atelier : parcours du répondant (temps de réponse par profil, durée totale, frictions, FAQ),
  puis les arbitrages avec la valeur appliquée et les options, et un relevé de décisions à remplir.

## Livraison (phase 7)

1. `npm run livrer` : construit un document **sans démonstration**, y déploie le module, télécharge le
   `.grist`, le **réimporte** pour vérification (tables, guides, règles, module), puis nettoie.
2. Chez le client : importer le `.grist` ; renseigner les paramètres (contact, lien du document, terminé par
   `?style=singlePage` (P majuscule : « singlepage » est sans effet ; Grist masque ses panneaux et le cadre du
   widget s'élargit), dates, adresse du formulaire public, qui change à l'import) ; ajouter les administrateurs
   dans l'annuaire (un propriétaire absent de l'annuaire voit l'écran « compte non reconnu ») ; importer les comptes ; régler le partage (lien
   ou invitations, tout le monde « Éditeur ») ; avec le lien, pas de partage nominatif (chaque compte partagé
   lirait les adresses de tous les autres, `permissions.md`) : envoyer le lien direct ; propriétaires. Le `.grist` livré utilise le chargeur public. Messages
   d'invitation et guides donnent le lien direct du document, jamais l'accueil de l'espace.
3. Essai avec un compte de test par rôle, puis pilote avec deux ou trois entités avant l'ouverture.
4. Passation : où est quoi, comment reconstruire, les décisions prises, les points ouverts.
5. **Contrôle d'écart**, à chaque livraison et après chaque remplacement : lire les règles de la cible
   (`select s.tableId, s.colIds, r.aclFormula, r.permissionsText from _grist_ACLRules r join _grist_ACLResources s on s.id = r.resource`,
   par `/sql`) et les comparer à `jeux()` ; comparer ses colonnes (`_grist_Tables_column`) au modèle ; comparer
   la version du module (`Formulaire.VERSION` dans le `_js` des options du widget, ou la colonne `Version` des
   dernières connexions) à celle du build ; relire les paramètres (le lien du document a déjà perdu sa requête
   après un remplacement). Constat : un document en service n'avait ni les règles, ni les colonnes, ni le
   module corrigés dans le dépôt, et un répondant pouvait écrire chez une autre entité.

## Mettre à jour un document déjà livré

Avant tout : lire l'état distant (réponses commencées : statut autre que brouillon, ou réponse remplie) et
télécharger une **sauvegarde complète** (`GET /api/docs/<id>/download?nohistory=true`, sans l'historique ; si
l'instance range les pièces jointes à l'extérieur, `reprise.md`, ajouter
`GET /api/docs/<id>/attachments/archive?format=tar`), rangée dans `livrables/sauvegardes/` (ignoré par git :
elle contient les comptes). Puis :
- **Remplacement** (avant l'ouverture, ou avec des réponses de test seulement) : importer le nouveau `.grist`
  dans un document temporaire (`POST /api/workspaces/<id>/import`), puis `POST /api/docs/<id>/replace` avec
  `{ "sourceDocId": "<temporaire>" }` : identifiant, adresse et partage sont gardés. Remettre ce qui a été réglé
  sur place (annuaire, paramètres, relus avant), supprimer le document temporaire. Garde-fous d'un script de
  remplacement : simulation par défaut, refus dès qu'une réponse est commencée, sauf réponses de test nommées
  une à une (perdues, mais dans la sauvegarde). Effets : journal Connexions vidé (« Voir en tant que » sans
  identité de secours, première arrivée de tout le monde), réponses de test perdues. Un **changement de
  structure** (une liste de choix devenue texte, une colonne retirée) ne passe proprement que par ce
  remplacement : le faire avant l'ouverture.
- **Mises à jour ciblées** (collecte ouverte) : jamais de remplacement. Le module seul : `node module/build.js`,
  puis `GRIST_URL=<instance> GRIST_API_KEY=<clé d'un propriétaire, lue d'un fichier : reprise.md> node outils/deployer-module.js --doc <id> --widget <section>` ;
  section du widget : `select id from _grist_Views_section where parentKey = 'custom'` par `/sql` (elle diffère
  de celle du Grist local). Les règles : `GRIST_URL=… GRIST_API_KEY=… npm run regles -- --doc <id> --simulation`,
  puis sans. Les textes par `PATCH …/records` **gardés par l'ancienne valeur** : n'écrire un champ que si la
  valeur distante égale la valeur « avant » attendue (apostrophes typographiques normalisées), un paramètre que
  s'il commence par l'ancienne valeur ; tout écart arrête et se relit. Les guides : le texte seul si l'instance
  coupe les envois. Relire ensuite les valeurs sur l'instance.
- **Fin de collecte** : purge et anonymisation selon les durées de la notice (`arbitrages.md`, « Données
  personnelles ») : colonnes de coordonnées et d'auteurs, Connexions, comptes désactivés, demandes d'accès s'il
  y en a ; l'historique du document, ses instantanés et les sauvegardes gardent les anciennes valeurs. Le kit
  n'a pas d'outil pour cela : le chiffrer et le faire lancer par le client.

## Sécurité à rappeler

Aucune clé d'API dans le fonctionnement livré ; aucun paquet npm dans le `.grist` ; bibliothèques externes
sous empreinte SRI ; le chargeur public du widget est une dépendance tierce. Il suffit sur une instance
publique ; sa copie (`grist-local/chargeur/`) peut être hébergée sur l'instance si l'hébergeur ou le client
refuse cette dépendance.
