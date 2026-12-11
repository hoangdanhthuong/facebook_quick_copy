import { watchSettings } from "../shared/settings.js";
import { createController } from "./event-controller.js";

let initialization;
export function initialize() {
  initialization ??= (async () => {
    const controller = createController();
    await watchSettings(controller.configure);
    chrome.runtime.onMessage.addListener((message, sender) => {
      if (
        sender.id === chrome.runtime.id &&
        message?.type === "copy-selection"
      ) {
        controller.copySelection();
      }
    });
  })();
  return initialization;
}
