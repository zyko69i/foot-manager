(function (root) {
  "use strict";

  function getStatus() {
    var nexus = root.FootManagerNexus;
    return {
      available: !!nexus,
      version: nexus ? nexus.version : null,
      agentsRegistered: nexus ? nexus.listAgents().length : 0,
      mode: "independent",
      agnes: {
        remainsPrimaryIntelligence: true,
        trainingEngineDetected: !!root.AgnesTrainingEngine,
        remoteApiConnected: false,
        note: "Aucun endpoint API Agnès n'a été trouvé dans le dépôt ; aucune connexion distante n'est simulée."
      },
      effectifEngineDetected: !!root.FootManagerEffectif,
      effectifStatus: root.FootManagerEffectif ? root.FootManagerEffectif.getStatus() : null,
      entrainementEngineDetected: !!root.FootManagerEntrainement,
      entrainementStatus: root.FootManagerEntrainement ? root.FootManagerEntrainement.getStatus() : null,
      coachsEngineDetected: !!root.FootManagerCoachs,
      coachsStatus: root.FootManagerCoachs ? root.FootManagerCoachs.getStatus() : null,
      matchEngineDetected: !!root.FootManagerMatch,
      matchStatus: root.FootManagerMatch ? root.FootManagerMatch.getStatus() : null,
      performanceEngineDetected: !!root.FootManagerPerformance,
      performanceStatus: root.FootManagerPerformance ? root.FootManagerPerformance.getStatus() : null,
      adminEngineDetected: !!root.FootManagerAdmin,
      adminStatus: root.FootManagerAdmin ? root.FootManagerAdmin.getStatus() : null,
      communicationEngineDetected: !!root.FootManagerCommunication,
      communicationStatus: root.FootManagerCommunication ? root.FootManagerCommunication.getStatus() : null,
      convocaEngineDetected: !!root.FootManagerConvoca,
      transportEngineDetected: !!root.FootManagerTransport,
      transportStatus: root.FootManagerTransport ? root.FootManagerTransport.getStatus() : null,
      execution: root.FootManagerEffectif || root.FootManagerEntrainement || root.FootManagerCoachs || root.FootManagerMatch || root.FootManagerPerformance || root.FootManagerAdmin || root.FootManagerCommunication || root.FootManagerConvoca || root.FootManagerTransport ? "local-specialist-engines" : "registry-only"
    };
  }

  function prepareAgentRequest(agentId, payload, options) {
    var nexus = root.FootManagerNexus;
    if (!nexus) return { ok: false, error: "NEXUS non chargé." };
    var agent = nexus.getAgent(agentId);
    if (!agent) return { ok: false, error: "Agent inconnu." };
    var context = nexus.createContext(options || {});
    return {
      ok: true,
      agent: agent,
      context: context,
      payload: payload == null ? null : payload,
      status: "prepared-not-executed",
      note: "Cette version prépare un contexte ; elle ne lance pas encore de tâche autonome."
    };
  }

  root.FootManagerNexusBridge = Object.freeze({
    getStatus: getStatus,
    prepareAgentRequest: prepareAgentRequest
  });
})(typeof window !== "undefined" ? window : globalThis);
