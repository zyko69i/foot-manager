// Client Supabase pour la synchronisation
// Projet : foot-manager (fdtkymcdvdgqajlzvymt)
// Remplace SUPABASE_URL et SUPABASE_ANON_KEY par tes vraies valeurs

const SUPABASE_URL = 'https://fdtkymcdvdgqajlzvymt.supabase.co';
const SUPABASE_ANON_KEY = 'TON_ANON_KEY_ICI'; // à remplacer

let supabaseClient = null;

function initSupabase() {
  if (typeof createClient === 'undefined') {
    console.warn('Supabase JS non chargé. Ajoute le script CDN dans le HTML.');
    return;
  }
  supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  window.supabase = supabaseClient;
  console.log('Supabase initialisé');
}

// Exemple de sync
async function syncPending() {
  if (!supabaseClient) return;
  const pending = window.FootManagerSync ? FootManagerSync.getPending() : [];
  if (!pending.length) return;

  // Ici tu enverras les données vers Supabase
  // Exemple : await supabaseClient.from('sync_queue').insert(pending);

  console.log('Sync de', pending.length, 'éléments');
  if (window.FootManagerSync) FootManagerSync.clearPending();
}

window.FootManagerSupabase = { initSupabase, syncPending };

// Charger le CDN Supabase si besoin
if (!document.querySelector('script[src*="supabase"]')) {
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  s.onload = initSupabase;
  document.head.appendChild(s);
}