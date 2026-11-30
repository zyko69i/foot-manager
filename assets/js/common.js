// common.js - version assets avec intégration des rôles
// Le contenu complet original est conservé à la racine pour le moment.
// Cette version permet le chargement des modules et le filtrage par rôle.

console.log('common.js loaded from assets/js');

if (window.FootManagerAuth) {
  const user = FootManagerAuth.getCurrentUser();
  console.log('Utilisateur actuel :', user);
}

// Helper pour filtrer les données selon le rôle / catégorie
window.filterByRole = function(items, categoryKey = 'cat') {
  if (!window.FootManagerAuth) return items;
  const allowed = FootManagerAuth.getAllowedCategories();
  if (!allowed) return items;
  return items.filter(item => allowed.includes(item[categoryKey]));
};

// Pour brancher les nouvelles pages sur les vraies données, utiliser localStorage + filterByRole()
// Exemple : const players = filterByRole(JSON.parse(localStorage.getItem('players') || '[]'));