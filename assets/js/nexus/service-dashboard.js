(function(root){
  "use strict";
  var SERVICES=[
    {id:"direction",name:"Direction & gestion du club",desc:"Pilotage général, rapports des responsables, objectifs et alertes.",page:"index.html",engine:"nexus"},
    {id:"equipements",name:"Équipements & matériel sportif",desc:"Tenues, ballons, matériel, affectations et renouvellement.",page:null,engine:null},
    {id:"transport",name:"Transport & déplacements",desc:"Véhicules, conducteurs, trajets, réservations et frais.",page:"transport.html",engine:"transport"},
    {id:"terrains",name:"Terrains & installations",desc:"Réservations, disponibilité et entretien des installations.",page:"terrains.html",engine:null},
    {id:"technique",name:"Technique & maintenance",desc:"Entretien préventif, réparations, contrôles et interventions.",page:null,engine:null},
    {id:"sportif",name:"Service sportif · toutes catégories",desc:"Effectifs, entraîneurs, entraînements, matchs et résultats.",page:"categories.html",engine:"sportif"},
    {id:"medical",name:"Service médical & performance",desc:"Suivi des joueurs, évaluations sportives et indicateurs de performance.",page:"progression.html",engine:"performance"},
    {id:"administration",name:"Administration & finances",desc:"Dossiers, documents, comptes, budgets, recettes et dépenses.",page:"documents.html",engine:"admin"},
    {id:"recrutement",name:"Recrutement & détection",desc:"Observations, candidatures, essais et intégration des joueurs.",page:null,engine:null},
    {id:"communication",name:"Communication, boutique & commercial",desc:"Contacts, informations aux familles, boutique et partenariats.",page:"contacts.html",engine:"communication"},
    {id:"stade",name:"Stade, accueil & sécurité",desc:"Accueil du public, sécurité, équipements du stade et événements.",page:"terrains.html",engine:null},
    {id:"informatique",name:"Informatique & systèmes",desc:"Comptes, droits d’accès, fonctionnement local et sauvegardes.",page:"parametres.html",engine:null}
  ];

  function el(tag,cls,text){var n=root.document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
  function reportFor(id){
    if(id==="sportif")return {
      effectif:reportFor("effectif"),
      coachs:reportFor("coachs"),
      entrainement:reportFor("entrainement"),
      matchs:reportFor("match")
    };
    var api={
      nexus:root.FootManagerNexusBridge,
      effectif:root.FootManagerEffectif,
      coachs:root.FootManagerCoachs,
      entrainement:root.FootManagerEntrainement,
      match:root.FootManagerMatch,
      performance:root.FootManagerPerformance,
      transport:root.FootManagerTransport,
      admin:root.FootManagerAdmin,
      communication:root.FootManagerCommunication
    }[id];
    if(!api)return null;
    try{
      if(id==="transport")return {plans:api.listPlans().length};
      if(typeof api.getReport==="function")return api.getReport();
      if(typeof api.getStatus==="function")return api.getStatus();
    }catch(e){return {error:e.message};}
    return null;
  }
  function metrics(service,r){
    if(!r)return service.engine?["Moteur en attente"]:["Module à construire"];
    if(service.engine==="sportif"){
      var e=r.effectif||{},c=r.coachs||{},t=r.entrainement||{},m=r.matchs||{};
      return ["Joueurs : "+(e.playerCount!=null?e.playerCount:(e.players!=null?e.players:"—")),"Entraîneurs : "+(c.coachCount!=null?c.coachCount:"—"),"Séances : "+(t.sessionCount!=null?t.sessionCount:"—"),"Matchs : "+(m.matchCount!=null?m.matchCount:"—")];
    }
    if(r.error)return ["Lecture indisponible"];
    var out=[];
    function add(label,value){if(value!==undefined&&value!==null)out.push(label+" : "+value);}
    switch(service.engine){
      case "nexus": add("Agents déclarés",r.agentsRegistered);add("Moteurs disponibles",r.availableAgents);break;
      case "effectif": add("Joueurs",r.playerCount||r.players);add("Alertes",r.issueCount);break;
      case "coachs": add("Entraîneurs",r.coachCount);add("Actifs",r.activeCount);add("Séances affectées",r.assignedSessions);add("Alertes",Number(r.errors||0)+Number(r.warnings||0));break;
      case "entrainement": add("Séances",r.sessionCount);add("Séances passées",r.completed);add("Appels retrouvés",r.attendanceRecorded);add("Alertes",r.alerts&&r.alerts.length);break;
      case "match": add("Rencontres",r.matchCount);add("Jouées avec score",r.playedCount);add("Feuilles",r.sheetCount);add("Alertes",Number(r.errors||0)+Number(r.warnings||0));break;
      case "performance": add("Joueurs",r.playerCount);add("Matchs terminés",r.completedMatchCount);add("Joueurs évalués",r.playersWithEvaluations);add("Alertes",r.issueCount);break;
      case "transport": add("Plans enregistrés",r.plans);break;
      case "admin": add("Joueurs",r.players);add("Dossiers complets",r.completeDossiers);add("Documents",r.documents);add("Alertes",r.issueCount);break;
      case "communication": add("Brouillons",r.draftCount);break;
    }
    return out.length?out:["Aucune statistique disponible"];
  }
  function mount(){
    var main=root.document.querySelector("main");
    if(!main||root.document.getElementById("fm-service-dashboard"))return;
    var panel=el("section");panel.id="fm-service-dashboard";
    panel.style.cssText="margin:18px 0;padding:18px;border:1px solid #d7e3ed;border-radius:18px;background:var(--card,#fff);color:var(--text,#183247)";
    var h=el("h2",null,"Pilotage du club · rapports des services");h.style.margin="0 0 5px";
    var intro=el("p","note","Chaque tuile présente les chiffres réellement disponibles. Ouvre un service pour consulter son espace détaillé. Les modules non développés sont signalés sans inventer de résultats.");intro.style.margin="0 0 14px";
    var grid=el("div");grid.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px";
    var detail=el("section");detail.id="fm-service-detail";detail.setAttribute("aria-live","polite");detail.style.cssText="display:none;margin-top:14px;padding:14px;border:1px solid #d7e3ed;border-radius:12px";
    SERVICES.forEach(function(service){
      var r=reportFor(service.engine),card=el("article");card.style.cssText="border:1px solid #dce6ee;border-radius:13px;padding:13px;min-width:0";
      var title=el("h3",null,service.name);title.style.cssText="font-size:15px;margin:0 0 5px";
      var desc=el("p","note",service.desc);desc.style.cssText="font-size:12px;min-height:32px;margin:0 0 8px";
      var values=el("div");values.style.cssText="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px";
      metrics(service,r).slice(0,4).forEach(function(value){var tag=el("span",null,value);tag.style.cssText="font-size:11px;padding:5px 7px;border-radius:8px;background:rgba(90,140,180,.12)";values.appendChild(tag);});
      var button=el("button","btn alt",service.page?"Ouvrir le service":"Voir le périmètre");
      button.type="button";button.style.width="100%";
      button.addEventListener("click",function(){
        if(service.page){root.location.href=service.page;return;}
        detail.style.display="block";detail.replaceChildren();
        var dh=el("h3",null,service.name);dh.style.margin="0 0 6px";
        var p=el("p",null,"Ce service fait partie de l’organisation cible, mais son module de gestion n’est pas encore développé. Aucun chiffre n’est affiché tant que les données et formulaires correspondants ne sont pas en place.");
        var scope=el("p","note","Périmètre prévu : "+service.desc+" Le futur rapport présentera les indicateurs, les écarts, les actions à mener et l’historique, avec une date de mise à jour.");
        var close=el("button","btn alt","Fermer");close.type="button";close.addEventListener("click",function(){detail.style.display="none";});
        detail.append(dh,p,scope,close);detail.scrollIntoView({behavior:"smooth",block:"nearest"});
      });
      card.append(title,desc,values,button);grid.appendChild(card);
    });
    var note=el("p","note","Rapports locaux en lecture seule · chiffres issus des modules existants · les rapports automatiques périodiques et l’envoi par employé restent à construire.");note.style.cssText="font-size:11px;margin:12px 0 0";
    panel.append(h,intro,grid,detail,note);
    main.insertBefore(panel,main.firstChild);
  }
  if(root.document){if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();}
})(typeof window!=="undefined"?window:globalThis);
