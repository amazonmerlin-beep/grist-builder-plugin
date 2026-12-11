# Widget personnalisé : toute l'interface dans une page

## Architecture (celle du kit)

- **Une page, un widget.** Le code (HTML, CSS, JS) est **stocké dans le document**, dans les options du
  widget (`_html`, `_js`). Il est lancé par un **chargeur** : le *Custom widget builder* de Grist Labs. Rien
  n'est à héberger : le code voyage dans le `.grist`. Le kit l'assemble (`module/build.js`) et le pousse
  (`outils/deployer-module.js`).
- **Accès complet** : `grist.ready({ requiredAccess: 'full' })`. Le widget lit et écrit avec les droits de
  la personne connectée ; ce sont les règles d'accès qui protègent, pas le JavaScript.
- **Rattacher le widget à une table lisible par tous** (Parametres dans le kit). Grist n'affiche pas un
  widget dont la table est fermée à l'utilisateur, et un compte non reconnu verrait une page vide. Un visiteur
  sans compte (partage par lien public, `anon@getgrist.com`) doit lui aussi lire quelques lignes de cette table
  (titre, contact, lien du document), et rien d'autre (`permissions.md`) : table entièrement fermée, page vide.

## Le chargeur : public ou local

| Où | Chargeur | Pourquoi |
|---|---|---|
| Instance publique (getgrist.com, instance d'État) | Public `gristlabs.github.io/…/custom-widget-builder` (défaut du `.grist` livré) | Tout est public. `grist-plugin-api.js` ne parle qu'à la page Grist qui contient le widget : il marche avec n'importe quelle instance |
| Grist local (`localhost`) | **Copie servie par le Grist local** (`grist-local/chargeur/`, choisie par `construire.js`) | Chrome **bloque les appels d'une page publique vers localhost** (protection « réseau local »), sans même le proposer : `net::ERR_FAILED` sur les pièces jointes |
| Instance qui filtre github.io, ou chargeur tiers refusé | La même copie, hébergée sur l'instance ou par le client ; `construire.js --chargeur <url>` | Plan B seulement. Ne pas le proposer d'emblée |

Les tests se lancent dans un **Chrome par défaut, sans lever cette protection**. Ne pas utiliser
`--disable-features=LocalNetworkAccessChecks,…` : ces options masquent le problème que l'utilisateur
rencontrera.

## Identité : le widget ne connaît pas l'utilisateur

L'API du widget ne donne ni adresse ni rôle. Procédé du kit :
1. à l'ouverture, le module ajoute une ligne à **Connexions** ;
2. le **déclencheur** `user.Email` (formule appliquée à la création) y inscrit l'adresse réelle ;
3. des formules y lisent le rôle, l'entité et l'identifiant du compte (`Compte`) dans l'**annuaire** ;
4. la règle `rec.Email == user.Email` interdit d'écrire l'adresse d'un autre : pas d'usurpation.

Ne pas mémoriser l'identité dans le navigateur : en changeant de compte dans le même onglet, elle resterait
l'ancienne.

**Quand l'écriture de la connexion échoue** (« Voir en tant que » des permissions avancées, compte en lecture
seule), `identifier()` du kit se replie : 1. la ligne de l'annuaire dont `Ma_ligne` est lisible (chacun ne la
lit que sur sa propre ligne, `permissions.md`) ; 2. pour un compte absent de l'annuaire, sa dernière connexion
s'il n'y a qu'une adresse visible ; 3. sinon `moi.anonyme` si le compte ne lit que les paramètres publics
(visiteur sans compte), compte non reconnu dans les autres cas. Sans ligne de connexion, `moi.ligne` est nul :
la veille ne voit pas un changement de rôle dans ce mode. Sans ce repli, « Voir en tant que » affiche « compte
non reconnu », a fortiori après un remplacement du document, qui vide le journal des connexions. Tout le monde
reste « Éditeur » : c'est la voie normale.

**Visiteur sans compte** (`moi.anonyme`) : bandeau « Non connecté », écran « Connectez-vous » avec un bouton
« Se connecter » (`core.lienConnexion`, voir « Connexion depuis le widget ») et le contact ; aucune connexion
écrite. Au moins un paramètre doit rester non public : sinon un compte connecté qui ne peut pas écrire sa
connexion passerait pour un visiteur sans compte.

**Ne jamais écrire dans l'annuaire pour une action courante.** L'annuaire porte les droits : toute
modification de cette table recharge le document chez tous les connectés. Acceptation des CGU,
préférences, dernière visite : chacune dans sa propre table, écrite par un déclencheur `user.Email`.

## Lire, écrire, rafraîchir

- `grist.docApi.fetchTable(t)` renvoie des **colonnes** ; les listes arrivent encodées `['L', …]`, les
  erreurs `['E', …]`, et une cellule masquée par une règle qui dépend de la ligne vaut `['C']`. Décoder
  (`core.js`). Une table fermée par les règles lève une erreur : la traiter comme vide.
- **Relire le moins possible.** Après une écriture, `appliquer()` ne relit que la table écrite et celles qui
  en dépendent (`dependances` dans `projet.config.js`). Relire toutes les tables à chaque clic (le comportement
  d'origine du kit) rend une grille de notation inutilisable : plusieurs milliers de lignes et une page
  redessinée à chaque clic.
- **Ne pas redessiner ce qui est déjà à l'écran.** Les saisies (texte, bouton basculé sur place) s'écrivent avec
  `{ rendre: false }` ; l'interface met à jour le DOM elle-même (compteurs, `aria-pressed`). Les boutons radio
  qui changent un statut affiché redessinent.
- **Signaler l'enregistrement sur place** : `C.maj(…, { rendre: false }).then(() => C.signalerEnregistre(el))`
  (marque verte 2 s, annonce « Modification enregistrée. » dans une zone `role="status"` hors de la racine
  redessinée). Une phrase « Les modifications sont enregistrées automatiquement. » en tête des écrans de
  réglages. Sans retour, une utilisatrice non technicienne ne sait pas si sa correction est prise.
- **État d'enregistrement durable** (saisie longue ; motif, non fourni par le kit) : un emplacement fixe du
  bandeau, de **largeur réservée** : un texte qui change de longueur (« Enregistré le 5 nov. à 0 h 05 ») décalait
  le bandeau de 37 px au premier clic. Quand tout va bien ou pendant l'écriture, une **icône seule** (SVG :
  enregistré, en cours), le texte en infobulle (`title`) et pour les lecteurs d'écran (`sr-only`). Seul l'échec
  s'écrit en toutes lettres, en rouge, avec « Réessayer » : c'est le seul cas où la personne doit agir. L'état
  vit hors du rendu (une variable de la vue). L'état de départ vient de la date de dernière modification de la
  réponse : une colonne à déclencheur `modif` (`NOW()`), à ajouter au modèle du projet (`Reponses` du kit n'a
  que `Modifie_par`). Une seule zone annoncée : ne pas doubler l'annonce de `signalerEnregistre`.
