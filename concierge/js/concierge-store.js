// The concierge's own data and rules: the public facts about it, and the errand list.
export class ConciergeStore {
  static FACTS = {
    name: "Nodstar Concierge",
    about: "A demo of a personal assistant that runs in your browser. It keeps a short errand list and can ask other agentic websites for help, only after you agree.",
    principles: ["Built around conversation", "Private by design", "Approval before use"],
    note: "Demo site for the Open Agentic Web Challenge. Not the Nodstar product.",
  };

  static MAX_ERRANDS = 10;

  static errands = [];
  static version = 0;

  /**
   * Add one errand to the visible list.
   *
   * :param text: What the visitor wants done.
   * :return: The new state, or {ok: false, reason} when the site refuses.
   */
  static addErrand(text) {
    const clean = String(text || "").trim();
    if (!clean) {
      return { ok: false, reason: "The errand is empty." };
    }
    if (ConciergeStore.errands.length >= ConciergeStore.MAX_ERRANDS) {
      return { ok: false, reason: `The list holds at most ${ConciergeStore.MAX_ERRANDS} errands.` };
    }
    ConciergeStore.errands.push({ id: `E${ConciergeStore.version + 1}`, text: clean.slice(0, 140) });
    ConciergeStore.version += 1;
    return { ok: true, ...ConciergeStore.state() };
  }

  /**
   * Remove an errand from the list.
   *
   * :param id: The errand id.
   * :return: The new state, or {ok: false, reason}.
   */
  static removeErrand(id) {
    const index = ConciergeStore.errands.findIndex((e) => e.id === id);
    if (index < 0) {
      return { ok: false, reason: "No such errand." };
    }
    ConciergeStore.errands.splice(index, 1);
    ConciergeStore.version += 1;
    return { ok: true, ...ConciergeStore.state() };
  }

  /**
   * A fresh copy of the facts and the list.
   *
   * :return: Plain JSON data.
   */
  static state() {
    return {
      ...ConciergeStore.FACTS,
      errands: ConciergeStore.errands.map((e) => ({ ...e })),
      version: ConciergeStore.version,
    };
  }
}
