# Architecture cible — agents de développement IA locaux pour Foot Manager

Date : 5 décembre 2026  
Dépôt : `zyko69i/foot-manager`  
Branche de travail : `ai-local-dev-agents`  
Statut : proposition technique en lecture seule ; aucun code applicatif ni déploiement modifié.

## 1. Objectif

Mettre en place une équipe d'IA capable d'analyser l'intégralité du dépôt Foot Manager, comprendre ses dépendances, proposer des corrections, écrire des tests, exécuter les vérifications et recommencer jusqu'à obtenir un résultat vérifiable.

Contraintes :
- zéro abonnement obligatoire ;
- zéro API payante obligatoire ;
- privilégier les modèles exécutés localement ;
- préserver le fonctionnement local de Foot Manager et ne pas imposer Supabase ;
- ne jamais modifier la production sans validation humaine ;
- protéger les données des joueurs mineurs, familles, contacts et informations médicales.

Le coût logiciel visé est nul. Le matériel, l'électricité et une éventuelle connexion Internet restent à la charge de l'utilisateur.

## 2. Constat sur le dépôt au 5 décembre 2026

Le dépôt est accessible et la branche par défaut est `main`. Le graphe Graphify disponible correspond au commit `e17f755c27576fd4639da55025cd4441ee211a28`, indexé le 2 décembre 2026.

### Éléments déjà présents

- Agnès possède une API Node séparée dans `services/agnes-api`.
- NEXUS possède un registre déclaratif de 10 entrées : NEXUS et 9 agents spécialisés.
- Les moteurs spécialisés existent dans `assets/js/nexus/` : convocations, transport, effectif, entraînement, coachs, match, performance, administration et communication.
- `common.js` charge dynamiquement le registre NEXUS puis sa passerelle.
- Le tableau de bord lance un audit local synchrone et en lecture seule.
- Une suite de 4 tests Node existe pour l'API Agnès.
- Graphify est déjà connecté au dépôt et son index est exploitable.

### Limites constatées

1. Les agents NEXUS actuels sont principalement des moteurs JavaScript locaux et synchrones. Ils ne constituent pas encore une équipe de modèles IA qui raisonne et se délègue des tâches.
2. La passerelle indique explicitement que l'API distante Agnès n'est pas connectée ; une demande explicite à Agnès est bloquée plutôt que simulée.
3. L'API Agnès actuelle appelle uniquement NVIDIA NIM et exige `NVIDIA_API_KEY`. Elle ne répond donc pas à l'objectif zéro API payante garantie.
4. Le jeton `NEXUS_API_TOKEN` est prévu pour les échanges serveur-à-serveur. Le README indique que le login actuel est local au navigateur et qu'un branchement direct du frontend est volontairement désactivé.
5. Le service Render est déclaré sur le plan gratuit, mais son modèle IA reste externe et dépend d'une clé NVIDIA.
6. La suite de tests actuelle couvre l'API Agnès, pas l'ensemble des pages et des parcours métier.
7. Le workflow GitHub Actions `agnes-api-tests.yml` ne cible que la branche `feature/nexus-agents-foundation` pour les événements push et pull request. Cette branche n'apparaît pas dans la liste des branches actuelle ; le workflow ne constitue donc pas une validation fiable des changements sur `main`.
8. Aucun test navigateur global n'a été identifié dans l'arborescence actuelle.

Ces constats proviennent de la lecture du dépôt ; les tests n'ont pas encore été exécutés dans un environnement local et les pages n'ont pas encore été parcourues dans un navigateur réel.

## 3. Architecture recommandée — zéro API obligatoire

### A. Poste de développement local

- **Ollama** : exécute les modèles sur le PC et expose un service local.
- **OpenCode** : agent principal de développement ; explore le dépôt, prépare les changements, exécute les commandes et travaille sur une branche dédiée.
- **Qwen Coder ou DeepSeek Coder** : modèles locaux candidats pour la programmation et l'analyse. Le modèle précis sera choisi après mesure de la RAM, du CPU, du GPU et de l'espace disque.
- **Graphify** : cartographie les symboles, dépendances, appels et tests liés ; il complète l'analyse, mais ne remplace ni les tests ni la lecture du code.
- **OpenHands (facultatif, phase ultérieure)** : agent d'exécution dans un environnement isolé. Ne pas l'ajouter tant que le besoin et les ressources matérielles ne sont pas confirmés.

### B. Rôle des composants existants

- **Agnès** : assistante générale de Foot Manager ; peut recevoir une demande explicite de coordination.
- **NEXUS** : registre, contrôle d'accès et orchestration des agents métier de l'application.
- **Agents métier** : continuent à produire des audits, analyses et brouillons locaux dans leur domaine.
- **OpenCode** : reste l'agent chargé de modifier le code source. Il ne doit pas recevoir un accès direct aux données réelles des joueurs.

