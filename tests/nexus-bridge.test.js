"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const bridgeSource = fs.readFileSync(
  path.join(__dirname, "../assets/js/nexus/bridge.js"),
  "utf8"
);

const specialists = [
  "convoca", "transport", "equipements", "effectif", "entrainement",
  "coachs", "match", "performance", "admin", "communication"
];

const engineNames = {
  convoca: "FootManagerConvoca",
  transport: "FootManagerTransport",
  equipements: "FootManagerEquipment",
  effectif: "FootManagerEffectif",
  entrainement: "FootManagerEntrainement",
  coachs: "FootManagerCoachs",
  match: "FootManagerMatch",
  performance: "FootManagerPerformance",
  admin: "FootManagerAdmin",
  communication: "FootManagerCommunication"
};

function bootBridge(options = {}) {
  const root = {
    console,
    Date,
    Event: function Event(type) { this.type = type; },
    dispatchEvent() {},
    FootManagerNexus: {
      version: "test",
      listAgents() {
        return [{ id: "nexus", name: "NEXUS" }].concat(
          specialists.map((id) => ({ id, name: id.toUpperCase() }))
        );
      },
      getAgent(id) {
        return id === "nexus" || specialists.includes(id)
          ? { id, name: id.toUpperCase() }
          : null;
      }
    }
  };

  specialists.forEach((id) => {
    const engine = {
      readOnly: true,
      getReport(context) {
        if (id === options.throwFor) throw new Error("failure-" + id);
        if (options.contexts) options.contexts[id] = context;
        return { source: id, previousCount: Object.keys(context.previousResults).length };
      }
    };
    if (id === "convoca") {
      engine.getCampaigns = function (context) {
        if (id === options.throwFor) throw new Error("failure-" + id);
        if (options.contexts) options.contexts[id] = context;
        return { source: id, previousCount: Object.keys(context.previousResults).length };
      };
    }
    root[engineNames[id]] = engine;
  });

  root.window = root;
  root.globalThis = root;
  vm.runInNewContext(bridgeSource, root, { filename: "bridge.js" });
  return root.FootManagerNexusBridge;
}

test("passes each specialist the successful results from earlier specialists", () => {
  const contexts = {};
  const bridge = bootBridge({ contexts });
  const workflow = bridge.runWorkflow({ requestedBy: "test", trigger: "unit-test" });

  assert.equal(workflow.ok, true);
  assert.equal(workflow.availableAgents, specialists.length);
  assert.equal(workflow.workflow.contextPassedToEachAgent, true);
  assert.deepEqual(Array.from(workflow.workflow.executionOrder), specialists);

  assert.equal(contexts.convoca.currentAgent, "convoca");
  assert.equal(Object.keys(contexts.convoca.previousResults).length, 0);

  assert.equal(contexts.transport.previousResults.convoca.result.source, "convoca");
  assert.equal(contexts.effectif.previousResults.convoca.result.source, "convoca");
  assert.equal(contexts.effectif.previousResults.transport.result.source, "transport");
  assert.deepEqual(Array.from(contexts.effectif.previousSuccessfulAgents.slice(0, 2)), ["convoca", "transport"]);
});

test("records a failed specialist and continues with the remaining agents", () => {
  const contexts = {};
  const bridge = bootBridge({ throwFor: "convoca", contexts });
  const workflow = bridge.runWorkflow({ requestedBy: "test" });

  assert.equal(workflow.ok, true);
  assert.equal(workflow.failed, 1);
  assert.equal(workflow.availableAgents, specialists.length - 1);
  assert.equal(workflow.results[0].ok, false);
  assert.equal(contexts.transport.previousResults.convoca, undefined);
  assert.equal(contexts.transport.previousFailures[0].agentId, "convoca");
  assert.equal(contexts.effectif.previousResults.transport.result.source, "transport");
});

test("does not simulate an explicit Agnes request while its remote API is disconnected", () => {
  const bridge = bootBridge();
  const result = bridge.runWorkflow({}, { explicitAgnesRequest: true });

  assert.equal(result.ok, false);
  assert.equal(result.status, "blocked");
  assert.match(result.error, /Agnès/);
});