- **Redessiner seulement si les données ont changé**, pour les relectures périodiques (60 à 90 s) et
  `grist.onRecords`, qui ne signale que la table du widget. Jamais pendant une saisie de texte ni une fenêtre
  ouverte. **Un choix** (liste, case, bouton radio, champ fichier) **redessine après sa propre écriture** : Chrome
  et Edge donnent le focus à la case cliquée, et l'ancien test « un champ a le focus » laissait l'écran périmé
  (badge, bouton, avertissement inchangés) ; l'écriture d'un autre ne redessine pas, pour ne pas refermer une
  liste ouverte (`natureFocus`, `redessinPermis` dans `app.js`, testés par `module/test/app.test.js`).
- Quand il faut redessiner le même écran, **garder la position, les `<details>` ouverts** (retrouvés par leur
  `id` : en donner un à ceux d'une liste filtrable, sinon c'est leur rang qui compte et il change) **et le
  focus** : `rendre()` le rend à l'élément actif (par son `id` ou ses `data-*`), sinon au titre de sa section,
  sinon au titre de l'écran (RGAA 12.8). Après « Passer à … », le bouton disparaît : le focus ne doit pas
  tomber sur le document.
- **Chaque écriture porte ses identifiants** dans l'élément qui la déclenche (`data-examen`,
  `data-critere`…). Ne jamais écrire, après un délai, dans « l'élément affiché », qui a pu changer
  entre-temps : c'est le bug classique du commentaire rattaché à la mauvaise fiche.
- Une seule création à la fois par clé : deux clics rapides ne font pas deux fiches. Attendre les écritures
  en cours avant une transmission.
- **Un échec d'écriture reste visible** jusqu'au prochain succès : repère près de la saisie (« Non
  enregistré : … recommencez », en alerte), gardé dans l'état de la vue pour survivre aux redessins. Un message
  éphémère ne suffit pas ; `core.toast(…, 'erreur')` reste affiché jusqu'à ce qu'on le ferme.

## Voir le nouveau sans recharger : veille, pastilles, changement d'identité

`grist.onRecords` ne signale que la table du widget (Parametres) : les écritures des autres ne se voient qu'à
la relecture périodique (90 s). Pour ce qui doit apparaître vite, le kit a une **veille**
(`veille` dans `projet.config.js`) :
- toutes les N secondes (20 par défaut), relecture des **quelques petites tables du rôle** qui font apparaître du
  nouveau (demandes, dépôts, réponses transmises) ; redessin seulement si elles ont changé. Pas les grosses
  tables : chaque relecture coûte un appel par table ;
- **pastilles des onglets** : une vue déclare `A.pastilles[vue] = { compter, annonce }` (exemple dans
  `vue-exemple.js`). Le nombre s'affiche sur l'onglet (`.pastille-onglet`, doublé d'un texte masqué lu par les
  lecteurs d'écran), se met à jour sans redessiner l'écran, et une annonce (`role="status"`) signale une hausse ;
- **changement d'identité** : la ligne de `Connexions` suit l'annuaire par ses formules. Relue par la veille
  (rôles qui ne lisent que leur propre connexion, et inconnus), elle fait passer un compte accepté à ses
  onglets sans recharger la page (`identiteChangee` : tout relire d'abord, les règles ont changé), et un compte
  désactivé à l'écran d'accès.

## Boutons « précédent » et « suivant » du navigateur (dans tout module)

**Toujours**, module du kit ou non : sans historique, le premier « précédent » fait quitter Grist. Chaque
changement d'écran (`aller(vue, arg)`) pousse une entrée d'historique numérotée (`n`) : « précédent » et
« suivant » (boutons, geste, raccourcis) parcourent les écrans du module, et « précédent » ne sort de Grist
qu'une fois revenu au premier écran. L'entrée est poussée sur **le cadre du chargeur** (`window.parent`, même
origine ; repli sur `window`), avec `replaceState` au démarrage et l'écoute de `popstate` sur ce même cadre.
Pourquoi pas le cadre du module : le chargeur y écrit le module par `document.write`, et Chrome, au retour,
recharge ce cadre au lieu d'y revenir.
- **Écran rendu tel qu'on l'a laissé** : en quittant une entrée, le module note ses arguments, y compris ceux
  changés sur place (filtre, onglet d'une fiche, élément choisi), et son défilement (`pages[n]`) ; « précédent »
  et « suivant » les reprennent.
- **Fenêtre ouverte** : « précédent » la ferme comme Échap et **reste sur l'écran** (le déplacement est annulé
  par `history.go`) ; avec une garde de saisie, une saisie commencée reste dans la fenêtre.
- `aller(vue, arg, { historique: false })` change d'écran sans entrée (le retour lui-même, changement d'identité).
- **Test** (`tests-e2e/parcours.test.js`) : précédent, suivant, place retrouvée, fenêtre fermée sans changer
  d'écran, adresse de Grist inchangée. `history.back()` et `history.forward()` sur la page : le `goBack()` de
  Playwright attend un chargement qui n'arrive pas.
- **Module écrit avant le kit 0.8 ou hors du kit** : reporter `fenHist`, `rangHist`, `pages`, `surHistorique`,
  `memoriser` et `aller` de `kit/module/src/app.js`, puis le test.

**Filtres, recherche et tri ne passent pas par `aller()`** : chaque choix pousserait une entrée d'historique
(le retour défait les filtres un à un) et enverrait le focus au titre (au clavier, chaque flèche d'une liste
déclenche un `change` et fait perdre la liste). Le motif : `etat.arg = { ...etat.arg, [clé]: valeur }`,
`A.memoriser()` (note l'état dans l'entrée courante, `replaceState`), `A.rendre()`, puis focus rendu au filtre
(exemple : `filtre-suivi` dans `vue-exemple.js`). L'action `trier` du kit fait de même ; sans `memoriser`, un
retour depuis une fiche restaure un tri périmé.

**Revenir à la liste par l'onglet parent** : depuis une fiche (vue avec `onglet: 'liste'`), un clic sur l'onglet
surligné rappelait `aller('liste', {})` et perdait filtres et tri : qui traite une à une les fiches d'une liste
filtrée devait refiltrer entre chacune. Une vue de liste déclare `argRetour: () => filtres` (notés à son dernier rendu) ;
`app.js` les reprend quand on vient d'une de ses sous-vues, et repart à zéro depuis un autre onglet.

## Écrans : onglets, titres, états, listes

Retours d'une recette avec le client : l'interface doit dire où l'on est sans le répéter.
- **Sous-vue sous l'onglet de sa liste** : une vue déclare `onglet: '<vue de la liste>'` (`ongletDe()` dans
  `app.js`) ; une fiche ouverte depuis la liste garde l'onglet surligné (`aria-current`) et le titre de la page.
  Sans cela, aucun onglet n'est surligné et l'utilisateur se croit perdu.
