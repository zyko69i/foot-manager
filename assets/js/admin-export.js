// Export / Import complet pour l'administrateur (durable, sans perte)
(function() {
  async function exportAll() {
    if (!window.supabase) {
      alert('Supabase non initialisé');
      return;
    }

    try {
      const { data: queue, error: e1 } = await supabase.from('sync_queue').select('*').order('created_at', { ascending: false });
      if (e1) throw e1;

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

      alert('Export réussi.');
    } catch (e) {
      console.error(e);
      alert('Erreur lors de l\'export : ' + e.message);
    }
  }

  function importAll(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      try {
        const data = JSON.parse(e.target.result);
        if (!data.localData) throw new Error('Format invalide');

        // Restaure les données locales
        Object.keys(data.localData).forEach(key => {
          localStorage.setItem(key, JSON.stringify(data.localData[key]));
        });

        alert('Import réussi. Recharge la page pour voir les données.');
        location.reload();
      } catch (err) {
        alert('Erreur d\'import : ' + err.message);
      }
    };
    reader.readAsText(file);
  }

  window.AdminExport = { exportAll, importAll };
})();