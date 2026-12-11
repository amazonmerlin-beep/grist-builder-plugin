---
name: grist-builder
description: Use when a consultant scopes, estimates, builds, reworks or delivers a form, survey or business tool on Grist (formulaire, enquête, questionnaire en ligne, collecte de données, dossiers et évaluation, commission): client needs, day estimates, custom widget, per-role access rules, public forms, attachments, migrating an existing Grist document, Grist MCP or API, .grist delivery.
---

# grist-builder

Mener, avec un consultant, un projet de formulaire, d'enquête ou d'outil métier sur Grist : du besoin du
client à la livraison du document. **Claude fabrique ; le consultant pilote le client.** Le consultant n'est
pas développeur : ne lui demander que des décisions et des vérifications, jamais de technique.

Les fichiers cités sont relatifs au dossier de ce skill (`references/`, `kit/`).

## Toujours commencer par le diagnostic

Avant tout chiffre, classer l'entrée du client (`references/cadrage.md`) :
**mûre** (questionnaire complet + finalité écrite + publics et volumes connus), **partielle**, **floue**.
L'estimation dépend de ce niveau ; une entrée floue n'a pas de chiffre ferme.
**Document Grist existant** à refondre ou à migrer : le cloner et l'étudier d'abord (`reprise.md`).

## Les phases

| Phase | Claude demande au consultant | Claude fait | Lire |
|---|---|---|---|
| 0. Diagnostic | Les documents du client (et l'accès au document existant) | Classe l'entrée, liste ce qui manque ; clone et profile l'existant | `cadrage.md`, `reprise.md` |
| 1. Cadrage (si partielle ou floue) | De mener l'échange avec le client (questions fournies) | Écrit la finalité et le catalogue des questions | `cadrage.md` |
| 2. Estimation | Validation du chiffrage | Calcule brique par brique, présente le calcul | `estimation.md` |
| 3. Arbitrages | Les décisions du client | Applique les valeurs par défaut, tient la liste ; planches d'écran avant le code | `arbitrages.md` |
| 4. Construction | Rien (sauf question bloquante) | Copie le kit, modèle, règles, formulaire public, module, écrans, reprise des données | `donnees.md`, `permissions.md`, `widget.md`, `mcp-grist.md`, `reprise.md` |
| 5. Tests | Rien | Droits rôle par rôle, parcours dans Chrome par défaut, captures relues, fluidité, accessibilité | `livraison.md` |
| 6. Documentation | Relecture des guides | Guides dans l'onglet Aide, support d'atelier | `livraison.md` |
| 7. Livraison | L'import chez le client | `.grist` vérifié par réimport, passation ; mise à jour d'un document en service sans perte | `livraison.md` |

Lire la référence **au moment où la phase commence**, pas avant.

## Le kit (phase 4)

Socle testé : Grist local et chargeur local du widget, construction du document d'après un schéma (formulaire
public compris), identité et règles d'accès (visiteur sans compte, identité de secours en « Voir en tant
que »), squelette du module (veille, pastilles d'onglets, boutons précédent et suivant du navigateur, composants
de formulaire : fiche à étapes et champs, `fiche.js` ; fenêtres et panneau latéral, export CSV neutralisé,
consignes sous les champs), déploiement, tests (droits, parcours, accessibilité, zoom), partage, guides (notice de
confidentialité comprise), jeu d'essai, livraison. Il ne contient pas d'écrans métier : ils s'écrivent par projet (`kit/module/src/vue-exemple.js`
montre le motif).

1. Copier `kit/` dans le dossier du projet ; y renommer `name:` dans `grist-local/docker-compose.yml`.
2. Adapter `projet.config.js` (nom, adresse fixe, rôles, onglets, dépendances entre tables, comptes de test) et
   `schema/` (modèle, entités, règles d'accès, `formulaire.js` s'il faut un formulaire public).
3. `npm ci` puis `npm run grist:demarrer` (Docker ; `GRIST_PORT` si le port 8484 est pris).
4. `npm run construire`, puis `npm run deployer` ; ouvrir `http://localhost:8484/o/docs/doc/<urlId>`
   (connexion de test : `/test/login?username=<adresse>`).