- **Pas de titre qui répète l'onglet** : sur un écran d'onglet, le `h2` est `class="sr-only"`. Il reste pour le
  focus au changement d'écran et la structure des titres (RGAA 9.1). Les titres visibles portent une
  information (nom de la fiche, de la séance).
- **Pas de fil d'Ariane à un niveau** : l'onglet surligné et le bouton retour suffisent. Plus bas, un seul lien
  « ← <parent> ».
- **Compteurs d'un tableau de bord** : grouper les statuts selon **qui doit agir** (« À traiter », « En
  cours », « Terminés »), une aide par statut (« à contrôler », « à publier »), le groupe « À traiter » mis en
  avant, les zéros estompés, « / total » sur les cases non nulles. Une rangée uniforme de chiffres ne se lit pas.
- **États et actions séparés** : un cycle (préparation, ouverte, clôturée…) s'affiche en **frise numérotée
  non cliquable** (`ol`, `aria-current="step"`, « (étape actuelle) » masqué), et à côté **une seule action
  principale**, « Passer à « … » », avec un lien d'aspect discret pour revenir en arrière. Dire ce que voient les
  personnes à l'étape actuelle et ce que changera la suivante (le même texte sert à la confirmation). Des
  pastilles d'état à côté de boutons de même forme se confondent.
- **Longues listes de cases** (membres, destinataires) : « Tout sélectionner », « Tout désélectionner » (avec
  confirmation), « Reprendre ceux de <la fiche précédente> » ; cases groupées par catégorie (structure), avec un
  compte « 2 / 4 » et une bascule par groupe ; **une seule écriture** par action. Une nouvelle fiche reprend
  d'office la sélection de la précédente. Afficher l'adresse à côté du nom : des comptes d'essai portent
  souvent le même nom.
- **Tableaux triables** : `core.trier(lignes, cols, etat.arg, defaut)` et `core.enteteTri(cols, etat.arg,
  defaut)`, action `trier` dans `app.js` (exemple : `vue-exemple.js`). Colonnes `[clé, libellé, valeur,
  sens par défaut]` ; bouton dans chaque en-tête, `aria-sort` sur la colonne triée, légende masquée (« les
  boutons d'en-tête trient la liste »). Le redessin se fait sur place (pas d'entrée d'historique) et rend le
  focus au bouton cliqué ; cases vides en fin de liste dans les deux sens ; un export suit l'ordre de l'écran.

## Écrans : retours d'une revue design

Motifs retenus après une revue design complète d'un outil de dépôt et d'évaluation (méthode : `livraison.md`).
- **Hiérarchie des boutons** : **un seul bouton plein par zone d'action** (l'action principale de l'écran, de la
  carte ou de la fenêtre) ; les actions répétées sur chaque ligne ou carte en `.btn.secondaire.petit` ; retour,
  annulation et suppression rare en lien (`.btn.lien`, `.btn.lien.danger`). Trois boutons pleins « Voir » sur
  des cartes font perdre l'action principale de l'écran ; une action d'écriture n'a pas sa place dans un en-tête
  de tableau de lecture (« Rouvrir » sous chaque nom de colonne : la mettre dans une ligne, avec un nom complet).
- **Listes longues en dossiers repliés** : au-delà de quelques fiches, une liste dépliée ne se lit plus (la
  première remplit l'écran). Un `<details class="accordeon" id="…">` par fiche, son **badge d'état** dans le
  résumé (« Prêt », « Il manque … », « Publié le … »), une ligne de synthèse au-dessus (« 30 : 12 prêts, 14
  incomplets, 4 publiés ») et un **filtre** sur ces états. Le badge dit ce qui distingue les fiches, pas ce
  qu'elles ont toutes en commun.
- **Cartes de suivi** : une **barre d'avancement** (`.avancement`, `n / total` lu « n sur total » :
  `<span aria-hidden="true"> / </span><span class="sr-only"> sur </span>`), et sur chaque carte **l'action à
  faire** pour la personne qui la lit : « Commencer », « Reprendre », « Consulter ». **Trier par urgence** (en
  cours, à faire, terminé), pas par date de création. Un bouton qui mène à un écran encore fermé (« Synthèse »
  avant l'ouverture) est une impasse : proposer à la place le geste utile du moment.
- **Aller à l'essentiel** : quand l'action attendue est loin en bas (décision après une longue grille), un état en
  tête d'écran (« Décision à prendre ») et un bouton « Aller à la décision » (`scrollIntoView` + focus sur le
  titre ; pas d'ancre `href="#…"`, qui ajouterait une entrée d'historique hors du mécanisme du module) ; une
  barre « Aller au prochain critère sans réponse » ; à la transmission, chaque manque marqué et le premier
  focalisé (section repliée rouverte d'abord).
- **Libellés d'affichage distincts des valeurs stockées** : une table `valeur → libellé` (« Brouillon » → « En
  cours », « Non commencée » → « À faire ») dans la fonction de badge, rien dans les données. **Ne jamais
  comparer le texte d'un badge** : poser `data-etat="<valeur stockée>"` et le tester. Deux statuts de sens
  différent ne partagent pas la même couleur sur un même écran.
