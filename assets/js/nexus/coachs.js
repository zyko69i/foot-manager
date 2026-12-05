(function(root){
"use strict";
var CATS=Array.from({length:13},function(_,i){return "U"+(i+6);});
function read(key,fallback){try{var v=JSON.parse(root.localStorage.getItem(key)||"null");return v==null?fallback:v;}catch(e){return fallback;}}
function norm(v){return String(v==null?"":v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\s+/g," ").trim();}
function arr(v){return Array.isArray(v)?v:[];}
function getCoaches(){var raw=read("coaches",{});return arr(Array.isArray(raw)?raw:raw.items);}
function collect(){
 var coaches=getCoaches(),players=arr(read("players",[])),sessions=arr(read("trainingSessions",[])),plans=read("trainingPlans",{}),trainings=arr(read("trainings",[])),issues=[],byName={},byId={};
 function issue(level,code,message,coach){issues.push({level:level,code:code,message:message,coach:coach||""});}
 coaches.forEach(function(c,i){
  var name=String(c.name||"").trim(),key=norm(name),cats=arr(c.categories);
  if(!name)issue("error","missing-name","Fiche entraîneur sans nom (entrée "+(i+1)+").");
  if(key){byName[key]=byName[key]||[];byName[key].push(c);}if(c.id==null||String(c.id).trim()==="")issue("error","missing-coach-id",(name||"Entraîneur")+" : identifiant de fiche absent.",name);else{var idKey=String(c.id);byId[idKey]=byId[idKey]||[];byId[idKey].push(c);if(byId[idKey].length>1)issue("error","duplicate-coach-id","Identifiant de fiche entraîneur dupliqué : "+idKey+".",name);}
  if(!cats.length)issue("warning","no-category",(name||"Un entraîneur")+" : aucune catégorie affectée.",name);
  cats.forEach(function(cat){if(CATS.indexOf(cat)<0)issue("error","invalid-category",(name||"Entraîneur")+ " : catégorie inconnue (« "+cat+" »).",name);});
  if(c.experienceYears!==""&&c.experienceYears!=null&&(!Number.isFinite(Number(c.experienceYears))||Number(c.experienceYears)<0))issue("error","invalid-experience",name+" : expérience invalide.",name);
  if(!String(c.license||"").trim())issue("warning","missing-license",name+" : diplôme / licence non renseigné.",name);
  var hist=arr(c.seasonHistory);
  hist.forEach(function(h){if(h.sessions!=null&&(!Number.isFinite(Number(h.sessions))||Number(h.sessions)<0))issue("error","invalid-history-sessions",name+" : nombre de séances invalide dans l'historique.",name);if(h.attendanceRate!=null&&(!Number.isFinite(Number(h.attendanceRate))||Number(h.attendanceRate)<0||Number(h.attendanceRate)>100))issue("error","invalid-history-attendance",name+" : taux de présence hors de 0 à 100 %.",name);});
 });
 Object.keys(byName).forEach(function(k){if(byName[k].length>1)issue("warning","duplicate-name","Plusieurs fiches portent le même nom : "+byName[k].map(function(c){return c.name;}).join(" / ")+".");});
 function checkAssignment(label,coach,cat,coachId,team){
  var value=String(coach||"").trim(),matches=[];
  if(coachId!=null&&String(coachId).trim()!==""){matches=byId[String(coachId)]||[];if(!matches.length){issue("error","unknown-coach-id",label+" : la fiche entraîneur liée ("+coachId+") est introuvable.",value);return;}}
  else{if(!value)return;matches=byName[norm(value)]||[];if(!matches.length){issue("warning","unknown-coach",label+" : « "+value+" » ne correspond à aucune fiche entraîneur.",value);return;}issue("warning","legacy-coach-link",label+" : entraîneur renseigné par nom uniquement ; la liaison par identifiant manque.",value);}
  if(cat){matches.forEach(function(c){var assigned=arr(c.categories);if(assigned.length&&assigned.indexOf(cat)<0)issue("error","category-mismatch",c.name+" est affecté à "+assigned.join(", ")+" mais apparaît sur "+cat+" ("+label+").",c.name);var assignedTeams=arr(c.teams);if(team&&assignedTeams.length&&(team==="Toutes les équipes"||assignedTeams.indexOf(team)<0))issue("error","team-mismatch",c.name+" est affecté à "+assignedTeams.join(", ")+" mais apparaît sur "+team+" ("+label+").",c.name);});}
 }
 sessions.forEach(function(s){checkAssignment("Séance "+(s.date||"sans date")+" · "+(s.cat||"catégorie inconnue"),s.coach,s.cat,s.coachId,s.team);});
 trainings.forEach(function(t){var p=plans&&plans[t.id];if(p&&(p.coachId||p.coach))checkAssignment("Créneau "+(t.cat||"")+" · "+(t.day||"")+" "+(t.time||""),p.coach,t.cat,p.coachId,t.team);});
 var active=coaches.filter(function(c){return !c.status||norm(c.status)==="actif";}).length;
 var referenced=sessions.filter(function(s){return s.coachId!=null||String(s.coach||"").trim();}).length;
 return {generatedAt:new Date().toISOString(),coachCount:coaches.length,activeCount:active,sessionCount:sessions.length,assignedSessions:referenced,issues:issues,errors:issues.filter(function(x){return x.level==="error";}).length,warnings:issues.filter(function(x){return x.level==="warning";}).length};
}
function getStatus(){var r=collect();return {available:true,version:"1.0.0",readOnly:true,coachCount:r.coachCount,errors:r.errors,warnings:r.warnings,execution:"local-audit"};}
function mount(){
 var host=root.document&&root.document.getElementById("coach-app");if(!host||root.document.getElementById("fm-coachs-audit"))return;
 var r=collect(),panel=root.document.createElement("section");panel.id="fm-coachs-audit";panel.setAttribute("aria-live","polite");
 panel.style.cssText="margin:16px 0;padding:16px;border:1px solid #d8e7f0;border-radius:16px;background:#f7fbfe;color:#183247";
 var title=root.document.createElement("h2");title.textContent="COACHS · contrôle des affectations";title.style.margin="0 0 8px";
 var intro=root.document.createElement("p");intro.textContent=r.coachCount+" fiche(s) · "+r.activeCount+" active(s) · "+r.sessionCount+" séance(s) enregistrée(s). Audit local en lecture seule.";intro.style.cssText="margin:0 0 12px;color:#607080;font-size:13px";
 var stats=root.document.createElement("div");stats.style.cssText="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px";
 [[r.errors+" erreur(s)",r.errors?"#a52828":"#176b43"],[r.warnings+" alerte(s)",r.warnings?"#865b12":"#176b43"],[r.assignedSessions+" séance(s) avec entraîneur","#1769a0"]].forEach(function(item){var tag=root.document.createElement("span");tag.textContent=item[0];tag.style.cssText="padding:6px 9px;border-radius:20px;background:white;border:1px solid #dce8ef;color:"+item[1]+";font-size:12px;font-weight:650";stats.appendChild(tag);});
 var details=root.document.createElement("details"),summary=root.document.createElement("summary");summary.textContent="Voir les contrôles et les anomalies";summary.style.cssText="cursor:pointer;font-weight:650";
 var list=root.document.createElement("ul");list.style.cssText="padding-left:20px;margin:10px 0 0";
 if(!r.issues.length){var li=root.document.createElement("li");li.textContent="Aucune anomalie détectée dans les données actuellement enregistrées.";list.appendChild(li);}
 r.issues.forEach(function(x){var li=root.document.createElement("li");li.textContent=(x.level==="error"?"Erreur":"Alerte")+" · "+x.message;li.style.cssText="margin:6px 0;color:"+(x.level==="error"?"#a52828":"#865b12");list.appendChild(li);});
 var note=root.document.createElement("p");note.textContent="Contrôles : noms en double, catégories invalides ou absentes, diplômes non renseignés, expérience et historique, entraîneurs référencés par les séances et cohérence catégorie/affectation. Les disponibilités ne sont pas contrôlées car aucun champ de disponibilité n'est enregistré dans le modèle actuel. Aucune donnée n'est modifiée.";
 note.style.cssText="font-size:12px;color:#607080;margin:12px 0 0";
 details.appendChild(summary);details.appendChild(list);panel.appendChild(title);panel.appendChild(intro);panel.appendChild(stats);panel.appendChild(details);panel.appendChild(note);host.insertBefore(panel,host.firstChild);
}
function refresh(){var old=root.document&&root.document.getElementById("fm-coachs-audit");if(old)old.remove();mount();return collect();}
if(root.document){var start=function(){mount();var host=root.document.getElementById("coach-app");if(host&&root.MutationObserver){var observer=new MutationObserver(function(){if(!root.document.getElementById("fm-coachs-audit"))mount();});observer.observe(host,{childList:true});}};if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",start);else start();}
root.FootManagerCoachs=Object.freeze({version:"1.0.0",getReport:collect,getStatus:getStatus,refresh:refresh});
})(typeof window!=="undefined"?window:globalThis);
