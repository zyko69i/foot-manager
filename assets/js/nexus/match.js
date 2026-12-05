(function(root){
"use strict";
function read(key,fallback){try{var v=JSON.parse(root.localStorage.getItem(key)||"null");return v==null?fallback:v;}catch(e){return fallback;}}
function arr(v){return Array.isArray(v)?v:[];}
function issue(list,level,code,message){list.push({level:level,code:code,message:message});}
function validDate(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(String(s||"")))return false;var d=new Date(s+"T12:00:00");return !isNaN(d)&&d.toISOString().slice(0,10)===s;}
function collect(){
 var matches=arr(read("matches",[])),players=arr(read("players",[])),details=read("matchDetails",{}),campaigns=read("convocaCampaigns",{}),attendance=read("attendance",{}),attendanceLinks=read("attendanceMatchLinks",{}),issues=[],ids={},playerIds={};
 var auth=root.FootManagerAuth,user=auth&&auth.getCurrentUser();
 if(!user||(user.role!=="admin"&&user.role!=="entraineur")){matches=[];players=[];details={};campaigns={};attendance={};attendanceLinks={};}
 else if(user.role==="entraineur"&&auth){
  matches=auth.filterMatches(matches);players=auth.filterPlayers(players);
  var visibleMatchIds=Object.create(null),visiblePlayerIds=Object.create(null),scopedDetails={},scopedCampaigns={},scopedLinks={};
  matches.forEach(function(m){visibleMatchIds[String(m.id)]=true;});
  players.forEach(function(p){visiblePlayerIds[String(p.id)]=true;});
  Object.keys(details||{}).forEach(function(id){if(visibleMatchIds[String(id)])scopedDetails[id]=details[id];});
  Object.keys(campaigns||{}).forEach(function(id){
   if(!visibleMatchIds[String(id)])return;
   var campaign=campaigns[id]||{},copy=Object.assign({},campaign);
   copy.playerIds=arr(campaign.playerIds).filter(function(pid){return !!visiblePlayerIds[String(pid)];});
   var responses=campaign.responses&&typeof campaign.responses==="object"?campaign.responses:{};
   copy.responses=Object.keys(responses).reduce(function(out,pid){if(visiblePlayerIds[pid])out[pid]=responses[pid];return out;},{});
   scopedCampaigns[id]=copy;
  });
  Object.keys(attendanceLinks||{}).forEach(function(key){if(visibleMatchIds[String(attendanceLinks[key])])scopedLinks[key]=attendanceLinks[key];});
  details=scopedDetails;campaigns=scopedCampaigns;attendanceLinks=scopedLinks;
  var scopedAttendance={};
  Object.keys(attendance||{}).forEach(function(key){var parts=String(key).split("|"),cat=parts[1]||"",team=parts.length===4?parts[2]:"Toutes les équipes";if(auth.canAccessAssignment(cat,team))scopedAttendance[key]=attendance[key];});
  attendance=scopedAttendance;
 }
 players.forEach(function(p){playerIds[String(p.id)]=p;});
 matches.forEach(function(m,i){
  var id=String(m.id),label="Match "+(m.opp||("#"+id));
  if(ids[id])issue(issues,"error","duplicate-match-id",label+" : identifiant de match dupliqué.");ids[id]=true;
  if(!validDate(m.date))issue(issues,"error","invalid-date",label+" : date absente ou invalide.");
  if(!String(m.opp||"").trim())issue(issues,"warning","missing-opponent",label+" : adversaire non renseigné.");
  if(!/^U(?:[6-9]|1[0-8])$/.test(String(m.cat||"")))issue(issues,"error","invalid-category",label+" : catégorie invalide.");
  if(!String(m.team||"").trim())issue(issues,"warning","missing-team",label+" : équipe non renseignée.");
  var sf=m.sf,sa=m.sa,hasF=sf!==null&&sf!==undefined&&sf!=="",hasA=sa!==null&&sa!==undefined&&sa!=="";
  if(hasF!==hasA)issue(issues,"error","incomplete-score",label+" : un seul côté du score est renseigné.");
  if(hasF&&hasA&&(!Number.isInteger(Number(sf))||!Number.isInteger(Number(sa))||Number(sf)<0||Number(sa)<0||Number(sf)>99||Number(sa)>99))issue(issues,"error","invalid-score",label+" : score invalide (0 à 99, nombres entiers attendus).");
  var sheet=details&&details[id];
  if(hasF&&hasA&&!sheet)issue(issues,"warning","missing-sheet",label+" : score saisi mais aucune feuille de match enregistrée.");
  if(sheet){
   var rows=arr(sheet.players),seen={},roster=players.filter(function(p){return p.cat===m.cat&&(m.team==="Toutes les équipes"||p.team===m.team);});
   if(sheet.captain!=null&&!playerIds[String(sheet.captain)])issue(issues,"error","unknown-captain",label+" : capitaine absent de l'effectif actuel.");
   rows.forEach(function(row){
    var pid=String(row.playerId);
    if(seen[pid])issue(issues,"error","duplicate-player-row",label+" : joueur présent deux fois sur la feuille (ID "+pid+").");seen[pid]=true;
    if(!playerIds[pid])issue(issues,"error","unknown-player",label+" : joueur de la feuille absent de l'effectif actuel (ID "+pid+").");
    else if(!roster.some(function(p){return String(p.id)===pid;}))issue(issues,"warning","player-outside-roster",label+" : "+playerIds[pid].name+" ne correspond plus à la catégorie/équipe du match.");
    if(["minutes","goals","assists","yellow","red","rating"].some(function(k){return row[k]!=null&&row[k]!==""&&(!Number.isFinite(Number(row[k]))||Number(row[k])<0);}))issue(issues,"error","negative-or-invalid-stat",label+" : statistique négative ou invalide pour le joueur ID "+pid+".");
    if(row.minutes!=null&&Number(row.minutes)>150)issue(issues,"error","minutes-over-limit",label+" : minutes supérieures à 150 pour le joueur ID "+pid+".");
    if(row.rating!=null&&Number(row.rating)>10)issue(issues,"error","rating-over-limit",label+" : note supérieure à 10 pour le joueur ID "+pid+".");
    if(row.red!=null&&Number(row.red)>1)issue(issues,"error","red-card-over-limit",label+" : plus d'un carton rouge pour le joueur ID "+pid+".");["goals","assists","yellow"].forEach(function(k){if(row[k]!=null&&Number(row[k])>20)issue(issues,"error","stat-over-limit",label+" : valeur supérieure à 20 pour "+k+" (joueur ID "+pid+").");});
    if(row.role&&!["Titulaire","Remplaçant","Non convoqué"].includes(row.role))issue(issues,"error","invalid-player-role",label+" : rôle joueur invalide pour l'ID "+pid+".");
   });
   if(sheet.captain!=null&&!rows.some(function(row){return String(row.playerId)===String(sheet.captain);}))issue(issues,"warning","captain-not-on-sheet",label+" : le capitaine n'apparaît pas sur la feuille.");
   if(rows.length&&!rows.some(function(row){return row.role==="Titulaire";}))issue(issues,"warning","no-starters",label+" : aucun titulaire sélectionné sur la feuille.");
  }
  var campaign=campaigns&&campaigns[id];
  if(campaign){
   if(campaign.matchId!=null&&String(campaign.matchId)!==id)issue(issues,"error","campaign-match-id-mismatch",label+" : la campagne de convocation pointe vers un autre match.");
   if(!Array.isArray(campaign.playerIds))issue(issues,"error","invalid-campaign-player-list",label+" : liste des joueurs convoqués invalide.");
   else{var invited=campaign.playerIds.map(String),uniqueInvited={};if(invited.length>14)issue(issues,"error","too-many-convoked-players",label+" : plus de 14 joueurs sont convoqués.");invited.forEach(function(pid){if(uniqueInvited[pid])issue(issues,"error","duplicate-convoked-player",label+" : joueur convoqué deux fois (ID "+pid+").");uniqueInvited[pid]=true;if(!playerIds[pid])issue(issues,"warning","convoked-player-missing",label+" : joueur convoqué absent de l'effectif (ID "+pid+").");else{var invitedPlayer=playerIds[pid];if(invitedPlayer.cat!==m.cat||(m.team!=="Toutes les équipes"&&invitedPlayer.team!==m.team))issue(issues,"error","convoked-player-outside-team",label+" : "+invitedPlayer.name+" n'appartient pas à la catégorie/équipe du match.");if(invitedPlayer.status!=="Actif")issue(issues,"warning","inactive-player-convoked",label+" : "+invitedPlayer.name+" n'est pas actif.");}});if(sheet){arr(sheet.players).filter(function(row){return row.role==="Titulaire"||row.role==="Remplaçant";}).forEach(function(row){if(invited.indexOf(String(row.playerId))<0)issue(issues,"warning","not-convoked-player-used",label+" : joueur ID "+row.playerId+" utilisé sans figurer dans la campagne de convocation.");});}}
   var responses=campaign.responses&&typeof campaign.responses==="object"?campaign.responses:{};Object.keys(responses).forEach(function(pid){var response=responses[pid]||{},allowed=["En attente","Présent","Absent","À confirmer"];if(!Array.isArray(campaign.playerIds)||campaign.playerIds.map(String).indexOf(String(pid))<0)issue(issues,"error","response-for-unselected-player",label+" : une réponse est enregistrée pour un joueur non convoqué (ID "+pid+").");if(allowed.indexOf(response.status)<0)issue(issues,"error","invalid-convocation-response",label+" : réponse invalide pour le joueur ID "+pid+".");});
  }
 });
 Object.keys(details||{}).forEach(function(id){if(!ids[String(id)])issue(issues,"warning","orphan-sheet","Une feuille de match existe pour un match introuvable (ID "+id+").");});
 Object.keys(attendanceLinks||{}).forEach(function(key){var matchId=String(attendanceLinks[key]),linked=matches.find(function(m){return String(m.id)===matchId;});if(!linked)issue(issues,"warning","orphan-match-attendance","Une feuille de présence est liée à un match introuvable (ID "+matchId+").");else{var parts=String(key).split("|"),expectedTeam=linked.team||"Toutes les équipes",keyDate=parts[parts.length-1],keyCat=parts[1],keyTeam=parts.length===4?parts[2]:"Toutes les équipes";if(parts[0]!=="Match"||keyCat!==linked.cat||keyDate!==linked.date||(expectedTeam!=="Toutes les équipes"&&keyTeam!==expectedTeam))issue(issues,"error","match-attendance-context-mismatch","La feuille de présence liée au match contre "+(linked.opp||matchId)+" ne correspond pas à sa catégorie, équipe ou date.");if(!attendance[key])issue(issues,"error","missing-match-attendance-sheet","Le lien vers le match "+(linked.opp||matchId)+" existe mais la feuille de présence est absente.");else{var sheetAttendance=attendance[key]||{};Object.keys(sheetAttendance).forEach(function(pid){var status=sheetAttendance[pid];if(!playerIds[pid])issue(issues,"warning","attendance-player-missing","La feuille de présence du match contient un joueur absent de l'effectif (ID "+pid+").");else if(playerIds[pid].cat!==linked.cat||(linked.team!=="Toutes les équipes"&&playerIds[pid].team!==linked.team))issue(issues,"error","attendance-player-outside-team","La feuille de présence du match contient "+playerIds[pid].name+", hors de la catégorie/équipe.");if(["Présent","Absent","Excusé","En retard"].indexOf(status)<0)issue(issues,"error","invalid-match-attendance-status","Statut de présence invalide pour le joueur ID "+pid+".");});}}});
 var played=matches.filter(function(m){return m.sf!=null&&m.sf!==""&&m.sa!=null&&m.sa!=="";}).length;
 return {generatedAt:new Date().toISOString(),matchCount:matches.length,playedCount:played,upcomingCount:matches.length-played,sheetCount:Object.keys(details||{}).length,errors:issues.filter(function(x){return x.level==="error";}).length,warnings:issues.filter(function(x){return x.level==="warning";}).length,issues:issues};
}
function getStatus(){var r=collect();return {available:true,version:"1.0.0",readOnly:true,matchCount:r.matchCount,errors:r.errors,warnings:r.warnings,execution:"local-audit"};}
function mount(){
 var host=root.document&&root.document.getElementById("tbl");if(!host||root.document.getElementById("fm-match-audit"))return;
 var r=collect(),panel=root.document.createElement("section");panel.id="fm-match-audit";panel.setAttribute("aria-live","polite");panel.style.cssText="margin:14px 0;padding:16px;border:1px solid #d8e7f0;border-radius:16px;background:#f7fbfe;color:#183247";
 var h=root.document.createElement("h2");h.textContent="MATCH · contrôle des rencontres";h.style.margin="0 0 8px";
 var p=root.document.createElement("p");p.textContent=r.matchCount+" rencontre(s) · "+r.playedCount+" jouée(s) avec score · "+r.upcomingCount+" sans score · "+r.sheetCount+" feuille(s) enregistrée(s). Audit local en lecture seule.";p.style.cssText="margin:0 0 12px;color:#607080;font-size:13px";
 var tags=root.document.createElement("div");tags.style.cssText="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px";
 [[r.errors+" erreur(s)",r.errors?"#a52828":"#176b43"],[r.warnings+" alerte(s)",r.warnings?"#865b12":"#176b43"]].forEach(function(x){var t=root.document.createElement("span");t.textContent=x[0];t.style.cssText="padding:6px 9px;border-radius:20px;background:white;border:1px solid #dce8ef;color:"+x[1]+";font-size:12px;font-weight:650";tags.appendChild(t);});
 var d=root.document.createElement("details"),s=root.document.createElement("summary");s.textContent="Voir les anomalies";s.style.cursor="pointer";var ul=root.document.createElement("ul");ul.style.cssText="padding-left:20px;margin:10px 0 0";
 if(!r.issues.length){var li=root.document.createElement("li");li.textContent="Aucune anomalie détectée dans les rencontres et feuilles actuellement enregistrées.";ul.appendChild(li);}
 r.issues.forEach(function(x){var li=root.document.createElement("li");li.textContent=(x.level==="error"?"Erreur":"Alerte")+" · "+x.message;li.style.cssText="margin:6px 0;color:"+(x.level==="error"?"#a52828":"#865b12");ul.appendChild(li);});
 var note=root.document.createElement("p");note.textContent="Contrôles : identifiants, dates, adversaires, catégories, scores, feuilles, capitaine, joueurs et statistiques individuelles, cohérence avec les convocations lorsqu'une campagne liée au match existe. L'audit ne corrige et ne supprime rien.";
 note.style.cssText="font-size:12px;color:#607080;margin:12px 0 0";
 d.appendChild(s);d.appendChild(ul);panel.appendChild(h);panel.appendChild(p);panel.appendChild(tags);panel.appendChild(d);panel.appendChild(note);host.parentNode.insertBefore(panel,host);
}
function refresh(){var el=root.document&&root.document.getElementById("fm-match-audit");if(el)el.remove();mount();return collect();}
if(root.document){var start=function(){mount();};if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",start,{once:true});else start();}
root.FootManagerMatch=Object.freeze({version:"1.0.0",getReport:collect,getStatus:getStatus,refresh:refresh});
})(typeof window!=="undefined"?window:globalThis);
