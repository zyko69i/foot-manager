// Filtre le menu de navigation selon le rôle de l'utilisateur
(function() {
  window.filterByRole = function(items, field) {
    if (!Array.isArray(items)) return [];
    if (!window.FootManagerAuth) return items;
    const allowed = FootManagerAuth.getAllowedCategories();
    if (allowed === null) return items;
    const key = field || "cat";
    return items.filter(item => item && allowed.includes(item[key]));
  };

  function filterNav() {
    if (!window.FootManagerAuth) return;
    const user = FootManagerAuth.getCurrentUser();
    if (!user || user.role === 'admin') {
      // Admin voit tout
      document.querySelectorAll('nav a').forEach(link => link.style.display = '');
      return;
    }

    const navLinks = document.querySelectorAll('nav a');
    navLinks.forEach(link => {
      const href = link.getAttribute('href') || '';
      const page = href.replace('.html', '').replace('./', '');
      if (!FootManagerAuth.canAccess(page)) {
        link.style.display = 'none';
      } else {
        link.style.display = '';
      }
    });

    // Pour les entraîneurs : on peut ajouter un indicateur de catégorie
    if (user.role === 'entraineur' && user.categories) {
      console.log('Entraîneur limité aux catégories :', user.categories);
    }
  }

  document.addEventListener('DOMContentLoaded', filterNav);
  window.addEventListener('footmanager:auth', filterNav);
})();