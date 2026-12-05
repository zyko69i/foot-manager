import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const read = (path) => fs.readFileSync(new URL("../" + path, import.meta.url), "utf8");
const authSource = read("assets/js/auth.js");
const commonSource = read("common.js");
const matchSource = read("assets/js/nexus/match.js");
const performanceSource = read("assets/js/nexus/performance.js");
const convocaSource = read("assets/js/nexus/convoca.js");
const communicationSource = read("assets/js/nexus/communication.js");
const transportSource = read("assets/js/nexus/transport.js");
const trainingSource = read("assets/js/nexus/entrainement.js");
const matchSheetSource = read("matchs-details.js");
const dashboardSource = read("index.html");
const orchestratorSource = read("assets/js/nexus/orchestrator.js");
const bridgeSource = read("assets/js/nexus/bridge.js");

const storage = new Map();
const localStorage = {
  getItem(key) { return storage.has(key) ? storage.get(key) : null; },
  setItem(key, value) { storage.set(key, String(value)); },
  removeItem(key) { storage.delete(key); }
};
const window = { dispatchEvent() {} };
vm.runInNewContext(authSource, { window, localStorage, Event: class Event {} });
const auth = window.FootManagerAuth;
assert.ok(auth, "auth module must expose FootManagerAuth");
assert.match(commonSource, /const scopeCategories\s*=/, "category page scope must be initialized before forms are built");
assert.match(commonSource, /const scopeTeams\s*=/, "team page scope must be initialized before forms are built");
assert.match(commonSource, /Array\.isArray\(allowedTeams\) \? allowedTeams : \[\]/, "unrestricted admin team scope must remain an array for category filters");
assert.match(dashboardSource, /assets\/js\/nexus\/orchestrator\.js/, "dashboard must load the global audit orchestrator");
assert.match(orchestratorSource, /runWorkflow\(/, "global audit button must execute the workflow");
assert.match(bridgeSource, /function runWorkflow\(/, "NEXUS bridge must expose the global audit workflow");

const players = [
  { id: 1, cat: "U10", team: "Équipe 1" },
  { id: 2, cat: "U10", team: "Équipe 2" },
  { id: 3, cat: "U11", team: "Équipe 1" },
  { id: 4, cat: "U10", team: "Toutes les équipes" }
];
storage.set("currentUser", JSON.stringify({ role: "entraineur", categories: ["U10"], teams: ["Équipe 1"] }));
assert.equal(auth.canAccessAssignment("U10", "Équipe 1"), true);
assert.equal(auth.canAccessAssignment("U10", "Équipe 2"), false);
assert.equal(auth.canAccessAssignment("U11", "Équipe 1"), false);
assert.equal(auth.canAccessAssignment("U10", "Toutes les équipes"), false);
assert.deepEqual(Array.from(auth.filterPlayers(players), (p) => p.id), [1]);

storage.set("currentUser", JSON.stringify({ role: "entraineur", categories: ["U10"], teams: [] }));
assert.equal(auth.canAccessAssignment("U10", "Équipe 2"), true);
assert.equal(auth.canAccessAssignment("U11", "Équipe 1"), false);

storage.set("currentUser", JSON.stringify({ role: "admin" }));
assert.equal(auth.canAccessAssignment("U11", "Équipe 6"), true);
assert.equal(auth.filterPlayers(players).length, players.length);

storage.delete("currentUser");
assert.equal(auth.canAccessAssignment("U10", "Équipe 1"), false);
assert.equal(auth.filterPlayers(players).length, 0);
storage.set("accounts", "{broken-json");
assert.equal(auth.login("admin", "1234"), false);

const loadAll = commonSource.match(/function loadAll\(\)\s*\{[\s\S]*?\n  \}/);
assert.ok(loadAll, "common data loader must exist");
assert.doesNotMatch(loadAll[0], /store\.set|save[PMTC]\(/, "loading must not rewrite stored data");
assert.doesNotMatch(commonSource, /loadAll\(true\)/, "automatic cleanup save must be removed");
assert.doesNotMatch(commonSource, /normalizeTeams\(P\)\s*;\s*fillNums\(P\)/, "team and shirt normalization must not run on load");
assert.match(commonSource, /function mergeScoped\(/, "scoped saves must preserve records outside the user's scope");
const mergeSource = commonSource.match(/function mergeScoped\(raw, current, predicate\)\s*\{[\s\S]*?\n  \}/);
assert.ok(mergeSource, "scoped merge implementation must exist");
const mergeContext = {
  scopeUser: { role: "entraineur" },
  cloneRows: (rows) => JSON.parse(JSON.stringify(rows))
};
vm.runInNewContext(mergeSource[0] + "; this.mergeScoped = mergeScoped;", mergeContext);
const merged = mergeContext.mergeScoped(
  [{ id: 1, team: "Équipe 1", name: "Ancien" }, { id: 2, team: "Équipe 2", name: "Privé" }],
  [{ id: 1, team: "Équipe 1", name: "Modifié" }, { id: 3, team: "Équipe 1", name: "Nouveau" }],
  (item) => item.team === "Équipe 1"
);
assert.deepEqual(Array.from(merged, (item) => item.id), [2, 1, 3], "saving must retain hidden records and apply visible edits");
assert.equal(merged[0].name, "Privé", "hidden record must remain unchanged");
assert.equal(merged[1].name, "Modifié", "visible edit must be saved");
assert.equal(merged[2].name, "Nouveau", "new visible record must be saved");
assert.match(commonSource, /P = cloneRows\(rawP\)\.filter\(canSeePlayer\)/);
assert.match(commonSource, /M = cloneRows\(rawM\)\.filter/);
assert.match(commonSource, /cloneRows\(j\.players\)/, "restore must preserve imported player records");
assert.match(commonSource, /cloneRows\(j\.matches\)/, "restore must preserve imported match records");
for (const key of ["rawP", "rawM", "rawT", "rawC"]) {
  assert.match(commonSource, new RegExp("nextId\\(" + key + "\\)"), "new IDs must be allocated against all records, not only the visible subset");
}
assert.match(commonSource, /String\(x\.id\) === String\(id\)/, "form lookups must compare IDs consistently");
assert.match(commonSource, /linkedSessionRecord.*canAccessAssignment/s, "attendance session links must be authorized");
assert.match(commonSource, /standaloneFiles\.includes\(currentFile\)[\s\S]*?canAccess\(page\)/, "standalone pages must enforce permissions even when opened directly");

assert.match(matchSource, /read\("matchDetails"/);
assert.match(matchSheetSource, /all\[id\]=next/);
assert.match(matchSheetSource, /playerId:String\(tr\.dataset\.player\)/, "match sheet must preserve player ID values");
assert.match(matchSheetSource, /preservedRows\.concat\(data\)/, "match sheet save must preserve out-of-scope legacy rows");
assert.match(transportSource, /Object\.keys\(plans\)\.filter\(canReadMatch\)/, "transport API must filter plans by assigned match");
assert.doesNotMatch(transportSource, /delete plans\[key\]/, "rendering a scoped transport view must not delete other teams' plans");
assert.match(read("blessures.html"), /auth\.filterPlayers\(read\("players"/, "injuries must use exact player/team scope");
assert.match(read("calendrier.html"), /auth\.canAccessAssignment\(item\.cat, item\.team/, "calendar must use exact category/team scope");
assert.match(matchSource, /read\("attendanceMatchLinks"/);
assert.match(matchSource, /read\("convocaCampaigns"/);
assert.match(convocaSource, /var KEY = "convocaCampaigns"/);
assert.match(convocaSource, /matchId: currentKey/);
assert.match(convocaSource, /playerIds/);
assert.match(transportSource, /var PLAN_KEY = "transportPlans"/);
assert.match(transportSource, /matchId: String\(current\)/);
assert.match(trainingSource, /arr\("trainingSessions"\)/);
assert.match(trainingSource, /attendanceKey/);
assert.match(performanceSource, /read\("evaluations"/);
assert.match(performanceSource, /read\("attendance"/);
assert.match(communicationSource, /read\("convocaCampaigns"/);

for (const [label, source] of [
  ["match", matchSource], ["performance", performanceSource], ["convocation", convocaSource],
  ["communication", communicationSource], ["transport", transportSource], ["training", trainingSource]
]) {
  assert.match(source, /FootManagerAuth/, label + " module must enforce role/category scope");
}

console.log("Data integrity checks passed: category/team scope, non-destructive loading, and cross-module storage contracts.");
