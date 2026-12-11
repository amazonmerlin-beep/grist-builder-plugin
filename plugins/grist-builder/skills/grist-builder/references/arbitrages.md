# Arbitrages types

Chaque décision a une **valeur par défaut appliquée** : le projet avance sans attendre. Présenter la liste au
client (atelier ou note), noter la décision, l'appliquer. Qui décide : le client (C), l'hébergeur de
l'instance (H), nous (N).

| Décision | Par défaut | Qui | Remarque |
|---|---|---|---|
| Accès au document | Lien partagé « accès public, éditeur », filtré par l'annuaire | H, C | Sinon invitations nominatives (plus lourd ; chaque invité lit les adresses des autres invités, à dire dans la notice). Accord écrit de l'hébergeur si données personnelles. Limites du lien « éditeur » : rechargement forcé, pièces orphelines, choix des colonnes réservés aux propriétaires (`permissions.md`). Un visiteur sans compte ouvre alors le document : règles `ANON` du kit (`permissions.md`) |
| Envoi des courriels | Depuis la messagerie du client (lots en copie cachée, publipostage) | H | Priorité à vérifier : si l'instance envoie les courriels de Grist, les invitations deviennent simples |
| Rôles | Répondant (par entité), pilotage (lit tout), administration (comptes, paramètres) | C | Ajouter partenaire technique, lecteur extérieur si besoin |
| Propriétaires du document | Un référent du client et nous pendant le projet, le client seul ensuite | C | Un propriétaire voit et modifie tout : deux ou trois personnes au plus |
| Restitution d'une enquête auprès d'entités | Agrégats seulement ; aucune réponse citée avec le nom de l'entité | C | Pour une enquête : les entités répondent plus volontiers quand le client ne voit que des agrégats. Pas de question de publication ni d'export « publiable » par défaut : un export qui nomme les entités les réidentifie, et des coordonnées précises situent un équipement à 1 km près. Les règles laissent souvent le pilotage lire le détail : l'engagement est aussi organisationnel, à écrire dans la notice. Autres projets (instruction, commission) : la lecture nominative par le client est l'objet même de l'outil ; seule la diffusion à un tiers suit la ligne suivante |
| Export pour un destinataire tiers | Totaux d'ensemble ; par zone géographique seulement si chaque zone compte au moins 3 entités (sinon masquée) ; une ligne par entité seulement avec l'accord de cette entité | C | Une ligne « sans nom » reste réidentifiable : l'écarter. Aucune donnée personnelle ; convenir du format de remise |
| Données personnelles | Réservées au suivi ; coordonnées supprimées quelques mois après la remise des résultats, avec les comptes et le journal des connexions ; réponses ensuite anonymisées et conservées ; durées validées par le délégué à la protection des données du client | C | Base légale : elle dépend de la nature du client (administration, association…) et se fixe avec son délégué, jamais reprise d'un autre projet. Rôles à écrire : le client responsable du traitement, l'hébergeur et le prestataire sous-traitants. Date de fin d'accès du prestataire dans la notice ; format de remise des données au client à convenir. Une suppression promise demande un outil de purge et d'anonymisation, à chiffrer et à faire lancer par le client (`livraison.md`). Jamais de données personnelles dans un export pour un tiers |
| Transmission | La réponse est figée après envoi ; le pilotage peut la rouvrir | C | |
| Questions ajoutées | Désactivées (colonne et texte gardés, réactivables), proposées au client avec leur usage | C | Ne jamais modifier en silence le questionnaire du client : on suit son document. Obligatoires : celles qu'il marque comme telles, rien de plus (`cadrage.md`) |
| Dates | Valeurs par défaut marquées « à fixer » | C | Ne jamais présenter une date par défaut comme décidée |
| Identité visuelle | Sobre, sans logo | C | Pas de charte d'État (DSFR, Marianne) pour un client qui n'est pas l'État |
| Chargeur du widget | Chargeur public de Grist Labs | H | Secondaire ; l'héberger sur l'instance supprime une dépendance tierce |
| Synthèse, carte | Seulement si la finalité les demande | C | Sinon exports |

**Décisions d'écran : planches avant le code.** Pour un choix d'interface (placement de la navigation,
indicateur d'enregistrement, parcours), dessiner des planches statiques (outil de maquette ou pages HTML), une
par option, aux largeurs utiles dont la taille du cadre de référence (`widget.md`) : constat, options,
recommandation. Le consultant tranche d'abord, puis le client pour ce qui le concerne. Noter l'option retenue
sur la planche, ranger les sources des planches dans le dépôt du projet (un dossier daté par lot), puis coder ;
le commit renvoie à la planche. Constat : deux lots de 18 et 20 décisions tranchés ainsi, en une ou deux
itérations de commentaires.
