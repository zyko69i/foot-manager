(function(){
"use strict";
var Q=[["vitesse","Vitesse"],["endurance","Endurance"],["force","Force"],["explosivite","Explosivité"],["coordination","Coordination / agilité"],["mobilite","Mobilité / souplesse"],["controle","Contrôle / conduite"],["dribble","Dribble"],["passes","Passes / conservation"],["finition","Finition / tir"],["defense","Défense / duel"],["tactique","Tactique / placement"],["collectif","Jeu collectif / transitions"],["mental","Mental / concentration"],["gardien","Spécifique gardien"]];
function read(k,d){try{var v=localStorage.getItem(k);return v===null?d:JSON.parse(v);}catch(e){return d;}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}
function mins(n){return Math.floor(n/60)+" h "+(n%60)+" min";}
function dateOf(s){return /^\d{4}-\d{2}-\d{2}$/.test(s||"")?new Date(s+"T00:00:00"):null;}
function dashboard(){
var host=document.getElementById("tbl");if(!host||document.getElementById("training-load-dashboard"))return;
var box=document.createElement("section");box.id="training-load-dashboard";box.style.cssText="margin:0 0 20px;padding:16px;border:1px solid #d6e2eb;border-radius:14px;background:#f7fbfe";
box.innerHTML='<h2 style="margin:0 0 8px">Suivi du travail par caractéristique</h2><p style="font-size:13px;color:#607080">Historique des séances réellement ventilées, par tranches de 15 minutes. Les séances sont conservées séparément par date.</p><div style="display:flex;gap:12px;flex-wrap:wrap"><label style="display:block;max-width:220px;font-size:13px">Période<select id="tl-period" style="display:block;width:100%;padding:9px;margin-top:5px"><option value="7">7 derniers jours</option><option value="30" selected>30 derniers jours</option><option value="90">90 derniers jours</option><option value="all">Tout l’historique</option></select></label><label style="display:block;max-width:220px;font-size:13px">Catégorie<select id="tl-category" style="display:block;width:100%;padding:9px;margin-top:5px"><option value="all">Toutes les catégories</option>'+Array.from({length:13},function(_,i){return "<option>U"+(i+6)+"</option>";}).join("")+'</select></label></div><p id="tl-total" style="font-size:13px;color:#607080"></p><h3 style="margin:14px 0 6px">Répartition par qualité</h3><div id="tl-bars"></div><h3 style="margin:18px 0 6px">Volume des 8 dernières semaines</h3><div id="tl-weeks"></div><h3 style="margin:18px 0 6px">Points à examiner</h3><ul id="tl-alerts" style="padding-left:20px;font-size:13px"></ul><p id="tl-note" style="font-size:12px;color:#607080"></p>';
host.parentNode.insertBefore(box,host);
function draw(){
var period=box.querySelector("#tl-period").value,category=box.querySelector("#tl-category").value,cut=new Date();cut.setHours(0,0,0,0);if(period!=="all")cut.setDate(cut.getDate()-Number(period)+1);
var plans=read("trainingPlans",{}),trainings=read("trainings",[]),loads=read("trainingLoad",{}),history=read("trainingLoadHistory",[]);
if(!Array.isArray(history))history=[];
var entries=history.slice();
var known=new Set(entries.map(function(e){return String(e.id)+"|"+e.date;}));Object.keys(loads).forEach(function(id){var p=plans[id],t=trainings.find(function(x){return String(x.id)===String(id);});if(p&&p.date&&t&&!known.has(String(id)+"|"+p.date))entries.push({id:id,date:p.date,cat:t.cat,data:loads[id],coach:p.coach||"",objective:p.objective||""});});
var filtered=entries.filter(function(e){var d=dateOf(e.date);return d&&d<=new Date()&&d>=cut&&(category==="all"||e.cat===category);});
var totals={};Q.forEach(function(q){totals[q[0]]=0;});filtered.forEach(function(e){Q.forEach(function(q){totals[q[0]]+=Math.max(0,Number((e.data||{})[q[0]])||0);});});
var sum=Object.keys(totals).reduce(function(a,k){return a+totals[k];},0),sessions=filtered.length;
box.querySelector("#tl-total").textContent=sessions+" séance(s) enregistrée(s) · "+mins(sum)+" ventilées · "+(category==="all"?"toutes catégories":category)+".";
box.querySelector("#tl-bars").innerHTML=Q.map(function(q){var n=totals[q[0]],pct=sum?Math.round(n/sum*100):0,color=pct>=40?"#e58b36":pct<5?"#9aa8b5":"#258bc7";return '<div style="display:grid;grid-template-columns:minmax(125px,1fr) minmax(90px,3fr) 92px;gap:8px;align-items:center;margin:9px 0;font-size:13px"><span>'+q[1]+'</span><div style="height:13px;background:#e4ebf1;border-radius:8px;overflow:hidden"><div style="height:100%;width:'+pct+'%;background:'+color+'"></div></div><strong style="text-align:right">'+mins(n)+' · '+pct+'%</strong></div>';}).join("");
var weeks=[],now=new Date();now.setHours(0,0,0,0);for(var w=7;w>=0;w--){var start=new Date(now);start.setDate(start.getDate()-((start.getDay()+6)%7)-w*7);var end=new Date(start);end.setDate(end.getDate()+7);var n=filtered.filter(function(e){var d=dateOf(e.date);return d>=start&&d<end;}).reduce(function(a,e){return a+Q.reduce(function(s,q){return s+Math.max(0,Number((e.data||{})[q[0]])||0);},0);},0);weeks.push({label:start.toLocaleDateString("fr-FR",{day:"2-digit",month:"2-digit"}),value:n});}
var maxWeek=Math.max.apply(null,weeks.map(function(x){return x.value;}))||1;
box.querySelector("#tl-weeks").innerHTML=weeks.map(function(x){return '<div style="display:grid;grid-template-columns:48px 1fr 76px;gap:8px;align-items:center;margin:6px 0;font-size:12px"><span>'+x.label+'</span><div style="height:12px;background:#e4ebf1;border-radius:8px;overflow:hidden"><div style="height:100%;width:'+(x.value/maxWeek*100)+'%;background:#258bc7"></div></div><strong style="text-align:right">'+mins(x.value)+'</strong></div>';}).join("");
var alerts=[],high=Q.filter(function(q){return sum&&totals[q[0]]/sum>=.4;}),low=Q.filter(function(q){return sum&&totals[q[0]]/sum<.05;});
if(!sessions)alerts.push("Aucune séance ventilée sur cette période. Renseigne les qualités travaillées dans chaque préparation.");
if(high.length)alerts.push("Part très concentrée (40 % ou plus) : "+high.map(function(q){return q[1];}).join(", ")+". Vérifie si cette répartition correspond à tes objectifs.");
if(low.length&&sum)alerts.push("Peu représenté (moins de 5 %) : "+low.map(function(q){return q[1];}).join(", ")+". À comparer avec le projet de jeu et le cycle en cours.");
if(sessions&&filtered.filter(function(e){return Q.reduce(function(a,q){return a+(Number((e.data||{})[q[0]])||0);},0)===0;}).length)alerts.push("Certaines séances sélectionnées n'ont pas encore de ventilation par qualité.");
box.querySelector("#tl-alerts").innerHTML=alerts.map(function(x){return "<li>"+esc(x)+"</li>";}).join("");
box.querySelector("#tl-note").textContent="Repères de répartition uniquement : ils ne mesurent ni la charge physiologique individuelle, ni la récupération, et ne constituent pas un diagnostic de surentraînement. Les données historiques antérieures à cette mise à jour restent visibles si elles existent.";
}
box.querySelector("#tl-period").addEventListener("change",draw);box.querySelector("#tl-category").addEventListener("change",draw);draw();
}
function addQualityForm(dlg){
if(dlg.querySelector("#tl-quality-grid"))return;
var id=dlg.dataset.trainingId;if(id==null)return;
var saved=read("trainingLoad",{})[id]||{},section=document.createElement("section");
section.style.cssText="margin:14px 0;padding:14px;background:#f2f8fc;border-radius:12px";
var html='<h3 style="margin-top:0">Temps par caractéristique travaillée</h3><p style="font-size:13px;color:#607080">Choisis le temps consacré à chaque qualité : 15 min, 30 min, 45 min, 1 h, etc. Laisse « Non travaillé » si besoin.</p><div id="tl-quality-grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px">';
Q.forEach(function(q){var n=Number(saved[q[0]]||0);html+='<label style="display:flex;flex-direction:column;gap:5px;font-size:13px">'+q[1]+'<select data-tl-quality="'+q[0]+'" style="padding:9px;border:1px solid #ccd6df;border-radius:8px">';[0,15,30,45,60,75,90,105,120,135,150,165,180].forEach(function(v){html+='<option value="'+v+'" '+(n===v?"selected":"")+'>'+(v===0?"Non travaillé":v<60?v+" min":(v/60)+" h")+'</option>';});html+='</select></label>';});
html+='</div><p style="font-size:12px;color:#607080">Le total réparti ne devrait pas dépasser la durée de la séance. Si la séance mélange plusieurs ateliers, ventile les minutes entre les qualités.</p>';
section.innerHTML=html;var players=dlg.querySelector(".tp-box");if(players)players.parentNode.insertBefore(section,players);else dlg.querySelector(".tp-wrap").appendChild(section);
var save=dlg.querySelector("[data-save]");if(save)save.addEventListener("click",function(){
var data={};section.querySelectorAll("[data-tl-quality]").forEach(function(x){data[x.dataset.tlQuality]=Number(x.value)||0;});
var all=read("trainingLoad",{}),sum=Object.keys(data).reduce(function(a,k){return a+data[k];},0),date=(dlg.querySelector('[name="date"]')||{}).value||"",plan=read("trainingPlans",{})[id]||{},training=read("trainings",[]).find(function(t){return String(t.id)===String(id);});
if(!date)return;
var duration=Number(training&&training.dur||0);if(duration&&sum>duration&&!confirm("Le temps ventilé ("+sum+" min) dépasse la durée du créneau ("+duration+" min). Enregistrer quand même ?"))return;
all[id]=data;try{localStorage.setItem("trainingLoad",JSON.stringify(all));}catch(e){alert("Impossible d’enregistrer la répartition.");return;}
var hist=read("trainingLoadHistory",[]);if(!Array.isArray(hist))hist=[];
hist=hist.filter(function(e){return !(String(e.id)===String(id)&&e.date===date);});
hist.push({id:String(id),date:date,cat:training?training.cat:"",day:training?training.day:"",time:training?training.time:"",data:data,coach:(dlg.querySelector('[name="coach"]')||{}).value||plan.coach||"",objective:(dlg.querySelector('[name="objective"]')||{}).value||plan.objective||"",savedAt:new Date().toISOString()});
try{localStorage.setItem("trainingLoadHistory",JSON.stringify(hist));}catch(e){alert("La répartition actuelle est enregistrée, mais l’historique est plein.");}
},true);
}
var obs=new MutationObserver(function(){var d=document.querySelector("dialog.tp-dialog[open]");if(d)addQualityForm(d);});
obs.observe(document.body,{childList:true,subtree:true});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",dashboard,{once:true});else dashboard();
})();