5. `npm test`, `npm run test:acces`, `npm run test:parcours`, `npm run test:rgaa`, `npm run test:zoom` ;
   `npm run captures` puis `npm run guides` ; `npm run livrer`. Correctif de droits sur un document existant :
   `npm run regles` (`--simulation` d'abord). `npm run partager` seulement en connaissance de cause
   (`permissions.md`).
6. Essai sur une instance réelle : nom et `--adresse` distincts de la production, `outils/jeu-essai.js`,
   appels comptés (`livraison.md`).

Prérequis : Node 20 ou plus (22.5 ou plus pour lire un `.grist` avec `node:sqlite`), Docker, Google Chrome.
Vérifier et, s'il en manque, le dire au consultant.

## Signaux d'alerte

| Pensée | Réalité |
|---|---|
| « 45 questions, 3 rôles : 5 à 7 jours » | Avec le kit et une entrée mûre, environ 1,3 j marge comprise : calculer avec la grille |
| « Je donne un chiffre tout de suite » | Diagnostic d'abord ; entrée floue = cadrage chiffré, pas de chiffre ferme |
| « Le code du widget doit être hébergé à une URL » | Il se stocke dans le document (`_html`, `_js`), lancé par le chargeur public ; en local, par la copie servie par Grist |
| « Les règles d'accès suffisent, le widget n'a pas besoin de l'identité » | L'interface a besoin du rôle : ligne de connexion + déclencheur `user.Email` |
| « Les lecteurs peuvent être « Lecteur » dans Grist » | Tout le monde « Éditeur » ; les règles limitent |
| « Je teste avec mon compte » | Un test par rôle (Grist local, connexion de test) ; le propriétaire passe outre les règles |
| « Je corrige le document à la main » | Le document se reconstruit par script ; corriger le schéma |
| « Cette date par défaut convient » | Toute valeur par défaut non validée est affichée « à fixer » pendant la recette, jamais dans un libellé validé |
| « Erreur CORS sur les pièces jointes : on ouvre la table » | Presque toujours un 403 légitime, des cookies envoyés, ou la protection « réseau local » en local : diagnostiquer (`widget.md`), ne jamais ouvrir |
| « Les tests passent » (lancés avec des options de Chrome) | Chrome par défaut, sinon le blocage « réseau local » est masqué |
| « J'enregistre les CGU dans l'annuaire » | Toute écriture dans l'annuaire recharge le document de tous : table dédiée |
| « Après chaque écriture, je relis tout et je redessine » | Relire les tables concernées, ne pas redessiner une saisie déjà affichée |
| « Formulaire anonyme : j'ouvre la création aux inconnus » | `user.ShareRef` → `+C` sur la table ; publication par script (`donnees.md`) |
| « Je télécharge les pièces une par une » (getgrist.com) | Quota de 3 000 appels par mois : `.grist` + `attachments/archive` (`reprise.md`) |
| « Je lance les tests sur le document ouvert » | Document d'essais séparé ; jamais sur une instance distante |
| « Les captures sont faites, c'est bon » | Les regarder toutes : cohérence, couleurs, colonnes, libellés |
| « La pièce s'ouvre dans une fenêtre, c'est standard » | On note en lisant : la pièce à côté de la saisie, dans la page (`widget.md`) |
| « L'erreur est signalée par un message » | Un échec d'écriture reste affiché près de la saisie jusqu'au succès suivant |
| « Le choix de la décision s'enregistre au clic, c'est fluide » | Acte lourd : choix gardé, vérification, récapitulatif, une écriture ; rôle confirmé (`widget.md`) |
| « Le tableau de bord montre tous les compteurs » | Une prochaine action en tête, des accès rapides, puis les compteurs ; séance projetée : à discuter d'abord, décision fixe à côté |
| « next=adresse du document après la connexion » | Un chemin relatif ; l'adresse complète casse le retour sur certaines instances (`widget.md`) |
| « Je règle les questions du formulaire sur ses champs » | Sur la colonne ; sinon l'éditeur affiche « Aucun choix configuré » (`donnees.md`, `corriger-formulaire.js`) |
| « Je construis l'essai sur l'instance du client avec le nom habituel » | `construire.js` supprime d'abord tout document de même nom : nom, `--adresse` et `DOC_COURANT` à part |
| « J'envoie l'adresse de l'espace d'équipe » | Accueil refusé aux invités : toujours le lien direct du document |
| « Le document est dans l'espace de l'équipe, personne d'autre ne le voit » | Il hérite des droits de l'espace : tous les membres l'ouvrent (écran d'accès s'ils sont hors annuaire) |
| « Les tests passent : pas de `not ok` » | Node 24 n'écrit plus en TAP : lire `ℹ pass` / `ℹ fail` |
| « `page.goBack()` teste le bouton retour » | Il attend un chargement qui n'arrive pas : `history.back()` dans la page |
| « Le retour du navigateur n'a pas à marcher dans un widget » | Précédent et suivant dans **tout** module, kit ou non : écran rendu à sa place, fenêtre fermée sans changer d'écran, test dédié (`widget.md`) |
| « Il suffit de recharger pour voir le nouveau » | Veille ciblée par rôle, pastilles d'onglets, compte accepté sans recharger (`widget.md`) |
| « axe-core ne signale rien : c'est accessible » | Aussi : zoom à 200 % (`test:zoom`), liens « nouvelle fenêtre », `th scope`, clavier, lecteur d'écran |
| « J'ajoute les champs habituels du métier (n° de déclaration, tarif, téléphone) » | Chaque question : un usage dans l'outil et une source ; partir du formulaire validé, questions fermées au client (`donnees.md`) |
| « Le titre et le fil d'Ariane rappellent où l'on est » | Onglet du parent surligné (`onglet` de la vue), titre d'onglet `sr-only`, pas de fil à un niveau (`widget.md`) |
| « Les étapes en pastilles, avec les boutons à côté » | Frise d'états non cliquable + une seule action « Passer à … » (`widget.md`) |
| « J'aide l'utilisateur : une phrase sous chaque champ, une description par groupe » | Données et repères seulement : un exemple dans le champ vide, « à remplir » sur le libellé, une section à la fois, en-tête fixe, un seul « ← Retour à la liste » (`widget.md`, « Formulaires », `fiche.js`) |
| « Le déploiement local est refusé par le mode auto » | Cible explicite : `GRIST_URL=http://localhost:<port> DOC_COURANT=grist-local/doc-courant.json` |
| « La confidentialité, c'est le client qui s'en occupe » | Notice livrée (gabarit du kit, « à fixer »), mention dans le formulaire public (`livraison.md`) |
| « Une case cochée : l'écran se mettra à jour » | Le focus reste sur la case : sans redessin après sa propre écriture, badge et boutons restent périmés ; focus rendu ensuite (`widget.md`) |
| « Le filtre appelle `aller()` » | Filtre sur place + `memoriser()`, focus rendu au filtre, « n sur N », liste vide avec « Effacer les filtres » ; retour par l'onglet avec `argRetour` |
| « Je teste le texte du badge » | Libellés d'affichage séparés des valeurs stockées : tester `data-etat` ; aucun texte de développeur à l'écran (`widget.md`) |
| « L'aide du formulaire public est dans la description de la colonne » | Elle ne s'affiche pas : option `question` ou paragraphe après le champ (`donnees.md`) |
| « Le formulaire public est filtré par les règles d'accès » | Le dépôt par la clé de partage passe outre : colonnes réservées protégées dans le modèle (`reservee()`, `permissions.md`) |
| « J'ai fermé la colonne en écriture (`-U`), on ne peut pas la remplir » | Les règles de colonne ne décident que R et U : la création se contraint à la règle de table (`newRec` : statut initial, auteur, nom) |
| « La règle vérifie que c'est son auteur : suffisant » | Auteur ET encore autorisé (membre, actif) ; statut borné ; garde de doublon avant la règle d'administration |
| « Je partage nominativement pour que chacun trouve le document » | Chaque compte partagé lit les adresses de tous les autres (`/access`) : avec le lien, pas de partage nominatif |
| « J'ai relu les règles, elles sont bonnes » | Chaque faille se prouve par l'API, un client par compte de test, document d'essais, puis un test par correctif (`permissions.md`) |
| « La revue design se fait en lisant le code » | Captures de tous les écrans et états sur un document de test d'abord (`npm run captures`), une zone par agent, vérificateur adverse contre les décisions du client (`livraison.md`) |
| « Cette question peut s'appuyer sur une réponse demandée plus loin » | Jamais : ce qu'une question utilise (réponse, liste, entité) est demandé avant elle ; sinon déplacer la déclaration, ou remonter au cadrage si l'ordre validé change (`donnees.md`) |
| « Un encart à côté de la question suffit à corriger le parcours » | Une vraie question à sa place : numérotée, obligatoire, au récapitulatif, saisie sur place ; la suite rangée selon la réponse (`donnees.md`) |
| « Table d'indicateurs : lisible par tous, comme un référentiel » | Ses formules lisent les autres tables par-dessus leurs règles : lignes publiées seulement, colonnes de détail fermées, test par rôle (`permissions.md`) |
| « Projet commencé avec une version antérieure du kit : il a les nouveautés » | Non : liste de mise à niveau à reprendre à chaque version (`livraison.md`) |
| « Je code l'écran, on ajustera en recette » | Planches d'abord : une par option, à la taille du cadre, option retenue notée, puis le code (`arbitrages.md`) |
| « L'écran tient sur un 1 366 × 768 » | Le cadre du widget y fait environ 1 075 × 641 : concevoir et tester à la taille du cadre (`widget.md`) |
| « Une barre d'action collée en bas garde le bouton à portée » | Elle mange la hauteur d'un cadre réduit : « Précédent » en lien au-dessus du titre, « Suivant » en fin d'étape (`widget.md`, « Formulaires ») |
| « Les tests passent : la mise en page est stable » | Mesurer dans la vraie page Grist, barres de défilement visibles : éléments collants immobiles, aucun décalage au clic ; déplier avant de mesurer (`livraison.md`) |
| « Le lien public est filtré par l'annuaire : un visiteur sans compte ne voit rien » | Il entre sous `anon@getgrist.com` et lit tout ce qui est ouvert à « tous » : le refuser partout sauf les paramètres publics, sinon page vide (`permissions.md`) |
| « `rec.Entite == user.Moi.Entite` cloisonne les entités » | Vide égale vide : `rec.Entite and …`, et rôle effectif vide pour un répondant sans entité connue (`permissions.md`) |
| « Je vérifie l'écran avec “Voir en tant que” » | Le module n'y écrit pas sa connexion : sans `Annuaire.Ma_ligne`, il affiche « compte non reconnu » (`widget.md`, « Identité ») |
| « La collecte est ouverte, je reconstruis et je remplace le document » | Remplacement seulement sans réponse réelle ; sinon sauvegarde, puis mises à jour ciblées gardées par l'ancienne valeur (`livraison.md`) |
| « Une question de publication laisse le choix aux entités » | Agrégats par défaut pour une enquête, aucune réponse citée avec le nom de l'entité ; export tiers agrégé, masqué sous un seuil (`arbitrages.md`) |

## Contribuer au plugin

Un défaut corrigé dans le kit ou dans une référence, ou une idée réutilisable d'un projet à l'autre, sert aux
autres consultants. Dépôt d'origine : https://github.com/amazonmerlin-beep/grist-builder-plugin. Licence MIT : une contribution est publiée sous cette licence.

- **Proposer une fois**, en fin de session ou juste après la découverte : « Voulez-vous en faire une issue (ou
  une pull request) sur le dépôt du plugin ? ». Ne pas insister. **Jamais d'envoi sans accord explicite.**
- **Généraliser** : décrire le motif et le code du kit, jamais les données, noms, adresses, identifiants de
  document ou clés du client. Le consultant **relit le texte avant l'envoi**.
- **Chercher d'abord** une issue existante (`gh issue list --repo amazonmerlin-beep/grist-builder-plugin
  --search "…"`) ; la compléter plutôt qu'en ouvrir une autre.
- **Pull request** : la correction est rejouée sur une copie fraîche du kit et testée (construction, tests
  de droits, parcours) ; le résultat des tests figure dans la description.
- **Sans `gh`** (ou sans compte GitHub) : donner le texte prêt à coller (titre, constat, correction proposée,
  vérification) et l'adresse https://github.com/amazonmerlin-beep/grist-builder-plugin/issues/new.
