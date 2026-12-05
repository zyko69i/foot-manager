# MIMOUNI Soccer Stats

Application de gestion de club de football (U6-U18).
Site : https://foot-manager.onrender.com
GitHub : https://github.com/zyko69i/foot-manager

## Modules
Tableau de bord, catégories (joueurs), fiches individuelles style FIFA, évaluations mensuelles des compétences (0-99), historique de progression, matchs, présences détaillées (présent, absent, excusé, retard), convocations, documents, terrains et entraînements avec fiches pédagogiques détaillées (objectifs, intensité, exercices, minutage, matériel, sécurité, bilan et joueurs ciblés), contacts, paramètres, export CSV et sauvegarde/restauration JSON.

## Comptes et rôles
- À la première ouverture, crée le compte Administrateur depuis `comptes.html`.
- L'administrateur crée ensuite les comptes Entraîneur et Secrétariat (nom, prénom, date de naissance, téléphone).
- Identifiant auto : `prenom.nom`.
- Code temporaire généré.
- Rôles d'interface : Admin, Secrétariat, Entraîneur (filtre par catégorie). Les pages redirigent les sessions absentes et les modules limitent les catégories côté navigateur.
- **Limite de sécurité importante :** l'application est statique et utilise `localStorage`. Les rôles, comptes et données restent modifiables depuis les outils du navigateur ; ce mécanisme n'est pas une authentification serveur et ne doit pas être considéré comme une protection contre un utilisateur malveillant. Ne stocke pas de données sensibles ou médicales confidentielles dans cette version.
- Les utilisateurs peuvent changer leur code depuis `/mon-compte.html`.

## Données et synchronisation
- Les données métier (joueurs, matchs, présences, entraînements, etc.) sont actuellement enregistrées dans le `localStorage` du navigateur : elles restent propres à cet appareil.
- Aucun envoi vers Supabase : les données et le journal d'actions restent sur l'appareil.
- La sauvegarde JSON locale conserve les joueurs, matchs, présences, entraînements, fiches, cotisations, blessures, événements, annonces, comptes et historiques.
- Les codes des comptes sont inclus dans la sauvegarde : protège le fichier et ne le partage pas publiquement.
- Les fichiers joints stockés dans IndexedDB ne sont pas inclus ; ils doivent être sauvegardés séparément.
- Pour transférer le club vers un autre appareil, exporte le JSON puis importe-le sur le nouvel appareil.

## Installation et fonctionnement
Application statique HTML/CSS/JavaScript, hébergée sur Render à l’adresse https://foot-manager.onrender.com. Le service statique Render suit la branche `main` et se redéploie automatiquement à chaque push.
Application web progressive (PWA) : ajout possible à l'écran d'accueil sur les appareils compatibles et mise en cache des pages pour consultation hors connexion après le premier chargement.
Données principales en localStorage, avec synchronisation optionnelle vers Supabase.

## Version
Version actuelle : comptes + rôles + sync + changement de code.
