// Mock claims data and the desk's own rules. Everything here is fictional demo data.
// The page, the shared reads and the callback window all use this one module.
export class ClaimsStore {
  static DESK_NAME = "ClaimSaathi Claims Desk";

  static CLAIM_TYPES = {
    health: {
      label: "Health (cashless or reimbursement)",
      documents: ["Claim form", "Hospital discharge summary", "Final itemised bill", "Doctor's prescription", "ID proof"],
      typicalDays: "7 to 15 working days after all documents arrive",
    },
    motor: {
      label: "Motor (own damage)",
      documents: ["Claim form", "Copy of RC and driving licence", "Repair estimate from a network garage", "Photos of the damage", "FIR for theft or major accident"],
      typicalDays: "10 to 20 working days after the survey",
    },
    travel: {
      label: "Travel (delay, baggage, cancellation)",
      documents: ["Claim form", "Tickets and boarding passes", "Airline delay or baggage report", "Proof of expense"],
      typicalDays: "5 to 10 working days after all documents arrive",
    },
  };

  static STAGES = ["Submitted", "Documents under review", "Survey or assessment", "Approved, payout scheduled", "Paid", "Closed without payout"];

  static CLAIMS = {
    "CS-48213": { lastName: "rao", type: "motor", stage: "Documents under review", missing: ["Repair estimate from a network garage"], updated: "2026-12-02" },
    "CS-51877": { lastName: "menon", type: "health", stage: "Approved, payout scheduled", missing: [], updated: "2026-12-03" },
    "CS-39004": { lastName: "iyer", type: "travel", stage: "Submitted", missing: [], updated: "2026-12-04" },
  };

  static CALLBACK_TOPICS = {
    status_update: "A status update on my claim",
    missing_documents: "Help with missing documents",
    payout_question: "A question about my payout",
  };

  static CALLBACK_WINDOWS = {
    morning: "Morning (9 am to 12 pm IST)",
    afternoon: "Afternoon (12 pm to 4 pm IST)",
    evening: "Evening (4 pm to 7 pm IST)",
  };

  /**
   * The public facts: claim types, document lists, typical timelines and stages.
   *
   * :return: Plain data with no claim records in it.
   */
  static info() {
    return {
      desk: ClaimsStore.DESK_NAME,
      claimTypes: Object.entries(ClaimsStore.CLAIM_TYPES).map(([id, type]) => ({ id, ...type })),
      stages: ClaimsStore.STAGES,
      note: "Demo data. No real insurer, policy or claim is involved.",
    };
  }

  /**
   * Find a claim by its reference and the holder's last name.
   *
   * :param claimId: The claim reference, such as CS-48213.
   * :param lastName: The holder's last name.
   * :return: {ok: true, claim} or {ok: false, reason}.
   */
  static lookup(claimId, lastName) {
    const id = String(claimId || "").trim().toUpperCase();
    const name = String(lastName || "").trim().toLowerCase();
    if (!id || !name) {
      return { ok: false, reason: "Enter both the claim reference and the last name." };
    }
    const claim = ClaimsStore.CLAIMS[id];
    // One message for both misses, so the form does not reveal which references exist.
    if (!claim || claim.lastName !== name) {
      return { ok: false, reason: "No claim matches that reference and last name." };
    }
    const type = ClaimsStore.CLAIM_TYPES[claim.type];
    return {
      ok: true,
      claim: { id, typeLabel: type.label, stage: claim.stage, missing: claim.missing, updated: claim.updated, typicalDays: type.typicalDays },
    };
  }

  /**
   * Check a callback request's choices.
   *
   * :param args: The topic and window the agent chose.
   * :return: A reason when a choice is not offered, otherwise an empty string.
   */
  static problem(args) {
    if (!ClaimsStore.CALLBACK_TOPICS[args.topic]) {
      return "That callback topic is not offered.";
    }
    if (!ClaimsStore.CALLBACK_WINDOWS[args.window]) {
      return "That callback window is not offered.";
    }
    return "";
  }

  /**
   * The lines the callback window shows before the visitor confirms.
   *
   * :param args: The topic and window.
   * :return: Plain sentences.
   */
  static summaryLines(args) {
    return [
      `Request: ${ClaimsStore.CALLBACK_TOPICS[args.topic]}.`,
      `Preferred time: ${ClaimsStore.CALLBACK_WINDOWS[args.window]}.`,
      "We look up your claim here with the reference and last name you type below. The chat gets back only the callback reference and your claim's stage, not the reference or your name.",
    ];
  }

  /**
   * Check what the visitor typed in the callback window.
   *
   * :param args: The request.
   * :param details: The claim reference and last name.
   * :return: Errors by field name, empty when all is fine.
   */
  static detailErrors(args, details) {
    const found = ClaimsStore.lookup(details.claimId, details.lastName);
    return found.ok ? {} : { request: found.reason };
  }

  /**
   * Record the callback request. A real desk would send it to its server.
   *
   * :param args: The topic and window.
   * :param details: The claim reference and last name, already checked.
   * :return: A reference and a summary that leaves out what the visitor typed.
   */
  static submit(args, details) {
    const found = ClaimsStore.lookup(details.claimId, details.lastName);
    const code = Math.random().toString(36).slice(2, 6).toUpperCase();
    return {
      reference: `CB-${code}`,
      stage: found.claim.stage,
      summary: `Callback requested (${ClaimsStore.CALLBACK_TOPICS[args.topic]}, ${ClaimsStore.CALLBACK_WINDOWS[args.window]}). The claim is at the stage "${found.claim.stage}".`,
    };
  }
}
