"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("uses an agent's context-aware workflow handler when provided", () => {
  const source = fs.readFileSync(
    path.join(__dirname, "../assets/js/nexus/bridge.js"),
    "utf8"
  );
  let received;
  const root = {
    Event: function Event(type) { this.type = type; },
    dispatchEvent() {},
    FootManagerNexus: {
      getAgent(id) { return id === "effectif" ? { id, name: "EFFECTIF" } : null; },
      listAgents() { return []; }
    },
    FootManagerEffectif: {
      readOnly: true,
      runWithContext(request) {
        received = request;
        return { reviewed: Object.keys(request.context.previousResults).length };
      }
    }
  };
  root.window = root;
  vm.runInNewContext(source, root, { filename: "bridge.js" });

  const workflowContext = {
    workflowId: "test-workflow",
    requestedBy: "test",
    trigger: "unit-test",
    previousResults: { convoca: { result: { campaigns: 2 } } },
    previousSuccessfulAgents: ["convoca"],
    previousFailures: []
  };
  const result = root.FootManagerNexusBridge.executeAgentRequest(
    "effectif",
    { action: "audit" },
    { workflowContext }
  );

  assert.equal(result.ok, true);
  assert.equal(result.contextAware, true);
  assert.equal(received.agentId, "effectif");
  assert.equal(received.context.previousResults.convoca.result.campaigns, 2);
  assert.equal(result.result.reviewed, 1);
});