- **Aucun texte de développeur devant un utilisateur métier** : clés techniques sous les libellés (en `title`
  au plus), commandes (`npm run …`), « table X des données brutes », noms de colonnes, mentions de chantier
  (« à fixer », « à confirmer », « posée à la construction ») dans des libellés validés, valeur brute d'un champ
  technique (« Formulaire le 01/10 » : écrire « déposé par le formulaire public le … »). Les libellés de
  `Parametres` se corrigent dans `schema/modele.js` puis sur les documents existants
  (`npm run parametres`) ; une question encore ouverte va dans la liste des arbitrages, pas dans le libellé.
- **Filtres** : sans `aller()` (voir « Bouton retour »), un compteur « 12 sur 80 » quand un filtre réduit la
  liste, et une **liste vide qui le dit** avec « Effacer les filtres » (le tri est gardé). Pas de `role="status"`
  sur un compteur recréé à chaque rendu : il n'est pas annoncé de façon fiable ; le focus rendu au filtre suffit.
- **Erreurs sous le champ, pas en toast** (RGAA 11.10, 11.11) : `<p class="erreur-champ" id="…-err">` sous le
  champ, `aria-invalid="true"` et `aria-describedby` posés seulement quand l'erreur s'affiche, focus sur le
  champ à la validation d'un bouton. Champs obligatoires et facultatifs marqués dans le libellé visible ; un
  `placeholder` n'est pas une étiquette (il disparaît à la saisie).
- **Champ fichier accessible** : jamais `display: none` sur l'`input type="file"` (inatteignable au clavier) ;
  `<label class="btn secondaire petit">Ajouter<span class="sr-only"> : <pièce></span><input type="file"
  class="sr-only" data-action-fichier="…"></label>`, contour par `label.btn:focus-within` (`ui.css`). Des
  boutons « Ajouter » répétés ont chacun leur nom complet.
- **Saisie assistée avec création à la volée** (structure, organisme, catégorie) : `<input list="…">` et un
  `<datalist>` du référentiel ; à l'enregistrement, la valeur est comparée sans accents ni casse au libellé et
  au code ; inconnue, l'élément est créé dans le référentiel puis rattaché (une seule création par libellé),
  et la ligne enregistrée est signalée. Placeholder court (« Choisir ou saisir ») : il est tronqué dans une
  colonne étroite. Une liste déroulante de 200 entrées, ou un référentiel à compléter d'abord dans un autre
  écran, ralentit tout.
- **Ajout dans une liste** : `.note.succes` qui dit ce qui vient d'être fait et la suite (« message
  d'invitation proposé »), ligne ajoutée surlignée (`tr.ligne-nouvelle`).
- **Lecture seule lisible** : pas d'`opacity` sur un choix fait (contraste), le choix gardé en couleurs et les
  autres estompés par des couleurs pleines ; boutons qui n'ont plus d'effet retirés (pas laissés actifs).
