// Gestion de la synchronisation hors-ligne + alertes admin
(function() {
  const SYNC_KEY = 'pendingSync';
  const LAST_SYNC_KEY = 'lastSync';

  function getPending() {
    try { return JSON.parse(localStorage.getItem(SYNC_KEY) || '[]'); } catch (e) { return []; }
  }

  function addPending(action) {
    const pending = getPending();
    pending.push({
      id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
      action,
      timestamp: new Date().toISOString(),
      user: (window.FootManagerAuth && FootManagerAuth.getCurrentUser()) || { role: 'unknown' }
    });
    localStorage.setItem(SYNC_KEY, JSON.stringify(pending));
    updateSyncBadge();
    if (window.FootManagerAuth && FootManagerAuth.getCurrentUser()?.role === 'admin') {
      showAdminAlert(pending.length);
    }
    // Tentative de sync immédiate si en ligne
    if (navigator.onLine && window.FootManagerSupabase) {
      window.FootManagerSupabase.syncPending();
    }
  }

  function clearPending() {
    localStorage.setItem(SYNC_KEY, '[]');
    localStorage.setItem(LAST_SYNC_KEY, new Date().toISOString());
    updateSyncBadge();
  }

  function updateSyncBadge() {
    const count = getPending().length;
    let badge = document.getElementById('sync-badge');
    if (!badge) {
      badge = document.createElement('div');
      badge.id = 'sync-badge';
      badge.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#2FAEE0;color:#fff;padding:8px 14px;border-radius:20px;font-size:13px;font-weight:600;z-index:999;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.15);';
      document.body.appendChild(badge);
      badge.addEventListener('click', () => {
        if (count > 0) {
          if (confirm(count + ' modification(s) en attente. Synchroniser maintenant ?')) {
            if (window.FootManagerSupabase) window.FootManagerSupabase.syncPending();
          }
        } else {
          alert('Tout est synchronisé.');
        }
      });
    }
    badge.textContent = count > 0 ? `🔄 ${count} à synchroniser` : '✅ Synchronisé';
    badge.style.background = count > 0 ? '#a96908' : '#16834a';
  }

  function showAdminAlert(count) {
    if (count > 0 && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification('Foot Manager', { body: count + ' modification(s) à synchroniser' });
    }
  }

  window.FootManagerSync = {
    addPending,
    clearPending,
    getPending,
    updateSyncBadge
  };

  document.addEventListener('DOMContentLoaded', updateSyncBadge);
  window.addEventListener('storage', e => { if (e.key === SYNC_KEY) updateSyncBadge(); });
  window.addEventListener('online', () => {
    console.log('En ligne — tentative de sync');
    if (window.FootManagerSupabase) window.FootManagerSupabase.syncPending();
  });

  if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
    Notification.requestPermission();
  }
})();