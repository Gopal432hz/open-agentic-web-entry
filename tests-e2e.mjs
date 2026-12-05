import { spawn } from "node:child_process";
import http from "node:http";
import fs from "node:fs";
import puppeteer from "puppeteer-core";

const E = "/downloads/oaw/entry", S = "/downloads/oaw/agentic-web/skills/agentify-website/scripts/serve_site.mjs";
const SHOTS = "/downloads/oaw/shots";
const procs = [];
const run = (args) => { const p = spawn("node", args, { stdio: "ignore" }); procs.push(p); };
fs.writeFileSync("/tmp/desk-req.jsonl", ""); fs.writeFileSync("/tmp/conc-req.jsonl", "");
run([S, `${E}/claims-desk`, "--host", "127.0.0.1", "--port", "8082", "--log", "/tmp/desk-req.jsonl"]);
run([S, `${E}/concierge`, "--host", "localhost", "--port", "8081", "--log", "/tmp/conc-req.jsonl"]);

// Fake OpenAI-compatible router. Records the Authorization headers it receives.
const llmAuth = [];
const llm = http.createServer((req, res) => {
  const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Allow-Methods": "*" };
  if (req.method === "OPTIONS") { res.writeHead(204, cors); return res.end(); }
  let body = ""; req.on("data", (d) => body += d); req.on("end", () => {
    llmAuth.push(req.headers.authorization || "");
    const b = JSON.parse(body || "{}");
    const names = (b.tools || []).map((t) => t.function.name);
    const msgs = b.messages || [];
    const last = msgs[msgs.length - 1] || {};
    const users = msgs.filter((m) => m.role === "user");
    const u = String(users[users.length - 1]?.content || "").toLowerCase();
    let delta;
    const call = (name, args) => ({ tool_calls: [{ index: 0, id: "call_" + Math.random().toString(36).slice(2, 8), type: "function", function: { name, arguments: JSON.stringify(args) } }] });
    if (last.role === "tool") delta = { content: "Done. Tool said: " + String(last.content).replace(/\s+/g, " ").slice(0, 260) };
    else if (names.includes("website_request_claim_callback") && u.includes("call")) delta = call("website_request_claim_callback", { topic: "status_update", window: "afternoon" });
    else if (names.includes("website_get_claims_desk_info")) delta = call("website_get_claims_desk_info", {});
    else if (names.includes("claimsaathi_desk") && u.includes("claim")) delta = call("claimsaathi_desk", { request: u.includes("call") ? "Please ask for a callback this afternoon about the visitor's claim." : "Which documents does a motor claim need?" });
    else if (names.includes("website_add_errand") && u.includes("errand")) delta = call("website_add_errand", { text: "Renew car insurance" });
    else delta = { content: "Hello from the scripted router." };
    res.writeHead(200, { ...cors, "Content-Type": "text/event-stream" });
    const chunk = (d, fin) => `data: ${JSON.stringify({ id: "x", object: "chat.completion.chunk", model: b.model, choices: [{ index: 0, delta: d, finish_reason: fin || null }] })}\n\n`;
    res.write(chunk({ role: "assistant", ...delta }));
    res.write(chunk({}, delta.tool_calls ? "tool_calls" : "stop"));
    res.write("data: [DONE]\n\n"); res.end();
  });
});
await new Promise((r) => llm.listen(9100, "127.0.0.1", r));
await new Promise((r) => setTimeout(r, 1500));

