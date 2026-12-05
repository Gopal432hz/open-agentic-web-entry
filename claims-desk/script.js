import { ClaimsStore } from "./js/claims-store.js";

/**
 * The claims desk page. The page's own claim lookup form and the assistant's reads use
 * the same ClaimsStore rules.
 */
export class App {
  static page = null;

  /**
   * The public facts, plus the contact line from the page.
   *
   * :return: Plain JSON data.
   */
  static getInfo() {
    const contact = typeof document !== "undefined" ? document.querySelector("#contact")?.textContent.trim() : "";
    return { ...ClaimsStore.info(), contact: contact || "" };
  }

  /**
   * Fill the document tables from the store.
   */
  static renderInfo() {
    const body = document.querySelector("#types-body");
    for (const type of ClaimsStore.info().claimTypes) {
      const row = document.createElement("tr");
      for (const text of [type.label, type.documents.join(", "), type.typicalDays]) {
        const cell = document.createElement("td");
        cell.textContent = text;
        row.append(cell);
      }
      body.append(row);
    }
  }

  /**
   * Answer the lookup form on the page, with the store's own rules.
   *
   * :param event: The submit event.
   */
  static lookup(event) {
    event.preventDefault();
    const form = event.target;
    const out = document.querySelector("#lookup-result");
    const found = ClaimsStore.lookup(form.elements.claimId.value, form.elements.lastName.value);
    out.replaceChildren();
    if (!found.ok) {
      out.textContent = found.reason;
      return;
    }
    const c = found.claim;
    const lines = [
      `${c.id}: ${c.typeLabel}`,
      `Stage: ${c.stage} (updated ${c.updated})`,
      c.missing.length ? `Still needed: ${c.missing.join(", ")}` : "No documents are missing.",
      `Typical time: ${c.typicalDays}`,
    ];
    for (const line of lines) {
      const p = document.createElement("p");
      p.textContent = line;
      out.append(p);
    }
  }

  static start() {
    App.renderInfo();
    document.querySelector("#lookup-form").addEventListener("submit", App.lookup);
  }
}

App.page = App;
if (typeof window !== "undefined" && !App.started) {
  App.started = true;
  App.start();
}
