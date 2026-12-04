# NEXUS — état réel du socle Foot Manager

## Périmètre

NEXUS est le registre, la passerelle et l'orchestrateur local des agents spécialisés de Foot Manager. Il complète l'application existante et ne la remplace pas.

## Règles métier

- Les agents spécialisés restent autonomes dans leur domaine.
- NEXUS orchestre un audit commun à la demande ou via les déclencheurs locaux configurés.
- Agnès reste l'intelligence générale. Elle ne coordonne les agents que sur demande explicite.
- Une coordination ne donne pas automatiquement un droit d'écriture.
- Les rapports et audits sont en lecture seule ; les propositions restent des brouillons tant qu'une personne autorisée ne les valide pas.
- Les données sensibles ne sont transmises que si elles sont strictement nécessaires. Les détails médicaux ne doivent pas être exposés aux autres agents.

## Agents déclarés dans `assets/js/nexus/registry.js`

| Identifiant | Domaine |
|---|---|
| NEXUS | Coordination et supervision |
| CONVOCA | Convocations et relances |
| TRANSPORT | Déplacements et covoiturage |
| ÉQUIPEMENTS | Inventaire et stocks |
| EFFECTIF | Joueurs, licences, équipes et catégories |
| ENTRAÎNEMENT | Séances et cohérence sportive |
| COACHS | Entraîneurs et affectations |
| MATCH | Rencontres, feuilles et statistiques |
| PERFORMANCE | Statistiques et progression |
| ADMIN | Documents et administration |
| COMMUNICATION | Contacts et messages |

La présence dans le registre signifie qu'un agent est déclaré, pas qu'il est opérationnel sur chaque page. La disponibilité doit être établie par la passerelle à partir du moteur réellement chargé.

## État technique vérifié sur la branche `feature/club-enterprise-automation`

- `registry.js` expose les agents déclarés et leurs permissions descriptives.
- `bridge.js` fournit le statut des moteurs, le contrôle d'accès applicatif par page et l'exécution locale des fonctions prises en charge.
- `automation.js` sait lancer un audit à l'ouverture, après changement de données, au retour sur l'onglet et toutes les quinze minutes tant que la page reste ouverte. Les rapports et l'historique sont conservés dans `localStorage`.
- Les moteurs spécialisés sont répartis dans `assets/js/nexus/`. Certains exposent leur API indépendamment de l'affichage ; d'autres ne l'exposent qu'après le montage de leur page. Leur disponibilité depuis le tableau de bord n'est donc pas encore uniforme.
- Le tableau de bord `orchestrator.js` sait afficher le résultat d'un audit, mais le chargement complet et ordonné du registre, de la passerelle et de l'automatisation doit être garanti par la page d'accueil.
- Le module ÉQUIPEMENTS est actuellement dans `assets/js/equipment-stock.js`. Il gère l'interface et le stockage local, mais n'expose pas encore le contrat `FootManagerEquipment.getReport()` attendu par la passerelle.
- Le service Agnès existe dans `services/agnes-api/` et appelle NVIDIA côté serveur. Il exige `NEXUS_API_TOKEN` et `NVIDIA_API_KEY`. Le login actuel de Foot Manager étant local au navigateur, le frontend ne l'appelle volontairement pas : aucun jeton serveur ne doit être placé dans le navigateur.
- Les permissions du registre sont descriptives. Le contrôle `FootManagerAuth.canAccess()` côté navigateur améliore le filtrage de l'interface, mais ne constitue pas à lui seul une autorisation serveur.

## Limites à ne pas masquer

- L'automatisation locale ne fonctionne pas en arrière-plan lorsque l'application est fermée.
- Un déclenchement périodique dans un onglet ouvert n'est pas un service permanent.
- Les rapports ne prouvent pas qu'un agent a exécuté une tâche externe : ils reflètent uniquement les fonctions locales effectivement appelées.
- Aucun SMS, e-mail, réservation, paiement ou changement sportif ne doit être envoyé ou validé automatiquement sans intégration et autorisation explicites.
- L'API Agnès distante n'est pas considérée comme connectée au frontend tant qu'une authentification serveur sûre n'est pas disponible.

## Suite de réalisation — ordre de travail

1. Garantir le chargement ordonné du registre, de la passerelle et de l'automatisation sur le tableau de bord.
2. Uniformiser les contrats des moteurs : `getStatus()`, `getReport()` et, uniquement si nécessaire, des actions explicites validées.
3. Exposer ÉQUIPEMENTS en lecture seule à NEXUS sans monter son interface sur le tableau de bord.
4. Rendre les moteurs utilisables depuis le tableau de bord sans dépendre du montage visuel d'une autre page.
5. Vérifier chaque correspondance de page et chaque permission avec les rôles réels.
6. Ajouter des tests automatisés pour disponibilité, refus d'accès, erreurs de moteur et données absentes.
7. Concevoir séparément l'authentification serveur avant tout branchement du frontend à l'API Agnès.
8. Effectuer les tests visuels mobile et ordinateur à la fin, puis seulement préparer l'intégration à `main`.

## Règles de persistance

- Conserver le fonctionnement local actuel ; ne pas réintroduire une dépendance cloud obligatoire.
- Ne jamais enregistrer de clé API, jeton ou secret dans le dépôt ou le navigateur.
- Toute migration ou suppression de données doit être précédée d'une sauvegarde et d'une validation explicite.
- Distinguer les données absentes des valeurs égales à zéro.
