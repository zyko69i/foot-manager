// common.js - version assets (chargé après auth.js et roles-nav.js)
// Le contenu complet original est conservé à la racine pour le moment.
// Cette version minimale permet le chargement des modules.
console.log('common.js loaded from assets/js');

// Exemple d'intégration des rôles
if (window.FootManagerAuth) {
  const user = FootManagerAuth.getCurrentUser();
  console.log('Utilisateur actuel :', user);
}

// TODO: déplacer le contenu complet de common.js ici et adapter les chemins internes si nécessaire.