(function () {
  "use strict";
  const SUPABASE_URL = "https://fdtkymcdvdgqajlzvymt.supabase.co";
  const SUPABASE_KEY = "sb_publishable_fr1--Qvm2oWm2JKOAKBTzQ_NSw_VKs-";
  const BUCKET = "player-documents";
  let client = null, user = null, ready = false, hydrating = null, channel = null;
  const timers = new Map();
  const nativeSet = Storage.prototype.setItem;
  const nativeRemove = Storage.prototype.removeItem;
  const parse = value => { try { return JSON.parse(value); } catch (_) { return value; } };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ownerKey = "fm-cloud-owner";
  const localKeys = () => Object.keys(localStorage).filter(k => !k.startsWith("sb-") && !k.startsWith("fm-"));
  function status(message, error) {
    const el = document.getElementById("fm-cloud-status");
    if (el) { el.textContent = message; el.dataset.error = error ? "1" : "0"; }
    const bar = document.getElementById("app-status");
    if (bar && ready) bar.textContent = (navigator.onLine ? "En ligne" : "Hors ligne") + " · Synchronisé avec le cloud";
  }
  async function saveRemote(key, raw) {
    if (!user || !ready || key.startsWith("sb-")) return;
    const value = parse(raw);
    const { error } = await client.from("club_data").upsert(
      { user_id: user.id, data_key: key, data_value: value },
      { onConflict: "user_id,data_key" }
    );
    if (error) status("Erreur de synchronisation : " + error.message, true);
  }
  function queueSave(key, raw) {
    clearTimeout(timers.get(key));
    timers.set(key, setTimeout(() => {
      timers.delete(key);
      saveRemote(key, raw).catch(e => status("Synchronisation interrompue : " + e.message, true));
    }, 450));
  }
  Storage.prototype.setItem = function (key, value) {
    const result = nativeSet.call(this, key, value);
    if (this === localStorage && ready && user && !String(key).startsWith("sb-")) queueSave(String(key), String(value));
    return result;
  };
  Storage.prototype.removeItem = function (key) {
    const result = nativeRemove.call(this, key);
    if (this === localStorage && ready && user && !String(key).startsWith("sb-")) {
      clearTimeout(timers.get(String(key))); timers.delete(String(key));
      client.from("club_data").delete().eq("user_id", user.id).eq("data_key", String(key))
        .then(({ error }) => { if (error) status("Erreur de suppression cloud : " + error.message, true); });
    }
    return result;
  };
  async function hydrate(nextUser) {
    if (!nextUser) return;
    if (ready && user && user.id === nextUser.id) return;
    if (hydrating === nextUser.id) return;
    hydrating = nextUser.id;
    ready = false; user = nextUser;
    status("Connexion au cloud…");
    const previousOwner = localStorage.getItem(ownerKey);
    if (previousOwner && previousOwner !== user.id) {
      const previousKeys = localKeys();
      previousKeys.forEach(key => nativeSet.call(localStorage, "fm-backup-" + previousOwner + "-" + key, localStorage.getItem(key)));
      previousKeys.forEach(key => nativeRemove.call(localStorage, key));
    }
    const { data, error } = await client.from("club_data").select("data_key,data_value").eq("user_id", user.id);
    if (error) { hydrating = null; status("Connexion impossible : " + error.message, true); return; }
    const cloudRows = data || [], cloudKeys = new Set(cloudRows.map(row => row.data_key));
    let changed = false;
    for (const row of cloudRows) {
      const current = localStorage.getItem(row.data_key);
      if (current === null || !same(parse(current), row.data_value)) {
        nativeSet.call(localStorage, row.data_key, JSON.stringify(row.data_value));
        changed = true;
      }
    }
    const localRows = localKeys().filter(key => !cloudKeys.has(key)).map(key => ({
      user_id: user.id, data_key: key, data_value: parse(localStorage.getItem(key))
    }));
    if (localRows.length) {
      const result = await client.from("club_data").upsert(localRows, { onConflict: "user_id,data_key" });
      if (result.error) { hydrating = null; status("Import local non terminé : " + result.error.message, true); return; }
    }
    nativeSet.call(localStorage, ownerKey, user.id);
    ready = true; hydrating = null;
    status("Connecté : " + user.email);
    const dialog = document.getElementById("fm-cloud-dialog");
    if (dialog) {
      dialog.querySelector("#fm-cloud-account").hidden = false;
      dialog.querySelector("#fm-cloud-form").hidden = true;
      dialog.querySelector("#fm-cloud-user").textContent = user.email;
      const openButton = document.getElementById("fm-cloud-open");
      if (openButton) openButton.textContent = "☁️ Connecté";
    }
    if (channel) client.removeChannel(channel);
    channel = client.channel("foot-manager-" + user.id)
      .on("postgres_changes", { event: "*", schema: "public", table: "club_data", filter: "user_id=eq." + user.id }, payload => {
        const row = payload.new || payload.old;
        if (!row || !row.data_key) return;
        if (payload.eventType === "DELETE") {
          if (localStorage.getItem(row.data_key) !== null) { nativeRemove.call(localStorage, row.data_key); location.reload(); }
          return;
        }
        const current = localStorage.getItem(row.data_key);
        if (current === null || !same(parse(current), row.data_value)) {
          nativeSet.call(localStorage, row.data_key, JSON.stringify(row.data_value));
          location.reload();
        }
      }).subscribe();
    if (changed) setTimeout(() => location.reload(), 180);
  }
  async function syncAll() {
    if (!user || !ready) return;
    const rows = localKeys().map(key => ({ user_id: user.id, data_key: key, data_value: parse(localStorage.getItem(key)) }));
    if (!rows.length) return;
    const { error } = await client.from("club_data").upsert(rows, { onConflict: "user_id,data_key" });
    status(error ? "Erreur de synchronisation : " + error.message : "Synchronisation terminée.", !!error);
  }
  function buildUI() {
    if (document.getElementById("fm-cloud-open")) return;
    const style = document.createElement("style");
    style.textContent = `
      #fm-cloud-open{position:fixed;right:14px;bottom:48px;z-index:110;border:0;border-radius:999px;padding:10px 15px;background:#102b46;color:#fff;font:600 13px system-ui;box-shadow:0 5px 18px #102b4640;cursor:pointer}
      #fm-cloud-dialog{width:min(440px,calc(100vw - 28px));border:0;border-radius:20px;padding:22px;box-shadow:0 20px 70px #0005;color:#183247}
      #fm-cloud-dialog::backdrop{background:#102b4680;backdrop-filter:blur(3px)}
      #fm-cloud-dialog h2{margin:0 0 8px;font-size:21px}
      #fm-cloud-dialog p{font-size:13px;line-height:1.5;color:#607080}
      #fm-cloud-dialog label{display:block;font-size:13px;margin:12px 0 5px}
      #fm-cloud-dialog input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #d5e0e8;border-radius:10px;font:inherit}
      #fm-cloud-dialog .fm-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
      #fm-cloud-dialog button{border:0;border-radius:10px;padding:11px 13px;background:#1769a0;color:white;font-weight:650;cursor:pointer}
      #fm-cloud-dialog button.secondary{background:#edf4f8;color:#183247}
      #fm-cloud-status{min-height:20px;margin-top:12px;color:#1769a0;overflow-wrap:anywhere}
      #fm-cloud-status[data-error="1"]{color:#b3261e}
      #fm-cloud-user{font-weight:650;color:#183247}
      @media(max-width:520px){#fm-cloud-open{right:10px;bottom:52px;padding:9px 12px}}
    `;
    document.head.appendChild(style);
    const open = document.createElement("button");
    open.id = "fm-cloud-open"; open.type = "button"; open.textContent = "☁️ Cloud";
    open.addEventListener("click", () => document.getElementById("fm-cloud-dialog").showModal());
    document.body.appendChild(open);
    const dialog = document.createElement("dialog");
    dialog.id = "fm-cloud-dialog";
    dialog.innerHTML = `
      <h2>Synchronisation Foot Manager</h2>
      <p>Connecte ton compte pour retrouver joueurs, matchs, présences, évaluations et entraînements sur tes appareils. Tes données restent privées au compte connecté.</p>
      <div id="fm-cloud-account" hidden><div id="fm-cloud-user"></div><div class="fm-actions"><button type="button" id="fm-cloud-sync">Synchroniser maintenant</button><button type="button" class="secondary" id="fm-cloud-out">Déconnexion</button></div></div>
      <form id="fm-cloud-form">
        <label for="fm-cloud-email">Adresse e-mail</label><input id="fm-cloud-email" type="email" autocomplete="email" required>
        <label for="fm-cloud-password">Mot de passe (8 caractères minimum)</label><input id="fm-cloud-password" type="password" minlength="8" autocomplete="current-password" required>
        <div class="fm-actions"><button type="submit">Se connecter</button><button type="button" class="secondary" id="fm-cloud-signup">Créer mon compte</button></div>
      </form>
      <p id="fm-cloud-status" role="status">Préparation de la connexion…</p>
      <div class="fm-actions"><button type="button" class="secondary" id="fm-cloud-close">Fermer</button></div>
    `;
    document.body.appendChild(dialog);
    dialog.querySelector("#fm-cloud-close").addEventListener("click", () => dialog.close());
    dialog.querySelector("#fm-cloud-sync").addEventListener("click", () => syncAll());
    dialog.querySelector("#fm-cloud-out").addEventListener("click", async () => {
      ready = false; if (channel) { await client.removeChannel(channel); channel = null; }
      const { error } = await client.auth.signOut();
      user = null; status(error ? error.message : "Déconnecté. Les données locales restent sur cet appareil.", !!error);
      dialog.querySelector("#fm-cloud-account").hidden = true; dialog.querySelector("#fm-cloud-form").hidden = false;
      open.textContent = "☁️ Cloud";
    });
    dialog.querySelector("#fm-cloud-form").addEventListener("submit", async e => {
      e.preventDefault();
      const email = dialog.querySelector("#fm-cloud-email").value.trim();
      const password = dialog.querySelector("#fm-cloud-password").value;
      status("Connexion en cours…");
      const { data, error } = await client.auth.signInWithPassword({ email, password });
      if (error) { status(error.message, true); return; }
      await hydrate(data.user);
      if (ready) { dialog.querySelector("#fm-cloud-account").hidden = false; dialog.querySelector("#fm-cloud-form").hidden = true; dialog.querySelector("#fm-cloud-user").textContent = user.email; open.textContent = "☁️ Connecté"; }
    });
    dialog.querySelector("#fm-cloud-signup").addEventListener("click", async () => {
      const email = dialog.querySelector("#fm-cloud-email").value.trim();
      const password = dialog.querySelector("#fm-cloud-password").value;
      if (!email || password.length < 8) { status("Renseigne un e-mail valide et un mot de passe de 8 caractères minimum.", true); return; }
      status("Création du compte…");
      const { data, error } = await client.auth.signUp({ email, password });
      if (error) { status(error.message, true); return; }
      if (data.session && data.user) {
        await hydrate(data.user);
        if (ready) { dialog.querySelector("#fm-cloud-account").hidden = false; dialog.querySelector("#fm-cloud-form").hidden = true; dialog.querySelector("#fm-cloud-user").textContent = user.email; open.textContent = "☁️ Connecté"; }
      } else {
        status("Compte créé. Vérifie ta boîte e-mail pour confirmer l’adresse, puis connecte-toi ici.");
      }
    });
  }
  function init() {
    buildUI();
    if (!window.supabase || !window.supabase.createClient) {
      status("Service cloud indisponible. Les données restent enregistrées sur cet appareil.", true);
      return;
    }
    client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    client.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") { ready = false; user = null; return; }
      if (session && session.user) setTimeout(() => hydrate(session.user), 0);
    });
    client.auth.getSession().then(({ data, error }) => {
      if (error) { status("Connexion cloud indisponible : " + error.message, true); return; }
      if (data.session) {
        hydrate(data.session.user).then(() => {
          if (ready) {
            const d = document.getElementById("fm-cloud-dialog");
            d.querySelector("#fm-cloud-account").hidden = false; d.querySelector("#fm-cloud-form").hidden = true;
            d.querySelector("#fm-cloud-user").textContent = user.email;
            document.getElementById("fm-cloud-open").textContent = "☁️ Connecté";
          }
        });
      } else status("Non connecté · Les données restent sur cet appareil.");
    });
    window.addEventListener("online", syncAll);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
  window.FootManagerCloud = {
    get bucket() { return BUCKET; },
    get connected() { return !!user && ready; },
    get userId() { return user && ready ? user.id : null; },
    uploadFile(path, file) {
      if (!user || !ready) return Promise.reject(new Error("Connecte-toi au cloud."));
      return client.storage.from(BUCKET).upload(path, file, { upsert: true, contentType: file.type });
    },
    createDownloadUrl(path) {
      if (!user || !ready) return Promise.reject(new Error("Connecte-toi au cloud."));
      return client.storage.from(BUCKET).createSignedUrl(path, 60);
    },
    removeFile(path) {
      if (!user || !ready) return Promise.reject(new Error("Connecte-toi au cloud."));
      return client.storage.from(BUCKET).remove([path]);
    }
  };
})();