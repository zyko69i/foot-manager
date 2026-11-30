// Filtre le menu de navigation selon le rôle de l'utilisateur
(function() {
  function filterNav() {
    if (!window.FootManagerAuth) return;
    const user = FootManagerAuth.getCurrentUser();
    if (!user || user.role === 'admin') return; // Admin voit tout

    const navLinks = document.querySelectorAll('nav a');
    navLinks.forEach(link => {
      const href = link.getAttribute('href') || '';
      const page = href.replace('.html', '');
      if (!FootManagerAuth.canAccess(page)) {
        link.style.display = 'none';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', filterNav);
  window.addEventListener('footmanager:auth', filterNav);
})();