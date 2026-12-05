// Registers the claims desk page's operations with the agent runtime.
// Only the names in "actions.agentTools" become model tools, called website_<name>.
import { App } from "./script.js";

/**
 * Describes the page's operations as actions the agents can call.
 * The page's own lookup form needs the visitor's claim reference and last name, so no
 * action takes them: the assistant points the visitor to the form instead.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readInfoAction());
  }

  /**
   * Describe the read of the public facts.
   *
   * :return: The action definition.
   */
  static readInfoAction() {
    return {
      name: "get_claims_desk_info",
      description: "Read the claim types the desk handles, the documents each needs, typical processing times, the claim stages and the desk's contact line. Public facts only: it never returns a claim record. Changes nothing. Call it before answering about documents, timelines or stages.",
      effect: "read",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: SiteActions.readInfo,
    };
  }

  /**
   * Return the public facts and the contact line shown on the page.
   *
   * :return: Plain JSON data.
   */
  static readInfo() {
    return App.page.getInfo();
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
