(function(root){
  "use strict";
  var VERSION="1.0.0";
  function read(key,fallback){try{var raw=root.localStorage.getItem(key);return raw==null?fallback:JSON.parse(raw);}catch(_){return fallback;}}
  function arr(v){return Array.isArray(v)?v:[];}
  function obj(v){return v&&typeof v==="object"&&!Array.isArray(v)?v:{};}
  function esc(v){return String(v==null?"":v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c];});}
  function dateLabel(value){if(!value)return "Date à confirmer";var p=String(value).split("-");return p.length===3?new Date(Number(p[0]),Number(p[1])-1,Number(p[2])).toLocaleDateString("fr-FR",{weekday:"long",day:"2-digit",month:"long",year:"numeric"}):"Date à confirmer";}
  function scopedData(){
    var players=arr(read("players",[])),matches=arr(read("matches",[])),campaigns=obj(read("convocaCampaigns",{}));
    var auth=root.FootManagerAuth,user=auth&&auth.getCurrentUser();
    if(!user||(user.role!=="admin"&&user.role!=="entraineur"))return {players:[],matches:[],campaigns:{}};
    if(user.role==="entraineur"&&auth){
      players=auth.filterPlayers(players);matches=auth.filterMatches(matches);
      var visible=Object.create(null),playerIds=Object.create(null),filtered={};
      matches.forEach(function(match){visible[String(match.id)]=true;});
      players.forEach(function(player){playerIds[String(player.id)]=true;});
      Object.keys(campaigns).forEach(function(key){
        var campaign=obj(campaigns[key]),id=String(campaign.matchId||key);
        if(!visible[id])return;
        var copy=Object.assign({},campaign);
        copy.playerIds=arr(campaign.playerIds).filter(function(playerId){return !!playerIds[String(playerId)];});
        var responses=obj(campaign.responses);
        copy.responses=Object.keys(responses).reduce(function(out,playerId){if(playerIds[playerId])out[playerId]=responses[playerId];return out;},{});
        filtered[key]=copy;
      });
      campaigns=filtered;
    }
    return {players:players,matches:matches,campaigns:campaigns};
  }
  function getDrafts(matchId){
    var data=scopedData(),players=data.players,matches=data.matches,campaigns=data.campaigns,club=String(read("club","MIMOUNI Soccer Stats"));
    var drafts=[];
    Object.keys(campaigns).forEach(function(key){
      var campaign=obj(campaigns[key]), id=String(campaign.matchId||key);
      if(matchId!=null&&String(matchId)!==id)return;
      var match=matches.find(function(m){return String(m.id)===id;});
      var ids=arr(campaign.playerIds);
      ids.forEach(function(playerId){
        var player=players.find(function(p){return String(p.id)===String(playerId);});
        if(!player)return;
        var response=obj(obj(campaign.responses)[String(playerId)]);
        var status=["En attente","Présent","Absent","À confirmer"].indexOf(response.status)>=0?response.status:"En attente";
        if(status==="Présent")return;
        var recipients=[];
        [1,2].forEach(function(n){
          var name=String(player["parent"+n+"Name"]||"").trim();
          var phone=String(player["parent"+n+"Phone"]||"").trim();
          var email=String(player["parent"+n+"Email"]||"").trim();
          if(name||phone||email)recipients.push({name:name||"Responsable légal "+n,phone:phone,email:email});
        });
        var recipientNames=recipients.map(function(r){return r.name;}).join(" et ")||"Madame, Monsieur";
        var matchLine=match?(dateLabel(match.date)+" · "+(match.time||"horaire à confirmer")+" · "+(match.home?"Domicile":"Extérieur")+" · "+(match.opp||"adversaire à confirmer")):"informations du match à confirmer";
        var body;
        if(status==="Absent"){
          body="Bonjour "+recipientNames+",\n\nNous avons bien noté l’indisponibilité de "+player.name+" pour le match "+matchLine+". Merci de nous avoir informés.\n\nBonne journée,\n"+club;
        }else{
          body="Bonjour "+recipientNames+",\n\nPetit rappel concernant la convocation de "+player.name+" pour le match "+matchLine+".\n\nPouvez-vous nous confirmer sa présence dès que possible ? Merci d’avance.\n\nL’équipe encadrante · "+club;
        }
        drafts.push({matchId:id,matchDate:match?match.date:"",matchLabel:matchLine,playerId:player.id,playerName:player.name||"Joueur",category:player.cat||campaign.category||"",team:player.team||campaign.team||"",status:status,recipients:recipients,recipientLabel:recipients.length?recipients.map(function(r){return r.name;}).join(", "):"Coordonnées parent manquantes",hasContact:recipients.some(function(r){return !!(r.phone||r.email);}),message:body,responseUpdatedAt:response.updatedAt||null});
      });
    });
    return drafts.sort(function(a,b){return String(a.matchDate).localeCompare(String(b.matchDate))||a.category.localeCompare(b.category)||a.playerName.localeCompare(b.playerName);});
  }
  function getReport(){
    var data=scopedData(),drafts=getDrafts(),all=data.players,campaigns=data.campaigns,pending=0,absent=0,unconfirmed=0,totalSelected=0;
    Object.keys(campaigns).forEach(function(k){var c=obj(campaigns[k]);arr(c.playerIds).forEach(function(id){totalSelected++;var s=obj(obj(c.responses)[String(id)]).status;if(s==="Absent")absent++;else if(s==="À confirmer")unconfirmed++;else if(s!=="Présent")pending++;});});
    return {version:VERSION,readOnly:true,players:all.length,campaigns:Object.keys(campaigns).length,totalSelected:totalSelected,pending:pending,absent:absent,unconfirmed:unconfirmed,draftCount:drafts.length,missingContact:drafts.filter(function(d){return !d.hasContact;}).length,drafts:drafts,limitations:["Les messages sont uniquement préparés à l’écran ou copiés à la demande : aucun SMS, e-mail ou message WhatsApp n’est envoyé.","Les coordonnées proviennent des fiches joueurs ; les contacts du club sont distincts et ne sont pas supposés être les responsables légaux.","Les réponses parents sont celles saisies manuellement dans CONVOCA."]};
  }
  function getStatus(){var r=getReport();return {available:true,version:VERSION,readOnly:true,campaigns:r.campaigns,drafts:r.draftCount,pending:r.pending,absent:r.absent,missingContact:r.missingContact};}
  function copy(text){
    if(root.navigator&&root.navigator.clipboard&&root.navigator.clipboard.writeText)return root.navigator.clipboard.writeText(text);
    return Promise.reject(new Error("Presse-papiers indisponible"));
  }
  function mount(){
    if(!root.document||root.document.body.dataset.page!=="convocations")return;
    var main=root.document.querySelector("main");if(!main||root.document.getElementById("fm-communication"))return;
    var section=root.document.createElement("section");section.id="fm-communication";section.className="cv-panel";
    section.innerHTML='<h2>COMMUNICATION · relances à préparer</h2><p class="cv-note">Brouillons générés depuis les réponses CONVOCA et les coordonnées des responsables légaux. Rien n’est envoyé automatiquement.</p><div class="cv-kpis" id="fm-com-kpis"></div><div id="fm-com-drafts"></div><p class="cv-note" id="fm-com-note"></p>';
    main.appendChild(section);
    function draw(){
      var report=getReport();
      root.document.getElementById("fm-com-kpis").innerHTML=[["Campagnes",report.campaigns],["En attente",report.pending],["À confirmer",report.unconfirmed],["Absences",report.absent],["Brouillons",report.draftCount],["Sans contact",report.missingContact]].map(function(x){return '<div class="cv-kpi"><strong>'+x[1]+'</strong><span>'+x[0]+'</span></div>';}).join("");
      root.document.getElementById("fm-com-drafts").innerHTML=report.drafts.length?report.drafts.map(function(d,i){return '<article class="cv-player" style="display:block"><div class="cv-player-main"><div><strong>'+esc(d.playerName)+' · '+esc(d.category)+' · '+esc(d.status)+'</strong><small>'+esc(d.matchLabel)+'</small><small>Destinataire : '+esc(d.recipientLabel)+'</small></div></div><details style="margin-top:8px"><summary>Voir le brouillon</summary><pre style="white-space:pre-wrap;font:inherit;background:#f7fafc;padding:10px;border-radius:8px">'+esc(d.message)+'</pre></details><div class="cv-actions"><button type="button" data-copy-draft="'+i+'">Copier le brouillon</button></div></article>';}).join(""):'<div class="cv-empty">Aucune relance à préparer : pas de campagne enregistrée ou toutes les réponses sont confirmées.</div>';
      root.document.getElementById("fm-com-note").textContent=report.limitations.join(" ");
    }
    section.addEventListener("click",function(event){var button=event.target.closest("[data-copy-draft]");if(!button)return;var draft=getReport().drafts[Number(button.dataset.copyDraft)];if(!draft)return;copy(draft.message).then(function(){button.textContent="Copié · envoi manuel";}).catch(function(){button.textContent="Copie indisponible";});});
    draw();
  }
  root.FootManagerCommunication=Object.freeze({version:VERSION,getDrafts:getDrafts,getReport:getReport,getStatus:getStatus,refresh:getReport,readOnly:true});
  if(root.document){if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();}
})(typeof window!=="undefined"?window:globalThis);
