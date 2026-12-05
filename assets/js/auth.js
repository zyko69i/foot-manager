// Gestion des rôles et comptes (Admin / Secrétariat / Entraîneur)
(function() {
  const ROLES = {
    admin: { name: 'Administrateur', canSeeAll: true },
    secretariat: { name: 'Secrétariat', pages: ['documents', 'contacts', 'export', 'cotisations', 'journal', 'evenements', 'annonces', 'mon-compte'] },
    entraineur: { name: 'Entraîneur', filterByCategory: true, pages: ['index', 'categories', 'fiche-joueur', 'progression', 'presences', 'terrains', 'matchs', 'transport', 'calendrier', 'blessures', 'mon-compte'] }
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

  function changeCode(oldCode, newCode) {
    const user = getCurrentUser();
    if (!user) return { ok: false, error: 'Non connecté' };
    const accounts = JSON.parse(localStorage.getItem('accounts') || '[]');
    const idx = accounts.findIndex(a => a.login === user.login);
    if (idx === -1) return { ok: false, error: 'Compte introuvable' };
    if (accounts[idx].code !== oldCode) return { ok: false, error: 'Ancien code incorrect' };
    if (!newCode || newCode.length < 4) return { ok: false, error: 'Le nouveau code doit faire au moins 4 caractères' };
    accounts[idx].code = newCode;
    localStorage.setItem('accounts', JSON.stringify(accounts));
    if (window.logAndSync) logAndSync('changement_code', { login: user.login });
    return { ok: true };
  }

  window.FootManagerAuth = { getCurrentUser, setCurrentUser, canAccess, getAllowedCategories, login, changeCode, ROLES };
})();