# Two sites, one errand (Open Agentic Web Challenge entry)

Two small static agentic websites that talk to each other in the visitor's browser.

- `concierge/`: Nodstar Concierge. Keeps an errand list (a page action) and can ask the claims desk for help.
- `claims-desk/`: ClaimSaathi Claims Desk. Public claim facts (a shared read) and a callback request (a shared write that opens a window on the desk's own origin).

Each site publishes `agent-manifest.json`, a resolved `*.network.json`, `links.json`, `.well-known/` files and a `bridge/` page, and runs the unchanged browser runtime from the Cognizant agentify-website skill in `runtime/` (Apache-2.0, see `NOTICE-runtime.txt`).

What the demo shows:
1. The visitor's own LLM key stays in their browser and goes only to their chosen router. The desk never receives it.
2. The concierge asks permission before it contacts the desk.
3. The visitor types claim details in the desk's window, so the concierge's agent never sees them.

All data is fictional demo data. No Nodstar product code or secrets are in this repo.

Run locally (Node 22):

    node agentic-web/skills/agentify-website/scripts/serve_site.mjs claims-desk --host 127.0.0.1 --port 8082
    node agentic-web/skills/agentify-website/scripts/serve_site.mjs concierge --host localhost --port 8081

Then open http://localhost:8081/ and add your own provider key under AI model settings.

Licence: Apache-2.0.
