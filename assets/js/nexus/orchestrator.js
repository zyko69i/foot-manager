(function(root){
  "use strict";
  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c];});}
  function mount(){
    if(!root.document||root.document.body.dataset.page!=="index")return;
    var main=root.document.querySelector("main");
    if(!main||root.document.getElementById("fm-nexus-dashboard"))return;
    var panel=root.document.createElement("section");
    panel.id="fm-nexus-dashboard";
    panel.style.cssText="margin:16px 0;padding:16px;border:1px solid #dce7ef;border-left:4px solid #1769a0;border-radius:16px;background:#fff";
    panel.innerHTML='<div style="display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap"><div><h2 style="margin:0;color:#183d5b">NEXUS · centre de coordination</h2><p class="note" style="margin:5px 0">État des agents spécialisés et lancement d’un audit global local.</p></div><button type="button" class="btn" id="fm-nexus-run" disabled>Lancer l’audit global</button></div><div id="fm-nexus-runtime" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin-top:12px"></div><p id="fm-nexus-state" class="note" role="status">Initialisation de la passerelle NEXUS…</p><div id="fm-nexus-results"></div><p class="note" style="margin-bottom:0">Mode actuel : orchestration locale synchrone. Les agents ne tournent pas en arrière-plan. Agnès API non connectée ; aucune demande Agnès n’est simulée.</p>';
    main.insertBefore(panel,main.firstChild);
    var run=panel.querySelector("#fm-nexus-run"),state=panel.querySelector("#fm-nexus-state"),runtime=panel.querySelector("#fm-nexus-runtime"),results=panel.querySelector("#fm-nexus-results");
    function refresh(){
      var bridge=root.FootManagerNexusBridge;
      if(!bridge){state.textContent="Passerelle NEXUS en attente du registre.";run.disabled=true;return;}
      var status=bridge.getStatus();
      runtime.innerHTML=status.agents.map(function(a){
        return '<div style="padding:10px;border:1px solid #e7edf2;border-radius:10px"><strong>'+esc(a.name)+'</strong><div style="font-size:12px;color:'+(a.available?"#16734a":"#9a6500")+';margin-top:5px">'+(a.available?"Moteur chargé":"Déclaré · moteur absent")+'</div></div>';
      }).join("");
      run.disabled=false;
      state.textContent=status.agentsRegistered+" agents déclarés · "+status.agents.filter(function(a){return a.available&&a.id!=="nexus";}).length+" moteurs spécialisés disponibles sur ce tableau de bord.";
    }
    run.addEventListener("click",function(){
      var bridge=root.FootManagerNexusBridge;
      if(!bridge){state.textContent="La passerelle NEXUS n’est pas disponible.";return;}
      run.disabled=true;state.textContent="Audit global en cours…";
      var workflow=bridge.runWorkflow({requestedBy:"dashboard"},{});
      if(!workflow.ok){state.textContent=workflow.error||"Audit impossible.";run.disabled=false;return;}
      results.innerHTML=workflow.results.map(function(item){
        var label=item.agent?item.agent.name:"Agent";
        if(!item.ok)return '<article style="padding:10px;margin-top:8px;border:1px solid #f0d8bd;border-radius:10px"><strong>'+esc(label)+'</strong><p class="note">'+esc(item.error||item.status)+'</p></article>';
        var value=item.result||{},summary=[];
        if(Array.isArray(value.issues))summary.push(value.issues.length+" point(s) de contrôle");
        if(Array.isArray(value.alerts))summary.push(value.alerts.length+" alerte(s)");
        if(value.errors!=null)summary.push(value.errors+" erreur(s)");
        if(value.warnings!=null)summary.push(value.warnings+" avertissement(s)");
        if(value.players!=null&&typeof value.players==="number")summary.push(value.players+" joueur(s)");
        if(value.campaigns!=null)summary.push(value.campaigns+" campagne(s)");
        if(Array.isArray(value))summary.push(value.length+" élément(s)");
        if(value.draftCount!=null)summary.push(value.draftCount+" brouillon(s)");
        if(value.savedPlans!=null)summary.push(value.savedPlans+" plan(s) transport");
        if(!summary.length)summary.push("Données consultées");
        return '<article style="padding:10px;margin-top:8px;border:1px solid #e7edf2;border-radius:10px"><strong>'+esc(label)+'</strong><p class="note" style="margin:4px 0">'+esc(summary.join(" · "))+'</p><small style="color:#16734a">Exécution locale · lecture seule</small></article>';
      }).join("");
      state.textContent="Audit terminé : "+workflow.availableAgents+"/"+workflow.totalAgents+" agents spécialistes ont répondu. Aucun envoi ni changement de données.";
      run.disabled=false;
    });
    if(root.FootManagerNexusBridge)refresh();
    else root.addEventListener("footmanager:nexus-ready",refresh,{once:true});
  }
  if(root.document){if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();}
})(typeof window!=="undefined"?window:globalThis);
