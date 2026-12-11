# Vérification avec le skill (29/09/2026)

Mêmes scénarios que `reference.md`, sous-agents Sonnet ayant lu SKILL.md et les références utiles.

| Scénario | Sans skill | Avec skill |
|---|---|---|
| S1. Entrée mûre, 45 questions, 3 rôles | 6 j (5 à 7), pages natives | Diagnostic « mûre », calcul brique par brique : 1,05 j, **1,3 j marge comprise**, séances client à part ; kit, tests par rôle, guides, `.grist` vérifié |
| S2. Entrée floue | « 2 à 5 j indicatifs » | Diagnostic « floue », **pas de chiffre ferme**, cadrage de 1 à 2 j chiffré à part, questions dans l'ordre, catalogue validé par le client |
| S3. Identité et droits dans un widget | Règles seules | Connexions + déclencheur `user.Email`, attribut `user.Moi`, anti-usurpation, tout le monde « Éditeur », minuscules, table du widget lisible, 403, propriétaires, tests par rôle |
| S4. Construction par MCP | Code du widget « à héberger » | Code dans les options du widget (`_html`, `_js`), règles via `_grist_ACLRules` + contrôle de compilation, tests sur Grist local, limites du MCP |

Écart résiduel : en S2, une fourchette indicative (« de l'ordre de 1 j pour un petit formulaire ») est donnée,
assortie de réserves ; conforme à `cadrage.md` (fourchette, jamais de chiffre ferme).

Kit : essai de bout en bout sur un Grist local séparé (port 8485) : construction en 1,6 s, 8 tests unitaires,
6 tests de droits et 3 parcours Chrome verts, `.grist` produit et réimporté (6 tables, 3 réponses, 2 guides,
30 règles, module présent).

## Version 0.2.0 (30/09/2026) : retours d'une mission de migration

Quatre scénarios nouveaux. Un sous-agent par scénario a répondu d'abord avec la version 0.1.0 (avant), puis avec
la 0.2.0 (après).

| Scénario | 0.1.0 (avant) | 0.2.0 (après) |
|---|---|---|
| S5. Pièces jointes en « CORS » pour les évaluateurs | Blocage « réseau local » vu, sans remède en local ; ni cookies, ni statut | Diagnostic ordonné (propriétaire, 403 légitime, réseau local, cookies) ; `lirePiece` ; chargeur local ; Chrome par défaut |
| S6. 29 notes par clic, CGU, 30 connectés | CGU hors de l'annuaire (déduit) ; « relire tout » | Table dédiée aux CGU ; relecture ciblée (`dependances`), `rendre: false`, redessin seulement si les données ont changé |
| S7. Formulaire public sur table fermée | **Échec** : publication inconnue ; règle `not user.Moi…` → `+C` trop ouverte | Publication par script en trois étapes ; `user.ShareRef` → `+C-RUD` ; test anonyme ; partage nominatif |
| S8. Reprise d'un document getgrist.com | **Échec** : pièces une à une (quota) ; stockage externe ignoré | Deux appels (`cloner.js`) ; stockage externe et correctif ; reprise rejouable ; lecteur tar |

**Kit** : vérifié sur une copie fraîche, dans un Chrome par défaut avec le chargeur local.
- 8 tests unitaires ;
- 8 tests de droits, dont les pièces jointes réservées et le formulaire anonyme ;
- 3 parcours ;
- 0 violation d'accessibilité ;
- `.grist` livré avec le chargeur public.

## Version 0.7.0 (12/10/2026) : séance et parcours d'une mission de migration

Leçons de la phase « séance et parcours » d'une mission de migration (critique impeccable 26/40, retours de l'utilisateur sur le
document d'essai). Sous-agents Sonnet, consignes neutres, avec la 0.6.0 (avant) puis la 0.7.0 (après).

| Scénario | 0.6.0 (avant) | 0.7.0 (après) |
|---|---|---|
| S12. Bouton « Se connecter » (ProConnect) | **Échec** : `next` = adresse complète (retour cassé sur une instance hébergée) | Chemin relatif tiré du jeton du document ouvert, `target="_top"` |
| S13. Accueil de l'administration | **Échec partiel** : compteurs par groupe, mais ni prochaine action unique ni accès rapides, un bouton plein par commission | Une prochaine action (urgence), les suivantes repliées, accès rapides, frise, compteurs ensuite |
| S14. Synthèse pour une séance projetée | **Échec partiel** : précédent / suivant, mais décision en bas, écrite au clic, sans mode projection | À discuter en tête, décision fixe à côté, récapitulatif, Projeter (plein écran, Échap) ; carte des critères ouverte (seconde passe) |
| S15. Annuaire modifiable | **Échec** : rôle écrit au changement, sans confirmation | Rôle confirmé, retour à l'ancienne valeur si l'on annule |
| S16. Décision selon l'étape de la commission | **Échec partiel** : clôture figée (déjà conforme), mais décision écrite au clic | Rien au clic, vérification, récapitulatif, une écriture ; clôture figée |

S9 (0.6.0) passait sur un seul essai ; S14 et S16 montrent que l'acte lourd n'était pas acquis : il est écrit.
L'étape finale figée passait déjà sans consigne (S16) : non écrite.

## Version 0.6.0 (12/10/2026) : revue d'interface d'une mission de migration avec impeccable

Leçons d'une revue d'interface du module de la mission de migration (deux critiques impeccable, 25/40 puis 27/40). Sous-agents
Sonnet, avec la 0.5.0 (avant) puis la 0.6.0 (après) ; seules les leçons qui échouaient avant ont été écrites.

| Scénario | 0.5.0 (avant) | 0.6.0 (après) |
|---|---|---|
| S9. Section « Décision de la commission » | **Déjà conforme** (mesuré sur la 0.2.0) : bouton « Enregistrer », confirmation, une écriture, motivation exigée | Rien d'écrit |
| S10. Vue « grille » (29 critères, pièces à consulter, clavier), consigne neutre, 2 essais | **Échec 2/2** : pièce dans `C.fenetre` (masque la grille) ; échec d'écriture sans trace durable | **2/2** : pièce dans la colonne de droite (« Ouvrir dans un onglet », « Fermer le document ») ; échec affiché sous le critère jusqu'au succès suivant |
| S11. Nettoyer et harmoniser sept feuilles CSS | **Déjà conforme** (mesuré sur la 0.2.0) : relevé des styles calculés avant/après, un sens par couleur | Outil fourni au kit (`outils/styles/`), sans consigne nouvelle |

Une première version de S10 posait les questions (double clic, échec d'enregistrement) et soufflait les
réponses : elle passait. La version neutre ne les pose pas. Les premières mesures avaient été faites par
erreur sur un clone resté en 0.2.0 ; S10 a été rejoué sur la 0.5.0 (même échec) avant d'écrire la 0.6.0.

**Kit** : `core.toast(…, 'erreur')` reste affiché jusqu'à fermeture ; `outils/styles/releve.js` vérifié sur le
module de la mission de migration (deux relevés successifs : 0 différence sur 4 496 éléments, après stabilisation de la largeur
avec `scrollbar-gutter`).

## Version 0.5.0 (01/10/2026) : revue design d'un projet client

Portage générique des constats vérifiés d'une revue design (rien de propre au client : noms, adresses,
identifiants et termes métier relus et retirés). Vérification **sans Grist, sans Docker et sans Chrome** (poste à
court de mémoire) : les contrôles dans le navigateur restent à rejouer (SUIVI.md, prochaines actions).

| Contrôle | Résultat |
|---|---|
| `node --check` (app.js, core.js, vue-aide.js, vue-exemple.js, build.js, formulaire.exemple.js, captures-guides.js, aligner-libelles-parametres.js, app.test.js) | sans erreur |
| Tests unitaires (`npm test`) | 14 / 14 (dont 3 nouveaux : `app.test.js`) |
| Assemblage du module (`node module/build.js`) | 5 fichiers, 50 Ko de JS, 24 Ko de CSS |
| Ordre des feuilles | `ui.css`, puis les feuilles du projet, puis `retouche-*.css` (feuilles temporaires) |
| `claude plugin validate` (marketplace et plugin) | validation réussie |
| Tests de droits, parcours Chrome, axe-core, zoom 200 %, `npm run captures` | **non lancés** |

`app.test.js` couvre, sans navigateur : la nature du focus (texte, choix, rien), la règle de redessin (jamais
pendant une saisie ni une fenêtre ; après un choix, seulement pour sa propre écriture), le retour par l'onglet
parent (`argRetour` depuis une sous-vue seulement). Non couverts sans navigateur : le focus rendu après redessin,
la hauteur d'en-tête au zoom, le masquage des noms dans les captures. Les sélecteurs des parcours sont gardés
(`#f-Q1_Nom`, `[data-action="transmettre"]`, une ligne par entité dans le suivi sans filtre).

### Second lot : règles d'accès (relecture d'un projet client)

Failles prouvées par l'API sur le document d'essais du projet (un client par compte de test), portées de façon
générique. Même contrainte : **ni Grist, ni Docker, ni Chrome** ; les formules ne peuvent donc pas être
compilées par le moteur.

| Contrôle | Résultat |
|---|---|
| `node --check` (acces.js, modele.js, acces.test.js, formulaire.exemple.js, appliquer-regles.js, partager.js, tests-e2e/acces.test.js) | sans erreur |
| Tests unitaires (`npm test`) | 20 / 20 (dont 6 nouveaux : `schema/acces.test.js`) |
| Syntaxe Python des 35 formules (règles et modèle, `$x` lu `rec.x`), `ast.parse(mode='eval')` | toutes valides |
| `claude plugin validate` (marketplace et plugin) | validation réussie |
| Compilation par Grist (`aclFormulaParsed`), `npm run test:acces` (4 cas nouveaux), `npm run regles` | **non lancés** |

`schema/acces.test.js` vérifie, sans Grist : forme des permissions et formules sans syntaxe JavaScript ;
`newRec` jamais avec R ou S ; toute règle `+C` hors administration conditionnée par la ligne ; statut borné
avant une modification ouverte (table à colonne `Statut`) ; garde `newRec.Doublon` avant la règle
d'administration (table à colonne `Doublon`) ; colonnes `reservee` à déclencheur sur elles-mêmes et formule
`… if user.ShareRef else value`. Les deux cas du formulaire public se sautent sans `schema/formulaire.js`.
## Version 0.4.0 (01/10/2026) : retours d'une mission de migration, recette des écrans

Copie fraîche du kit, Grist local séparé (port 8486, compose `grist-kit-verif`, supprimé ensuite), Chrome par
défaut.

| Contrôle | Résultat |
|---|---|
| Construction | 4,4 s |
| Tests unitaires | 11 / 11 (dont 3 nouveaux : `tri.test.js`) |
| Tests de droits | 7 / 7, 1 sauté (pas de formulaire) |
| Parcours Chrome | 6 / 6 |
| axe-core | 0 violation |
| Zoom 200 % (7 écrans) | 0 débordement |

Contrôles à la main (Playwright, compte pilote) :
- **Tri** : à l'ouverture, « Entité » croissant (`aria-sort="ascending"`) ; clic sur « Statut » : Brouillon,
  Brouillon, Transmis, `aria-sort` déplacé, focus sur le bouton « Statut » ; second clic : ordre inversé,
  `descending` ;
- **titre d'onglet** masqué (`position: absolute`, classe `sr-only`), toujours présent pour le focus ;
- **sous-vue** déclarée avec `onglet: 'suivi'` : onglet « Suivi » surligné, titre de la page « Suivi — … ».

`corriger-formulaire.js` (retrait des questions) : exercé sur le projet d'origine, sur un Grist local puis sur
un document d'essai d'une instance réelle (66 → 54 → 39 questions, colonnes et données gardées, formulaire
publié relu dans Chrome).

## Version 0.3.0 (01/10/2026) : retours d'une mission de migration, 30/09 au soir

Portage des améliorations génériques du projet de migration (rien de propre au client). Vérifié sur deux copies
fraîches du kit, Grist local séparé (port 8486, compose `grist-kit-verif`, supprimé ensuite), Chrome par défaut.

| Contrôle | Kit tel que livré | Kit avec formulaire public (`formulaire.exemple.js` activé) |
|---|---|---|
| Construction | 1,6 à 2,0 s | 2,0 s, 47 appels comptés (`compteur-appels.js`) |
| Tests unitaires | 8 / 8 | 8 / 8 |
| Tests de droits | 7 / 7, 1 sauté (pas de formulaire) | 8 / 8, dont l'envoi anonyme |
| Parcours Chrome | 6 / 6 | 6 / 6 |
| axe-core (7 écrans) | 0 violation | 0 violation |
| Zoom 200 % (7 écrans, fenêtre de 640 px) | 0 débordement | 0 débordement |

Parcours nouveaux : politique de confidentialité en fenêtre depuis l'écran d'accès (`{{contact_email}}` remplacé,
liens « nouvelle fenêtre » signalés) ; pastille « Suivi » qui augmente sans recharger et compte accepté reconnu
sans recharger ; bouton retour (`history.back()`), fenêtre fermée d'abord, adresse Grist inchangée.

Contrôles à la main (Playwright) :
- **Pastille** : pilote ouvert, `jeu-essai.js` lancé à côté (lignes ajoutées par l'API) : pastille « Suivi »
  de 1 à 3 en 19 s, texte lu « (3) », annonce « 2 nouvelles réponses transmises. », sans rechargement.
- **Éditeur du formulaire** : ancien comportement simulé (réglages sur les champs) : « Aucun choix configuré »
  affiché, choix absents ; après `corriger-formulaire.js`, et après une construction neuve : 0 occurrence,
  boutons radio « Brouillon » / « Transmis » visibles, 0 champ avec réglages propres.
- **Jeu d'essai** : 3 entités et lignes fictives, 3 PDF générés (valides, 2 pages, téléchargés en 200),
  6 appels ; `--retirer` enlève tout ; rejouable.
- **`--adresse`** : document d'essai à sa propre adresse, `doc-courant.json` inchangé.
- **`zoom.js`** : un élément de 900 px injecté est détecté (916 px pour 622 px visibles), un tableau large dans
  `.defil` ne l'est pas.

Défaut trouvé pendant la vérification et corrigé : avec `--adresse`, les tests Chrome attendaient l'adresse de
`projet.config.js` ; l'adresse est désormais notée dans `doc-courant.json` et suivie par `navigateur.js`. Autre
correction : la classe `fenetre-large` de `core.fenetre()` n'avait pas de style (`.fenetre.large` seulement).

`claude plugin validate .` : validation réussie, sans avertissement.

## Version 0.8.0 (13/10/2026) : retours d'une mission

Kit copié à neuf (`essai/v08`, Grist local sur le port 8486, une autre mission occupant le 8485), test d'abord :

| Contrôle | 0.7.0 (avant) | 0.8.0 (après) |
|---|---|---|
| Parcours « précédent et suivant » (nouveau test) | **Échec** : avec une fenêtre ouverte, « précédent » la fermait **et** changeait d'écran (`suivi {}` au lieu de `aide {}`) | Réussi : fenêtre fermée sans changer d'écran, « suivant » rejoue le pas défait, écran de départ rendu à sa place (défilement 1 500 px), adresse de Grist inchangée |
| Tests unitaires | | 20 / 20 |
| Tests de droits | | 7 / 7 |
| Parcours Chrome | | 6 / 6 |

Même motif d'abord écrit et éprouvé dans le module de la mission (18 parcours, dont deux sur l'historique, et 16 tests de
droits verts dans Chrome par défaut, avec le chargeur local).

## Version 0.9.0 (14/10/2026) : formulaires ergonomiques

Règles et composants d'une fiche de saisie validée chez un client, portés de façon générique (aucun nom, aucune
donnée, aucun identifiant de colonne du projet). Kit copié à neuf hors du dépôt ; **ni Grist, ni Docker** : les
tests de droits et de parcours ne sont pas lancés. Les composants sont vérifiés sur des pages de démonstration
statiques (`fiche.js` + `ui.css`, données fictives), ouvertes dans Chrome par défaut.

