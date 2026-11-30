// Gestion des rôles et comptes (Admin / Secrétariat / Entraîneur)
(function() {
  const ROLES = {
    admin: { name: 'Administrateur', canSeeAll: true },
    secretariat: { name: 'Secrétariat', pages: ['documents', 'contacts', 'export', 'cotisations'] },
    entraineur: { name: 'Entraîneur', filterByCategory: true }
  };

  function getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem('currentUser') || 'null');
    } catch (e) { return null; }
  }

  function setCurrentUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
    window.dispatchEvent(new Event('footmanager:auth'));
  }

  function canAccess(page) {
    const user = getCurrentUser();
    if (!user || user.role === 'admin') return true;
    const role = ROLES[user.role];
    if (!role) return false;
    if (role.pages) return role.pages.includes(page);
    return true;
  }

  window.FootManagerAuth = { getCurrentUser, setCurrentUser, canAccess, ROLES };
})();