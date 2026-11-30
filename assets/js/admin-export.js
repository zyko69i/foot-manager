// Export complet pour l'administrateur (durable, sans perte)
(function() {
  async function exportAll() {
    if (!window.supabase) {
      alert('Supabase non initialisé');
      return;
    }

    try {
      // Récupère la file de sync
      const { data: queue, error: e1 } = await supabase.from('sync_queue').select('*').order('created_at', { ascending: false });
      if (e1) throw e1;

      // Récupère aussi les données locales importantes
      const local = {
        players: JSON.parse(localStorage.getItem('players') || '[]'),
        matches: JSON.parse(localStorage.getItem('matches') || '[]'),
        injuries: JSON.parse(localStorage.getItem('injuries') || '[]'),
        payments: JSON.parse(localStorage.getItem('payments') || '[]'),
        events: JSON.parse(localStorage.getItem('events') || '[]'),
        journal: JSON.parse(localStorage.getItem('journal') || '[]')
      };

      const exportData = {
        exportedAt: new Date().toISOString(),
        syncQueue: queue || [],
        localData: local
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `foot-manager-export-${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      URL.revokeObjectURL(url);

      alert('Export réussi. Tu peux l\'importer dans ta base locale.');
    } catch (e) {
      console.error(e);
      alert('Erreur lors de l\'export : ' + e.message);
    }
  }

  window.AdminExport = { exportAll };
})();