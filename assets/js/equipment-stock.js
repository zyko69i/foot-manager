(function(root){
"use strict";
var KEY="fm_equipment_stock_v1", MOVES="fm_equipment_movements_v1";
var main, items=[], movements=[];
function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function read(k,d){try{var v=JSON.parse(root.localStorage.getItem(k)||"null");return v==null?d:v;}catch(e){return d;}}
function write(k,v){try{root.localStorage.setItem(k,JSON.stringify(v));return true;}catch(e){alert("Enregistrement local impossible : stockage indisponible ou plein.");return false;}}
function id(){return "eq-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);}
function date(){return new Date().toISOString().slice(0,10);}
function number(v){var n=Number(v);return Number.isFinite(n)?Math.max(0,Math.floor(n)):0;}
function notify(){try{root.dispatchEvent(new CustomEvent("footmanager:data-changed",{detail:{key:KEY}}));}catch(e){}}
function save(){if(write(KEY,items)){write(MOVES,movements);notify();render();}}
function field(label,name,type,value,extra){return '<label class="eq-field"><span>'+label+'</span><input name="'+name+'" type="'+(type||"text")+'" value="'+esc(value||"")+'" '+(extra||"")+'></label>';}
function load(){items=read(KEY,[]);movements=read(MOVES,[]);if(!Array.isArray(items))items=[];if(!Array.isArray(movements))movements=[];}
function metric(label,value,sub){return '<article class="eq-kpi"><span>'+label+'</span><strong>'+value+'</strong><small>'+sub+'</small></article>';}
function render(){
if(!main)return;
var total=items.reduce(function(s,x){return s+number(x.quantity);},0);
var low=items.filter(function(x){return number(x.quantity)<=number(x.minimum);}).length;
var assigned=items.filter(function(x){return !!x.assignedTo;}).length;
var damaged=items.filter(function(x){return x.condition==="À réparer"||x.condition==="Hors service";}).length;
var rows=items.slice().sort(function(a,b){return a.name.localeCompare(b.name,"fr");}).map(function(x){
return '<tr><td><strong>'+esc(x.name)+'</strong><small class="eq-muted">'+esc(x.reference||"Sans référence")+'</small></td><td>'+esc(x.category)+'</td><td>'+number(x.quantity)+'</td><td>'+number(x.minimum)+'</td><td>'+esc(x.condition)+'</td><td>'+esc(x.location||"—")+'</td><td>'+esc(x.assignedTo||"—")+'</td><td><button type="button" class="btn alt eq-edit" data-id="'+esc(x.id)+'">Modifier</button> <button type="button" class="btn alt eq-delete" data-id="'+esc(x.id)+'">Supprimer</button></td></tr>';
}).join("");
var history=movements.slice(0,8).map(function(m){return '<tr><td>'+esc(m.date)+'</td><td>'+esc(m.itemName)+'</td><td>'+esc(m.type)+'</td><td>'+((m.type==="Sortie"?"−":m.type==="Entrée"?"+":"=")+number(m.quantity))+'</td><td>'+esc(m.reason||"—")+'</td></tr>';}).join("");
main.innerHTML='<section class="eq-wrap"><div class="eq-head"><div><p class="eq-kicker">BLOC 02 · GESTION OPÉRATIONNELLE</p><h1>Équipements et stocks</h1><p class="note">Inventaire central, affectations, mouvements et seuils de réapprovisionnement. Toutes les données sont enregistrées sur cet appareil.</p></div><button type="button" class="btn" id="eq-export">Exporter l’inventaire CSV</button></div>'+
'<div class="eq-kpis">'+metric("Références",items.length,"articles enregistrés")+metric("Quantité totale",total,"unités en stock")+metric("Sous le seuil",low,"références à surveiller")+metric("Affectés",assigned,"références attribuées")+metric("À réparer / HS",damaged,"références signalées")+'</div>'+
'<div class="eq-grid"><section class="eq-panel"><h2 id="eq-form-title">Ajouter un article</h2><form id="eq-form"><input type="hidden" name="id"><div class="eq-form-grid">'+
field("Nom de l’article","name","text","","required maxlength=80")+field("Référence / code","reference","text","", "maxlength=40")+
'<label class="eq-field"><span>Famille</span><select name="category"><option>Matériel sportif</option><option>Tenues et équipements</option><option>Protection</option><option>Consommables</option><option>Autre</option></select></label>'+
field("Quantité en stock","quantity","number","0","min=0 step=1 required")+field("Seuil minimum","minimum","number","0","min=0 step=1")+
'<label class="eq-field"><span>État</span><select name="condition"><option>Bon état</option><option>À contrôler</option><option>À réparer</option><option>Hors service</option></select></label>'+
field("Emplacement","location","text","","maxlength=80")+field("Affecté à (équipe / personne)","assignedTo","text","","maxlength=80")+
field("Date d’achat","purchaseDate","date","")+field("Notes","notes","text","","maxlength=240")+
'</div><div class="eq-actions"><button class="btn" type="submit">Enregistrer l’article</button><button class="btn alt" type="button" id="eq-reset">Vider le formulaire</button></div></form></section>'+
'<section class="eq-panel"><h2>Enregistrer un mouvement de stock</h2><form id="eq-move"><div class="eq-form-grid"><label class="eq-field eq-wide"><span>Article</span><select name="itemId" required>'+items.map(function(x){return '<option value="'+esc(x.id)+'">'+esc(x.name)+' · stock '+number(x.quantity)+'</option>';}).join("")+'</select></label>'+
'<label class="eq-field"><span>Opération</span><select name="type"><option>Entrée</option><option>Sortie</option><option>Ajustement</option></select></label>'+
field("Quantité","quantity","number","1","min=1 step=1 required")+field("Date","date","date",date(),"required")+field("Motif / justificatif","reason","text","","maxlength=160")+'</div><div class="eq-actions"><button class="btn" type="submit" '+(items.length?"":"disabled")+' >Valider le mouvement</button></div><p class="eq-help">Une sortie supérieure au stock disponible est refusée. Chaque mouvement est historisé.</p></form></section></div>'+
'<section class="eq-panel"><div class="eq-section-head"><div><h2>Inventaire</h2><p class="eq-help">Recherche, modification et suivi de chaque référence.</p></div><input id="eq-search" class="eq-search" type="search" placeholder="Rechercher un article, une famille, un emplacement…"></div>'+
'<div class="eq-table-wrap"><table class="eq-table"><thead><tr><th>Article</th><th>Famille</th><th>Stock</th><th>Seuil</th><th>État</th><th>Emplacement</th><th>Affectation</th><th>Actions</th></tr></thead><tbody id="eq-rows">'+(rows||'<tr><td colspan="8" class="eq-empty">Aucun article enregistré. Ajoute le premier article pour démarrer l’inventaire.</td></tr>')+'</tbody></table></div></section>'+
'<section class="eq-panel"><h2>Derniers mouvements</h2><div class="eq-table-wrap"><table class="eq-table"><thead><tr><th>Date</th><th>Article</th><th>Opération</th><th>Quantité</th><th>Motif</th></tr></thead><tbody>'+(history||'<tr><td colspan="5" class="eq-empty">Aucun mouvement enregistré.</td></tr>')+'</tbody></table></div></section></section>';
bind();
}
function bind(){
var form=main.querySelector("#eq-form");
form.addEventListener("submit",function(e){
e.preventDefault();var d=new FormData(form), itemId=d.get("id"), existing=items.find(function(x){return x.id===itemId;});
var obj={id:itemId||id(),name:String(d.get("name")||"").trim(),reference:String(d.get("reference")||"").trim(),category:String(d.get("category")),quantity:number(d.get("quantity")),minimum:number(d.get("minimum")),condition:String(d.get("condition")),location:String(d.get("location")||"").trim(),assignedTo:String(d.get("assignedTo")||"").trim(),purchaseDate:String(d.get("purchaseDate")||""),notes:String(d.get("notes")||"").trim(),createdAt:existing?existing.createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};
if(!obj.name){alert("Le nom de l’article est obligatoire.");return;}
if(existing)items=items.map(function(x){return x.id===itemId?obj:x;});else items.push(obj);
save();
});
main.querySelector("#eq-reset").addEventListener("click",function(){form.reset();form.elements.id.value="";main.querySelector("#eq-form-title").textContent="Ajouter un article";});
main.querySelectorAll(".eq-edit").forEach(function(btn){btn.addEventListener("click",function(){var x=items.find(function(v){return v.id===btn.dataset.id;});if(!x)return;Object.keys(x).forEach(function(k){if(form.elements[k])form.elements[k].value=x[k]==null?"":x[k];});main.querySelector("#eq-form-title").textContent="Modifier : "+x.name;form.scrollIntoView({behavior:"smooth",block:"start"});});});
main.querySelectorAll(".eq-delete").forEach(function(btn){btn.addEventListener("click",function(){var x=items.find(function(v){return v.id===btn.dataset.id;});if(!x||!confirm("Supprimer « "+x.name+" » de l’inventaire ? L’historique des mouvements est conservé."))return;items=items.filter(function(v){return v.id!==x.id;});save();});});
main.querySelector("#eq-move").addEventListener("submit",function(e){e.preventDefault();var d=new FormData(e.currentTarget),item=items.find(function(x){return x.id===d.get("itemId");}),qty=number(d.get("quantity")),type=String(d.get("type"));if(!item||qty<1)return;
if(type==="Sortie"&&qty>number(item.quantity)){alert("Stock insuffisant : "+item.quantity+" unité(s) disponible(s).");return;}
if(type==="Entrée")item.quantity=number(item.quantity)+qty;else if(type==="Sortie")item.quantity=number(item.quantity)-qty;else item.quantity=qty;
item.updatedAt=new Date().toISOString();movements.unshift({id:id(),itemId:item.id,itemName:item.name,type:type,quantity:qty,date:String(d.get("date")||date()),reason:String(d.get("reason")||"").trim(),createdAt:new Date().toISOString()});
if(write(KEY,items)&&write(MOVES,movements)){notify();render();}
});
main.querySelector("#eq-search").addEventListener("input",function(e){var q=e.target.value.toLocaleLowerCase("fr");main.querySelector("#eq-rows").innerHTML=items.filter(function(x){return [x.name,x.reference,x.category,x.location,x.assignedTo].join(" ").toLocaleLowerCase("fr").includes(q);}).map(function(x){return '<tr><td><strong>'+esc(x.name)+'</strong><small class="eq-muted">'+esc(x.reference||"Sans référence")+'</small></td><td>'+esc(x.category)+'</td><td>'+number(x.quantity)+'</td><td>'+number(x.minimum)+'</td><td>'+esc(x.condition)+'</td><td>'+esc(x.location||"—")+'</td><td>'+esc(x.assignedTo||"—")+'</td><td><button type="button" class="btn alt eq-edit" data-id="'+esc(x.id)+'">Modifier</button> <button type="button" class="btn alt eq-delete" data-id="'+esc(x.id)+'">Supprimer</button></td></tr>';}).join("")||'<tr><td colspan="8" class="eq-empty">Aucun résultat.</td></tr>';bindRowActions();});
main.querySelector("#eq-export").addEventListener("click",function(){var cols=["Nom","Référence","Famille","Quantité","Seuil minimum","État","Emplacement","Affectation","Date achat","Notes"];var lines=[cols].concat(items.map(function(x){return [x.name,x.reference,x.category,x.quantity,x.minimum,x.condition,x.location,x.assignedTo,x.purchaseDate,x.notes];}));var csv=lines.map(function(row){return row.map(function(v){var s=String(v==null?"":v);return /[;"\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(";");}).join("\n");var a=document.createElement("a"),url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));a.href=url;a.download="inventaire-equipements-"+date()+".csv";a.click();URL.revokeObjectURL(url);});
}
function bindRowActions(){
main.querySelectorAll(".eq-edit").forEach(function(btn){btn.addEventListener("click",function(){var x=items.find(function(v){return v.id===btn.dataset.id;});if(!x)return;var f=main.querySelector("#eq-form");Object.keys(x).forEach(function(k){if(f.elements[k])f.elements[k].value=x[k]==null?"":x[k];});main.querySelector("#eq-form-title").textContent="Modifier : "+x.name;f.scrollIntoView({behavior:"smooth",block:"start"});});});
main.querySelectorAll(".eq-delete").forEach(function(btn){btn.addEventListener("click",function(){var x=items.find(function(v){return v.id===btn.dataset.id;});if(!x||!confirm("Supprimer « "+x.name+" » de l’inventaire ?"))return;items=items.filter(function(v){return v.id!==x.id;});save();});});
}
function mount(){
main=root.document.getElementById("main");if(!main)return;
var style=root.document.createElement("style");style.textContent='.eq-wrap{max-width:1200px;margin:0 auto;padding:18px 14px 90px}.eq-head,.eq-section-head{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap}.eq-kicker{font-size:11px;letter-spacing:1.5px;font-weight:800;color:#2389b8;margin:0 0 6px}.eq-head h1{margin:0 0 6px}.eq-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin:18px 0}.eq-kpi,.eq-panel{background:var(--card,#fff);border:1px solid var(--line,#dce6ed);border-radius:14px;padding:14px;box-shadow:0 5px 18px rgba(20,50,70,.04)}.eq-kpi span,.eq-kpi small{display:block;color:var(--muted,#647887);font-size:12px}.eq-kpi strong{display:block;font-size:25px;margin:5px 0;color:var(--ink,#16364d)}.eq-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:12px;margin-bottom:12px}.eq-panel{margin:12px 0}.eq-panel h2{font-size:17px;margin:0 0 12px}.eq-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.eq-field{display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:650;color:var(--ink,#23445a)}.eq-field input,.eq-field select,.eq-search{width:100%;min-width:0;box-sizing:border-box;border:1px solid var(--line,#ccdbe5);border-radius:9px;padding:10px;background:var(--input-bg,#fff);color:inherit;font:inherit}.eq-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.eq-wide{grid-column:1/-1}.eq-help,.eq-muted{display:block;font-size:11px;color:var(--muted,#647887);margin-top:4px}.eq-table-wrap{overflow:auto;max-width:100%}.eq-table{width:100%;border-collapse:collapse;min-width:760px;font-size:12px}.eq-table th,.eq-table td{padding:10px 9px;text-align:left;border-bottom:1px solid var(--line,#e3ebf0);vertical-align:middle}.eq-table th{font-size:11px;color:var(--muted,#647887);background:var(--surface,#f5f8fa)}.eq-empty{text-align:center!important;color:var(--muted,#647887);padding:22px!important}.eq-search{max-width:340px}.eq-panel .btn{font-size:12px;padding:8px 10px}@media(max-width:540px){.eq-wrap{padding:12px 9px 90px}.eq-form-grid{grid-template-columns:1fr}.eq-wide{grid-column:auto}.eq-head>.btn{width:100%}}';
root.document.head.appendChild(style);load();render();
}
if(root.document){if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();}
})(typeof window!=="undefined"?window:globalThis);