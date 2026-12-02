# Agnès API — Foot Manager

Service Node.js séparé du site statique. Il appelle NVIDIA NIM côté serveur; aucune clé fournisseur n'est envoyée au navigateur.

## Variables Render

- \`NVIDIA_API_KEY\`: clé NVIDIA NIM (secret, à saisir dans Render).
- \`NEXUS_API_TOKEN\`: jeton serveur-à-serveur (généré par Render).
- \`NVIDIA_MODEL\`: modèle NVIDIA. Valeur par défaut: \`nvidia/nemotron-3-nano-omni-30b-a3b-reasoning\`.
- \`ALLOWED_ORIGINS\`: liste CSV des origines navigateur autorisées. Vide par défaut; l'API n'accepte alors aucun appel CORS depuis un navigateur.

Ne jamais placer ces secrets dans Git, le HTML, le JavaScript client, une URL ou un journal.

## Routes

- \`GET /health\`: état de santé et présence des variables, sans révéler leur valeur.
- \`POST /v1/agnes/chat\`: exige \`Authorization: Bearer <NEXUS_API_TOKEN>\` et un corps JSON \`{ "messages": [{ "role": "user", "content": "..." }] }\`.

Le jeton NEXUS est réservé aux appels serveur-à-serveur. Ne pas l'intégrer dans le navigateur. Le login actuel Foot Manager est local au navigateur et n'est pas une authentification serveur: le branchement direct du frontend est donc volontairement désactivé tant qu'une vraie session serveur n'a pas été mise en place.

## Sécurité et limites

- Historique limité à 20 messages; texte par message limité à 8 000 caractères; corps limité à 32 Ko.
- Authentification Bearer comparée en temps constant; limite locale de 20 requêtes/minute/IP; délai fournisseur de 60 s.
- Le navigateur ne peut envoyer que les rôles \`user\` et \`assistant\`; le prompt système reste côté serveur.
- Aucun outil d'écriture, aucune modification de données et aucun envoi de messages ne sont exposés.
- Les limites de débit en mémoire sont locales à une instance; ajouter un limiteur partagé avant une montée en charge.

## Tester

\`\`\`sh
npm test
npm start
\`\`\`
