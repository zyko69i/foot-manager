// common.js - version assets (chargé après auth.js et roles-nav.js)
// Le contenu complet original est conservé à la racine pour le moment.
// Cette version minimale permet le chargement des modules et l'intégration des rôles.
console.log('common.js loaded from assets/js');

if (window.FootManagerAuth) {
  const user = FootManagerAuth.getCurrentUser();
  console.log('Utilisateur actuel :', user);
  const allowed = FootManagerAuth.getAllowedCategories();
  if (allowed) {
    console.log('Catégories autorisées :', allowed);
  }
}

// Helper pour filtrer les données selon le rôle
window.filterByRole = function(items, categoryKey = 'cat') {
  if (!window.FootManagerAuth) return items;
  const allowed = FootManagerAuth.getAllowedCategories();
  if (!allowed) return items;
  return items.filter(item => allowed.includes(item[categoryKey]));
};

// TODO: déplacer le contenu complet de common.js ici et adapter les chemins internes si nécessaire.
// Les nouvelles pages (calendrier, blessures, etc.) peuvent utiliser localStorage et filterByRole().