Le développeur IA et les agents métier de l'application sont deux couches distinctes : l'agent de développement travaille sur le dépôt ; les agents métier travaillent sur les données du club selon leurs permissions.

### C. Flux de travail

```text
Utilisateur
    |
    v
Agnès / demande de développement
    |
    v
OpenCode (agent développeur local)
    |------ Graphify : carte du code et dépendances
    |------ Ollama : modèle Qwen / DeepSeek local
    |------ Tests : unitaires, intégration, navigateur
    |
    v
Branche Git de travail
    |
    v
Rapport + preuves + diff
    |
    v
Validation humaine
    |
    v
Pull request
    |
    v
Intégration et déploiement après accord
```

OpenHands peut être ajouté plus tard comme agent d'exécution secondaire, mais il n'est pas nécessaire pour obtenir une première chaîne de développement fiable.

## 4. Pourquoi ne pas connecter immédiatement Ollama à Render ?

Ollama exécuté sur le PC de l'utilisateur n'est pas automatiquement accessible depuis un service Render distant. Exposer le PC sur Internet ou transmettre un jeton serveur dans le navigateur serait une mauvaise solution.

Pour respecter la gratuité et la sécurité, la première version doit faire tourner OpenCode et Ollama sur le poste local. L'application Foot Manager hébergée continue à fonctionner indépendamment. Un éventuel assistant IA dans l'application sera étudié séparément, avec une authentification serveur adaptée et sans secret dans le navigateur.

## 5. Permissions et garde-fous

Par défaut :
- lecture du dépôt autorisée ;
- analyse, rapports et propositions autorisés ;
- modifications uniquement sur une branche de travail ;
- sauvegarde Git avant chaque série de corrections ;
- tests exécutés avant de proposer une intégration.

Confirmation humaine obligatoire avant :
- suppression ou migration de données ;
- modification de l'authentification ou des rôles ;
- modification du stockage ou du format des sauvegardes ;
- ajout ou retrait de dépendances sensibles ;
- fusion vers `main` ;
- déploiement en production.

Les secrets, clés API, codes de connexion et données personnelles des joueurs ne doivent pas être inclus dans les prompts, journaux ou jeux de tests.

## 6. Plan de réalisation

### Phase 0 — Audit initial
- établir l'inventaire des pages, scripts, styles, services et workflows ;
- cartographier les liens HTML, les ressources et les dépendances ;
- recenser les fonctions métier et leurs clés de stockage ;
- relever les tests existants et les zones sans couverture ;
- produire une liste d'anomalies avec preuve et priorité.

### Phase 1 — Vérification du poste
- relever CPU, RAM, GPU et espace disque ;
- choisir un modèle local compatible ;
- installer/configurer Ollama ;
- installer/configurer OpenCode ;
- vérifier qu'une tâche simple fonctionne sans clé API externe.

### Phase 2 — Banc de tests
- corriger le déclenchement CI pour qu'il valide les branches et pull requests de travail ;
- ajouter des tests unitaires aux fonctions métier critiques ;
- ajouter des tests de parcours navigateur pour connexion, rôles, joueurs, matchs, entraînements, convocations et sauvegardes ;
- vérifier export/import et stockage local sur des données de test.

### Phase 3 — Corrections contrôlées
- une anomalie par correction ou petit lot cohérent ;
- diff lisible et explication des impacts ;
- tests ciblés puis non-régression ;
- aucune écriture directe sur `main`.

### Phase 4 — Validation et livraison
- rapport des changements et des tests réellement exécutés ;
- liste des points non vérifiés ;
- prévisualisation ;
- validation explicite avant fusion et déploiement.

## 7. Critères d'acceptation

Le système sera considéré prêt lorsque :
- un modèle local répond sans API externe ;
- OpenCode peut analyser le dépôt complet et citer les fichiers concernés ;
- les changements sont isolés sur une branche ;
- les tests automatisés sont exécutables et leurs résultats sont conservés ;
- chaque correction est accompagnée d'une preuve de vérification ;
- les actions sensibles sont bloquées jusqu'à validation ;
- aucun secret ni donnée réelle de joueur n'est envoyé au modèle.

## 8. Prochaine étape technique

Avant de sélectionner un modèle Qwen ou DeepSeek, relever la configuration matérielle du PC. Ensuite, installer le couple Ollama + OpenCode et effectuer un premier audit strictement en lecture seule sur le dépôt. Aucun changement de code applicatif n'est requis pour cette première validation.