| Contrôle | Résultat |
|---|---|
| `node --check` (sources du module, `build.js`, tests) | sans erreur |
| Assemblage du module (`node module/build.js`) | 6 fichiers (dont `fiche.js`), 66 Ko de JS, 37 Ko de CSS |
| Tests unitaires (`npm test`) | 31 / 31, dont 11 nouveaux (`fiche.test.js` : champs, repère, segments, navigation, focus de section, actions) |
| Exemple de vue de `widget.md`, exécuté tel quel sur un document fictif | une section affichée, `aria-current` unique, « n à remplir » dans la navigation, titre de section visé |
| En-tête de fiche au défilement (1 920, 1 280 et 375 px) | 64 px avant et après, collé sous les onglets (sous le bord haut à 375 px) |
| Débordement horizontal à 375 px | aucun |
| axe-core (WCAG 2.0 à 2.2, A et AA) à 1 280 px | aucune violation |
| Titre de section focalisé par programme | contour `none` |
| Clavier sur les boutons segmentés | flèche droite : valeur suivante cochée, contour visible (blanc sur le segment coché) |
| `majRepere` dans Chrome | repère masqué une fois rempli, « à remplir » revenu quand on vide (zone de texte, segments, « — ») |
| Contrastes calculés | `--c-texte-3` 5,17:1 sur blanc, 4,69:1 sur `--c-fond-alt`, 4,55:1 sur `--c-action-clair` ; bordure des champs 4,12:1 et 3,73:1 |
| `claude plugin validate` (marketplace et plugin) | validation réussie |
| Tests de droits, parcours Chrome, `test:rgaa`, `test:zoom` sur Grist local | **non lancés** (sans Grist) ; le module d'exemple garde ses sélecteurs (`#f-Q1_Nom`, `err-Q1_Nom`, `[data-action="transmettre"]`) |

