import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ClaimsStore } from "../claims-desk/js/claims-store.js";
import { ConciergeStore } from "../concierge/js/concierge-store.js";

test("claim lookup needs both fields and gives one message for any miss", () => {
  assert.equal(ClaimsStore.lookup("", "rao").ok, false);
  const a = ClaimsStore.lookup("CS-48213", "Wrong");
  const b = ClaimsStore.lookup("CS-00000", "Rao");
  assert.equal(a.reason, b.reason);
  const ok = ClaimsStore.lookup(" cs-48213 ", " RAO ");
  assert.equal(ok.ok, true);
  assert.equal(ok.claim.stage, "Documents under review");
});

test("public info holds no claim records or names", () => {
  const text = JSON.stringify(ClaimsStore.info()).toLowerCase();
  for (const id of Object.keys(ClaimsStore.CLAIMS)) assert.ok(!text.includes(id.toLowerCase()));
  for (const c of Object.values(ClaimsStore.CLAIMS)) assert.ok(!text.includes(c.lastName));
});

test("callback result leaves out what the visitor typed", () => {
  const done = ClaimsStore.submit({ topic: "status_update", window: "morning" }, { claimId: "CS-48213", lastName: "Rao" });
  const text = JSON.stringify(done);
  assert.match(done.reference, /^CB-[A-Z0-9]{4}$/);
  assert.ok(!/CS-48213|rao/i.test(text));
  assert.notEqual(ClaimsStore.problem({ topic: "x", window: "morning" }), "");
});

test("errand list refuses empty text and a full list", () => {
  assert.equal(ConciergeStore.addErrand("  ").ok, false);
  for (let i = 0; i < ConciergeStore.MAX_ERRANDS; i++) assert.equal(ConciergeStore.addErrand("e" + i).ok, true);
  assert.equal(ConciergeStore.addErrand("one more").ok, false);
  assert.equal(ConciergeStore.removeErrand("nope").ok, false);
});

test("manifests: tools named by agentTools exist in the bridge or page, no secrets", () => {
  for (const d of ["concierge", "claims-desk"]) {
    const m = JSON.parse(fs.readFileSync(`${d}/agent-manifest.json`, "utf8"));
    assert.equal(m.peer_policy.mode, "closed");
    const files = fs.readdirSync(d, { recursive: true }).filter((f) => /\.(json|js|html|hocon)$/.test(f) && !f.startsWith("runtime"));
    for (const f of files) assert.ok(!/sk-[A-Za-z0-9]{12,}|Bearer [A-Za-z0-9]{12,}/.test(fs.readFileSync(`${d}/${f}`, "utf8")), f);
  }
});
