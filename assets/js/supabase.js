// Client Supabase pour la synchronisation
// Projet : foot-manager (fdtkymcdvdgqajlzvymt)

const SUPABASE_URL = 'https://fdtkymcdvdgqajlzvymt.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZkdGt5bWNkdmRncWFqbHp2eW10Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU4OTIzMDIsImV4cCI6MjExMTQ2ODMwMn0.AsUXOI3GVGBGBATn7nfDqTn8vNzhKFr28eG1KLXcZ7M';

let supabaseClient = null;

function initSupabase() {
  if (typeof createClient === 'undefined') {
    console.warn('Supabase JS non chargé.');
    return;
  }
  supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  window.supabase = supabaseClient;
  console.log('Supabase initialisé');
}

async function syncPending() {
  if (!supabaseClient) return;
  const pending = window.FootManagerSync ? FootManagerSync.getPending() : [];
  if (!pending.length) return;

  try {
    // Envoie vers une table sync_queue ( à créer dans Supabase )
    const { error } = await supabaseClient.from('sync_queue').insert(pending);
    if (error) throw error;
    console.log('Sync réussie de', pending.length, 'éléments');
    if (window.FootManagerSync) FootManagerSync.clearPending();
  } catch (e) {
    console.error('Erreur de sync :', e);
  }
}

window.FootManagerSupabase = { initSupabase, syncPending };

if (!document.querySelector('script[src*="supabase"]')) {
  const s = document.createElement('script');
  s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  s.onload = initSupabase;
  document.head.appendChild(s);
}