- **CSS de retouche en fichiers séparés** : pour paralléliser des correctifs par zone (plusieurs agents, sans
  conflit d'édition), chaque zone dépose `module/src/retouche-<zone>.css` ; `build.js` les charge **en dernier**
  (après `ui.css` et les feuilles du projet) : à spécificité égale, ils l'emportent. Chaque règle porte en
  commentaire le constat qu'elle corrige ; les fusionner dans les feuilles du projet une fois la recette passée.

## Stabilité de la mise en page et taille du cadre

- **Le cadre du widget est bien plus petit que la fenêtre** : Grist prend environ 290 px en largeur et 125 px en
  hauteur, panneaux ouverts (barre et titre de section en haut, panneau de gauche, marges, barre de
  défilement ; le cadre commence à 102 px du haut et 266 px de la gauche). Une fenêtre de 1 366 × 768 donne un
  cadre de 1 075 × 641 ; une fenêtre de 900 × 800, un cadre de 609 × 673. Mesuré : bandeau, onglets et barre
  d'action collée prenaient 28 % du cadre à 1 366 × 768, et 45 à 53 % à 900 × 800. Choisir une **taille de
  cadre de référence** pour l'écran étroit (par exemple 626 × 815), y dessiner les planches (`arbitrages.md`),
  prévoir un repli de la mise en page sous 860 px de large.
- **Lien du document avec `?style=singlePage`** (P majuscule) : Grist masque ses panneaux et le cadre gagne en
  largeur (de 1 109 à 1 349 px sur un écran courant) (`livraison.md`).
- **Pas de barre collée au bas d'un cadre réduit** : elle mange de la hauteur ; l'action principale va en fin de
  contenu (« Formulaires et fiches de saisie », parcours d'un répondant).
- **Redessin sans saut** (motif à porter selon le projet) : avant de redessiner le même écran, noter un
  **repère** (un élément visible dans la moitié haute, hors des éléments collants) et sa position, puis rétablir
  le défilement pour qu'il reste à la même place : un champ qui apparaît plus haut ne déplace plus la page.
  Ajouter une réserve en bas de page le temps du redessin (la page ne se raccourcit pas sous le lecteur), rendre
  aussi les défilements internes (colonnes, listes) et le focus. Un seul redessin par choix : deux redessins de
  suite (la partie, puis l'écran entier au retour de Grist) perdaient défilement et focus. Décider de redessiner
  en comparant les données, pas les arguments sérialisés.
- **Éléments collants** : calés sur leur place naturelle (`top` égal à leur position sans défilement), jamais
  plus hauts que l'écran ; `overscroll-behavior: contain` sur une colonne qui défile seule ;
  `html { scrollbar-gutter: stable }`, pour que l'apparition de la barre de défilement ne décale rien.
- **Place réservée pour ce qui apparaît** : repères « à remplir », messages et état d'enregistrement ont une
  place fixe ; les captures des guides gardent leurs dimensions (`vue-aide.js`) ; l'onglet courant passe en gras
  sans pousser ses voisins (`core.libelleOnglet`, `.lib-onglet`).
- **Focus clavier jamais caché** sous le bandeau ou une barre collée : `scroll-padding-top` et
  `scroll-padding-bottom` à la hauteur des éléments collés.
- Contrôle : `livraison.md`, « Tests », stabilité de la mise en page.

## Formulaires et fiches de saisie

Règles d'un consultant, appliquées et validées sur une fiche de saisie en plusieurs étapes. Composants :
`kit/module/src/fiche.js` (`L.fiche`) ; styles : `ui.css`, section « formulaires ».

**Règles**
- **Pas de texte qui explique le métier** : ni « À faire : … », ni description de groupe, ni note « lecture seule tant
  que… ». Des données et des repères seulement ; une aide devient au plus un **exemple dans le champ vide**
  (`exemple` → `placeholder`, qui n'est pas une étiquette). Exceptions : la consigne de réponse d'une question
  et la consigne de minimisation, une phrase sous le champ (`c.consigne`, `fiche.js`).
- **Champs nets** : groupes titrés, sans description ; **jamais un champ court à côté d'une zone de texte** (hauteurs
  inégales) : des champs courts en ligne, ou des zones de texte entre elles ; seule exception voulue, la note à côté
  de sa justification. **Pas de barre de couleur épaisse** (bord gauche de 3 px) : cadre fin et fond teinté ; sections
  sans cadre, séparées par des filets.
- **Repère « à remplir »** sur le libellé d'un champ requis vide ; il disparaît une fois le champ rempli.
- **Une tâche par écran** : une section de la fiche à la fois.
- **Navigation interne plus en avant que la navigation entre fiches** : la colonne des sections reste visible ; pour
  quitter la fiche, **un seul bouton « ← Retour à la liste »**, pas de précédent / suivant d'une fiche à l'autre (la
  séance projetée, qui suit un ordre du jour, reste l'exception).
- **En-tête fin à hauteur fixe** (64 px) : un en-tête qui se resserre au défilement « fait bug ».
- **Deux niveaux de navigation qui ne se ressemblent pas** : onglets du module horizontaux et soulignés ; navigation
  de la fiche verticale, en colonne, lien actif sur fond teinté.
- **Boutons de taille normale, au plus près de ce qu'ils font** : l'action d'une étape dans l'en-tête de sa section
  (« Terminer l'étape »), une action rare en lien dans le pied (« Clore… »), aucune action dans l'en-tête de la fiche.
- **Contenu borné et centré** sur grand écran (section de 720 px au plus, ensemble de 1 400 px au plus) : pas de
  tiers d'écran vide.
- **Accessibilité** : texte à 4,5:1 au moins et de 12 px au moins ; bordure des champs à 3:1 ; cibles de 24 px au
  moins ; pictogrammes en SVG `aria-hidden="true"`, jamais un émoji ni un caractère Unicode en guise d'icône (la
  flèche « ← » d'un libellé reste du texte, masquée aux lecteurs d'écran).

**Composants** (`const F = L.fiche`)

| Composant | Appel | Ce qu'il fait |
|---|---|---|
| Champ | `F.champ(c, valeur, { lecture, erreur })` | Libellé relié, `data-col`, zone d'erreur `err-<col>` masquée ; `c.type` : `texte`, `zone`, `nombre`, `liste`, `choix`, `segments`, `note`, `interrupteur`, `case` ; `zeroVide: true` pour une colonne numérique ou une référence (vide = 0 dans Grist) |
| Repère | `requis: true`, et au besoin `repere: '<mot>'` | « à remplir » tant que vide (« <mot> · à remplir ») ; `F.majRepere(el)` le met à jour après une écriture sans redessin |
| Consigne | `c.consigne` (texte : consigne de réponse) ; sous une zone de texte, le paramètre `consigne_champs_libres` s'y ajoute ; `consigne: false` retire tout | Paragraphe `consigne-champ` sous le champ, relié par `aria-describedby` ; rien si tout est vide |
| Segments | `type: 'segments', valeurs: [3 à 5 valeurs]` | Boutons radio dans un `fieldset` ; le premier, « — », efface (lu « Non renseigné ») ; une valeur hors liste est montrée « (hors liste) », jamais effacée |
| Note | `type: 'note'` (`max`, 10 par défaut), `F.paire(note, justification)` | « / 10 » visible, « (note sur 10) » lu ; la justification à côté |
| Interrupteur | `type: 'interrupteur'` | Case à cocher `role="switch"` |
| Groupes | `F.groupe(titre, corps)`, `F.ligne(...champs)` | Groupe titré (h4), sans cadre ; champs courts en ligne |
| En-tête | `F.tete({ titre, sousTitre, statuts, retour })` | Hauteur fixe, collé sous les onglets ; un seul bouton (`data-action="retour"`) |
| Navigation | `F.nav({ groupes, courante, pied })`, `F.avancement(libellé, n, total)` | Colonne ; étapes en `ol` : pastille faite / en cours / à venir, état dit en texte, trait entre les pastilles ; à droite date, durée, « n à remplir » ou compte ; `aria-current="page"` ; pictogrammes SVG pour les autres liens |
| Section | `F.section(cle, F.enteteSection(titre, état, action) + … + F.piedSection({ prec, suiv, milieu }))` | Titre h3 focalisé au changement de section, sans contour ; sections voisines de la même fiche en pied |
| Fiche | `F.page({ tete, nav, section, rail })` | Contenu borné et centré ; rail facultatif masqué sous 1 240 px ; une colonne sous 760 px ; rien ne colle en petite hauteur (zoom) |

Changer de section passe par `aller()` (action `section`) : une entrée d'historique par section, et le focus va au
titre de la section quand la vue déclare `titre: F.titreSection()` (`app.js` : `vue.titre(avant)` donne le titre à
viser d'après l'écran quitté). `--h-fiche` (hauteur de l'en-tête, 0 quand il ne colle pas) est tenu par `app.js` :
rien de focalisé ne passe dessous. Vue type, ouverte depuis l'onglet `liste` :

```js
const F = L.fiche, e = C.etat;
const SECTIONS = [
  { cle: 'examen', libelle: 'Examen', champs: [{ col: 'Avis', lib: 'Avis', type: 'zone', requis: true }] },
  { cle: 'decision', libelle: 'Décision', champs: [{ col: 'Urgence', lib: 'Urgence', type: 'segments', valeurs: ['Basse', 'Normale', 'Haute'] }] },
];
A.vues.fiche = {
  onglet: 'liste',            // onglet surligné, cible de « ← Retour à la liste » (filtres gardés : argRetour)
  titre: F.titreSection(),    // focus sur le titre de la section quand on change de section dans la même fiche
  rendre() {
    const d = (e.doc.Dossiers || []).find(x => x.id === e.arg.id);
    const k = SECTIONS.findIndex(s => s.cle === d.Phase);                    // étape en cours (données)
    const i = Math.max(0, SECTIONS.findIndex(s => s.cle === (e.arg.section || d.Phase))), x = SECTIONS[i];
    const manque = s => s.champs.filter(c => c.requis && (d[c.col] === null || d[c.col] === '')).length;
    return F.page({
      tete: F.tete({ titre: `n° ${d.id} · ${d.Objet}`, statuts: badge(d.Statut) }),
      nav: F.nav({ courante: x.cle, groupes: [{ titre: 'Étapes', etapes: true, liens: SECTIONS.map((s, j) =>
        ({ cle: s.cle, libelle: s.libelle, etat: j < k ? 'fait' : j === k ? 'cours' : 'avenir', manque: manque(s) })) }] }),
      section: F.section(x.cle, F.enteteSection(x.libelle, '', i === k ? '<button type="button" class="btn" data-action="terminer">Terminer l’étape</button>' : '')
        + x.champs.map(c => F.champ(c, d[c.col])).join('')
        + F.piedSection({ prec: SECTIONS[i - 1], suiv: SECTIONS[i + 1] })),
    });
  },
};
// Saisie sans redessin : le repère suit sur place ; les compteurs de la navigation, au rendu suivant
A.actions.saisie = el => C.maj('Dossiers', e.arg.id, { [el.dataset.col]: F.valeur(el) }, { rendre: false })
  .then(() => { F.majRepere(el); C.signalerEnregistre(el.closest('.segments') || el); });
```

**Parcours d'un répondant (questionnaire long ; motif, non fourni par le kit)**

Le kit garde des onglets par rôle (`projet.config.js`) ; pour un questionnaire long, le motif suivant a été
retenu sur planches (`arbitrages.md`). Le choisir de même, puis adapter les tests (`livraison.md`, « Quand la
navigation change »).
- **Pas d'onglets pour le répondant** : tout est un parcours. Un **point d'entrée** s'affiche à chaque
  ouverture, hors des étapes, avec un seul bouton « Reprendre à l'étape N » (la première étape incomplète) ; on
  n'y revient pas depuis le parcours. Puis les **étapes** à la suite (parties du questionnaire, pièces jointes,
  envoi), sans regroupement en blocs : « N étapes faites sur M » (étapes obligatoires seulement), marque
  « Facultatif » sur les étapes facultatives, état « À compléter » pour une étape non commencée. Une question
  qui oriente le parcours reste à sa place dans les étapes, pas sur l'accueil. La liste des étapes est une
  navigation (liens), distincte de la frise d'états d'un cycle.
- **Navigation** : un lien « Précédent » au-dessus du titre de l'étape, un bouton « Suivant » à la fin, **aucune
  barre fixe**, sur tous les écrans, étroits compris. Sous 860 px, la liste des étapes se replie en une ligne
  collée sous le bandeau (jauge, compte, « Toutes les étapes », qui ouvre la même liste par-dessus la page ;
  Échap la referme). Pour un questionnaire, cela remplace `F.piedSection` (précédent et suivant ensemble en
  pied).
- **Aide en panneau latéral** : `C.fenetre(titre, contenu, { cote: true, boutons: [] })` (pleine hauteur, croix,
  focus gardé dans le panneau) ; l'aide se lit sans quitter l'étape.
- **Champ prérempli depuis le compte** (courriel connu par la ligne de connexion) : modifiable, écrit **une
  seule fois**, à l'affichage de l'étape qui le demande, s'il est vide et si la réponse est modifiable. Le ranger
  avec les questions préremplies : une étape ne doit pas passer pour commencée du seul fait du préremplissage
  (sinon « À compléter » disparaît).
- **« Ne sait pas »** (ou « Non connu ») sur toute question technique obligatoire, en réponse exclusive : la
  cocher décoche le reste, et inversement.
- **Envoi** : un commentaire facultatif et une case « Nous certifions que la réponse est complète » ; ni nom ni
  date à ressaisir.
- **Libellés des choix** : reformuler une question peut rendre bancals les choix du document du client ; une
  table `valeur → libellé affiché` dans la vue, la valeur enregistrée inchangée (`donnees.md`, « Valeurs des
  choix gelées à l'ouverture »).
- **Données personnelles à l'écran** : une mention courte (paramètre `mention_coordonnees` : qui voit les
  coordonnées, combien de temps elles sont gardées, que le destinataire d'un export ne les reçoit pas) dans un
  encadré « Vos coordonnées » à côté des questions de coordonnées, avec un lien vers la notice
  (`data-action="voir-guide" data-cle="confidentialite"`) ; la consigne de minimisation sous chaque zone de
  texte libre (`fiche.js`) et en tête des pièces jointes (`C.param('consigne_pieces_jointes')`). Ces paramètres
  sont vides par défaut (rien ne s'affiche) et leurs textes validés par le client. **Jamais deux rappels sur le
  même écran.** À la **première arrivée** d'un compte, un encadré à côté du point d'entrée ; ensuite la notice
  reste dans l'aide. La première arrivée se lit dans Connexions (au plus une ligne à l'adresse du compte :
  celle de l'ouverture en cours), sans table de plus. Un remplacement du document vide ce journal : tout le
  monde repasserait en première arrivée (déduction non vérifiée).

## Saisir en lisant une pièce

Quand la saisie se fait en lisant les pièces du dossier (grille de notation, contrôle de complétude), la pièce
s'affiche **dans la page, à côté de la saisie** : la colonne de droite s'élargit et affiche l'aperçu (`lirePiece`,
blob dans un `<iframe>` ou une `<img>`), la liste latérale se replie, les attendus restent dessous ; boutons
« Ouvrir dans un onglet » et « Fermer le document ». Une fenêtre modale (`C.fenetre`) masque la saisie et oblige
à noter de mémoire : la garder pour l'écran étroit (moins de 760 px) et les consultations ponctuelles. L'état
du document ouvert (identifiant, adresse blob) se garde dans la vue, pour qu'un redessin le rouvre ;
`URL.revokeObjectURL` à la fermeture.

## Écrans de décision et de pilotage

- **Acte lourd** (décision d'une commission, refus, changement de rôle) : jamais écrit au `change` d'un bouton
  radio ou d'un `<select>`. Le choix est gardé dans l'état de la vue (il survit aux redessins), un bouton
  « Enregistrer la décision » vérifie (motivation exigée pour un refus ou une suspension), montre un
  récapitulatif (`C.fenetre` : dossier, décision, motivation, statut qui en résulte, décision remplacée), puis
  écrit en une fois. Un rôle : confirmer à chaque changement, revenir à l'ancienne valeur si l'on annule (les
  flèches sur un `<select>` fermé le modifient sans qu'on le déplie).
- **Accueil d'un rôle** : en tête, la **prochaine action** (une seule, en bouton plein, choisie par urgence : séance
  en cours, demandes d'accès, dossiers à contrôler, commission à ouvrir…), les suivantes repliées ; un repère de
  parcours (frise des étapes, avec le nombre en attente à chaque étape) ; des **accès rapides** aux écrans les
  plus utilisés (synthèse de la dernière commission, évaluations à faire) ; les compteurs par statut en dessous.
  Un seul bouton plein par écran.
- **Réunion projetée** (séance de commission) : écran fait pour la salle. En tête, ce qui demande discussion
  (recommandations différentes, rédhibitoires, désaccords, groupés par motif, avec le niveau et le commentaire
  de chaque membre) ; juste après, la **carte complète des critères, ouverte** (critère × membre : c'est la
  partie que la commission lit le plus ; ne jamais la replier) ; la décision **fixe à côté** (colonne de droite
  collante), jamais en bas après 29 lignes ;
  « ← Précédent · Dossier 3 sur 12 · Suivant → » dans l'ordre de la commission ; un mode **Projeter** (plein
  écran si le cadre l'autorise, texte agrandi, sans onglets ni actions d'administration, Échap pour sortir).
- **Connexion depuis le widget** (bouton « Se connecter » du visiteur sans compte ou du compte non reconnu) :
  reprendre la forme du lien « Se connecter » de Grist lui-même, à relever sur l'instance, c'est-à-dire une
  connexion au niveau de l'organisation : `<origine>/o/<org>/login?next=<chemin du document relatif à
  l'organisation, requête comprise>` (par exemple `next=/doc/<urlId>?style=singlePage`) ; sans `/o/<org>` dans
  l'adresse, `<origine>/login?next=<chemin>`. `core.lienConnexion(adresse)` du kit la calcule. `next` n'est
  **jamais l'adresse complète** : une instance la colle derrière son domaine (`https://<instance>/https://…`, page
  introuvable), une autre répond 404. Le lien s'ouvre dans un nouvel onglet (`target="_blank" rel="noopener"`,
  annoncé). Adresse : le paramètre `lien_document`, relu sur l'instance après chaque livraison ; un paramètre
  copié d'un autre document, ou qui a perdu sa requête, renvoie ailleurs. **Changement en 0.11** : l'adresse ne
  vient plus du jeton du widget, et le lien n'est plus en `target="_top"`. Le `baseUrl` du jeton finit en
  `/api/docs/<docId>` : il ne donne ni l'adresse fixe du document ni `?style=singlePage`.

## Pièces jointes

**Méthode** (`core.lirePiece`) :
- jeton du widget **en lecture seule** (`getAccessToken({ readOnly: true })`) ;
- `fetch(baseUrl + '/attachments/<id>/download?auth=…', { credentials: 'omit' })` ;
- **lire le statut** avant `blob()` ;
- aperçu dans la page par `URL.createObjectURL`.

Pour les métadonnées (`core.infosPiecesJointes`) ou les vignettes, demander aussi un jeton **en lecture seule**
(`getAccessToken({ readOnly: true })`) et lire `/attachments/<id>?auth=…` pièce par pièce, en gardant les noms
en cache.

**Ne jamais mettre le jeton dans un `href`.** S'il était en écriture, il donnerait accès en écriture ; même en
lecture seule, il reste dans le DOM et l'historique du navigateur et expire au bout de quelques minutes : pour
télécharger ou prévisualiser une pièce au clic, passer par `core.lirePiece` (fetch `blob` + `URL.createObjectURL`).

Pour un envoi (`POST /attachments?auth=…`), l'en-tête `X-Requested-With: XMLHttpRequest` est exigé :
sans lui, Grist répond 401, que le navigateur affiche « Failed to fetch ».

**Diagnostic d'un aperçu qui échoue** (« CORS », « Failed to fetch », « le serveur ne répond pas ») :

| Symptôme | Cause | Remède |
|---|---|---|
| Tout marche en navigation normale, rien en navigation privée | La navigation normale est connectée en **propriétaire**, qui passe outre les règles | Tester sous le compte concerné, en local (connexion de test) |
| **403** `Cannot access attachment` (ou 404 `Cannot access cell` avec l'indication de cellule) | Refus légitime : la ligne n'est pas lisible par ce compte (rattachement manquant) | Corriger les données ou la règle. **Ne pas ouvrir la table** |
| Requête sans statut, « Failed to fetch », `net::ERR_FAILED`, **en local seulement** | Protection « réseau local » de Chrome : chargeur public et Grist sur localhost | Chargeur local (voir plus haut) |
| 403 `Credentials not supported for cross-origin requests` | Requête envoyée avec des cookies (`credentials: 'include'`) ou un en-tête `Authorization` | `credentials: 'omit'`, jeton en paramètre |
| 500 `Store '…' is not a valid and available store` | Document importé d'une instance à stockage externe | `reprise.md` |

Le stockage externe ne change rien en fonctionnement normal : Grist lit le fichier côté serveur et le renvoie,
sans redirection. Grist sert les fichiers avec `Content-Security-Policy: sandbox`, et Chrome refuse d'afficher
un PDF dans un cadre à cette adresse : passer par un blob.

## Sécurité et qualité

- **Échapper tout texte** venant du document avant de l'insérer en HTML : réponses, guides, et contenus saisis
  par des tiers dans un export (`html.escape` côté formule).
- **Export CSV** : une réponse qui commence par `=`, `+`, `-`, `@`, une tabulation ou un retour chariot devient
  une formule dans le tableur du client (un lien peut y envoyer les cellules voisines à un tiers).
  `core.csv(entetes, lignes)` la préfixe d'une apostrophe, met entre guillemets ce qui contient séparateur,
  guillemet ou retour à la ligne, laisse les nombres tels quels (virgule décimale) et ajoute l'indicateur UTF-8
  pour le tableur. Les exports XLSX en cellules texte ne sont pas concernés.
- Bibliothèques externes : version figée **et empreinte SRI** (`integrity`) ; sinon le code chargé agit avec
  les droits de chaque utilisateur. Éviter les versions npm abandonnées (SheetJS : prendre `cdn.sheetjs.com`).
- **CSS préfixé ou vérifié.** Une classe réutilisée casse la mise en page. La racine du module porte la classe
  `.formulaire` : aucune autre règle ne doit viser `.formulaire` ou `.formulaire label`. Même piège entre deux
  écrans du projet : une classe générique (`.etapes`) définie pour l'accueil en grille a déformé la frise
  d'une autre page. Chercher la classe dans tous les CSS avant de la réutiliser.
- Tester dans un vrai navigateur (Playwright, Chrome installé : `tests-e2e/`), rôle par rôle. Les outils
  attendent que le module soit **prêt** (`Formulaire.core.etat.vue`) : le HTML du widget s'affiche avant
  que son code ait fini de démarrer.
- Les réseaux de collectivités filtrent parfois les CDN et les fonds de carte : prévoir un fonctionnement
  dégradé (le module marche sans carte).

## Accessibilité (RGAA 4.1)

Ce que le kit fait déjà :
- langue `fr` et titre de page par écran (8.3, 8.5) ;
- focus sur le titre à chaque changement d'écran ;
- fenêtres modales : focus placé, maintenu, rendu à la fermeture, fond `inert` (7.1, 12.8) ; panneau latéral
  (`cote: true`) avec une croix nommée « Fermer » ; contenu qui défile sous des boutons toujours visibles ;
  fenêtre sans bouton focalisée elle-même ;
- messages en `role="status"` (7.5) ;
- liens qui ouvrent une nouvelle fenêtre annoncés (13.2) : `core.signalerNouvellesFenetres(el)`, appelé après
  chaque rendu et dans `fenetre()`, ajoute à tout `a[target=_blank]` un texte masqué « (nouvelle fenêtre) » et la
  classe `nouvelle-fenetre` (pictogramme ↗ en CSS) ;
- en-têtes de colonne `th scope="col"` (5.7), guides Markdown compris ;
- en-têtes de tableau qui passent à la ligne sous 760 px, classe `.defil` pour un tableau large (10.4) ;
- focus rendu après un redessin du même écran (12.8) ; enregistrement annoncé (`signalerEnregistre`) ;
- en-tête qui **ne colle plus** en petite largeur ou petite hauteur (zoom à 200 %, `max-width: 760px` ou
  `max-height: 560px`) et `--h-entete` remis à 0 ; onglets qui **passent à la ligne** au lieu de défiler sans
  signe visible ; contour de focus des onglets dessiné à l'intérieur (pas rogné) ;
- en-têtes de tableau collés **sous** l'en-tête fixe (`top: var(--h-entete)`), statiques dans un `.defil` (le
  collage y est sans effet et le décalage descendrait la ligne d'en-tête dans le tableau) ;
- bordure des champs à au moins 3:1 (`--c-bordure-champ`, 3.3 ; `--c-bordure` reste aux cartes) : un thème qui
  redéfinit la règle des champs avec `--c-bordure` (souvent #DDD, 1,4:1) la casse, vérifier l'ordre des feuilles ;
  bordure d'erreur `aria-invalid` qui l'emporte ;
- champ fichier focalisable dans son `label.btn`, accordéons `details.accordeon`, sommaire « Dans ce guide »
  repliable (replié sous 860 px, sans `display: none` : 10.4) ;
- formulaires (`fiche.js`) : navigation de la fiche avec `aria-current="page"` et état des étapes dit en texte,
  segments en boutons radio dans un `fieldset`, interrupteur `role="switch"`, note « sur 10 » lue, titres focalisés
  par programme sans contour (`:is(h2, h3)[tabindex="-1"]:focus { outline: none }`), texte tertiaire
  (`--c-texte-3`) à 4,5:1 sur les trois fonds, liens de pied et boutons de tri d'au moins 24 px de haut.

À faire dans chaque écran :
- une étiquette pour chaque champ, `aria-label` dans les tableaux (11.1) ;
- `fieldset` et `legend` pour les boutons radio (11.5) ;
- `aria-pressed` et `aria-expanded` pour les bascules ;
- motif `tablist` pour les onglets (7.1) ;
- `th scope="col"` sur chaque en-tête de colonne ; `th scope="row"` pour l'en-tête d'une ligne (5.7) ;
- tout tableau qui peut dépasser la largeur dans `<div class="defil">` : il défile seul, pas la page.

Motifs utiles :
- **Cellule codée** (abréviation, pastille de couleur, pictogramme) : l'abréviation visible est masquée aux
  lecteurs d'écran, le libellé complet est lu à sa place :
  `<span aria-hidden="true">P</span><span class="sr-only">Partiellement</span>`. Même chose pour un
  pictogramme qui porte un sens (« avec commentaire »).
- **Bouton icône** : `aria-label` explicite, qui dit l'action et son objet (« Commenter : question 12 »), et, si
  la place le permet, un libellé visible court à côté de l'icône (pictogramme SVG puis « Commenter » ; jamais un
  émoji ni un caractère Unicode en guise d'icône : `F.picto`) ; icône en `aria-hidden="true"`. Un `title` seul ne
  suffit pas. Le nom accessible **contient le texte visible**, au début
  (« Non att. (non atteint) », pas « Non atteint » seul ; WCAG 2.5.3, RGAA 6.1) : sinon la commande vocale échoue.
  Une bascule garde un nom fixe ; son état passe par `aria-expanded` ou `aria-pressed`.

Contrôles :
- sommaire : `node tests-e2e/rgaa.js` (axe-core, WCAG 2.1 A et AA, sur les onglets de chaque rôle) ;
- **zoom à 200 %** (10.4) : `node tests-e2e/zoom.js`. Une fenêtre de 640 px de large équivaut à un écran de
  1280 px zoomé à 200 % ; pour chaque écran, le script compare la largeur du contenu du module (`scrollWidth`)
  à sa largeur visible et cite les éléments qui dépassent. Ajouter les écrans hors onglets (fiche, fenêtre)
  propres au projet. Les regarder aussi : un texte coupé ne se mesure pas ;
- ce qu'aucun outil ne voit : un parcours au clavier seul, un lecteur d'écran (NVDA et Firefox).
