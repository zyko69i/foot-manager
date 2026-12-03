// Orchestrateur local des agents Foot Manager.
// Déclenchement sur changement de données, ouverture/reprise de l'application
// et contrôle périodique tant qu'un onglet reste ouvert. Aucun accès cloud.
(function(root){
  "use strict";
  var REPORTS_KEY="fm_agent_reports_v1";
  var RUNS_KEY="fm_agent_runs_v1";
  var INTERVAL_MS=15*60*1000;
  var debounce=null;
  var running=false;

  function read(key,fallback){
    try{var value=JSON.parse(root.localStorage.getItem(key)||"null");return value==null?fallback:value;}
    catch(e){return fallback;}
  }
  function write(key,value){
    try{root.localStorage.setItem(key,JSON.stringify(value));return true;}
    catch(e){console.warn("[NEXUS automation] Stockage local indisponible",e);return false;}
  }
  function now(){return new Date().toISOString();}
  function saveRun(run){
    var runs=read(RUNS_KEY,[]);
    if(!Array.isArray(runs))runs=[];
    runs.unshift(run);
    write(RUNS_KEY,runs.slice(0,100));
  }
  function run(trigger){
    if(running||!root.FootManagerNexusBridge)return {ok:false,status:"not-ready"};
    running=true;
    var started=now(), result;
    try{
      result=root.FootManagerNexusBridge.runWorkflow({requestedBy:"local-automation",trigger:trigger},{});
      var reports=read(REPORTS_KEY,{});
      if(!reports||typeof reports!=="object"||Array.isArray(reports))reports={};
      var successful=[];
      (result.results||[]).forEach(function(item){
        if(!item||!item.ok)return;
        var report={
          agentId:item.agent&&item.agent.id||"unknown",
          agentName:item.agent&&item.agent.name||"Agent",
          generatedAt:now(),
          trigger:trigger,
          action:item.action||"audit",
          readOnly:item.readOnly!==false,
          data:item.result
        };
        reports[report.agentId]=report;
        successful.push(report.agentId);
      });
      write(REPORTS_KEY,reports);
      var status=root.FootManagerNexusBridge.getStatus();
      saveRun({
        startedAt:started,completedAt:now(),trigger:trigger,
        status:"completed",mode:"local-only",
        availableAgents:result.availableAgents||0,totalAgents:result.totalAgents||0,
        failed:result.failed||0,successfulAgents:successful,
        unavailableAgents:(status.agents||[]).filter(function(a){return a.id!=="nexus"&&!a.available;}).map(function(a){return a.id;})
      });
      root.dispatchEvent(new CustomEvent("footmanager:agents-updated",{detail:{trigger:trigger,availableAgents:successful.length}}));
      return result;
    }catch(error){
      saveRun({startedAt:started,completedAt:now(),trigger:trigger,status:"error",error:String(error&&error.message||error),mode:"local-only"});
      return {ok:false,status:"error",error:String(error&&error.message||error)};
    }finally{running=false;}
  }
  function schedule(trigger,delay){
    if(debounce)root.clearTimeout(debounce);
    debounce=root.setTimeout(function(){debounce=null;run(trigger);},delay==null?1800:delay);
  }
  function getReports(){return read(REPORTS_KEY,{});}
  function getHistory(){return read(RUNS_KEY,[]);}
  function getStatus(){
    var bridge=root.FootManagerNexusBridge;
    var status=bridge?bridge.getStatus():null;
    return {
      mode:"local-only",
      automaticTriggers:["app-open","data-changed","tab-focus","periodic-15-minutes"],
      runsInBackground:false,
      runsWhileAppOpen:true,
      reports:Object.keys(getReports()).length,
      availableAgents:status?status.agents.filter(function(a){return a.id!=="nexus"&&a.available;}).length:0,
      registeredAgents:status?status.agentsRegistered:0,
      cloud:false
    };
  }
  root.FootManagerAutomation=Object.freeze({runNow:run,schedule:schedule,getReports:getReports,getHistory:getHistory,getStatus:getStatus});
  function instrumentLocalStorage(){
    if(!root.Storage||root.Storage.prototype.__fmAutomationHooked)return;
    var original=root.Storage.prototype.setItem;
    try{
      Object.defineProperty(root.Storage.prototype,"__fmAutomationHooked",{value:true,configurable:false});
      root.Storage.prototype.setItem=function(key,value){
        var result=original.call(this,key,value);
        if(this===root.localStorage&&key!==REPORTS_KEY&&key!==RUNS_KEY&&key!=="pendingSync"&&key!=="lastSync"){
          try{root.dispatchEvent(new CustomEvent("footmanager:data-changed",{detail:{key:String(key),source:"storage-hook"}}));}catch(e){}
        }
        return result;
      };
    }catch(error){console.warn("[NEXUS automation] Surveillance des écritures locales indisponible",error);}
  }
  function start(){
    instrumentLocalStorage();
    run("app-open");
    root.addEventListener("footmanager:data-changed",function(event){
      schedule("data-changed"+(event&&event.detail&&event.detail.key?":"+event.detail.key:""));
    });
    root.addEventListener("storage",function(event){
      if(event.key&&event.key!==REPORTS_KEY&&event.key!==RUNS_KEY)schedule("storage-changed:"+event.key);
    });
    root.addEventListener("focus",function(){schedule("tab-focus",250);});
    root.setInterval(function(){run("periodic-15-minutes");},INTERVAL_MS);
  }
  if(root.document){
    if(root.document.readyState==="loading")root.document.addEventListener("DOMContentLoaded",start,{once:true});
    else start();
  }
})(typeof window!=="undefined"?window:globalThis);
