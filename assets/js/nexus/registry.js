(function (root) {
  "use strict";

  // Registry declaratif: les agents non branches a un moteur restent declares,
  // mais ne sont jamais presentes comme autonomes tant que leur moteur manque.
  var agents = [
    { id: "nexus", name: "NEXUS", domain: "coordination-and-supervision", role: "coordinator", permissions: ["read:agent-status", "coordinate:agents", "draft:workflows"] },
    { id: "convoca", name: "CONVOCA", domain: "convocations", role: "specialist", permissions: ["read:teams", "read:players", "read:matches", "draft:convocations", "draft:reminders"] },
    { id: "transport", name: "TRANSPORT", domain: "travel", role: "specialist", permissions: ["read:matches", "read:teams", "read:convocations", "draft:transport-plan"] },
    { id: "effectif", name: "EFFECTIF", domain: "players-licenses-and-categories", role: "specialist", permissions: ["read:players", "read:teams", "read:licenses", "draft:roster-review"] },
    { id: "entrainement", name: "ENTRAÎNEMENT", domain: "training-session-design-and-coherence", role: "specialist", permissions: ["read:teams", "read:players", "read:training-history", "read:availability", "draft:training-session"] },
    { id: "coachs", name: "COACHS", domain: "coaches-and-team-assignments", role: "specialist", permissions: ["read:coach-assignments", "read:teams", "read:players", "draft:coach-workspace"] },
    { id: "match", name: "MATCH", domain: "fixtures-results-and-match-sheets", role: "specialist", permissions: ["read:teams", "read:players", "read:matches", "draft:match-sheet", "draft:statistics"] },
    { id: "performance", name: "PERFORMANCE", domain: "player-statistics-and-development", role: "specialist", permissions: ["read:players", "read:match-details", "read:evaluations", "read:attendance", "draft:progress-report"] },
    { id: "joueur", name: "JOUEUR", domain: "individual-player-profile-and-coaching-review", role: "specialist", permissions: ["read:player-profile", "read:match-details", "read:evaluations", "read:attendance", "draft:individual-review"] },
    { id: "admin", name: "ADMIN", domain: "documents-registration-and-administration", role: "specialist", permissions: ["read:administrative-records", "draft:documents", "draft:follow-ups"] },
    { id: "communication", name: "COMMUNICATION", domain: "parent-and-club-communications", role: "specialist", permissions: ["read:contacts", "read:convocations", "draft:parent-messages", "draft:reminders"] }
  ];

  function copyAgent(agent) {
    return {
      id: agent.id,
      name: agent.name,
      domain: agent.domain,
      role: agent.role,
      permissions: agent.permissions.slice(),
      autonomy: agent.role === "coordinator" ? "supervisor" : "independent"
    };
  }

  function listAgents() {
    return agents.map(copyAgent);
  }

  function getAgent(id) {
    var agent = agents.find(function (item) { return item.id === id; });
    return agent ? copyAgent(agent) : null;
  }

  function createContext(options) {
    options = options || {};
    return {
      coordinationRequested: options.explicitAgnesRequest === true,
      coordinator: options.explicitAgnesRequest === true ? "agnes" : "nexus",
      specialistsRemainAutonomous: true,
      defaultExecutionMode: "independent"
    };
  }

  root.FootManagerNexus = Object.freeze({
    version: "0.3.0",
    intelligence: "agnes",
    defaultMode: "independent",
    listAgents: listAgents,
    getAgent: getAgent,
    createContext: createContext
  });
})(typeof window !== "undefined" ? window : globalThis);
