# Cadrage : diagnostic de l'entrée et construction du besoin

## Diagnostic de maturité (phase 0, toujours en premier)

Classer ce que le client apporte **avant tout chiffre**. Un seul critère manquant fait descendre d'un niveau.

| Niveau | Critères | Conséquence |
|---|---|---|
| **Mûre** | Questionnaire complet (questions, choix de réponse, questions conditionnelles) ; finalité écrite (à quoi serviront les réponses, pour qui) ; publics et volumes connus (qui répond, combien, qui lit) | Estimer directement avec `estimation.md` |
| **Partielle** | Finalité claire mais questionnaire incomplet (thèmes sans questions, choix non définis), ou questionnaire complet sans finalité ni restitutions | Cadrage de 0,5 à 1 j, chiffré à part, puis estimation |
| **Floue** | Une intention (« un formulaire pour suivre nos partenaires ») | Cadrage de 1 à 2 j ; donner une fourchette, jamais un chiffre ferme |

L'étalon (la mission de référence, 2 j de production) supposait une entrée **mûre** : questionnaire bien fourni, besoin précis,
finalité déclarée.

## Questions à poser (dans cet ordre)

1. **Finalité** : à quoi serviront les réponses ? Quelle décision, quel rapport, quelle échéance ?
2. **Répondants** : qui répond (entités : départements, antennes, communes…), combien, un ou plusieurs comptes par entité, un partenaire technique ?
3. **Lecteurs** : qui lit tout, qui lit une partie (un partenaire extérieur ne lit-il que les réponses publiables ?) ?
4. **Questionnaire** : combien de questions, quels parcours selon les réponses, des tableaux à plusieurs lignes (inventaire, liste d'équipements), des pièces jointes ?
5. **Niveaux** : une réponse par entité, ou plusieurs (une entité a plusieurs systèmes, sites, projets) ?
6. **Restitutions** : exports suffisants, ou synthèse, carte, indicateurs dans le document ?
7. **Données personnelles** : noms, courriels, téléphones ? Durée de conservation ? Publication (nominative, agrégée, refus) ? Qui valide la notice de confidentialité (livrable, `livraison.md`) ?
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
- Livrable du cadrage : une note (finalité, publics, restitutions) et le **catalogue des questions** au format du kit.
