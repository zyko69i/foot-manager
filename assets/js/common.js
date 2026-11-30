// common.js - version assets avec intégration des rôles et de la sync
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

// Helper pour enregistrer une action et la mettre en file de sync
window.logAndSync = function(action, details) {
  if (window.addJournalLog) window.addJournalLog(action, details);
  if (window.FootManagerSync) {
    FootManagerSync.addPending({ type: action, details });
  }
};

// Exemple d'utilisation dans les pages :
// logAndSync('ajout_joueur', { name: 'Dupont', cat: 'U10' });