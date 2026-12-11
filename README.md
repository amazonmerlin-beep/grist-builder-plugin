# grist-builder

Plugin Claude Code pour mener un projet de **formulaire, d'enquête ou d'outil métier sur Grist**, du besoin du
client à la livraison du document : diagnostic de l'entrée, reprise d'un document existant, estimation en jours,
arbitrages, construction, tests, guides, livraison `.grist`. Claude fabrique ; le consultant pilote le client.

## Installer

Dans Claude Code :

```
/plugin marketplace add amazonmerlin-beep/grist-builder-plugin
/plugin install grist-builder@grist-builder
```

Ou en ligne de commande :

```
claude plugin marketplace add amazonmerlin-beep/grist-builder-plugin
claude plugin install grist-builder@grist-builder
```

Mettre à jour : `claude plugin marketplace update grist-builder`, puis `claude plugin update grist-builder@grist-builder`.

## Utiliser

Décrire le projet à Claude (« le client veut faire remplir un questionnaire de 45 questions à ses 40
antennes… », avec ses documents) : le skill se charge, pose le diagnostic, estime, puis guide les phases.

Pour la construction, il faut sur le poste : **Node 20+**, **Docker** et **Google Chrome** (tests). Claude
vérifie et le signale s'il en manque.

## Contenu

| Où | Quoi |
|---|---|
| `plugins/grist-builder/skills/grist-builder/SKILL.md` | Point d'entrée : phases, signaux d'alerte |
| `…/references/` | Cadrage, estimation, arbitrages, MCP Grist, widget, permissions, données (dont formulaire public par script), reprise d'un document existant, livraison |
| `…/kit/` | Socle testé : Grist local et chargeur local du widget, construction scriptée (formulaire public compris), identité et règles d'accès (visiteur sans compte, identité de secours), squelette du module (relecture ciblée, veille et pastilles, bouton retour, pièces jointes, fenêtres accessibles et panneau latéral, composants de formulaire, export CSV neutralisé, consignes sous les champs), tests par rôle dans Chrome par défaut, contrôles RGAA et zoom, captures des écrans, règles appliquées à un document existant, partage nominatif (simulation par défaut), guides et notice de confidentialité, jeu d'essai, livraison |
| `docs/specs/` | Spécification |
| `docs/tests/` | Scénarios de vérification du skill, sans et avec |

Étalon des estimations : une enquête de 100 questions, 5 rôles, suivi, relances, synthèse, carte et guides
(mission de référence) = 2 jours de production à partir d'une entrée mûre.

## Contribuer

Issues et pull requests bienvenues : https://github.com/amazonmerlin-beep/grist-builder-plugin/issues. Le skill
propose lui-même, une fois et avec votre accord, d'en ouvrir une après un défaut corrigé ou une idée
réutilisable (section « Contribuer au plugin » de `SKILL.md`). Contenu généralisé : jamais de données, noms,
adresses ou identifiants d'un client. Licence MIT.

## Nouveautés 0.11.0 (visiteur sans compte, parcours du répondant, données personnelles, 11/12/2026)

- **Droits** (`references/permissions.md`, kit) : entité non vide, rôle effectif contrôlé, rôles connus, défaut
  sans condition vide, visiteur sans compte refusé partout sauf les paramètres publics.
- **Identité** : écran « Connectez-vous » et lien de connexion au niveau de l'organisation, identité de secours
  en « Voir en tant que ».
- **Écrans** (`references/widget.md`) : parcours d'un répondant sans onglets ni barre fixe (motif), taille réelle
  du cadre, stabilité de la mise en page, état d'enregistrement durable, fenêtre en panneau latéral, export CSV
  neutralisé.
- **Données personnelles** (`arbitrages.md`, `livraison.md`, gabarit de notice) : agrégats par défaut pour une
  enquête, export tiers sous seuil, durées et purge, notice relue contre le produit, mention et consignes en
  paramètres.
- **Document en service** (`livraison.md`) : remplacement ou mises à jour gardées par l'ancienne valeur, contrôle
  d'écart.
- **Questionnaire qui évolue** (`donnees.md`, `cadrage.md`) : nouvelle version du document du client, parties
  retirées, choix gelés, surcouche de textes, rédaction des questions.
