// The actions this site shares with other agent sites, through its action bridge.
// The build names this file in bridge/agent-manifest.json. When another site's assistant
// calls this site, the bridge loads it in a hidden frame on this site's origin, which has
// no page. Only the names in the manifest's "actions.agentTools" reach a partner's agents.
//
// import the site's data and business code, the modules the page script uses. Do
// not import a module that reads or changes the page when it loads: the frame has none.
import { ClaimsStore } from "../js/claims-store.js";
import { WriteWindow } from "./write-window.js";
import { trustedHtml } from "../runtime/trusted-types.js";

/**
 * Shares this site's reads, and any write, with the partner sites that call its network.
 *
 * A partner's agent calls them from the partner's page. Each read runs here, in a hidden
 * frame on this site's origin, with this site's own code. A write runs in a window on this
 * site, where the visitor checks it (write-window.js). Nothing here can see the page or
 * what one visitor did on it, such as a basket.
 */
class BridgeActions {
  /**
   * The sites allowed to call these reads, as exact origins with the port.
   * list the sites that call this one. Every read uses this list unless it sets
   * EVERY_SITE instead, so never put "*" here.
   */
  static CALLERS = [
    "http://localhost:8081",
    "http://127.0.0.1:8081",
  ];

  /**
   * Every site on the web, for a read that returns only what the public page shows, such
   * as times, prices or a menu.
   * use the owner's answer from the checkpoint. Set a read's callerOrigins to
   * EVERY_SITE only if the owner confirmed it for that read; with no answer, or if the
   * owner is unsure, it keeps CALLERS. Writes never use it.
   */
  static EVERY_SITE = ["*"];

  /**
   * The site's page, for facts that only its HTML holds.
   */
  static PAGE = new URL("../index.html", import.meta.url).href;

  /**
   * Register the shared reads, and the write if the site shares one.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.readStateAction());
    actions.register(WriteWindow.definition());
  }

  /**
   * Describe the shared read of the site's data and the page's facts.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_claims_desk_info",
      description: "Read the claim types the desk handles, the documents each needs, typical processing times, the claim stages and the desk's contact line. Public facts only: it never returns a claim record. Changes nothing. Call it before answering about documents, timelines or stages.",
      effect: "read",
      availability: "bridge",
      // The public page already shows all of this, so any site may read it.
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.readState,
    };
  }

  /**
   * Read the public facts, and the contact line that only the page's HTML holds.
   *
   * :return: A promise of the data and the page's facts.
   */
  static async readState() {
    const page = await BridgeActions.readPage(BridgeActions.PAGE);
    return {
      ...ClaimsStore.info(),
      contact: page.querySelector("#contact")?.textContent.trim() || "",
    };
  }

  /**
   * Fetch one of the site's pages and parse it, so its facts can be read as on the page.
   *
   * :param url: The page's address.
   * :return: A promise of the parsed document, with links resolved against the page.
   * :raises Error: When there is no DOMParser, or the page cannot be read.
   */
  static async readPage(url) {
    // Check first: Node has fetch but no DOMParser, so a test never sends a real request.
    if (typeof DOMParser === "undefined") {
      throw new Error("Reading the site's page needs a browser.");
    }
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`The site's page answered ${response.status}.`);
    }
    const page = new DOMParser().parseFromString(trustedHtml(await response.text()), "text/html");
    // A parsed page resolves links against this frame's address. A base element makes
    // them resolve against the page's own address, as they do on the page.
    const base = page.createElement("base");
    base.href = url;
    page.head.prepend(base);
    return page;
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
