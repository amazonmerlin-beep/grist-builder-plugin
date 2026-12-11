# Cadrage : diagnostic de l'entrée et construction du besoin

## Diagnostic de maturité (phase 0, toujours en premier)

Classer ce que le client apporte **avant tout chiffre**. Un seul critère manquant fait descendre d'un niveau.

| Niveau | Critères | Conséquence |
|---|---|---|
| **Mûre** | Questionnaire complet (questions, choix de réponse, questions conditionnelles) ; finalité écrite (à quoi serviront les réponses, pour qui) ; publics et volumes connus (qui répond, combien, qui lit) | Estimer directement avec `estimation.md` |
| **Partielle** | Finalité claire mais questionnaire incomplet (thèmes sans questions, choix non définis), ou questionnaire complet sans finalité ni restitutions | Cadrage de 0,5 à 1 j, chiffré à part, puis estimation |
| **Floue** | Une intention (« un formulaire pour suivre nos partenaires ») | Cadrage de 1 à 2 j ; donner une fourchette, jamais un chiffre ferme |

L'étalon (une enquête de 2 j de production, `estimation.md`) supposait une entrée **mûre** : questionnaire bien
fourni, besoin précis, finalité déclarée.

## Questions à poser (dans cet ordre)

1. **Finalité** : à quoi serviront les réponses ? Quelle décision, quel rapport, quelle échéance ?
2. **Répondants** : qui répond (entités : collectivités, antennes, communes…), combien, un ou plusieurs comptes par entité, un partenaire technique ?
3. **Lecteurs** : qui lit tout, qui lit une partie (un destinataire extérieur reçoit-il un export, agrégé ?) ?
4. **Questionnaire** : combien de questions, quels parcours selon les réponses, des tableaux à plusieurs lignes (inventaire, liste d'équipements), des pièces jointes ?
5. **Niveaux** : une réponse par entité, ou plusieurs (une entité a plusieurs systèmes, sites, projets) ?
6. **Restitutions** : exports suffisants, ou synthèse, carte, indicateurs dans le document ? Les entités acceptent-elles d'être citées, ou seulement des agrégats (`arbitrages.md`) ?
7. **Données personnelles** : noms, courriels, téléphones ? Durée de conservation des coordonnées, et sort des réponses ensuite (anonymisées) ? Base légale, selon la nature du client ? Qui valide la notice de confidentialité (livrable, `livraison.md`) ?
8. **Instance Grist** : laquelle (instance publique, du client, getgrist.com) ? Mode de connexion ? L'instance envoie-t-elle des courriels ?
9. **Calendrier** : ouverture, clôture, relances, date de la restitution.
10. **Comptes** : liste des adresses disponible ? Au format tableur ?

## Construire le besoin (entrée partielle ou floue)

- Écrire la **finalité** en trois lignes avec le client, puis dériver les restitutions attendues ; chaque question doit servir une restitution.
- Transformer les thèmes en questions fermées quand c'est possible (choix, nombres, oui/non) ; garder les réponses libres pour ce qui ne se compte pas.
- Marquer chaque question : obligatoire ou non, parcours concerné, rôle qui la remplit, et **ce qu'elle
  utilise** (réponse, liste, entité) : tout doit être demandé avant elle (`donnees.md`, « Ordre de saisie »).
- Soumettre au client la liste des **questions ajoutées** par rapport à son document : il les valide. Une
  question sans usage dans l'outil ni source écrite se retire (`donnees.md`, « Ne demander que ce qui sert »).
- **Saisie rassurante** : obligatoires limités à ce que le document du client marque comme tel ; dans une partie
  obligatoire, les compléments restent facultatifs ; toute question technique obligatoire offre « Ne sait pas »
  (réponse exclusive) ; « Un ordre de grandeur suffit » là où l'on demande un chiffre ; ni durée estimée ni
  nombre de réponses attendues à l'accueil ; pas de ton d'alerte ; aucun texte ne dit à qui confier une partie
  (service informatique, prestataire). Une question ajoutée hors du document du client est désactivée par défaut
  (`arbitrages.md`).
- **Rédaction des questions** : le titre est une question courte adressée au répondant, au « vous » (« Combien
  d'équipements avez-vous ? »), avec au besoin une variante pour un autre parcours (au futur pour une entité dont
  le projet est en cours) ; les consignes (échelle d'une note, ordre d'un classement, précision attendue,
  « Plusieurs réponses possibles ») vont dans la consigne du champ (`c.consigne` de `fiche.js` : une phrase sous
  le champ, reliée par `aria-describedby`), jamais dans le titre. Pas de phrase qui commente le questionnaire
  (« le questionnaire s'adapte »).
- Livrable du cadrage : une note (finalité, publics, restitutions) et le **catalogue des questions** au format du kit.
