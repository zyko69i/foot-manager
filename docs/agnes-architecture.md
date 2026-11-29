# Agnès — architecture cible et plan de réalisation

## Vision

Agnès reste l'assistante unique de MIMOUNI Soccer Stats. Elle réunit deux métiers dans une même interface :
- directrice technique : préparation, suivi et analyse du travail sportif ;
- webmaster : compréhension de l'application, contrôle qualité, diagnostic et propositions de correction.

Elle ne doit jamais inventer de données du club, modifier silencieusement les dossiers, ni publier un changement risqué sans contrôle.

## État réel du prototype (branche agnes-intelligence-entrainements)

- Un moteur local propose jusqu'à trois exercices issus d'un catalogue pédagogique de 12 entrées.
- Il filtre par catégorie, effectif minimum et historique local disponible.
- Le choix préremplit la fiche de préparation ; l'enregistrement reste une action explicite du coach.
- La ventilation numérique des minutes est maintenant raccordée aux quatre champs réels de la fiche (échauffement, atelier principal, jeu, retour au calme).
- Ce prototype n'appelle pas encore de modèle d'IA, ne synchronise pas une mémoire entre appareils et n'a pas encore de test navigateur automatisé.
- La branche `agnes-memoire-propositions` ajoute une mémoire locale distincte `agnesTrainingProposalHistory` : chaque génération conserve le contexte minimal, les exercices proposés et le statut `proposed`; le choix d'un exercice passe le statut à `selected`.
- Cette mémoire est plafonnée à 500 propositions et ne modifie ni `trainingPlans`, ni `trainings`, ni les dossiers joueurs. Les propositions récentes servent à varier l'ordre des exercices, sans les comptabiliser comme des séances réalisées.
- Quand aucun joueur n'est coché, la sélection reste facultative et le moteur prend explicitement l'effectif complet du créneau ; le message de contexte le précise. Quand des joueurs sont cochés, le moteur utilise uniquement cette sélection.
- Limite actuelle : les statuts refusé, réalisé, partiellement réalisé et annulé ne sont pas encore pilotés par une interface de bilan dédiée.
- Il ne crée aucune donnée joueur, équipe, entraîneur ou saison fictive.

## Parcours entraîneur cible

1. Lire les données réellement disponibles : catégorie, équipe, joueurs cochés, créneau, durée, terrain, séances passées, bilans et charges renseignées.
2. Signaler les informations manquantes et distinguer explicitement « inconnu » de « zéro ».
3. Proposer trois séances réellement différentes, chacune avec objectif, organisation, dimensions, matériel, consignes, rotations, critères de réussite, variantes, sécurité et charge indicative.
4. Expliquer pourquoi chaque proposition convient au groupe et ce qui la différencie des dernières séances.
5. Laisser le coach choisir, modifier, refuser ou demander une autre proposition. Une proposition refusée n'est pas une séance réalisée.
6. Après réalisation, demander un bilan court : réalisé / partiellement réalisé / annulé, difficulté, réussite, ressenti du groupe et ajustement.
7. Apprendre uniquement à partir des séances enregistrées et des retours explicites. Ne jamais présenter une proposition comme réalisée.

## Mémoire sportive à construire

La mémoire doit être structurée et traçable, pas un simple texte de conversation.

Entités recommandées :
- `training_proposals` : identifiant, créneau, contexte observé, version du moteur, date, options proposées et statut ;
- `training_feedback` : proposition choisie/refusée, motif, retour du coach et date ;
- `training_sessions` : séance effectivement réalisée, date réelle, durée, contenu, entraîneur, groupe et participants ;
- `training_session_blocks` : échauffement, atelier, jeu, retour au calme, minutes, objectif et qualité travaillée ;
- `team_context_snapshots` : catégorie, équipe, effectif disponible, format de jeu et contraintes connues à la date ;
- `coach_preferences` : préférences explicitement exprimées et modifiables.

Cycle de vie : brouillon → proposée → choisie → planifiée → réalisée / partiellement réalisée / annulée. Une proposition refusée garde le statut refusée. Une proposition n'alimente pas les statistiques de réalisation tant que le coach n'a pas confirmé le bilan.

## Moteur d'intelligence

Séparer trois couches :
1. **Données et règles déterministes** : validation des catégories, effectifs, durées, sécurité, formats et historique.
2. **Génération IA côté serveur** : produit des variantes et explications à partir d'un contexte minimal validé. Aucun secret ni clé de fournisseur dans le navigateur.
3. **Validation métier** : contrôle du schéma, des âges, des effectifs, de la somme des minutes, des consignes de sécurité et des contraintes du terrain. Si la réponse échoue, la rejeter ou demander une nouvelle génération.

L'IA ne doit pas fabriquer des statistiques de joueurs ni compléter des champs inconnus par des suppositions. Les chiffres issus du club doivent toujours pointer vers leurs enregistrements sources.

## Dessins et PDF

Chaque exercice doit avoir un schéma de terrain éditable (SVG ou données géométriques) : dimensions, zones, buts, plots, joueurs, trajectoires et légende. Le PDF doit reprendre la fiche complète : objectif, organisation, durée, consignes, rotations, variantes, critères de réussite, matériel et vigilance. Le schéma doit rester lisible en impression A4.

## Mode webmaster

Tableau de contrôle en lecture seule par défaut :
- liens internes et ressources manquantes ;
- formulaires, champs, validations et boutons sans action ;
- erreurs JavaScript et ressources en échec ;
- cohérence entre stockage, exports, sauvegardes et restauration ;
- doublons, identifiants incohérents et migrations ;
- accessibilité, affichage mobile et navigation.

Chaque anomalie doit afficher : sévérité, module, preuve reproductible, impact, correction proposée, test de non-régression et statut. Les correctifs sont développés sur une branche dédiée, testés sur prévisualisation, puis intégrés. Les migrations de données, suppressions, changements d'authentification et déploiements de production nécessitent une étape de confirmation distincte.

## Persistance et sécurité

- Conserver le fonctionnement local sans imposer Supabase à l'application.
- Prévoir une couche de stockage interchangeable : local d'abord, synchronisation cloud facultative et documentée.
- Sauvegarde JSON complète avant migration ; export CSV pour l'analyse tabulaire.
- Ne jamais écraser une sauvegarde ni supprimer des données sans confirmation explicite.
- Minimiser les données envoyées au modèle IA ; exclure les coordonnées, contacts, informations médicales et autres données personnelles non nécessaires.
- Journaliser les propositions, validations et modifications sans enregistrer de secrets.

## Critères de sortie avant intégration

- Tests des catégories U6 à U18, équipes, effectifs, créneaux courts et longs.
- Somme des quatre durées égale au créneau ou avertissement explicite.
- Aucun enregistrement avant action du coach.
- Historique distinguant proposition, choix et séance réalisée.
- Contrôle des doublons et des exercices récemment utilisés.
- Tests réels de l'interface sur mobile et ordinateur.
- Tests d'export et restauration sur copie de données, jamais sur les seules données de production.
- Aucune donnée fictive ajoutée au club.
