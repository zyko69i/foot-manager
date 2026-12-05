(function(root){
"use strict";
var CATS=Array.from({length:13},function(_,i){return "U"+(i+6);});
var QUALITY=["vitesse","endurance","force","explosivite","coordination","mobilite","controle","dribble","passes","finition","defense","tactique","collectif","mental","gardien"];
function read(key,fallback){try{var raw=root.localStorage.getItem(key);return raw===null?fallback:JSON.parse(raw);}catch(_){return fallback;}}
function arr(key){var value=read(key,[]);return Array.isArray(value)?value:[];}
function validDate(value){return /^\d{4}-\d{2}-\d{2}$/.test(String(value||""))&&!isNaN(new Date(value+"T00:00:00"));}
function minutes(value){var m=String(value||"").match(/^(\d{2}):(\d{2})$/);return m?Number(m[1])*60+Number(m[2]):null;}
function esc(value){return String(value==null?"":value).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function report(){
var slots=arr("trainings"),sessions=arr("trainingSessions"),players=arr("players"),attendance=read("attendance",{}),coachData=read("coaches",{}),coaches=Array.isArray(coachData)?coachData:(Array.isArray(coachData.items)?coachData.items:[]),alerts=[],byCategory={};
var auth=root.FootManagerAuth,user=auth&&auth.getCurrentUser();
if(!user||(user.role!=="admin"&&user.role!=="entraineur")){slots=[];sessions=[];players=[];coaches=[];}
else if(user.role==="entraineur"&&auth){
slots=slots.filter(function(item){return auth.canAccessAssignment(item.cat,item.team);});
sessions=sessions.filter(function(item){return auth.canAccessAssignment(item.cat,item.team);});
players=auth.filterPlayers(players);
}
var now=new Date();now.setHours(0,0,0,0);
var planned=0,completed=0,totalMinutes=0,qualityMinutes=0,attendanceRecorded=0,coachConflicts=0,duplicateKeys={};
function alert(level,message){alerts.push({level:level,message:message});}
sessions.forEach(function(s,index){
var label=(s.cat||"Catégorie inconnue")+" · "+(s.team||"équipe inconnue")+" · "+(s.date||"date inconnue");
var bucket=byCategory[s.cat]||(byCategory[s.cat]={sessions:0,minutes:0,players:0});
bucket.sessions++;bucket.minutes+=Number(s.duration)||0;
if(!validDate(s.date)){alert("error",label+" : date absente ou invalide.");}
else if(new Date(s.date+"T00:00:00")>now)planned++;else completed++;
if(!s.objective||!String(s.objective).trim())alert("warning",label+" : objectif non renseigné.");
if(!Number.isFinite(Number(s.duration))||Number(s.duration)<=0)alert("error",label+" : durée absente ou invalide.");
if(!CATS.includes(s.cat))alert("error",label+" : catégorie inconnue.");
if(s.coachId){var assignedCoach=coaches.find(function(c){return String(c.id)===String(s.coachId);});if(!assignedCoach)alert("error",label+" : la fiche entraîneur liée ("+s.coachId+") est introuvable.");else{if(!Array.isArray(assignedCoach.categories)||assignedCoach.categories.indexOf(s.cat)<0)alert("error",label+" : l’entraîneur "+(assignedCoach.name||s.coachId)+" n’est pas affecté à "+s.cat+".");var assignedTeams=Array.isArray(assignedCoach.teams)?assignedCoach.teams:[];if(assignedTeams.length&&(s.team==="Toutes les équipes"||assignedTeams.indexOf(s.team)<0))alert("error",label+" : l’entraîneur "+(assignedCoach.name||s.coachId)+" n’est pas affecté à "+s.team+".");}}else if(String(s.coach||"").trim())alert("warning",label+" : entraîneur enregistré par nom uniquement ; rattache-le à une fiche entraîneur.");
var sum=QUALITY.reduce(function(total,key){var n=Number((s.qualities||{})[key]);return total+(Number.isFinite(n)&&n>0?n:0);},0);
qualityMinutes+=sum;totalMinutes+=Number(s.duration)>0?Number(s.duration):0;
if(sum>Number(s.duration||0))alert("error",label+" : "+sum+" min ventilées pour "+Number(s.duration||0)+" min de séance.");
if(sum===0)alert("warning",label+" : aucune qualité de travail ventilée.");
var key=String(s.id||"");if(key){duplicateKeys[key]=(duplicateKeys[key]||0)+1;}
var roster=players.filter(function(p){return p.cat===s.cat&&(s.team==="Toutes les équipes"||p.team===s.team);});
bucket.players=Math.max(bucket.players,roster.length);
if(!roster.length)alert("warning",label+" : aucun joueur ne correspond à cette catégorie/équipe dans l’effectif actuel.");
if(s.trainingId!=null&&!slots.some(function(t){return String(t.id)===String(s.trainingId);}))alert("warning",label+" : le créneau d’origine n’existe plus dans le planning.");
var currentSlot=slots.find(function(t){return String(t.id)===String(s.trainingId);});
if(currentSlot&&Number(currentSlot.dur)!==Number(s.duration))alert("warning",label+" : la durée de la séance diffère désormais du créneau planifié.");
var attendanceKey=s.attendanceKey||("Entraînement|"+s.cat+"|"+(s.team==="Toutes les équipes"?"":s.team+"|")+s.date);var record=attendance&&attendance[attendanceKey];
if(record&&typeof record==="object"){attendanceRecorded++;var known=Object.keys(record).filter(function(id){return roster.some(function(p){return String(p.id)===String(id);});});if(Object.keys(record).length!==known.length)alert("warning",label+" : l’appel contient des identifiants absents de l’effectif actuel.");}
else alert("warning",label+" : appel non retrouvé via la clé de présence enregistrée.");
});
Object.keys(duplicateKeys).forEach(function(id){if(duplicateKeys[id]>1)alert("error","Identifiant de séance dupliqué : "+id+".");});
for(var i=0;i<sessions.length;i++)for(var j=i+1;j<sessions.length;j++){
var a=sessions[i],b=sessions[j];if(!validDate(a.date)||a.date!==b.date)continue;var sameCoach=a.coachId&&b.coachId?String(a.coachId)===String(b.coachId):(!a.coachId&&!b.coachId&&a.coach&&b.coach&&String(a.coach).trim().toLowerCase()===String(b.coach).trim().toLowerCase());if(!sameCoach)continue;
var as=minutes(a.time),bs=minutes(b.time);if(as===null||bs===null)continue;
var ae=as+Number(a.duration||0),be=bs+Number(b.duration||0);
if(as<be&&bs<ae){coachConflicts++;alert("error","Conflit d’horaire pour "+a.coach+" le "+a.date+" : "+(a.cat||"")+" et "+(b.cat||"")+" se chevauchent.");}
}
var missingObjective=sessions.filter(function(s){return !String(s.objective||"").trim();}).length;
return {slotCount:slots.length,sessionCount:sessions.length,planned:planned,completed:completed,totalMinutes:totalMinutes,qualityMinutes:qualityMinutes,attendanceRecorded:attendanceRecorded,coachConflicts:coachConflicts,missingObjective:missingObjective,byCategory:byCategory,alerts:alerts};
}
function mount(){
var host=root.document&&root.document.getElementById("tbl");if(!host||root.document.getElementById("nexus-training-audit"))return;
var box=root.document.createElement("section");box.id="nexus-training-audit";
box.style.cssText="margin:18px 0;padding:16px;border:1px solid #cbdce8;border-radius:14px;background:var(--card,#f7fbfe);color:inherit";
box.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><div><h2 style="margin:0 0 4px">ENTRAÎNEMENT · contrôle de cohérence</h2><p style="margin:0;font-size:13px;opacity:.75">Audit en lecture seule des créneaux, séances préparées et appels.</p></div><button type="button" class="btn alt" data-training-refresh>Actualiser le contrôle</button></div><div data-training-kpis style="display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:9px;margin:14px 0"></div><div data-training-categories></div><details style="margin-top:12px"><summary style="cursor:pointer;font-weight:650">Voir les alertes et points à vérifier</summary><ul data-training-alerts style="padding-left:20px;font-size:13px"></ul></details><p style="font-size:11px;opacity:.7;margin:12px 0 0">Aucune donnée n’est modifiée. Les alertes signalent des incohérences à vérifier, pas des corrections automatiques.</p>';
host.parentNode.insertBefore(box,host);
function draw(){
var r=report(),k=box.querySelector("[data-training-kpis]");
var values=[["Créneaux",r.slotCount],["Séances préparées",r.sessionCount],["À venir",r.planned],["Passées",r.completed],["Appels retrouvés",r.attendanceRecorded],["Alertes",r.alerts.length]];
k.innerHTML=values.map(function(x){return '<div style="padding:10px;border:1px solid #d8e3eb;border-radius:10px;background:rgba(127,160,190,.08)"><div style="font-size:12px;opacity:.75">'+x[0]+'</div><strong style="font-size:22px">'+x[1]+'</strong></div>';}).join("");
var cats=Object.keys(r.byCategory).sort(function(a,b){return a.localeCompare(b);});
box.querySelector("[data-training-categories]").innerHTML=cats.length?'<h3 style="margin:14px 0 8px">Séances par catégorie</h3>'+cats.map(function(cat){var x=r.byCategory[cat];return '<p style="margin:6px 0;font-size:13px"><strong>'+esc(cat)+'</strong> · '+x.sessions+' séance(s) · '+x.minutes+' min · '+x.players+' joueur(s) dans l’effectif actuel</p>';}).join(""):'<p style="font-size:13px;opacity:.75">Aucune séance préparée enregistrée.</p>';
box.querySelector("[data-training-alerts]").innerHTML=r.alerts.length?r.alerts.map(function(x){return '<li style="margin:5px 0"><strong>'+ (x.level==="error"?"À corriger":"À vérifier")+' :</strong> '+esc(x.message)+'</li>';}).join(""):'<li>Aucune incohérence détectée dans les données disponibles.</li>';
}
box.querySelector("[data-training-refresh]").addEventListener("click",draw);draw();
}
var api={version:"1.0.0",getReport:report,getStatus:function(){var r=report();return {available:true,mode:"read-only",sessions:r.sessionCount,alerts:r.alerts.length,coachConflicts:r.coachConflicts};},refresh:function(){mount();return report();}};
root.FootManagerEntrainement=Object.freeze(api);
if(root.document){if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();}
})(typeof window!=="undefined"?window:globalThis);
