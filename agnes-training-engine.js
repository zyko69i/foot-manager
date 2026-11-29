(function(){
"use strict";
var KEY="agnesTrainingProposalHistory";
var CATALOG=[
{id:"duel-portes",theme:"technique",title:"Duel et conduite vers deux portes",ages:[6,18],min:4,players:"Paires",space:"20 × 15 m",objective:"Lever la tête, protéger le ballon et choisir une porte libre.",main:"Installer deux portes de 2 m face à face. Par deux, un joueur conduit le ballon et tente de franchir une porte ; l'autre défend sans contact dangereux. Inverser les rôles après chaque passage. Faire évoluer la largeur des portes et le pied imposé.",game:"Matchs 2 contre 2 : un point supplémentaire si le porteur change de direction avant de marquer.",equipment:"Ballons, plots, chasubles, mini-buts.",safety:"Espacer les terrains, interdire les charges et adapter la vitesse à l'âge.",intensity:"Modérée"},
{id:"passe-tiers",theme:"technique",title:"Trouver le troisième joueur",ages:[9,18],min:6,players:"Groupes de 4 à 6",space:"18 × 18 m",objective:"Améliorer l'orientation du corps, la passe et le jeu à trois.",main:"Créer un carré avec un joueur à chaque angle et un soutien mobile. Le ballon doit passer par un troisième joueur avant de changer de côté. Contrôle orienté, prise d'information avant réception et alternance des côtés.",game:"4 contre 2 dans un carré : 5 passes consécutives valent un point ; le point compte double si un troisième joueur est trouvé.",equipment:"Ballons, plots, chasubles.",safety:"Adapter la taille du carré et le nombre de défenseurs au niveau.",intensity:"Modérée"},
{id:"conservation-couloirs",theme:"collectif",title:"Conserver puis renverser",ages:[11,18],min:8,players:"6 à 12 joueurs",space:"30 × 22 m",objective:"Conserver sous pression et identifier le moment du renversement.",main:"Délimiter trois couloirs. Une équipe conserve dans deux couloirs ; elle marque un point si elle trouve un partenaire dans le couloir opposé après au moins trois passes. Les défenseurs cherchent l'interception puis changent de rôle.",game:"Jeu 5 contre 5 avec deux couloirs extérieurs neutres. Bonus si l'action passe d'un côté à l'autre.",equipment:"Ballons, coupelles, chasubles.",safety:"Prévoir des zones de repos et des rotations régulières.",intensity:"Élevée"},
{id:"finition-rebond",theme:"finition",title:"Finition après remise et deuxième ballon",ages:[9,18],min:5,players:"Groupes de 5 à 8",space:"Demi-terrain",objective:"Enchaîner contrôle, remise, appel et frappe.",main:"Un passeur sert un appui qui remet en une touche dans la course d'un troisième joueur. Celui-ci frappe. Un défenseur passif devient progressivement actif ; alterner les postes et les deux côtés.",game:"3 contre 3 avec gardien : le but vaut double après une remise en une touche.",equipment:"Ballons, chasubles, buts, plots.",safety:"Organiser les files sur les côtés et récupérer les ballons sans traverser la zone de frappe.",intensity:"Modérée"},
{id:"pressing-declencheur",theme:"tactique",title:"Déclencheur de pressing",ages:[12,18],min:8,players:"8 à 14 joueurs",space:"35 × 25 m",objective:"Reconnaître un mauvais contrôle ou une passe vers la ligne comme signal collectif.",main:"Jeu de conservation avec deux équipes. Les défenseurs déclenchent ensemble le pressing sur un contrôle orienté vers l'extérieur ou une passe lente. À la récupération, chercher une cible en moins de six secondes.",game:"5 contre 5 : un point pour une récupération haute suivie d'une frappe ou d'une passe dans la zone cible.",equipment:"Ballons, chasubles, plots, mini-buts.",safety:"Augmenter progressivement l'intensité et limiter les contacts.",intensity:"Élevée"},
{id:"coordination-ballons",theme:"physique",title:"Coordination avec ballon et changements de rythme",ages:[6,11],min:4,players:"Ateliers de 3 à 5",space:"12 × 12 m par atelier",objective:"Développer coordination, équilibre et maîtrise du ballon sans surcharge.",main:"Parcours court : conduite entre plots, arrêt sur signal, changement de pied puis accélération contrôlée vers une porte. Alterner les consignes visuelles et sonores. Séries brèves avec récupération.",game:"Relais par équipes : chaque joueur réalise le parcours en gardant la maîtrise du ballon ; valoriser la qualité plutôt que la vitesse.",equipment:"Ballons adaptés, plots, coupelles, cerceaux.",safety:"Sol dégagé, distances adaptées, pas de compétition de vitesse maximale.",intensity:"Modérée"},
{id:"transition-rapide",theme:"collectif",title:"Transition après récupération",ages:[10,18],min:8,players:"8 à 14 joueurs",space:"30 × 25 m",objective:"Passer rapidement de la récupération à une attaque organisée.",main:"Jeu 4 contre 4 avec deux jokers. À la récupération, l'équipe dispose de huit secondes pour progresser vers une cible. Si elle ne peut pas avancer, elle sécurise la possession.",game:"5 contre 5 : point si l'équipe trouve une cible dans les huit secondes après récupération ; point aussi pour une contre-pression immédiate réussie.",equipment:"Ballons, chasubles de trois couleurs, mini-buts.",safety:"Temps de jeu courts, récupération entre les séries et espace adapté.",intensity:"Élevée"},
{id:"appuis-gardiens",theme:"gardien",title:"Déplacements et relance du gardien",ages:[8,18],min:2,players:"Gardien et 2 à 4 partenaires",space:"Zone de surface",objective:"Travailler les appuis, le replacement et la première relance.",main:"Le gardien se replace entre deux repères, reçoit un tir adapté puis enchaîne avec une relance au sol vers une cible latérale. Alterner côté droit et gauche, puis ajouter un partenaire en opposition légère.",game:"Après chaque arrêt ou prise de balle, le gardien doit trouver une cible en moins de cinq secondes.",equipment:"Ballons, plots, buts, cibles.",safety:"Tirs progressifs, échauffement spécifique et volumes adaptés au gardien.",intensity:"Modérée"},
{id:"jeu-appuis-soutiens",theme:"tactique",title:"Appui, soutien et profondeur",ages:[10,18],min:6,players:"6 à 10 joueurs",space:"25 × 20 m",objective:"Créer des solutions autour du porteur et utiliser la profondeur.",main:"Dans une zone avec deux cibles, l'équipe en possession doit proposer un appui proche et un joueur en profondeur. Les défenseurs ferment une ligne de passe ; les attaquants changent de rôle après chaque séquence.",game:"4 contre 4 : un but est validé après une passe vers un appui puis une course en profondeur.",equipment:"Ballons, chasubles, plots, mini-buts.",safety:"Éviter les courses croisées dans un espace trop réduit.",intensity:"Modérée"},
{id:"mobilite-reaction",theme:"physique",title:"Réaction, mobilité et orientation",ages:[6,14],min:4,players:"Groupes de 4 à 6",space:"15 × 15 m",objective:"Associer mobilité dynamique, réaction et orientation.",main:"Les joueurs se déplacent librement dans une zone. Au signal couleur, ils orientent leur conduite vers la porte correspondante ; au signal sonore, ils réalisent un changement de direction puis repartent. Séquences courtes et variées.",game:"Petits défis en 1 contre 1 pour atteindre une porte annoncée au dernier moment.",equipment:"Plots de couleurs, ballons, coupelles.",safety:"Mobilité dynamique sans étirement forcé ; intensité progressive.",intensity:"Faible"},
{id:"jeu-5v2",theme:"technique",title:"Conservation 5 contre 2 avec sorties",ages:[10,18],min:7,players:"7 joueurs ou plus",space:"18 × 18 m",objective:"Améliorer disponibilité, angles de passe et prise d'information.",main:"Cinq joueurs conservent contre deux défenseurs. Après récupération, les défenseurs échangent avec les deux joueurs responsables de la perte. Ajouter deux portes de sortie pour obliger à lever la tête.",game:"5 contre 2 : un point après six passes ou une sortie contrôlée par une porte ; réduire ou agrandir l'espace selon la réussite.",equipment:"Ballons, plots, chasubles.",safety:"Rotation fréquente des défenseurs et espace adapté à la densité.",intensity:"Élevée"},
{id:"duels-protection",theme:"technique",title:"Protéger et ressortir du duel",ages:[8,18],min:4,players:"Paires",space:"12 × 10 m",objective:"Protéger le ballon, utiliser son corps et ressortir en conduite.",main:"Par deux, un attaquant protège le ballon dans une zone pendant cinq secondes puis ressort par une porte. Le défenseur cherche à intercepter sans pousser ni accrocher. Inverser les rôles.",game:"1 contre 1 vers deux mini-portes ; varier l'orientation de départ.",equipment:"Ballons, plots, chasubles.",safety:"Interdire les contacts dangereux et réduire la durée des duels chez les plus jeunes.",intensity:"Modérée"}
];
function read(k,d){try{var x=localStorage.getItem(k);return x===null?d:JSON.parse(x);}catch(e){return d;}}
function proposalHistory(){var h=read(KEY,[]);return Array.isArray(h)?h:[];}
function recordProposal(entry){var h=proposalHistory();h.push(entry);if(h.length>500)h=h.slice(-500);try{localStorage.setItem(KEY,JSON.stringify(h));return true;}catch(e){return false;}}
function markProposalSelected(proposalId,exerciseId){var h=proposalHistory(),p=h.find(function(x){return x.id===proposalId;});if(!p)return;p.status="selected";p.selectedExerciseId=exerciseId;p.selectedAt=new Date().toISOString();try{localStorage.setItem(KEY,JSON.stringify(h));}catch(e){}}

function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
function age(cat){var n=Number(String(cat||"").replace("U",""));return Number.isFinite(n)?n:0;}
function initDialog(d){
if(d.dataset.agnesReady==="1")return;
var id=d.dataset.trainingId,trainings=read("trainings",[]),t=trainings.find(function(x){return String(x.id)===String(id);});
if(!t)return;
d.dataset.agnesReady="1";
var anchor=d.querySelector('[name="objective"]');
var holder=document.createElement("section");
holder.style.cssText="margin:12px 0;padding:14px;border:1px solid #b8d9ec;border-radius:12px;background:#f1f8fc";
holder.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><div><strong>⚽ Agnès · propositions adaptées</strong><p style="margin:4px 0 0;font-size:12px;color:#52697a">Analyse la catégorie, le groupe et les séances déjà enregistrées. Rien n’est enregistré avant ta validation.</p></div><button type="button" class="btn" data-agnes-generate>Proposer 3 exercices</button></div><div data-agnes-results style="display:grid;gap:10px;margin-top:12px"></div><p data-agnes-note style="font-size:12px;color:#52697a;margin:8px 0 0"></p>';
if(anchor&&anchor.closest(".tp-field"))anchor.closest(".tp-field").parentNode.insertBefore(holder,anchor.closest(".tp-field").nextSibling);
else d.querySelector(".tp-wrap").appendChild(holder);
holder.querySelector("[data-agnes-generate]").addEventListener("click",function(){render(d,t,holder);});
}
function historyFor(t,id){
var plans=read("trainingPlans",{}),all=read("trainings",[]),used=[];
Object.keys(plans).forEach(function(k){
var other=all.find(function(x){return String(x.id)===String(k);}),p=plans[k];
if(!other||!p||other.cat!==t.cat)return;
if(t.team!=="Toutes les équipes"&&other.team!==t.team)return;
if(String(k)===String(id))return;
var when=p.date||"";
used.push({key:k,date:when,main:String(p.main||""),game:String(p.game||""),objective:String(p.objective||"")});
});
used.sort(function(a,b){return String(b.date).localeCompare(String(a.date));});
return used.slice(0,12);
}
function render(d,t,holder){
var id=d.dataset.trainingId,players=Array.prototype.slice.call(d.querySelectorAll("[data-player]:checked"));
var roster=read("players",[]).filter(function(p){return p.cat===t.cat&&(t.team==="Toutes les équipes"||p.team===t.team);});
var count=players.length||roster.length,selectionMode=players.length?"selection":"full-team";

var n=age(t.cat),recent=historyFor(t,id),hay=recent.map(function(x){return (x.main+" "+x.game+" "+x.objective).toLowerCase();}).join(" ");
var eligible=CATALOG.filter(function(x){return n>=x.ages[0]&&n<=x.ages[1]&&count>=x.min;}).map(function(x){
var penalty=hay.indexOf(x.title.toLowerCase())>=0?100:0;
var themeCount=recent.filter(function(r){return (r.main+" "+r.game).toLowerCase().indexOf(x.theme)>=0;}).length;
return {item:x,score:penalty+themeCount*4};
}).sort(function(a,b){return a.score-b.score;});
var shown=proposalHistory().filter(function(p){return p.category===t.cat&&p.team===t.team;}).slice(-12);
var selected=[],themes={};
eligible.forEach(function(x){if(selected.length<3&&!themes[x.item.theme]){selected.push(x.item);themes[x.item.theme]=true;}});
eligible.forEach(function(x){if(selected.length<3&&selected.indexOf(x.item)<0)selected.push(x.item);});
selected.sort(function(a,b){
var aRecent=shown.filter(function(p){return (p.exerciseIds||[]).indexOf(a.id)>=0;}).length;
var bRecent=shown.filter(function(p){return (p.exerciseIds||[]).indexOf(b.id)>=0;}).length;
return aRecent-bRecent;
});
var proposalId="agnes-"+Date.now()+"-"+Math.random().toString(36).slice(2,8);
recordProposal({id:proposalId,trainingId:String(id),createdAt:new Date().toISOString(),category:t.cat,team:t.team,effectivePlayerCount:count,selectionMode:selectionMode,exerciseIds:selected.map(function(x){return x.id;}),status:"proposed",selectedExerciseId:null});
var results=holder.querySelector("[data-agnes-results]"),note=holder.querySelector("[data-agnes-note]");
if(!selected.length){results.innerHTML='<p style="font-size:13px">Aucune proposition ne correspond aux critères actuels. Vérifie le nombre de joueurs sélectionnés ou la catégorie de la séance.</p>';note.textContent="Aucune donnée n'a été modifiée.";return;}
results.innerHTML=selected.map(function(x,i){return '<article style="background:#fff;border:1px solid #dbe7ef;border-radius:10px;padding:12px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><strong>'+ (i+1)+'. '+esc(x.title)+'</strong><span style="font-size:11px;color:#176b9b">'+esc(x.theme)+'</span></div><p style="font-size:12px;color:#52697a;margin:5px 0">'+esc(x.objective)+'</p><p style="font-size:12px;margin:5px 0"><b>Organisation :</b> '+esc(x.players)+' · '+esc(x.space)+' · Intensité '+esc(x.intensity)+'</p><button type="button" class="btn" data-agnes-use="'+esc(x.id)+'">Choisir cet exercice</button></article>';}).join("");
note.textContent="Contexte : "+t.cat+" · "+t.team+" · "+count+" joueur(s) pris en compte ("+(selectionMode==="selection"?"sélection cochée":"effectif complet, sélection facultative")+") · "+recent.length+" préparation(s) enregistrée(s) consultée(s). Les propositions sont mémorisées séparément des séances réalisées ; moteur pédagogique local, sans IA générative pour le moment.";
results.querySelectorAll("[data-agnes-use]").forEach(function(b){b.addEventListener("click",function(){
var x=CATALOG.find(function(v){return v.id===b.dataset.agnesUse;});if(!x)return;
markProposalSelected(proposalId,x.id);
function set(name,value){var el=d.querySelector('[name="'+name+'"]');if(el)el.value=value;}
var duration=Number(t.dur)||90,warm=Math.round(duration*.15),main=Math.round(duration*.55),game=Math.round(duration*.2),cool=duration-warm-main-game;
set("warmMin",String(warm));set("mainMin",String(main));set("gameMin",String(game));set("coolMin",String(cool));
set("objective",x.objective);set("intensity",x.intensity);
set("warm","Mise en route progressive avec ballon : conduite libre, mobilité dynamique et changements de direction. Durée indicative : "+warm+" min.");
set("main","["+x.title+"]\n"+x.main+"\n\nDurée indicative : "+main+" min. Adapter les dimensions, les rotations et les consignes à la réussite du groupe.");
set("game",x.game+"\n\nDurée indicative : "+game+" min.");
set("cool","Retour au calme, hydratation et verbalisation : chaque joueur cite une réussite et un point à améliorer. Durée indicative : "+cool+" min.");
set("equipment",x.equipment);set("safety",x.safety);
var note=holder.querySelector("[data-agnes-note]");note.textContent="Exercice choisi et placé dans la préparation. Relis et ajuste les contenus, les durées et la sécurité, puis utilise « Enregistrer la préparation » pour le conserver.";
b.textContent="Exercice sélectionné";b.disabled=true;
});});
}
function observe(){
var scan=function(){document.querySelectorAll("dialog.tp-dialog[open]").forEach(initDialog);};
new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});
scan();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",observe,{once:true});else observe();
window.AgnesTrainingEngine={version:"0.1.0",catalogue:CATALOG.length};
})();