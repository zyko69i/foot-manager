(function (root) {
  "use strict";

  // NEXUS foundation: declarative registry only. No agent runs or writes club data here.
  // Specialists are autonomous by default. Agnes coordination is opt-in per explicit request.
  var agents = [
    { id: "convoca", name: "CONVOCA", domain: "convocations", permissions: ["read:teams", "read:players", "read:matches", "draft:convocations", "draft:reminders"] },
    { id: "effectif", name: "EFFECTIF", domain: "players-and-teams", permissions: ["read:players", "read:teams", "draft:team-structure"] },
    { id: "match", name: "MATCH", domain: "matches", permissions: ["read:teams", "read:players", "read:matches", "draft:match-sheet", "draft:statistics"] },
    { id: "transport", name: "TRANSPORT", domain: "travel", permissions: ["read:matches", "read:teams", "draft:transport-plan"] },
    { id: "progression", name: "PROGRESSION", domain: "player-development", permissions: ["read:players", "read:evaluations", "read:attendance", "draft:progress-report"] },
    { id: "secretariat", name: "SECRÉTARIAT", domain: "administration", permissions: ["read:administrative-records", "draft:documents", "draft:follow-ups"] },
    { id: "sante", name: "SANTÉ", domain: "availability-and-injuries", permissions: ["read:availability", "read:restrictions", "draft:alerts"] },
    { id: "webmaster", name: "WEBMASTER", domain: "application-quality", permissions: ["read:application-health", "draft:diagnostics", "draft:technical-fixes"] },
    { id: "entrainements", name: "ENTRAÎNEMENTS", domain: "training-design", permissions: ["read:teams", "read:players", "read:training-history", "read:availability", "draft:training-session"] },
    { id: "entraineurs", name: "ENTRAÎNEURS", domain: "coach-workspaces", permissions: ["read:coach-assignments", "read:assigned-teams", "read:assigned-players", "draft:coach-workspace"] }
  ];

  function listAgents() {
    return agents.map(function (agent) {
      return {
        id: agent.id,
        name: agent.name,
        domain: agent.domain,
        permissions: agent.permissions.slice(),
        autonomy: "independent"
      };
    });
  }

  function getAgent(id) {
    var agent = agents.find(function (item) { return item.id === id; });
    if (!agent) return null;
    return {
      id: agent.id,
      name: agent.name,
      domain: agent.domain,
      permissions: agent.permissions.slice(),
      autonomy: "independent"
    };
  }

  function createContext(options) {
    options = options || {};
    return {
      coordinationRequested: options.explicitAgnesRequest === true,
      coordinator: options.explicitAgnesRequest === true ? "agnes" : null,
      specialistsRemainAutonomous: true
    };
  }

  root.FootManagerNexus = Object.freeze({
    version: "0.1.0",
    intelligence: "agnes",
    defaultMode: "independent",
    listAgents: listAgents,
    getAgent: getAgent,
    createContext: createContext
  });
})(typeof window !== "undefined" ? window : globalThis);