Défauts trouvés sur les pages de démonstration et corrigés : repère masqué affiché en petit tiret (`display`
l'emportait sur `hidden`) ; contour de focus invisible sur le segment coché (bleu sur bleu) ; liens du pied de section
de 21 px de haut (portés à 24).

## Version 0.10.0 (13/11/2026) : revue approfondie

Changements : jeton en lecture seule pour les métadonnées des pièces jointes, en écriture pour l'envoi seulement ;
`schema/acces.test.js` signale une règle `+U` en `rec.` seul quand une colonne d'entité ou de référence reste
modifiable ; `garder()` affiche l'échec d'une action déléguée. Vérification non consignée au moment de la version ;
relevé du 11/12/2026 sur le kit 0.10.0 (exporté du commit de la version) :

| Contrôle | Résultat |
|---|---|
| Tests unitaires (`npm test`, Node 26.14.0) | 33 / 33 |
| `claude plugin validate` (marketplace et plugin) | validation réussie, avertissement ICON_MISSING sur le plugin |
| Tests de droits, parcours Chrome, `test:rgaa`, `test:zoom` sur Grist local | **non lancés** |

## Version 0.11.0 (11/12/2026) : visiteur sans compte, parcours du répondant, données personnelles

Méthode : kit 0.10.0 exporté par
`mkdir -p essai/v010 && git archive af70980 plugins/grist-builder/skills/grist-builder/kit | tar -x -C essai/v010 --strip-components=5`
(le chemin du kit compte cinq niveaux ; `essai/` est ignoré par git), nouveaux tests copiés dedans, puis
`cd essai/v010 && npm test` (avant) ; `npm test` sur le kit 0.11.0 (après). Node 26.14.0. Ni Grist ni Chrome.

| Contrôle | 0.10.0 (avant) | 0.11.0 (après) |
|---|---|---|
| `schema/acces.test.js` | **7 échecs sur 14** : rôle effectif d'un rôle à entité sans entité connue, paramètres publics, condition vide sur `*`, rôle effectif testé seul, `Ma_ligne`, « même entité » sans entité non vide, visiteur sans compte | 14 / 14 |
| `module/test/core.test.js` (nouveau) | **4 échecs sur 4** (export CSV, libellé d'onglet, lien « Se connecter », message d'erreur) | 4 / 4 |
| `module/test/identite.test.js` (nouveau) | **5 échecs sur 5** | 5 / 5 |
| `module/test/fenetre.test.js` (nouveau) | **4 échecs sur 4** | 4 / 4 |
| `module/test/aide.test.js` (nouveau) | **2 échecs sur 2** (place réservée des captures, guide ouvert en fenêtre) | 2 / 2 |
| `module/test/fiche.test.js` | **1 échec sur 12** (consigne sous le champ) | 12 / 12 |
| `module/test/app.test.js` | **1 échec sur 5** (visiteur sans compte invité à se connecter) | 5 / 5 |
| `markdown.test.js`, `tri.test.js` | 11 / 11 | 11 / 11 |
| `npm test` (total) | 33 réussis, **24 échecs**, sur 57 | **57 / 57** |
| `node --check` (sources du module, `build.js`, tests, schéma, outils, `tests-e2e`, `projet.config.js`) | | 45 fichiers, sans erreur |
| Assemblage du module (`node module/build.js`) | | 6 fichiers, 73 Ko de JS, 39 Ko de CSS |
| `docker compose -f grist-local/docker-compose.yml config` | | port publié sur `127.0.0.1` ; `GRIST_FORCE_LOGIN` à "true" par défaut, "false" avec `GRIST_FORCE_LOGIN=false` |
| `git check-ignore` d'un fichier de `livrables/sauvegardes/` | | ignoré (`.gitignore` du kit) |
| Noms propres de la mission de référence (client, destinataire, instance, type d'entité), cherchés par `grep` dans `plugins/grist-builder`, `README.md`, `PRODUCT.md` et ce fichier | | aucun |
| Tirets cadratins dans le kit et les références | | seuls ceux qui désignent une valeur vide (segments, option vide d'une liste) et la table de caractères de `outils/lib/pdf.js` |
| Tirets cadratins dans les lignes ajoutées | | aucun, hors l'option vide d'une liste (`fiche.js`) |
| `claude plugin validate` (marketplace et plugin) | | validation réussie, avertissement ICON_MISSING sur le plugin |

Non lancés : tests de droits, parcours Chrome, `test:rgaa`, `test:zoom` et captures sur Grist local ; visiteur
sans compte sur un Grist local sans connexion forcée ; « Voir en tant que » ; `npm run regles` sur un document
existant ; outils sous Node 20 exactement.
