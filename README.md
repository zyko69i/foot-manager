# MIMOUNI Soccer Stats

Application de gestion de club de football (U6-U18).
Site : https://foot-manager.onrender.com
GitHub : https://github.com/zyko69i/foot-manager

## Modules
Tableau de bord, catégories (joueurs), fiches individuelles style FIFA, évaluations mensuelles des compétences (0-99), historique de progression, matchs, présences détaillées (présent, absent, excusé, retard), convocations, documents, terrains et entraînements avec fiches pédagogiques détaillées (objectifs, intensité, exercices, minutage, matériel, sécurité, bilan et joueurs ciblés), contacts, paramètres, export CSV et sauvegarde/restauration JSON.

## Installations
1 grand terrain synthétique, 2 grands terrains en herbe, 1 gymnase (entraînement uniquement).
Découpage des grands terrains : U6-U8 en 6, U9-U13 en 2, U14+ terrain entier (constante SPLIT dans common.js).

## Installation et fonctionnement
Application statique HTML/CSS/JavaScript, déployée sur Vercel à chaque push sur main.
Application web progressive (PWA) : ajout possible à l'écran d'accueil sur les appareils compatibles et mise en cache des pages pour consultation hors connexion après le premier chargement.
Toutes les données de l’application sont conservées localement dans le navigateur de l’appareil : localStorage pour les données métier et IndexedDB pour les fichiers joueurs. Il n’y a ni compte distant, ni synchronisation, ni service externe. Les sauvegardes JSON permettent de transférer ou restaurer les données manuellement. Les accès ne sont pas isolés par utilisateur : toute personne utilisant le même navigateur peut accéder aux données.

## Version
Version 6 : suivi des présences par séance et par type (entraînement, match, autre), avec statuts présent, absent, excusé et en retard. Les feuilles sont historisées par date et catégorie, exportables en CSV et incluses dans les sauvegardes JSON. Le cache PWA est renouvelé pour diffuser la mise à jour.


## Fiches joueurs et progression
Chaque joueur dispose d'une fiche individuelle avec 22 compétences notées de 0 à 99 : physiques, techniques, tactiques, mentales et gardien. L'entraîneur réalise une évaluation mensuelle, renseigne le contexte (entraînements, matchs, minutes, buts, passes, présence) et ajoute ses observations. La note globale est une moyenne indicative des 22 compétences ; elle ne constitue pas une mesure automatique ou scientifique du niveau. L'historique conserve les évaluations mois par mois. Le parcours du joueur suit également les catégories U6 à U18, les changements de catégorie, les bilans de saison, distinctions, retours et départs, avec dates et observations. Les évaluations et événements de parcours sont inclus dans les sauvegardes JSON.


## Préparation des séances
Depuis Terrains et entraînements, le bouton « Préparer séance » ouvre une fiche liée au créneau : date, entraîneur, objectif, intensité, groupe de joueurs, déroulé minuté (échauffement, atelier principal, jeu, retour au calme), matériel, sécurité et bilan. Les préparations sont incluses dans les sauvegardes JSON. Le suivi des présences reste géré séparément dans le module Présences.

## Suivi de la charge d'entraînement
Chaque préparation de séance permet de ventiler le temps réellement consacré à 15 caractéristiques physiques, techniques, tactiques et mentales, par pas de 15 minutes (15, 30, 45, 60 minutes, etc.). Chaque ventilation est historisée par date afin de conserver les séances successives d'un même créneau. Le tableau de bord propose un filtre par catégorie, les volumes et leur répartition sur 7, 30 ou 90 jours, ou sur tout l'historique, ainsi qu'une vue des huit dernières semaines et des points à examiner (qualités très concentrées, peu représentées ou séances sans ventilation). Les repères de répartition servent à guider l'analyse de l'éducateur ; ils ne mesurent pas la charge physiologique individuelle et ne constituent pas un diagnostic médical ou sportif. L'historique est exportable en CSV et inclus dans les sauvegardes/restaurations JSON.


## Synchronisation cloud (Supabase)
Le projet Supabase indépendant `foot-manager` est hébergé dans la région Paris (eu-west-3). Les données applicatives sont synchronisées par compte dans `public.club_data` (JSONB par clé), avec Row Level Security : chaque compte ne peut lire et modifier que ses propres données. Le bucket privé `player-documents` est créé avec une limite de 20 Mo par fichier et des politiques d'accès par utilisateur.

Au premier lancement après déploiement, ouvrir le bouton « Cloud », créer un compte avec une adresse e-mail et un mot de passe de 8 caractères minimum, puis confirmer l'adresse e-mail si Supabase le demande. La première synchronisation importe les données locales de cet appareil ; lors d'une connexion ultérieure, les données cloud sont restaurées et les nouvelles modifications sont synchronisées automatiquement.

Important : les nouveaux fichiers ajoutés depuis Documents pendant une session Cloud sont envoyés dans le bucket privé puis conservés localement pour le mode hors connexion. Les fichiers ajoutés avant l'activation du cloud restent uniquement dans IndexedDB sur leur appareil : il faut les ajouter à nouveau pour les transférer. Conserver une sauvegarde JSON avant toute première connexion cloud.

## Comptes du club et synchronisation partagée
Au premier lancement, la fenêtre Cloud propose de créer l'espace du club avec un compte administrateur. Le responsable choisit de conserver les données locales de cet appareil ou de démarrer avec un club vide. Les données du club sont ensuite synchronisées dans un espace partagé Supabase, séparé par club et protégé par RLS. L'administrateur peut inviter des comptes depuis « Comptes & accès » :
- **Administrateur** : gestion complète du club et des accès.
- **Secrétariat** : gestion des informations administratives et accès à toutes les catégories.
- **Entraîneur** : accès limité aux catégories qui lui sont affectées. Les données synchronisées des catégories sont isolées côté base de données.
Les invitations sont envoyées par e-mail ; chaque collaborateur définit son propre mot de passe. Aucun mot de passe n'est partagé par le club.

## Équipes et sous-groupes
Chaque catégorie U6 à U18 peut être répartie en six sous-groupes maximum : Équipe 1 à Équipe 6. Chaque équipe est limitée à **20 joueurs**. L'affectation est choisie dans la fiche joueur et réutilisée dans les feuilles de match, les convocations, l'appel des présences et la planification des entraînements. Les anciennes rencontres et séances sans équipe restent visibles en « Toutes les équipes ». Les anciens joueurs sans équipe sont répartis automatiquement dans les premières équipes disponibles.
