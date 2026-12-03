(function(root){
"use strict";
var KEY="transportVehicles",counter=0;
function read(){try{var v=JSON.parse(root.localStorage.getItem(KEY));return Array.isArray(v)?v:[];}catch(e){return [];}}
function write(rows){try{var previous=root.localStorage.getItem(KEY);root.localStorage.setItem(KEY,JSON.stringify(rows));return true;}catch(e){return false;}}
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function validDate(v){return !v||(/^\\d{4}-\\d{2}-\\d{2}$/.test(v)&&!isNaN(new Date(v+"T00:00:00").getTime()));}
function day(v){return v?new Date(v+"T00:00:00").toLocaleDateString("fr-FR"):"Non renseignée";}
function report(){
var rows=read(),today=new Date();today.setHours(0,0,0,0);
var overdue=rows.filter(function(v){return ["insuranceUntil","inspectionUntil"].some(function(k){return v[k]&&new Date(v[k]+"T00:00:00")<today;});});
return {vehicles:rows.length,available:rows.filter(function(v){return v.status==="Disponible";}).length,maintenance:rows.filter(function(v){return v.status==="En entretien";}).length,unavailable:rows.filter(function(v){return v.status==="Indisponible";}).length,overdue:overdue.length,items:rows};
}
function mount(){
var main=root.document.querySelector("main");if(!main||root.document.body.dataset.page!=="transport"||!root.document.querySelector("#tr-kpis"))return;
var panel=root.document.createElement("section");panel.className="tr-panel";panel.innerHTML=
"<h2>Parc automobile du club</h2><p class='tr-muted'>Registre local des véhicules, capacités et échéances réglementaires.</p>"+
"<form id='tr-fleet-form'><div class='tr-fields'>"+
"<label>Nom / type de véhicule<input name='name' maxlength='80' required placeholder='Minibus U13'></label>"+
"<label>Immatriculation<input name='plate' maxlength='20' required placeholder='AB-123-CD'></label>"+
"<label>Places passagers<input name='seats' type='number' min='1' max='60' value='8' required></label>"+
"<label>Catégorie / affectation<input name='assignment' maxlength='80' placeholder='École de football'></label>"+
"<label>Assurance valable jusqu’au<input name='insuranceUntil' type='date'></label>"+
"<label>Contrôle technique valable jusqu’au<input name='inspectionUntil' type='date'></label>"+
"<label>État<select name='status'><option>Disponible</option><option>En entretien</option><option>Indisponible</option></select></label></div>"+
"<button class='tr-btn' type='submit'>Enregistrer le véhicule</button></form><p id='tr-fleet-msg' class='tr-msg' role='status'></p><div id='tr-fleet-kpis' class='tr-grid'></div><div id='tr-fleet-table'></div>";
var history=main.querySelector("#tr-history");if(history&&history.parentNode)history.parentNode.insertBefore(panel,history);
var form=panel.querySelector("#tr-fleet-form"),msg=panel.querySelector("#tr-fleet-msg");
function render(){
var r=report(),today=new Date();today.setHours(0,0,0,0);
panel.querySelector("#tr-fleet-kpis").innerHTML=
"<div class='tr-kpi'><strong>"+r.vehicles+"</strong><span>Véhicules enregistrés</span></div>"+
"<div class='tr-kpi'><strong>"+r.available+"</strong><span>Disponibles</span></div>"+
"<div class='tr-kpi'><strong>"+r.maintenance+"</strong><span>En entretien</span></div>"+
"<div class='tr-kpi'><strong>"+r.overdue+"</strong><span>Échéances dépassées</span></div>";
panel.querySelector("#tr-fleet-table").innerHTML=r.items.length?
"<table class='tr-table'><thead><tr><th>Véhicule</th><th>Capacité</th><th>Assurance</th><th>Contrôle technique</th><th>État</th><th></th></tr></thead><tbody>"+
r.items.map(function(v){function due(k){var d=v[k];return !d?"À renseigner":(new Date(d+"T00:00:00")<today?"⚠ En retard · ":"")+day(d);}
return "<tr><td><strong>"+esc(v.name)+"</strong><br><small>"+esc(v.plate)+" · "+esc(v.assignment||"Sans affectation")+"</small></td><td>"+Number(v.seats)+"</td><td>"+esc(due("insuranceUntil"))+"</td><td>"+esc(due("inspectionUntil"))+"</td><td>"+esc(v.status)+"</td><td><button class='tr-btn alt' type='button' data-delete='"+esc(v.id)+"'>Supprimer</button></td></tr>";
}).join("")+"</tbody></table>":"<p class='tr-muted'>Aucun véhicule enregistré.</p>";
}
form.addEventListener("submit",function(e){
e.preventDefault();var d=new FormData(form),plate=String(d.get("plate")||"").trim().toUpperCase(),rows=read(),seats=Number(d.get("seats"));
if(!String(d.get("name")||"").trim()||!plate||!Number.isInteger(seats)||seats<1||seats>60){msg.textContent="Vérifie le nom, l’immatriculation et la capacité (1 à 60).";return;}
if(!validDate(d.get("insuranceUntil"))||!validDate(d.get("inspectionUntil"))){msg.textContent="Une date d’échéance est invalide.";return;}
if(rows.some(function(v){return String(v.plate||"").replace(/[^A-Z0-9]/g,"")===plate.replace(/[^A-Z0-9]/g,"");})){msg.textContent="Cette immatriculation est déjà enregistrée.";return;}
rows.push({id:"vehicle-"+Date.now()+"-"+(++counter),name:String(d.get("name")).trim(),plate:plate,seats:seats,assignment:String(d.get("assignment")||"").trim(),insuranceUntil:String(d.get("insuranceUntil")||""),inspectionUntil:String(d.get("inspectionUntil")||""),status:String(d.get("status")||"Disponible"),createdAt:new Date().toISOString()});
if(!write(rows)){msg.textContent="Échec de sauvegarde locale. Les données précédentes sont conservées.";return;}
form.reset();msg.textContent="Véhicule enregistré sur cet appareil.";render();
});
panel.addEventListener("click",function(e){var b=e.target.closest("[data-delete]");if(!b)return;var rows=read().filter(function(v){return String(v.id)!==b.dataset.delete;});if(write(rows)){msg.textContent="Fiche véhicule supprimée.";render();}else msg.textContent="Suppression impossible : stockage local indisponible.";});
render();
}
root.FootManagerTransportFleet=Object.freeze({getReport:report,getStatus:function(){var r=report();return {available:true,mode:"local",vehicles:r.vehicles,availableVehicles:r.available,overdue:r.overdue};}});
if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",mount);else mount();
})(window);