- **Poste** : Node 20 ou plus, Grist local sur 127.0.0.1 (connexion forcée réglable), clés de test par instance.

## Nouveautés 0.10.0 (revue approfondie, 13/11/2026)

- **Pièces jointes** : jeton en lecture seule pour les métadonnées, en écriture pour l'envoi seulement.
- **Contrôle des règles** : `schema/acces.test.js` signale une règle `+U` en `rec.` seul quand une colonne
  d'entité ou de référence reste modifiable.
- **Actions déléguées** : `garder()` affiche l'échec d'une action déléguée.
- **Références** : `+CRD` en `rec.` et `+U` en `newRec.`, condition non vide sur `*`, contrôles de dérive du
  schéma, suites E2E en séquentiel.

## Nouveautés 0.9.0 (formulaires ergonomiques, 14/10/2026)

- **Formulaires et fiches de saisie** (`references/widget.md`) : règles d'un consultant validées sur une fiche en
  plusieurs étapes (pas de texte qui explique le métier, exemple dans le champ vide, groupes titrés, repère « à
  remplir », une section à la fois, en-tête fin à hauteur fixe, un seul « ← Retour à la liste », deux niveaux de
  navigation distincts, contenu borné et centré, seuils d'accessibilité).
- **Composants du kit** (`kit/module/src/fiche.js`, section « formulaires » de `ui.css`) : champs (texte, zone,
  nombre, liste, choix, boutons segmentés, note sur 10, interrupteur, case), en-tête de fiche, navigation par
  étapes en colonne, section et pied ; focus sur le titre de section au changement de section (`vue.titre`). Tests
  unitaires (`module/test/fiche.test.js`).
- **Retouches du socle** : messages sans barre de couleur épaisse, texte tertiaire à 4,5:1, pastille d'onglet à 12 px,
  boutons de tri de 24 px ; en-tête de `ui.css` rendu générique.

## Nouveautés 0.8.0 (retours d'une mission, 13/10/2026)

- **Précédent et suivant du navigateur, dans tout module** (`references/widget.md`, kit) : écran rendu tel qu'on
  l'a laissé (arguments et défilement notés en le quittant), fenêtre ouverte fermée sans changer d'écran ; test
  du kit étendu (suivant, place, fenêtre).
- **Ordre de saisie** (`references/donnees.md`, `cadrage.md`) : aucune question ne s'appuie sur une réponse
  demandée plus loin ; correction par une vraie question à sa place, ou remontée au cadrage.
- **Tables calculées** (`references/permissions.md`) : jamais lisibles comme un référentiel ; lignes publiées,
  colonnes de détail fermées, test par rôle.
- **Mise à niveau d'un projet antérieur au kit** (`references/livraison.md`) : historique, chargeur local et
  Chrome par défaut, attente du module prêt, droits table par table, ordre de saisie.

## Nouveautés 0.7.0 (séance et parcours d'une mission de migration, 12/10/2026)

- **Écrans de décision et de pilotage** (`references/widget.md`) :
  - acte lourd (décision, refus, rôle) : choix gardé, vérification, récapitulatif, une seule écriture ; rôle confirmé ;
  - accueil d'un rôle : une prochaine action, des accès rapides, puis les compteurs ;
  - réunion projetée : à discuter d'abord, carte des critères ouverte, décision fixe à côté, mode « Projeter ».
- **Connexion depuis le widget** : `next` en chemin relatif, adresse du document ouvert (une instance hébergée
  cassait le retour avec une adresse complète).

## Nouveautés 0.6.0 (revue d'interface d'une mission de migration avec impeccable, 12/10/2026)

- **Saisir en lisant une pièce** : la pièce s'affiche dans la page, à côté de la grille, et non dans une
  fenêtre qui masque la saisie (`references/widget.md`).
- **Échec d'écriture visible** : il reste affiché près de la saisie jusqu'au succès suivant ; les messages
  d'erreur du module ne disparaissent plus seuls (bouton « Fermer »).
- **Nettoyer le CSS sans régression** : `outils/styles/releve.js` et `comparer.js` comparent les styles
  calculés de chaque élément, onglet par onglet et rôle par rôle, avant et après (`references/livraison.md`).

## Nouveautés 0.5.0 (revue design d'un projet client, 01/10/2026)

- **Écran à jour après un choix** : une case, un bouton radio, une liste ou un champ fichier redessine l'écran
  après sa propre écriture (Chrome et Edge leur donnent le focus) ; un champ texte en saisie le bloque toujours.
  **Focus rendu** à l'élément actif après le redessin, sinon au titre de sa section (RGAA 12.8) ; `<details>`
  ouverts retrouvés par leur `id`. Règles testées sans navigateur (`module/test/app.test.js`).
- **Filtres et retour** : `memoriser()` (état noté dans l'historique sans nouvelle entrée, aussi après un tri) ;
  `argRetour()` d'une vue de liste, pour y revenir par l'onglet parent avec ses filtres.
- **Enregistrement signalé** : `core.signalerEnregistre(el)` (marque verte, annonce « Modification
  enregistrée. »).
- **CSS** : bordure des champs à 3:1 (`--c-bordure-champ`), en-tête qui ne colle plus et onglets à la ligne au
  zoom à 200 %, en-têtes de tableau collés sous l'en-tête, focus des onglets visible, champ fichier accessible,
  accordéons, ligne ajoutée surlignée, erreur `aria-invalid` ; `retouche-*.css` chargés en dernier
  (`build.js`). Sommaire « Dans ce guide » repliable ; plus de texte de développeur dans l'onglet Aide.
- **Exemple** (`vue-exemple.js`) : filtre sur place, « n sur N », liste vide avec « Effacer les filtres »,
  erreur sous le champ, libellés de statut distincts des valeurs (`data-etat`).
- **Outils** : `npm run captures` (captures des guides et d'une revue, contenu seul, noms réels masqués, lecture
  seule) ; `npm run parametres` (libellés de `Parametres` alignés sur le modèle).
- **Références** : motifs d'écran d'une revue design (hiérarchie des boutons, listes en dossiers repliés,
  cartes avec action à faire, textes de développeur, saisie assistée avec création à la volée…) ; méthode de
  revue multi-agents (`livraison.md`) ; formulaire public : les descriptions de colonnes ne s'affichent pas
  (`donnees.md`) ; garde-fous d'impartialité, affichage ou règle d'accès (`permissions.md`) ; 5 signaux d'alerte.

Relecture des règles d'accès d'un projet client (même jour : failles prouvées par l'API, portage générique) :

- **Formulaire public** : le dépôt par la clé de partage passe outre les règles du document ; colonnes
  réservées protégées dans le modèle par `reservee()` (`schema/modele.js`, appliqué au statut des réponses) ;
  plus de statut dans `formulaire.exemple.js`.
- **Règles du kit** (`schema/acces.js`) : nom de la connexion = `user.Name` à la création ; statut des réponses
  borné ; principes en tête du fichier (création contrainte par `newRec`, auteur ET encore autorisé, garde de
  doublon avant l'administration).
- **Tests** : `schema/acces.test.js` (relecture automatique des règles, sans Grist, dans `npm test`) ; 4 cas de
  droits de plus (nom usurpé, statut hors liste, écriture après désactivation, colonnes réservées d'un dépôt
  anonyme).
- **Outils** : `npm run regles` (`outils/appliquer-regles.js` : règles appliquées à un document existant,
  colonnes d'aide ajoutées, déclencheurs alignés, `--simulation`, compilation contrôlée) ; `npm run partager`
  ne fait plus qu'une simulation sans `--oui` (chaque compte partagé nominativement lit les adresses des autres).
- **Références** (`permissions.md`) : création à la règle de table, appartenance, statut borné, références
  invalides, fuites par les formules, pièces sensibles et notice, partage nominatif revu, limites de « public,
  éditeur », points vérifiés sains, méthode de relecture des droits ; 5 signaux d'alerte.

## Nouveautés 0.4.0 (retours d'une mission de migration, 01/10/2026 : recette des écrans avec le client)

- **Onglet du parent surligné** pour une fiche ouverte depuis une liste (`onglet` de la vue, `ongletDe()`) ;
  titre d'un écran d'onglet masqué (`sr-only`) ; pas de fil d'Ariane à un niveau.
- **Tableaux triables** : `core.trier` et `core.enteteTri`, action `trier` (`aria-sort`, focus gardé, cases vides
  en fin de liste) ; exemple dans le suivi de `vue-exemple.js` ; tests unitaires (`tri.test.js`).
- **Motifs d'écran** (`references/widget.md`) : compteurs groupés selon qui doit agir, frise d'états séparée de
  l'action « Passer à … », sélection en masse dans les longues listes de cases, collisions de classes CSS.
- **Formulaire** : « Ne demander que ce qui sert » (usage et source de chaque question, questions fermées au
  client, `references/donnees.md`) ; `corriger-formulaire.js` retire du formulaire publié les questions
  retirées du schéma, sans reconstruire.
- **Partage** : avec le lien public, le partage nominatif n'est pas nécessaire pour travailler ; sinon
  « Éditeur » ; le widget ne peut pas partager (`references/permissions.md`).
- **Administrateur qui évalue aussi**, sans second rôle : membre possible d'une séance (jamais coché d'office),
  onglet d'évaluation affiché seulement s'il est membre (`visible()` d'une vue, dans `app.js`), avis des autres
  masqués dans la synthèse jusqu'à sa transmission (`references/permissions.md`).
- **SKILL.md** : 4 nouveaux signaux d'alerte, dont la cible explicite d'un déploiement local en mode auto.

## Nouveautés 0.3.0 (retours d'une mission de migration, 30/09/2026 au soir)

- **Bouton « retour » du navigateur** : il revient à l'écran précédent du module (historique poussé sur le cadre
  du chargeur) et ferme d'abord une fenêtre ouverte.
- **Voir le nouveau sans recharger** : veille ciblée par rôle (`veille` dans `projet.config.js`), pastilles
  d'onglets avec annonce, compte accepté qui passe à ses onglets sans recharger la page.
- **Formulaire public** : réglages des questions posés sur la colonne. Sinon l'éditeur de Grist affiche
  « Aucun choix configuré ». `corriger-formulaire.js` répare un document existant ; modèle
  `schema/formulaire.exemple.js`.
- **Accessibilité** : liens « nouvelle fenêtre » annoncés, `th scope="col"`, tableaux au zoom à 200 %,
  contrôle `npm run test:zoom`, motifs (cellule codée, bouton icône) dans `references/widget.md`.
- **Aide** : rubrique « Informations » en fin de liste (`guidesEnFin`), `{{cle}}` remplacé par le paramètre,
  guide ouvert en fenêtre depuis l'écran d'accès, gabarit de **notice de confidentialité** (livrable).
- **Outils** : `jeu-essai.js` (jeu fictif pour une instance réelle, PDF générés, `--retirer`), `lib/pdf.js`,
  `lib/xlsx.js`, `lib/compteur-appels.js` (appels comptés, quota de getgrist.com), `construire.js --adresse`.
- **Références** : essai sur une instance réelle (document de même nom supprimé, espace d'équipe et invités),
  Node 24 sans TAP, `history.back()` dans Playwright, nouveaux signaux d'alerte, section « Contribuer au
  plugin » (issue ou pull request, avec accord, contenu généralisé).

## Nouveautés 0.2.0 (retours d'une mission de migration, 30/09/2026)

- **Reprise d'un document existant** (`references/reprise.md`) : clonage en deux appels, quota de getgrist.com,
  étude hors ligne du `.grist`, stockage externe des pièces jointes, reprise des données rejouable.
- **Formulaire public construit et publié par script** (`schema/formulaire.js`, règle `user.ShareRef`).
- **Pièces jointes dans le widget** : méthode sûre (jeton en lecture seule, sans cookies, statut vérifié) et
  tableau de diagnostic des fausses erreurs « CORS ».
- **Chargeur local du widget** : le Grist local sert sa copie, les tests tournent dans un Chrome par défaut.
  La protection « réseau local » de Chrome n'est plus masquée.
- **Fluidité** : relecture des seules tables concernées (`dependances`), pas de redessin des saisies, redessin
  seulement si les données ont changé. Jamais d'écriture dans l'annuaire pour une action courante.
- **Accessibilité** : langue et titre de page, fenêtres modales avec gestion du focus, contrôle axe-core
  (`npm run test:rgaa`).
- **Outils** : `npm run partager` (partage nominatif aligné sur l'annuaire), garde-fou des tests (Grist local
  seulement, `DOC_COURANT` pour un document d'essais).
