// Gestion des rôles et comptes (Admin / Secrétariat / Entraîneur)
(function() {
  "use strict";
  const ROLES = {
    admin: { name: 'Administrateur', canSeeAll: true },
    secretariat: { name: 'Secrétariat', pages: ['documents', 'contacts', 'export', 'cotisations', 'evenements', 'annonces', 'mon-compte'] },
    entraineur: { name: 'Entraîneur', filterByCategory: true, pages: ['index', 'categories', 'fiche-joueur', 'progression', 'presences', 'terrains', 'matchs', 'convocations', 'transport', 'calendrier', 'annonces', 'blessures', 'mon-compte'] }
  };
  const VALID_CATEGORY = value => typeof value === "string" && /^U(?:[6-9]|1[0-8])$/.test(value);
  function getCurrentUser() {
    try {
      const user = JSON.parse(localStorage.getItem('currentUser') || 'null');
      return user && typeof user === "object" && !Array.isArray(user) ? user : null;
    } catch (_) { return null; }
  }
  function setCurrentUser(user) {
    localStorage.setItem('currentUser', JSON.stringify(user));
    window.dispatchEvent(new Event('footmanager:auth'));
  }
  function canAccess(page) {
    const user = getCurrentUser();
    if (!user) return false;
    if (user.role === 'admin') return true;
    const role = ROLES[user.role];
    return !!(role && Array.isArray(role.pages) && role.pages.includes(page));
  }
  function getAllowedCategories() {
    const user = getCurrentUser();
    if (!user) return [];
    if (user.role === 'admin') return null;
    if (user.role !== 'entraineur') return [];
    const categories = Array.isArray(user.categories) ? user.categories.filter(VALID_CATEGORY) : [];
    if (categories.length) return Array.from(new Set(categories));
    return VALID_CATEGORY(user.categorie) ? [user.categorie] : [];
  }
  function getAllowedTeams() {
    const user = getCurrentUser();
    if (!user) return [];
    if (user.role === 'admin') return null;
    if (user.role !== 'entraineur') return [];
    const values = Array.isArray(user.teams) ? user.teams : (user.team ? [user.team] : []);
    return Array.from(new Set(values.filter(value => typeof value === "string" && /^Équipe [1-6]$/.test(value))));
  }
  function canAccessAssignment(category, team) {
    const user = getCurrentUser();
    if (!user) return false;
    if (user.role === "admin" || user.role === "secretariat") return true;
    if (user.role !== "entraineur") return false;
    const categories = getAllowedCategories();
    if (!Array.isArray(categories) || !categories.includes(String(category || ""))) return false;
    const teams = getAllowedTeams();
    if (!teams.length) return true;
    return !!team && team !== "Toutes les équipes" && teams.includes(String(team));
  }
  function filterPlayers(players) {
    return (Array.isArray(players) ? players : []).filter(player => canAccessAssignment(player && player.cat, player && player.team));
  }
  function filterMatches(matches) {
    return (Array.isArray(matches) ? matches : []).filter(match => canAccessAssignment(match && match.cat, match && match.team));
  }
  function login(login, code) {
    let accounts;
    try { accounts = JSON.parse(localStorage.getItem('accounts') || '[]'); }
    catch (_) { return false; }
    if (!Array.isArray(accounts)) return false;
    const account = accounts.find(a => a && a.login === login && a.code === code);
    if (!account || !ROLES[account.role]) return false;
    setCurrentUser({
      role: account.role,
      name: account.prenom + ' ' + account.nom,
      login: account.login,
      categories: account.categorie ? [account.categorie] : [],
      categorie: account.categorie || '',
      team: account.team || '',
      teams: account.team ? [account.team] : []
    });
    return true;
  }
  function changeCode(oldCode, newCode) {
    const user = getCurrentUser();
    if (!user) return { ok: false, error: 'Non connecté' };
    let accounts;
    try { accounts = JSON.parse(localStorage.getItem('accounts') || '[]'); }
    catch (_) { return { ok: false, error: 'Données de comptes illisibles' }; }
    if (!Array.isArray(accounts)) return { ok: false, error: 'Données de comptes invalides' };
    const idx = accounts.findIndex(a => a && a.login === user.login);
    if (idx === -1) return { ok: false, error: 'Compte introuvable' };
    if (accounts[idx].code !== oldCode) return { ok: false, error: 'Ancien code incorrect' };
    if (typeof newCode !== "string" || newCode.length < 4) return { ok: false, error: 'Le nouveau code doit faire au moins 4 caractères' };
    accounts[idx].code = newCode;
    try { localStorage.setItem('accounts', JSON.stringify(accounts)); }
    catch (_) { return { ok: false, error: 'Enregistrement impossible' }; }
    if (window.logAndSync) logAndSync('changement_code', { login: user.login });
    return { ok: true };
  }
  window.FootManagerAuth = { getCurrentUser, setCurrentUser, canAccess, getAllowedCategories, getAllowedTeams, canAccessAssignment, filterPlayers, filterMatches, login, changeCode, ROLES };
})();