(function () {
  "use strict";
  const SUPABASE_URL = "https://fdtkymcdvdgqajlzvymt.supabase.co";
  const SUPABASE_KEY = "sb_publishable_fr1--Qvm2oWm2JKOAKBTzQ_NSw_VKs-";
  const BUCKET = "player-documents";
  const CATS = Array.from({length:13},(_,i)=>"U"+(i+6));
  const CATEGORY_KEYS = ["players","matches","trainings","trainingPlans","trainingLoad","trainingLoadHistory","trainingSessions","evaluations","playerJourney","playerGoals","playerInjuries","attendance","pres","conv","matchDetails"];
  let client=null,user=null,profile=null,ready=false,hydrating=false,channel=null,clubCategories=[],assignedCategories=[];
  const timers=new Map(), nativeSet=Storage.prototype.setItem, nativeRemove=Storage.prototype.removeItem;
  const parse=v=>{try{return JSON.parse(v)}catch(_){return v}};
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const localKeys=()=>Object.keys(localStorage).filter(k=>!k.startsWith("sb-")&&!k.startsWith("fm-"));
  function status(message,error){const el=document.getElementById("fm-cloud-status");if(el){el.textContent=message;el.dataset.error=error?"1":"0";}const bar=document.getElementById("app-status");if(bar&&ready)bar.textContent=(navigator.onLine?"En ligne":"Hors ligne")+" · Cloud "+(profile?.role==="coach"?"équipe":"club")+" synchronisé";}
  function getLocal(key,fallback){const v=localStorage.getItem(key);return v===null?fallback:parse(v);}
  function categoryRows(key,value,categories){
    const out=[];
    const put=(cat,val)=>{if(categories.includes(cat))out.push({scope_key:cat,data_key:key,data_value:val});};
    const players=getLocal("players",[]);
    const catByPlayer=new Map((Array.isArray(players)?players:[]).map(p=>[String(p.id),p.cat]));
    if(key==="players"||key==="matches"||key==="trainings"){
      const arr=Array.isArray(value)?value:[];
      categories.forEach(cat=>put(cat,arr.filter(x=>x.cat===cat)));
    }else if(["evaluations","playerJourney","playerGoals","playerInjuries"].includes(key)){
      const obj=value&&typeof value==="object"?value:{}, split=Object.fromEntries(categories.map(c=>[c,{}]));
      Object.entries(obj).forEach(([id,v])=>{const cat=catByPlayer.get(String(id));if(cat&&split[cat])split[cat][id]=v;});
      categories.forEach(cat=>put(cat,split[cat]));
    }else if(key==="attendance"){
      const obj=value&&typeof value==="object"?value:{},split=Object.fromEntries(categories.map(c=>[c,{}]));
      Object.entries(obj).forEach(([k,v])=>{const cat=k.split("|").find(part=>/^U([6-9]|1[0-8])$/.test(part));if(cat&&split[cat])split[cat][k]=v;});
      categories.forEach(cat=>put(cat,split[cat]));
    }else if(key==="pres"||key==="conv"){
      const obj=value&&typeof value==="object"?value:{},split=Object.fromEntries(categories.map(c=>[c,{}]));
      Object.entries(obj).forEach(([k,v])=>{const cat=k.split("|")[0];if(split[cat])split[cat][k]=v;});
      categories.forEach(cat=>put(cat,split[cat]));
    }else if(key==="matchDetails"||key==="trainingPlans"||key==="trainingLoad"){
      const source=key==="matchDetails"?getLocal("matches",[]):getLocal("trainings",[]);
      const catById=new Map((Array.isArray(source)?source:[]).map(x=>[String(x.id),x.cat]));
      const obj=value&&typeof value==="object"?value:{},split=Object.fromEntries(categories.map(c=>[c,{}]));
      Object.entries(obj).forEach(([id,v])=>{const cat=catById.get(String(id));if(cat&&split[cat])split[cat][id]=v;});
      categories.forEach(cat=>put(cat,split[cat]));
    }else if(key==="trainingSessions"){
      const arr=Array.isArray(value)?value:[];
      categories.forEach(cat=>put(cat,arr.filter(x=>x.cat===cat)));
    }else if(key==="trainingLoadHistory"){
      const arr=Array.isArray(value)?value:[];
      categories.forEach(cat=>put(cat,arr.filter(x=>x.cat===cat)));
    }
    return out;
  }
  function encodeKey(key,value){
    const categories=profile?.role==="coach"?assignedCategories:clubCategories;
    if(CATEGORY_KEYS.includes(key))return categoryRows(key,value,categories).map(row=>({...row,club_id:profile.club_id,updated_by:user.id}));
    if(profile?.role==="coach")return [];
    return [{club_id:profile.club_id,scope_key:"global",data_key:key,data_value:value,updated_by:user.id}];
  }
  async function saveRemote(key,raw){
    if(!user||!profile||!ready||String(key).startsWith("sb-"))return;
    const value=parse(raw),rows=encodeKey(String(key),value);
    if(!rows.length)return;
    const {error}=await client.from("club_shared_data").upsert(rows,{onConflict:"club_id,scope_key,data_key"});
    if(error)status("Erreur de synchronisation : "+error.message,true);
  }
  function queueSave(key,raw){
    clearTimeout(timers.get(key));
    timers.set(key,setTimeout(()=>{timers.delete(key);saveRemote(key,raw).catch(e=>status("Synchronisation interrompue : "+e.message,true));},450));
  }
  Storage.prototype.setItem=function(key,value){const result=nativeSet.call(this,key,value);if(this===localStorage&&ready&&user&&!String(key).startsWith("sb-")&&!String(key).startsWith("fm-"))queueSave(String(key),String(value));return result;};
  Storage.prototype.removeItem=function(key){
    const result=nativeRemove.call(this,key);
    if(this===localStorage&&ready&&user&&!String(key).startsWith("sb-")&&!String(key).startsWith("fm-")){
      clearTimeout(timers.get(String(key)));timers.delete(String(key));
      client.from("club_shared_data").delete().eq("club_id",profile.club_id).eq("data_key",String(key)).then(({error})=>{if(error)status("Erreur de suppression cloud : "+error.message,true);});
    }
    return result;
  };
  function mergeRows(rows){
    const values={};
    for(const row of rows||[]){
      if(row.scope_key==="global"){values[row.data_key]=row.data_value;continue;}
      const old=values[row.data_key],next=row.data_value;
      if(Array.isArray(next))values[row.data_key]=[...(Array.isArray(old)?old:[]),...next];
      else values[row.data_key]={...(old&&typeof old==="object"?old:{}),...(next&&typeof next==="object"?next:{})};
    }
    if(profile?.role==="coach"){
      CATEGORY_KEYS.forEach(k=>{if(!(k in values))values[k]=["players","matches","trainings","trainingLoadHistory","trainingSessions"].includes(k)?[]:{};});
      if(!Array.isArray(values.players))values.players=[];
      if(!Array.isArray(values.matches))values.matches=[];
      ["evaluations","playerJourney","playerGoals","playerInjuries","attendance","pres","conv","matchDetails","trainingPlans","trainingLoad"].forEach(k=>{if(!values[k])values[k]={};});
      if(!Array.isArray(values.trainingLoadHistory))values.trainingLoadHistory=[];
    }
    return values;
  }
  async function refreshShared(){
    const {data,error}=await client.from("club_shared_data").select("scope_key,data_key,data_value,updated_by").eq("club_id",profile.club_id);
    if(error)throw error;
    const values=mergeRows(data||[]);
    let changed=false;
    Object.entries(values).forEach(([key,value])=>{const raw=JSON.stringify(value);if(localStorage.getItem(key)!==raw){nativeSet.call(localStorage,key,raw);changed=true;}});
    return changed;
  }
  async function syncAll(){
    if(!user||!profile||!ready)return;
    const keys=localKeys();
    for(const key of keys)await saveRemote(key,localStorage.getItem(key));
    status("Synchronisation terminée.");
  }
  async function getProfile(){
    const {data,error}=await client.from("profiles").select("user_id,club_id,full_name,role,active").eq("user_id",user.id).maybeSingle();
    if(error)throw error;
    return data;
  }
  function clearLocalClubData(clubName){
    localKeys().forEach(k=>nativeRemove.call(localStorage,k));
    ["players","matches","trainings","contacts"].forEach(k=>nativeSet.call(localStorage,k,JSON.stringify([])));
    nativeSet.call(localStorage,"club",JSON.stringify(clubName||"MIMOUNI Soccer Stats"));
    ["fm-cloud-club","fm-cloud-role","fm-cloud-categories","fm-cloud-rendered-role"].forEach(k=>nativeRemove.call(localStorage,k));
  }
  async function bootstrapClub(name,clubName){
    const {data,error}=await client.rpc("bootstrap_foot_manager_club",{club_name:clubName,admin_full_name:name});
    if(error)throw error;
    return data;
  }
  async function hydrate(nextUser){
    if(!nextUser||hydrating)return;
    hydrating=true;ready=false;user=nextUser;
    try{
      status("Connexion au club…");
      profile=await getProfile();
      if(!profile){
        const pending=getLocal("fm-pending-club-setup",null);
        if(pending?.full_name&&pending?.club_name){
          if(pending.empty)clearLocalClubData(pending.club_name);
          await bootstrapClub(pending.full_name,pending.club_name);
          nativeRemove.call(localStorage,"fm-pending-club-setup");
          profile=await getProfile();
        }
      }
      if(!profile){status("Compte connecté. Termine la création du club dans cette fenêtre.",true);showSetup();return;}
      if(!profile.active){status("Ce compte a été désactivé par l’administrateur du club.",true);await client.auth.signOut();return;}
      const {data:allCats,error:catErr}=await client.from("club_categories").select("id,code,label").eq("club_id",profile.club_id).eq("active",true).order("code");
      if(catErr)throw catErr;
      clubCategories=(allCats||[]).map(x=>x.code);
      if(profile.role==="coach"){
        const {data:assign,error:assignErr}=await client.from("category_staff").select("category_id").eq("club_id",profile.club_id).eq("user_id",user.id);
        if(assignErr)throw assignErr;
        const ids=(assign||[]).map(x=>x.category_id);
        assignedCategories=(allCats||[]).filter(x=>ids.includes(x.id)).map(x=>x.code);
        if(!assignedCategories.length){status("Aucune catégorie n’est affectée à ce compte. Contacte l’administrateur.",true);return;}
      }else assignedCategories=clubCategories.slice();
      const oldClub=localStorage.getItem("fm-cloud-club");
      if(oldClub&&oldClub!==profile.club_id){
        const keys=localKeys();
        keys.forEach(k=>nativeSet.call(localStorage,"fm-backup-"+oldClub+"-"+k,localStorage.getItem(k)));
        keys.forEach(k=>nativeRemove.call(localStorage,k));
      }
      let changed=await refreshShared();
      if(profile.role==="coach")["contacts","docs","documentFiles"].forEach(k=>{if(localStorage.getItem(k)!==null){nativeRemove.call(localStorage,k);changed=true;}});
      nativeSet.call(localStorage,"fm-cloud-club",profile.club_id);
      nativeSet.call(localStorage,"fm-cloud-role",profile.role);
      nativeSet.call(localStorage,"fm-cloud-categories",JSON.stringify(assignedCategories));
      ready=true;
      status("Connecté · "+profile.full_name+" · "+({admin:"Web Master",secretary:"Secrétariat",coach:"Entraîneur"}[profile.role]||profile.role));
      if(profile.role==="admin"&&(await client.from("club_shared_data").select("data_key",{count:"exact",head:true}).eq("club_id",profile.club_id)).count===0)await syncAll();
      if(channel)client.removeChannel(channel);
      channel=client.channel("foot-manager-club-"+profile.club_id)
        .on("postgres_changes",{event:"*",schema:"public",table:"club_shared_data",filter:"club_id=eq."+profile.club_id},payload=>{
          const row=payload.new||payload.old;
          if(row?.updated_by===user.id)return;
          if(row&&profile.role==="coach"&&!assignedCategories.includes(row.scope_key))return;
          location.reload();
        }).subscribe();
      const previousRole=localStorage.getItem("fm-cloud-rendered-role");
      const reloadKey="fm-cloud-hydrated-reload-"+user.id;
      if(changed||previousRole!==profile.role){
        nativeSet.call(localStorage,"fm-cloud-rendered-role",profile.role);
        // Une seule actualisation après l’hydratation : évite toute boucle auth/tableau de bord.
        if(sessionStorage.getItem(reloadKey)!=="1"){
          sessionStorage.setItem(reloadKey,"1");
          setTimeout(()=>location.reload(),160);
          return;
        }
      }else sessionStorage.removeItem(reloadKey);
      updateDialog();
      const authDialog=document.getElementById("fm-cloud-dialog");if(authDialog?.open)authDialog.close();
      window.dispatchEvent(new CustomEvent("footmanager:auth",{detail:{profile,categories:assignedCategories.slice()}}));
    }catch(e){status("Cloud indisponible : "+(e?.message||"erreur inconnue"),true);}
    finally{hydrating=false;}
  }
  async function inviteStaff(payload){
    if(!ready||profile?.role!=="admin")throw new Error("Seul le Web Master peut créer des comptes.");
    const {data,error}=await client.functions.invoke("invite-club-user",{body:{action:"create",...payload}});
    if(error)throw error;
    if(data?.error)throw new Error(data.error);
    return data;
  }
  async function listStaff(){
    if(!ready||profile?.role!=="admin")throw new Error("Accès réservé au Web Master.");
    const {data,error}=await client.functions.invoke("invite-club-user",{body:{action:"list"}});
    if(error)throw error;if(data?.error)throw new Error(data.error);return data.staff||[];
  }
  async function setStaffActive(userId,active){
    if(!ready||profile?.role!=="admin")throw new Error("Accès réservé à l’administrateur.");
    const {data,error}=await client.functions.invoke("invite-club-user",{body:{action:active?"activate":"deactivate",user_id:userId}});
    if(error)throw error;if(data?.error)throw new Error(data.error);return data;
  }
  function showSetup(){
    const box=document.getElementById("fm-cloud-setup");if(box)box.hidden=false;
    const form=document.getElementById("fm-cloud-form");if(form)form.hidden=true;
    const account=document.getElementById("fm-cloud-account");if(account)account.hidden=true;
  }
  function updateDialog(){
    const d=document.getElementById("fm-cloud-dialog");if(!d)return;
    const account=d.querySelector("#fm-cloud-account"),form=d.querySelector("#fm-cloud-form"),setup=d.querySelector("#fm-cloud-setup");
    if(profile&&ready){
      account.hidden=false;form.hidden=true;setup.hidden=true;
      d.querySelector("#fm-cloud-user").textContent=profile.full_name+" · "+profile.role+" · "+(user.email||"");
      const openButton=document.getElementById("fm-cloud-open");if(openButton)openButton.textContent="☁️ Connecté";
      const link=d.querySelector("#fm-cloud-manage");if(link)link.hidden=profile.role!=="admin";
    }
  }
  function buildUI(){
    if(document.getElementById("fm-cloud-open"))return;
    const style=document.createElement("style");
    style.textContent=`
      #fm-cloud-open{position:fixed;right:14px;bottom:48px;z-index:110;border:0;border-radius:999px;padding:10px 15px;background:#102b46;color:#fff;font:650 13px system-ui;box-shadow:0 5px 18px #102b4640;cursor:pointer}
      #fm-cloud-dialog{width:min(470px,calc(100vw - 28px));max-height:88vh;overflow:auto;border:0;border-radius:20px;padding:22px;box-shadow:0 20px 70px #0005;color:#183247}#fm-cloud-dialog[open]{position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;border-radius:0;padding:24px;display:flex;flex-direction:column;justify-content:center;align-items:center;background:radial-gradient(circle at 85% 12%,#1d6b99 0,transparent 35%),linear-gradient(135deg,#102b46,#0b1c2d)}#fm-cloud-dialog[open]>*{width:min(470px,100%);margin-left:auto;margin-right:auto}#fm-cloud-dialog[open] h2,#fm-cloud-dialog[open] h3{color:#fff}#fm-cloud-dialog[open]>p{color:#d7e8f4}#fm-cloud-dialog[open] label{color:#e8f3fa}#fm-cloud-dialog[open] .fm-note{color:#c6d9e8}#fm-cloud-dialog[open] #fm-cloud-user{color:#fff}#fm-cloud-dialog[open] #fm-cloud-status{color:#9be5ff}#fm-cloud-dialog[open] #fm-cloud-status[data-error="1"]{color:#ffb5b5}
      #fm-cloud-dialog::backdrop{background:#102b4680;backdrop-filter:blur(3px)}
      #fm-cloud-dialog h2{margin:0 0 8px;font-size:21px}#fm-cloud-dialog p{font-size:13px;line-height:1.5;color:#607080}
      #fm-cloud-dialog label{display:block;font-size:13px;margin:12px 0 5px}#fm-cloud-dialog input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #d5e0e8;border-radius:10px;font:inherit}
      #fm-cloud-dialog .fm-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
      #fm-cloud-dialog button{border:0;border-radius:10px;padding:11px 13px;background:#1769a0;color:white;font-weight:650;cursor:pointer}
      #fm-cloud-dialog button.secondary{background:#edf4f8;color:#183247}
      #fm-cloud-status{min-height:20px;margin-top:12px;color:#1769a0;overflow-wrap:anywhere}#fm-cloud-status[data-error="1"]{color:#b3261e}
      #fm-cloud-user{font-weight:650;color:#183247}
      @media(max-width:520px){#fm-cloud-open{right:10px;bottom:52px;padding:9px 12px}}
    `;
    document.head.appendChild(style);
    const open=document.createElement("button");open.id="fm-cloud-open";open.type="button";open.textContent="☁️ Cloud";
    open.addEventListener("click",()=>document.getElementById("fm-cloud-dialog").showModal());document.body.appendChild(open);
    const d=document.createElement("dialog");d.id="fm-cloud-dialog";
    d.innerHTML=`
      <h2>Connexion · Foot Manager</h2>
      <p>Accès sécurisé au club. Connecte-toi avec ton identifiant et ton mot de passe. Le Web Master crée les comptes des entraîneurs et du secrétariat.</p>
      <div id="fm-cloud-account" hidden><div id="fm-cloud-user"></div><div class="fm-actions"><button type="button" id="fm-cloud-sync">Synchroniser maintenant</button><button type="button" class="secondary" id="fm-cloud-out">Déconnexion</button></div><p><a id="fm-cloud-manage" href="comptes.html" hidden>Gérer les comptes du club →</a></p></div>
      <form id="fm-cloud-form" hidden>
        <label for="fm-cloud-email">Adresse e-mail</label><input id="fm-cloud-email" type="email" autocomplete="email" required>
        <label for="fm-cloud-password">Mot de passe (8 caractères minimum)</label><input id="fm-cloud-password" type="password" minlength="8" autocomplete="current-password" required>
        <div class="fm-actions"><button type="submit">Se connecter</button><button type="button" class="secondary" id="fm-cloud-create">Créer l’espace du club</button></div>
      </form>
      <form id="fm-cloud-setup" hidden>
        <h3>Créer mon compte administrateur</h3><p>Choisis ton adresse e-mail et ton propre mot de passe. Ce sera ton accès Web Master.</p><label for="fm-cloud-owner">Nom du responsable</label><input id="fm-cloud-owner" required maxlength="120">
        <label for="fm-cloud-club">Nom du club</label><input id="fm-cloud-club" required maxlength="120" value="MIMOUNI Soccer Stats">
        <label for="fm-cloud-signup-email">Adresse e-mail</label><input id="fm-cloud-signup-email" type="email" autocomplete="email" required><label for="fm-cloud-signup-password">Choisis ton mot de passe (8 caractères minimum)</label><input id="fm-cloud-signup-password" type="password" minlength="8" autocomplete="new-password" required><label style="display:flex;align-items:flex-start;gap:9px;margin-top:14px"><input id="fm-cloud-keep" type="checkbox" checked style="width:auto;margin-top:2px"> Conserver les données déjà présentes sur cet appareil</label><p class="fm-note">Décoche cette case pour créer un club vide. Les données locales seront remplacées seulement après validation du compte.</p>
        <div class="fm-actions"><button type="submit">Créer mon compte et mon club</button><button type="button" class="secondary" id="fm-cloud-login-toggle">J’ai déjà un compte</button></div>
      </form>
      <p id="fm-cloud-status" role="status">Vérification de la connexion…</p>
    `;
    document.body.appendChild(d);
    d.addEventListener("cancel",e=>{if(!ready)e.preventDefault();});
    d.querySelector("#fm-cloud-login-toggle").addEventListener("click",()=>{d.querySelector("#fm-cloud-setup").hidden=true;d.querySelector("#fm-cloud-form").hidden=false;status("Connexion à un compte existant.");});
    d.querySelector("#fm-cloud-sync").addEventListener("click",()=>syncAll().catch(e=>status(e.message,true)));
    d.querySelector("#fm-cloud-out").addEventListener("click",async()=>{
      ready=false;if(channel){await client.removeChannel(channel);channel=null;}
      const {error}=await client.auth.signOut();user=null;profile=null;
      status(error?error.message:"Déconnecté. Les données cloud du club restent intactes.",!!error);
      d.querySelector("#fm-cloud-account").hidden=true;d.querySelector("#fm-cloud-form").hidden=false;d.querySelector("#fm-cloud-setup").hidden=true;open.textContent="☁️ Cloud";if(!d.open)d.showModal();
    });
    d.querySelector("#fm-cloud-form").addEventListener("submit",async e=>{
      e.preventDefault();const email=d.querySelector("#fm-cloud-email").value.trim(),password=d.querySelector("#fm-cloud-password").value;
      status("Connexion en cours…");
      const {data,error}=await client.auth.signInWithPassword({email,password});
      if(error){status(error.message,true);return;}await hydrate(data.user);
    });
    d.querySelector("#fm-cloud-create").addEventListener("click",()=>{
      d.querySelector("#fm-cloud-form").hidden=true;d.querySelector("#fm-cloud-setup").hidden=false;
      d.querySelector("#fm-cloud-owner").value=d.querySelector("#fm-cloud-email").value.split("@")[0]||"";
      status("Crée d’abord le compte responsable du club.");
    });
    d.querySelector("#fm-cloud-setup").addEventListener("submit",async e=>{
      e.preventDefault();const full_name=d.querySelector("#fm-cloud-owner").value.trim(),club_name=d.querySelector("#fm-cloud-club").value.trim();
      const email=d.querySelector("#fm-cloud-signup-email").value.trim(),password=d.querySelector("#fm-cloud-signup-password").value,empty=!d.querySelector("#fm-cloud-keep").checked;
      if(!full_name||!club_name){status("Renseigne le nom du responsable et du club.",true);return;}
      status("Création du compte et de l’espace club…");
      if(user){
        try{if(empty)clearLocalClubData(club_name);await bootstrapClub(full_name,club_name);await hydrate(user);}catch(err){status(err.message,true);}
        return;
      }
      const {data,error}=await client.auth.signUp({email,password,options:{emailRedirectTo:"https://foot-manager.onrender.com/",data:{full_name}}});
      if(error){
        const msg=String(error.message||"");
        if(error.status===429||/rate.?limit|too many requests|quota/i.test(msg)){
          status("Limite temporaire de créations de comptes atteinte chez Supabase. Ne recrée pas le compte : reviens à « J’ai déjà un compte » et connecte-toi avec l’adresse existante. Réessaie la création plus tard si nécessaire.",true);
        }else status(msg,true);
        return;
      }
      nativeSet.call(localStorage,"fm-pending-club-setup",JSON.stringify({full_name,club_name,empty}));
      if(data.session&&data.user){user=data.user;try{if(empty)clearLocalClubData(club_name);await bootstrapClub(full_name,club_name);nativeRemove.call(localStorage,"fm-pending-club-setup");await hydrate(data.user);}catch(err){status(err.message,true);}}
      else status("Compte créé. Confirme ton adresse e-mail, puis reconnecte-toi : la création du club se terminera automatiquement.");
    });
  }
  async function init(){
    buildUI();
    // Verrouiller immédiatement l’interface : ne jamais afficher le tableau de bord avant validation de la session.
    const gate=document.getElementById("fm-cloud-dialog");
    if(gate&&!gate.open)gate.showModal();
    if(!window.supabase?.createClient){status("Service cloud indisponible. Vérifie ta connexion puis recharge la page.",true);return;}
    client=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    client.auth.onAuthStateChange((event,session)=>{
      if(event==="SIGNED_OUT"){ready=false;user=null;profile=null;return;}
      if(session?.user)setTimeout(()=>hydrate(session.user),0);
    });
    const {data,error}=await client.auth.getSession();
    if(error){status("Connexion cloud indisponible : "+error.message,true);return;}
    if(data.session)await hydrate(data.session.user);
    else{
      status("Connecte-toi avec le compte Web Master déjà créé. Ne crée pas un deuxième compte.");
      const d=document.getElementById("fm-cloud-dialog");
      if(d){
        d.querySelector("#fm-cloud-form").hidden=false;
        d.querySelector("#fm-cloud-setup").hidden=true;
        if(!d.open)d.showModal();
      }
    }
    window.addEventListener("online",()=>syncAll().catch(e=>status(e.message,true)));
  }
  window.FootManagerCloud={
    get bucket(){return BUCKET;},get connected(){return !!user&&ready;},get userId(){return user?.id||null;},get profile(){return profile;},get role(){return profile?.role||localStorage.getItem("fm-cloud-role")||null;},get categories(){return assignedCategories.slice();},
    inviteStaff,listStaff,setStaffActive,
    uploadFile(path,file){if(!user||!ready)return Promise.reject(new Error("Connecte-toi au cloud."));return client.storage.from(BUCKET).upload(path,file,{upsert:true,contentType:file.type});},
    createDownloadUrl(path){if(!user||!ready)return Promise.reject(new Error("Connecte-toi au cloud."));return client.storage.from(BUCKET).createSignedUrl(path,60);},
    removeFile(path){if(!user||!ready)return Promise.reject(new Error("Connecte-toi au cloud."));return client.storage.from(BUCKET).remove([path]);}
  };
  if(document.readyState==="complete")init();else document.addEventListener("DOMContentLoaded",init,{once:true});
})();