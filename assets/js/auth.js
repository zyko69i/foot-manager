// Gestion des rôles et comptes (Admin / Secrétariat / Entraîneur)
(function() {
  const ROLES = {
    admin: { name: 'Administrateur', canSeeAll: true },
    secretariat: { name: 'Secrétariat', pages: ['documents', 'contacts', 'export', 'cotisations', 'journal'] },
    entraineur: { name: 'Entraîneur', filterByCategory: true, pages: ['index', 'categories', 'fiche-joueur', 'presences', 'terrains', 'matchs', 'calendrier', 'blessures'] }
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

  function getAllowedCategories() {
    const user = getCurrentUser();
    if (!user || user.role === 'admin') return null;
    if (user.role === 'entraineur' && user.categories) return user.categories;
    if (user.role === 'entraineur' && user.categorie) return [user.categorie];
    return null;
  }

  function login(login, code) {
    const accounts = JSON.parse(localStorage.getItem('accounts') || '[]');
    const account = accounts.find(a => a.login === login && a.code === code);
    if (!account) return false;
    setCurrentUser({
      role: account.role,
      name: account.prenom + ' ' + account.nom,
      login: account.login,
      categories: account.categorie ? [account.categorie] : [],
      categorie: account.categorie
    });
    return true;
  }

  window.FootManagerAuth = { getCurrentUser, setCurrentUser, canAccess, getAllowedCategories, login, ROLES };
})();