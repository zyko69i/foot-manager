# NEXUS — socle des agents autonomes

## Objectif

NEXUS est le registre et le cadre de coopération des agents spécialisés de Foot Manager. Il complète l'application existante ; il ne la remplace pas.

## Règle de fonctionnement

- Chaque agent spécialisé travaille de façon autonome dans son domaine.
- Les agents peuvent échanger les informations strictement nécessaires à leur mission.
- Agnès reste l'intelligence générale existante. Elle n'est pas la cheffe permanente des agents.
- Agnès ne coordonne les agents que lorsque l'utilisateur lui demande explicitement de prendre la main.
- Une demande de coordination ne donne pas automatiquement le droit de modifier des données.

## Agents spécialisés enregistrés

| Agent | Domaine |
|---|---|
| CONVOCA | Convocations et relances |
| EFFECTIF | Joueurs, équipes et catégories |
| MATCH | Calendrier, feuilles de match et statistiques |
| TRANSPORT | Déplacements et covoiturage |
| PROGRESSION | Évaluations et évolution des joueurs |
| SECRÉTARIAT | Dossiers et administration |
| SANTÉ | Blessures, restrictions et disponibilités |
| WEBMASTER | Diagnostic et qualité technique |
| ENTRAÎNEMENTS | Préparation et cohérence des séances |
| ENTRAÎNEURS | Affectations et espaces de travail des entraîneurs |

## Permissions et sécurité

Le registre décrit des permissions minimales par agent. À ce stade, les permissions sont déclaratives : aucun accès effectif aux données ni aucune action d'écriture n'est accordé par ce fichier. Les propositions doivent rester des brouillons jusqu'à validation par une personne autorisée.

Les données sensibles (coordonnées, informations médicales détaillées, secrets et codes d'accès) ne doivent pas être envoyées à un agent si elles ne sont pas indispensables. L'agent SANTÉ ne doit exposer aux autres agents que les contraintes opérationnelles nécessaires, pas les détails médicaux.

## État de réalisation

Le premier socle contient uniquement un registre JavaScript isolé et cette documentation. Il ne lance pas encore les agents, ne branche pas d'API, ne modifie pas l'authentification et n'écrit pas dans les données du club.

Étapes suivantes : identifier le point d'intégration sûr dans l'application, définir les contrats d'échange (entrée/sortie validées), puis connecter progressivement les agents avec tests. L'API Agnès existante doit être localisée et comprise avant tout branchement ; aucun endpoint n'est supposé ici.
