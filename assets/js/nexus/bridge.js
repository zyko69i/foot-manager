(function (root) {
  "use strict";
  var SPECIALISTS = ["convoca","transport","equipements","effectif","entrainement","coachs","match","performance","admin","communication"];
  var ENGINE_KEYS = {
    convoca:"FootManagerConvoca",transport:"FootManagerTransport",equipements:"FootManagerEquipment",effectif:"FootManagerEffectif",
    entrainement:"FootManagerEntrainement",coachs:"FootManagerCoachs",match:"FootManagerMatch",
    performance:"FootManagerPerformance",admin:"FootManagerAdmin",communication:"FootManagerCommunication"
  };
  function engineFor(id) { return root[ENGINE_KEYS[id]] || null; }
  var REQUIRED_PAGES = {convoca:"convocations",transport:"transport",equipements:"equipements",effectif:"categories",entrainement:"terrains",coachs:"entraineurs",match:"matchs",performance:"progression",admin:"documents",communication:"convocations"};
  function safeCall(fn) { try { return {ok:true,value:fn()}; } catch (error) { return {ok:false,error:error&&error.message?error.message:String(error)}; } }
  function callEngine(engine, method, args, workflowContext) {
    return safeCall(function () {
      var callArgs = (args || []).slice();
      if (workflowContext) callArgs.push(workflowContext);
      return engine[method].apply(engine, callArgs);
    });
  }
  function agentWorkflowContext(context, agentId) {
    if (!context) return null;
    return {
      workflowId: context.workflowId,
      requestedBy: context.requestedBy,
      trigger: context.trigger,
      currentAgent: agentId,
      previousResults: Object.assign({}, context.previousResults || {}),
      previousSuccessfulAgents: (context.previousSuccessfulAgents || []).slice(),
      previousFailures: (context.previousFailures || []).slice()
    };
  }
  function getStatus() {
    var nexus=root.FootManagerNexus, agents=nexus?nexus.listAgents():[];
    var runtime=agents.map(function(agent){
      if(agent.id==="nexus")return {id:agent.id,name:agent.name,available:true,mode:"local-coordinator",status:{available:true,orchestration:"local-synchronous"}};
      var engine=engineFor(agent.id);
      if(!engine)return {id:agent.id,name:agent.name,available:false,mode:"declared-only",status:null};
      var result=typeof engine.getStatus==="function"?safeCall(function(){return engine.getStatus();}):{ok:true,value:{available:true}};
      return {id:agent.id,name:agent.name,available:result.ok,mode:"independent-local-specialist",status:result.ok?result.value:{error:result.error}};
    });
    return {
      available:!!nexus,version:nexus?nexus.version:null,agentsRegistered:agents.length,
      mode:"independent-specialists-with-nexus-coordination",
      orchestration:"local-synchronous",
      backgroundAutonomy:false,
      agents:runtime,
      agnes:{remainsPrimaryIntelligence:true,trainingEngineDetected:!!root.AgnesTrainingEngine,remoteApiConnected:false,note:"L’API distante Agnès n’est pas encore branchée. Une demande explicite Agnès est refusée plutôt que simulée."},
      execution:runtime.some(function(a){return a.id!=="nexus"&&a.available;})?"local-specialist-engines":"registry-only"
    };
  }
  function prepareAgentRequest(agentId,payload,options){
    var nexus=root.FootManagerNexus;
    if(!nexus)return {ok:false,error:"NEXUS non chargé."};
    var agent=nexus.getAgent(agentId);
    if(!agent)return {ok:false,error:"Agent inconnu."};
    var context=nexus.createContext(options||{});
    return {ok:true,agent:agent,context:context,payload:payload==null?null:payload,status:"prepared",note:"Contexte préparé. Utilise executeAgentRequest pour lancer une fonction locale prise en charge."};
  }
  function executeAgentRequest(agentId,payload,options){
    payload=payload||{};options=options||{};
    var nexus=root.FootManagerNexus;
    if(!nexus)return {ok:false,error:"NEXUS non chargé."};
    var agent=nexus.getAgent(agentId);
    if(!agent)return {ok:false,error:"Agent inconnu."};
    if(options.explicitAgnesRequest===true)return {ok:false,agent:agent,status:"blocked",error:"Agnès a été explicitement demandée, mais son API distante n’est pas connectée. Aucun basculement silencieux n’est effectué."};
    if(agentId==="nexus")return payload.action==="workflow"?runWorkflow(payload,options):{ok:true,agent:agent,status:"executed",result:getStatus()};
    var auth=root.FootManagerAuth, requiredPage=REQUIRED_PAGES[agentId];
    if(auth&&typeof auth.canAccess==="function"&&requiredPage&&!auth.canAccess(requiredPage))return {ok:false,agent:agent,status:"access-denied",error:"Accès refusé par les droits du compte pour le module "+requiredPage+"."};
    var engine=engineFor(agentId);
    if(!engine)return {ok:false,agent:agent,status:"engine-not-loaded",error:"Le moteur spécialisé n’est pas chargé sur cette page."};
    var action=payload.action||"audit", result;
    var workflowContext=agentWorkflowContext(options.workflowContext||payload.workflowContext,agentId);
    if(workflowContext&&typeof engine.runWithContext==="function"){
      result=safeCall(function(){return engine.runWithContext({agentId:agentId,action:action,payload:payload,context:workflowContext});});
      return result.ok?{ok:true,agent:agent,status:"executed",action:action,result:result.value,readOnly:engine.readOnly!==false,contextAware:true}:{ok:false,agent:agent,status:"error",error:result.error};
    }
    if(action==="status"){
      if(typeof engine.getStatus!=="function")return {ok:false,agent:agent,status:"unsupported",error:"Ce moteur n’expose pas de statut."};
      result=callEngine(engine,"getStatus",[],workflowContext);
    }else if(agentId==="convoca"&&(action==="campaigns"||action==="audit")&&typeof engine.getCampaigns==="function"){
      result=callEngine(engine,"getCampaigns",[],workflowContext);
    }else if(agentId==="transport"&&action==="fleet"&&root.FootManagerTransportFleet){
      result=safeCall(function(){var report=root.FootManagerTransportFleet.getReport(workflowContext);var extras=root.FootManagerTransportExtras;if(extras){report.reservations=extras.getBookings(workflowContext);report.lodging=extras.getLodging(workflowContext);report.transportExtras=typeof extras.getReport==="function"?extras.getReport(workflowContext):null;}return report;});
    }else if(agentId==="transport"&&action==="plans"&&typeof engine.listPlans==="function"){
      result=callEngine(engine,"listPlans",[],workflowContext);
    }else if(agentId==="transport"&&action==="plan"&&typeof engine.getPlan==="function"){
      result=callEngine(engine,"getPlan",[payload.matchId],workflowContext);
    }else if(agentId==="communication"&&action==="drafts"&&typeof engine.getDrafts==="function"){
      result=callEngine(engine,"getDrafts",[payload.matchId],workflowContext);
    }else if(typeof engine.getReport==="function"){
      result=callEngine(engine,"getReport",[],workflowContext);
    }else if(typeof engine.refresh==="function"){
      result=callEngine(engine,"refresh",[],workflowContext);
    }else{
      return {ok:false,agent:agent,status:"unsupported",error:"Aucune fonction locale compatible avec cette demande."};
    }
    return result.ok?{ok:true,agent:agent,status:"executed",action:action,result:result.value,readOnly:engine.readOnly!==false}:{ok:false,agent:agent,status:"error",error:result.error};
  }
  function runWorkflow(payload,options){
    payload=payload||{};options=options||{};
    if(options.explicitAgnesRequest===true)return {ok:false,status:"blocked",error:"L’API Agnès n’est pas connectée."};
    var requestedBy=payload.requestedBy||"nexus";
    var workflowContext={workflowId:"nexus-"+new Date().toISOString(),requestedBy:requestedBy,trigger:payload.trigger||"manual",previousResults:{},previousSuccessfulAgents:[],previousFailures:[]};
    var results=[];
    SPECIALISTS.forEach(function(id){
      var action=id==="convoca"?"campaigns":id==="transport"?"fleet":"audit";
      var contextForAgent=agentWorkflowContext(workflowContext,id);
      var item=executeAgentRequest(id,{action:action,matchId:payload.matchId||null,workflowContext:contextForAgent},{workflowContext:contextForAgent});
      results.push(item);
      if(item.ok){
        workflowContext.previousResults[id]={agentId:id,action:item.action||action,result:item.result};
        workflowContext.previousSuccessfulAgents.push(id);
      }else{
        workflowContext.previousFailures.push({agentId:id,status:item.status||"error",error:item.error||"Échec sans détail"});
      }
    });
    var available=results.filter(function(r){return r.ok;}).length;
    return {ok:true,status:"completed",mode:"local-synchronous",backgroundAutonomy:false,requestedBy:requestedBy,availableAgents:available,totalAgents:results.length,failed:results.length-available,workflow:{id:workflowContext.workflowId,trigger:workflowContext.trigger,executionOrder:SPECIALISTS.slice(),contextPassedToEachAgent:true,contextMode:"previous-successful-results"},results:results};
  }
  root.FootManagerNexusBridge=Object.freeze({
    getStatus:getStatus,
    prepareAgentRequest:prepareAgentRequest,
    executeAgentRequest:executeAgentRequest,
    runWorkflow:runWorkflow
  });
  if(typeof root.dispatchEvent==="function"&&typeof root.Event==="function")root.dispatchEvent(new root.Event("footmanager:nexus-ready"));
})(typeof window!=="undefined"?window:globalThis);
