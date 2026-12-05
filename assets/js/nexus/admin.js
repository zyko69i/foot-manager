(function (root) {
  "use strict";
  var VERSION = "1.0.0";
  var TYPES = ["Licence","Certificat médical","Autorisation parentale","Règlement signé"];
  function read(key,fallback) {
    try { var raw=root.localStorage.getItem(key); return raw==null?fallback:JSON.parse(raw); }
    catch (_) { return fallback; }
  }
  function arr(v) { return Array.isArray(v)?v:[]; }
  function obj(v) { return v&&typeof v==="object"&&!Array.isArray(v)?v:{}; }
  function today() { var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  function validDate(v) {
    if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
    var d=new Date(v+"T12:00:00"); return !isNaN(d)&&d.toISOString().slice(0,10)===v;
  }
  function escapeHtml(v) { return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c];}); }
  function snapshot() {
    return {players:arr(read("players",[])),docs:obj(read("docs",{})),files:arr(read("documentFiles",[])),payments:arr(read("payments",[])),contacts:arr(read("contacts",[]))};
  }
  function analyze(data) {
    var issues=[], missing=0, complete=0, expired=0, soon=0, receivedWithoutFile=0, fileCount=data.files.length, linkedPayments=0, unlinkedPayments=0;
    var playerIds=new Set(data.players.map(function(p){return String(p.id);}));
    function issue(level,code,message,player) { issues.push({level:level,code:code,message:message,player:player||""}); }
    data.players.forEach(function(p) {
      var id=String(p.id), checked=arr(data.docs[id]), own=data.files.filter(function(f){return String(f.playerId)===id;});
      var absent=TYPES.filter(function(t){return checked.indexOf(t)<0;});
      if(absent.length) { missing++; issue("warning","missing-documents",absent.length+" pièce(s) non déclarée(s) reçue(s) : "+absent.join(", ")+".",p.name); }
      else complete++;
      TYPES.forEach(function(type) {
        var listed=own.filter(function(f){return f.type===type;});
        if(checked.indexOf(type)>=0&&!listed.length) {
          receivedWithoutFile++;
          issue("info","checked-without-file","La pièce « "+type+" » est cochée reçue, mais aucun fichier joint n'est référencé.",p.name);
        }
      });
      own.forEach(function(f) {
        if(f.expiry) {
          if(!validDate(f.expiry)) issue("warning","invalid-expiry","Date d'expiration invalide pour "+(f.type||"un document")+".",p.name);
          else if(f.expiry<today()) { expired++; issue("error","expired-document",(f.type||"Document")+" expiré depuis le "+f.expiry+".",p.name); }
          else {
            var limit=new Date(); limit.setDate(limit.getDate()+30);
            if(f.expiry<=limit.toISOString().slice(0,10)) { soon++; issue("warning","document-expiring-soon",(f.type||"Document")+" arrive à échéance le "+f.expiry+".",p.name); }
          }
        }
        if(!f.id||!f.type||!f.name||!f.mime) issue("warning","incomplete-file-metadata","Métadonnées de fichier incomplètes (identifiant, type, nom ou MIME).",p.name);
        if(f.type&&TYPES.indexOf(f.type)<0) issue("warning","unknown-document-type","Type de document non reconnu : "+f.type+".",p.name);
      });
      if(!p.licenseNumber) issue("warning","missing-license-number","Numéro de licence non renseigné sur la fiche joueur.",p.name);
      if(!p.parent1Name&&!p.parent2Name) issue("info","missing-legal-guardian","Aucun responsable légal renseigné.",p.name);
      if(!(p.parent1Phone||p.parent1Email||p.parent2Phone||p.parent2Email)) issue("warning","missing-parent-contact","Aucun téléphone ni e-mail de responsable légal renseigné.",p.name);
      if(!p.emergencyName||!p.emergencyPhone) issue("warning","missing-emergency-contact","Contact d'urgence incomplet.",p.name);
    });
    Object.keys(data.docs).forEach(function(id){if(!playerIds.has(String(id)))issue("warning","orphan-document-checklist","Une liste de pièces administratives appartient à un joueur absent de l’effectif (ID "+id+").");});
    var paymentIds=new Set(),paymentStatuses=["Payé","En attente","Partiel","Exonéré"];
    data.payments.forEach(function(payment){
      if(payment.id&&paymentIds.has(String(payment.id)))issue("error","duplicate-payment-id","Identifiant de paiement dupliqué : "+payment.id+".");
      if(payment.id)paymentIds.add(String(payment.id));
      var player=payment.playerId==null?null:data.players.find(function(p){return String(p.id)===String(payment.playerId);});
      if(!player){unlinkedPayments++;issue("warning",payment.playerId==null?"unlinked-legacy-payment":"orphan-payment","Paiement non relié à une fiche joueur : "+(payment.player||payment.id||"paiement sans identifiant")+".");}
      else{
        linkedPayments++;
        if(payment.player&&String(payment.player).trim().toLocaleLowerCase()!==String(player.name||"").trim().toLocaleLowerCase())issue("warning","payment-player-snapshot-mismatch","Le nom historique du paiement ne correspond plus à la fiche joueur liée.",player.name);
        if(payment.cat&&payment.cat!==player.cat)issue("warning","payment-category-snapshot-mismatch","La catégorie historique du paiement diffère de la fiche joueur.",player.name);
      }
      var amount=Number(payment.amount);
      if(payment.amount==null||payment.amount===""||!Number.isFinite(amount)||amount<0)issue("error","invalid-payment-amount","Montant invalide pour un paiement : "+(payment.id||payment.player||"sans référence")+".",player&&player.name);
      if(!validDate(payment.date))issue("warning","invalid-payment-date","Date invalide pour un paiement : "+(payment.id||payment.player||"sans référence")+".",player&&player.name);
      if(payment.status&&paymentStatuses.indexOf(payment.status)<0)issue("warning","unknown-payment-status","Statut de paiement non reconnu : "+payment.status+".",player&&player.name);
    });
    var fileIds=new Set();
    data.files.forEach(function(f) {
      if(f.id&&fileIds.has(String(f.id))) issue("error","duplicate-file-id","Identifiant de fichier dupliqué : "+f.id+".");
      if(f.id) fileIds.add(String(f.id));
      if(!playerIds.has(String(f.playerId))) issue("warning","orphan-document-file","Un fichier est rattaché à un joueur absent de l'effectif : "+(f.name||f.id)+".");
    });
    var contacts=data.contacts, contactNames=new Set(), phones=new Set(), emails=new Set();
    contacts.forEach(function(c) {
      var name=String(c.name||"").trim().toLocaleLowerCase();
      var phone=String(c.phone||"").replace(/\D/g,""), email=String(c.email||"").trim().toLowerCase();
      if(!name) issue("warning","contact-name-missing","Un contact ne possède pas de nom.");
      if(!phone&&!email) issue("warning","contact-method-missing","Le contact "+(c.name||"sans nom")+" ne possède aucun moyen de contact.");
      if(name&&contactNames.has(name+"|"+String(c.role||""))) issue("warning","duplicate-contact","Contact possiblement dupliqué : "+c.name+".");
      if(name) contactNames.add(name+"|"+String(c.role||""));
      if(phone&&phones.has(phone)) issue("warning","duplicate-contact-phone","Numéro de téléphone partagé par plusieurs contacts : "+c.name+".");
      if(phone) phones.add(phone);
      if(email&&emails.has(email)) issue("warning","duplicate-contact-email","Adresse e-mail partagée par plusieurs contacts : "+c.name+".");
      if(email) emails.add(email);
    });
    return {version:VERSION,readOnly:true,players:data.players.length,documents:fileCount,payments:data.payments.length,linkedPayments:linkedPayments,unlinkedPayments:unlinkedPayments,contacts:contacts.length,completeDossiers:complete,missingDossiers:missing,expiredDocuments:expired,documentsExpiringSoon:soon,receivedWithoutFile:receivedWithoutFile,issueCount:issues.length,errors:issues.filter(function(x){return x.level==="error";}).length,warnings:issues.filter(function(x){return x.level==="warning";}).length,info:issues.filter(function(x){return x.level==="info";}).length,issues:issues,limitations:["Le contrôle vérifie les métadonnées des pièces jointes dans localStorage, mais ne peut pas garantir que chaque fichier binaire IndexedDB est encore lisible sans ouvrir le document.","Une pièce cochée « Reçu » sans fichier joint est signalée comme information, pas comme erreur : certains dossiers peuvent être suivis sans numérisation.","Les données médicales ne sont ni lues ni affichées par cet audit."]};
  }
  function getReport() { return analyze(snapshot()); }
  function getStatus() { var r=getReport(); return {available:true,version:VERSION,readOnly:true,players:r.players,documents:r.documents,payments:r.payments,linkedPayments:r.linkedPayments,unlinkedPayments:r.unlinkedPayments,contacts:r.contacts,issues:r.issueCount,errors:r.errors,warnings:r.warnings}; }
  function renderPanel() {
    if(!root.document) return;
    var main=root.document.querySelector("main");
    if(!main||root.document.getElementById("fm-admin-audit")) return;
    var host=root.document.getElementById("doc-list");
    if(!host) return;
    var panel=root.document.createElement("section");
    panel.id="fm-admin-audit"; panel.className="sec"; panel.style.borderLeft="4px solid #1769a0";
    panel.innerHTML='<h2>ADMIN · contrôle administratif</h2><p class="note">Audit en lecture seule des dossiers, pièces administratives et contacts. Aucun document ni dossier n’est modifié.</p><div class="kpis" id="fm-admin-kpis"></div><details style="margin-top:12px"><summary>Points à traiter et limites du contrôle</summary><div id="fm-admin-issues"></div><ul id="fm-admin-limits" class="note"></ul></details>';
    host.parentNode.insertBefore(panel,host);
    function draw() {
      var r=getReport();
      root.document.getElementById("fm-admin-kpis").innerHTML=[
        ["Joueurs",r.players],["Paiements",r.payments],["Paiements reliés",r.linkedPayments],["Paiements à rapprocher",r.unlinkedPayments],["Dossiers complets",r.completeDossiers],["Dossiers incomplets",r.missingDossiers],["Documents expirés",r.expiredDocuments],["À renouveler sous 30 j",r.documentsExpiringSoon],["Contacts",r.contacts],["Alertes",r.errors+r.warnings]
      ].map(function(x){return '<div class="kpi"><span class="v">'+x[1]+'</span><span class="l">'+x[0]+'</span></div>';}).join("");
      root.document.getElementById("fm-admin-issues").innerHTML=r.issues.length?r.issues.slice(0,60).map(function(x){return '<article style="padding:8px 0;border-bottom:1px solid #e8edf2"><strong>'+escapeHtml(x.player?x.player+" · ":"")+escapeHtml(x.code)+'</strong><p class="note">'+escapeHtml(x.message)+'</p><small>'+escapeHtml(x.level)+'</small></article>';}).join(""):'<p class="note">Aucune incohérence détectée dans les données administratives analysées.</p>';
      root.document.getElementById("fm-admin-limits").innerHTML=r.limitations.map(function(x){return '<li>'+escapeHtml(x)+'</li>';}).join("");
    }
    draw();
  }
  root.FootManagerAdmin=Object.freeze({version:VERSION,getReport:getReport,getStatus:getStatus,refresh:getReport,readOnly:true});
  if(root.document) {
    if(root.document.readyState==="loading") root.document.addEventListener("DOMContentLoaded",renderPanel,{once:true});
    else renderPanel();
  }
})(typeof window!=="undefined"?window:globalThis);
