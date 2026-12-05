# MIMOUNI Soccer Stats

Application de gestion de club de football (U6-U18).
Site : https://foot-manager.onrender.com
GitHub : https://github.com/zyko69i/foot-manager

## Modules
Tableau de bord, catégories (joueurs), fiches individuelles style FIFA, évaluations mensuelles des compétences (0-99), historique de progression, matchs, présences détaillées (présent, absent, excusé, retard), convocations, documents, terrains et entraînements avec fiches pédagogiques détaillées (objectifs, intensité, exercices, minutage, matériel, sécurité, bilan et joueurs ciblés), contacts, paramètres, export CSV et sauvegarde/restauration JSON.

## Comptes et rôles
- L'admin crée les comptes depuis `comptes.html` (nom, prénom, date de naissance, téléphone).
- Identifiant auto : `prenom.nom`.
- Code temporaire généré.
- Rôles : Admin, Secrétariat, Entraîneur (filtre par catégorie).
- Les utilisateurs peuvent changer leur code depuis `/mon-compte.html`.

## Synchronisation
- Mode hors-ligne + file d'attente (`sync.js`).
- Sync automatique vers Supabase dès que le réseau revient.
- Badge + alerte pour l'admin.
- Export / Import JSON complet pour sauvegarde durable.

## Installation et fonctionnement
Application statique HTML/CSS/JavaScript, hébergée sur Render à l’adresse https://foot-manager.onrender.com. Le service statique Render suit la branche `main` et se redéploie automatiquement à chaque push.
Application web progressive (PWA) : ajout possible à l'écran d'accueil sur les appareils compatibles et mise en cache des pages pour consultation hors connexion après le premier chargement.
Données principales en localStorage, avec synchronisation optionnelle vers Supabase.

## Version
Version actuelle : comptes + rôles + sync + changement de code.
