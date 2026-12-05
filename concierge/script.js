import { ConciergeStore } from "./js/concierge-store.js";

/**
 * The concierge page. The errand form, the remove buttons and the assistant all call
 * the same ConciergeStore rules.
 */
export class App {
  static page = null;

  /**
   * A fresh copy of the page state.
   *
   * :return: Plain JSON data.
   */
  static getState() {
    return ConciergeStore.state();
  }

  /**
   * Add an errand through the store and redraw.
   *
   * :param text: The errand.
   * :return: The store's result.
   */
  static addErrand(text) {
    const result = ConciergeStore.addErrand(text);
    App.render(result.ok ? "" : result.reason);
    return result;
  }

  /**
   * Remove an errand through the store and redraw.
   *
   * :param id: The errand id.
   * :return: The store's result.
   */
  static removeErrand(id) {
    const result = ConciergeStore.removeErrand(id);
    App.render(result.ok ? "" : result.reason);
    return result;
  }

  /**
   * Redraw the errand list.
   *
   * :param message: A refusal to show under the form, or "".
   */
  static render(message = "") {
    if (typeof document === "undefined") {
      return;
    }
    const list = document.querySelector("#errand-list");
    list.replaceChildren();
    for (const errand of ConciergeStore.errands) {
      const item = document.createElement("li");
      item.textContent = errand.text + " ";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "secondary";
      button.textContent = "Remove";
      button.addEventListener("click", () => App.removeErrand(errand.id));
      item.append(button);
      list.append(item);
    }
    document.querySelector("#errand-empty").hidden = ConciergeStore.errands.length > 0;
    document.querySelector("#errand-message").textContent = message;
  }

  static start() {
    document.querySelector("#errand-form").addEventListener("submit", (event) => {
      event.preventDefault();
      const input = event.target.elements.text;
      if (App.addErrand(input.value).ok) {
        input.value = "";
      }
    });
    App.render();
  }
}

App.page = App;
if (typeof window !== "undefined" && !App.started) {
  App.started = true;
  App.start();
}