const browser = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: "new", args: ["--no-sandbox"], defaultViewport: { width: 1200, height: 1500 } });
const errors = [];
const log = (...a) => console.log(...a);
try {
  const page = await browser.newPage();
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text() + " " + (m.location().url||"")); });
  await page.evaluateOnNewDocument(() => {
    if (location.host !== "localhost:8081") return;
    sessionStorage.setItem("nsweb-byok-tab-key", "sk-test-SECRET-123");
    sessionStorage.setItem("nsweb-byok-key", "sk-test-SECRET-123");
    sessionStorage.setItem("nsweb-byok-model", "scripted/model");
    sessionStorage.setItem("nsweb-byok-router", "http://127.0.0.1:9100/v1");
  });
  await page.goto("http://localhost:8081/", { waitUntil: "networkidle0" });
  log("status:", await page.$eval("#assistant-status", (e) => e.textContent));
  await page.waitForSelector("#ns-input");
  await page.screenshot({ path: `${SHOTS}/01-concierge.png`, fullPage: true });
  const send = async (text) => { await page.type("#ns-input", text); await page.keyboard.press("Enter"); };
  const botTexts = () => page.$$eval("#ns-msgs .ns-msg.bot", (els) => els.map((e) => e.textContent.trim()));

  // 1. Errand (local write action)
  await send("Add an errand to renew my car insurance");
  await page.waitForFunction(() => document.querySelectorAll("#errand-list li").length === 1, { timeout: 20000 });
  log("errand added on page:", await page.$eval("#errand-list li", (e) => e.textContent));

  // 2. Peer read with consent
  await send("Which documents does a motor claim need? Ask the claims desk.");
  await page.waitForSelector(".ns-consent button[data-d=allow]", { timeout: 20000 });
  log("consent card:", await page.$eval(".ns-consent", (e) => e.textContent.replace(/\s+/g, " ").slice(0, 200)));
  await page.screenshot({ path: `${SHOTS}/02-consent.png`, fullPage: true });
  await page.click(".ns-consent button[data-d=allow]");
  await new Promise((r) => setTimeout(r, 12000));
  const bt = await botTexts(); log("peer reply:", bt[bt.length-1].slice(0,200));
  await page.screenshot({ path: `${SHOTS}/03-peer-answer.png`, fullPage: true });

  // 3. Peer write window
  const pagesBefore = (await browser.pages()).length;
  const popupP = new Promise((r) => browser.once("targetcreated", r));
  await send("Ask the claims desk to call me back this afternoon about my claim.");
  await page.waitForFunction(() => document.querySelectorAll(".ns-consent button[data-d=allow]").length >= 1, { timeout: 20000 });
  const allows = await page.$$(".ns-consent button[data-d=allow]");
  await allows[allows.length - 1].click();
  await page.waitForSelector(".ns-action-window button[data-d=open]", { timeout: 40000 });
  await page.screenshot({ path: `${SHOTS}/04-open-window.png`, fullPage: true });
  await page.click(".ns-action-window button[data-d=open]");
  const target = await popupP; const pop = await target.page();
  await pop.waitForSelector("form input[name=claimId]", { timeout: 15000 });
  await pop.type("input[name=claimId]", "CS-48213"); await pop.type("input[name=lastName]", "Rao");
  await pop.screenshot({ path: `${SHOTS}/05-callback-window.png` });
  await pop.click("button[type=submit]");
  await page.waitForFunction(() => [...document.querySelectorAll("#ns-msgs .ns-msg.bot")].some((e) => /CB-[A-Z0-9]{4}/.test(e.textContent)), { timeout: 40000 });
  const bt2 = await botTexts(); log("callback reply:", bt2[bt2.length - 1].slice(0, 400));
  await page.screenshot({ path: `${SHOTS}/06-callback-done.png`, fullPage: true });
} catch (e) { log("E2E FAIL:", e.message); }
log("console errors:", errors.length ? errors : "none");
log("router saw auth headers:", [...new Set(llmAuth)]);
for (const f of ["/tmp/desk-req.jsonl", "/tmp/conc-req.jsonl"]) {
  if (f.includes("desk")) log(fs.readFileSync(f,"utf8").split("\n").map(l=>{try{const j=JSON.parse(l);return j.method+" "+j.path+" "+j.status}catch{return ""}}).join(" | "));
  const rows = fs.readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l));
  log(f, "requests:", rows.length, "with Authorization:", rows.filter((r) => r.authorization).length, "cookie names:", [...new Set(rows.flatMap((r) => r.cookies || r.cookieNames || []))]);
}
await browser.close(); llm.close(); procs.forEach((p) => p.kill()); process.exit(0);
