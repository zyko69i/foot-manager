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

// Affiche un indicateur utilisateur + lien Mon compte dans le header si présent
document.addEventListener('DOMContentLoaded', () => {
  const user = window.FootManagerAuth && FootManagerAuth.getCurrentUser();
  if (!user) return;
  const header = document.querySelector('header');
  if (header && !document.getElementById('user-badge')) {
    const badge = document.createElement('div');
    badge.id = 'user-badge';
    badge.style.cssText = 'margin-left:auto; display:flex; align-items:center; gap:12px; font-size:14px;';
    badge.innerHTML = `<span>${user.name}</span> <a href="mon-compte.html" style="color:#fff; text-decoration:underline;">Mon compte</a>`;
    header.appendChild(badge);
  }
});