// Registers the concierge page's operations with the agent runtime.
import { App } from "./script.js";

/**
 * Describes the page's operations as actions the agents can call. The agent and the
 * page's own errand form call the same App methods.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.addErrandAction());
  }

  /**
   * Describe the read of the concierge's facts and errand list.
   *
   * :return: The action definition.
   */
  static readStateAction() {
    return {
      name: "get_concierge_state",
      description: "Read what this concierge is, its principles and the visitor's errand list with its version. Call it before answering about the list, and again in each turn that needs it: the visitor can also edit the list on the page. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    };
  }

  /**
   * Describe the reversible write that adds an errand.
   *
   * :return: The action definition.
   */
  static addErrandAction() {
    return {
      name: "add_errand",
      description: "Add one errand to the visible list, only when the visitor asks. The visitor can remove it on the page. Keep the text under 140 characters and never put names, claim references or phone numbers in it. Returns the updated state, or ok false with a reason.",
      // "write": runs at once, and the visitor can undo it with Remove.
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["text"],
        properties: {
          text: { type: "string", minLength: 1, maxLength: 140, description: "What the visitor wants done." },
        },
      },
      execute: (args) => App.page.addErrand(args.text),
    };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
