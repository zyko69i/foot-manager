(function (root) {
  "use strict";
  var SPECIALISTS = ["convoca","transport","effectif","entrainement","coachs","match","performance","joueur","admin","communication"];
  var ENGINE_KEYS = {
    convoca:"FootManagerConvoca",transport:"FootManagerTransport",effectif:"FootManagerEffectif",
    entrainement:"FootManagerEntrainement",coachs:"FootManagerCoachs",match:"FootManagerMatch",
    performance:"FootManagerPerformance",joueur:"FootManagerPlayerProfile",admin:"FootManagerAdmin",communication:"FootManagerCommunication"
  };
  function engineFor(id) { return root[ENGINE_KEYS[id]] || null; }
  function readLocal(key, fallback) {
    try { var raw = root.localStorage.getItem(key); return raw == null ? fallback : JSON.parse(raw); }
    catch (_) { return fallback; }
  }
  function localSnapshot() {
    return {
      players: Array.isArray(readLocal("players", [])) ? readLocal("players", []) : [],
      matches: Array.isArray(readLocal("matches", [])) ? readLocal("matches", []) : [],
      docs: readLocal("docs", {}) || {},
      contacts: Array.isArray(readLocal("contacts", [])) ? readLocal("contacts", []) : [],
      campaigns: readLocal("convocaCampaigns", {}) || {}
    };
  }
  function basicReport(id) {
    var data = localSnapshot();
    var report = { players: data.players.length, matches: data.matches.length, contacts: data.contacts.length, issues: [], errors: 0, warnings: 0 };
    if (id === "effectif") report.players = data.players.length;
    if (id === "match") report.matches = data.matches.length;
    if (id === "admin") {
      report.players = data.players.length;
      report.contacts = data.contacts.length;
      report.warnings = data.players.filter(function(p){ return !p.licenseNumber; }).length;
    }
    if (id === "communication") {
      report.campaigns = Object.keys(data.campaigns).length;
      report.draftCount = 0;
    }
    return report;
  }
  function getStatus() {
    var nexus = root.FootManagerNexus;
    var agents = nexus ? nexus.listAgents() : [];
    var runtime = agents.map(function(agent){
      if (agent.id === "nexus") return { id: agent.id, name: agent.name, available: true, mode: "local-coordinator", status: { available: true } };
      var engine = engineFor(agent.id);
      return { id: agent.id, name: agent.name, available: !!engine, mode: engine ? "loaded" : "local-data-only", status: null };
    });
    return { available: true, agentsRegistered: agents.length, agents: runtime, orchestration: "local-synchronous" };
  }
  function executeAgentRequest(agentId, payload, options) {
    payload = payload || {};
    var engine = engineFor(agentId);
    if (engine && typeof engine.getReport === "function") {
      try { return { ok: true, agent: { id: agentId, name: agentId }, result: engine.getReport() }; }
      catch (e) { return { ok: false, error: e.message }; }
    }
    if (engine && typeof engine.getStatus === "function") {
      try { return { ok: true, agent: { id: agentId, name: agentId }, result: engine.getStatus() }; }
      catch (e) { return { ok: false, error: e.message }; }
    }
    return { ok: true, agent: { id: agentId, name: agentId }, result: basicReport(agentId) };
  }
  function runWorkflow(payload, options) {
    var results = SPECIALISTS.map(function(id){ return executeAgentRequest(id, { action: "audit" }, {}); });
    var available = results.filter(function(r){ return r.ok; }).length;
    return { ok: true, status: "completed", availableAgents: available, totalAgents: results.length, results: results };
  }
  root.FootManagerNexusBridge = Object.freeze({
    getStatus: getStatus,
    executeAgentRequest: executeAgentRequest,
    runWorkflow: runWorkflow
  });
  if (typeof root.dispatchEvent === "function") root.dispatchEvent(new root.Event("footmanager:nexus-ready"));
})(typeof window !== "undefined" ? window : globalThis);
