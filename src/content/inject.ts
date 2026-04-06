/**
 * Content Script Entry Point
 * Injects the Bulk+ React dashboard into WhatsApp Web DOM.
 */

import "../styles/globals.css";
import { createRoot } from "react-dom/client";
import { createElement } from "react";
import { App } from "../components/App";
import { isWhatsAppReady, getInjectionPoint } from "../utils/whatsapp-api";
import { initLanguage } from "../utils/i18n";
import { scrapeContacts } from "./scraper";
import {
  startCampaign,
  pauseCampaign,
  resumeCampaign,
  stopCampaign,
} from "./sender";

// Initialize language
initLanguage();

/** Wait for WhatsApp Web to fully load */
const waitForWhatsApp = (): Promise<void> => {
  return new Promise((resolve) => {
    if (isWhatsAppReady()) return resolve();

    const observer = new MutationObserver(() => {
      if (isWhatsAppReady()) {
        observer.disconnect();
        resolve();
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    // Timeout after 30s
    setTimeout(() => {
      observer.disconnect();
      resolve();
    }, 30000);
  });
};

/** Inject the Bulk+ sidebar into WhatsApp Web */
const injectBulkPlus = (): void => {
  // Prevent double injection
  if (document.getElementById("bulkplus-root")) return;

  const injectionPoint = getInjectionPoint();
  if (!injectionPoint) {
    console.warn("[Bulk+] Could not find injection point");
    return;
  }

  // Create container
  const container = document.createElement("div");
  container.id = "bulkplus-root";
  container.style.cssText = `
    position: fixed;
    top: 0;
    right: 0;
    width: 380px;
    height: 100vh;
    z-index: 10000;
    pointer-events: none;
  `;

  document.body.appendChild(container);

  // Mount React app
  const root = createRoot(container);
  root.render(createElement(App));

  console.log("[Bulk+] Dashboard injected successfully");
};

// Listen for messages from background/popup
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  const { type, payload } = message;

  switch (type) {
    case "EXTRACT_CONTACTS": {
      const mode = payload?.mode || "group";
      scrapeContacts(mode).then((contacts) => {
        sendResponse({ contacts });
      });
      return true;
    }

    case "START_CAMPAIGN": {
      const { contacts, messageTemplate, settings, mediaData } = payload;
      startCampaign(contacts, messageTemplate, settings, {
        onProgress: (sent, failed, total) => {
          chrome.runtime.sendMessage({
            type: "CAMPAIGN_PROGRESS",
            payload: { sent, failed, total },
          });
        },
        onComplete: (sent, failed) => {
          chrome.runtime.sendMessage({
            type: "CAMPAIGN_COMPLETE",
            payload: { sent, failed },
          });
        },
        onError: (error) => {
          chrome.runtime.sendMessage({
            type: "CAMPAIGN_ERROR",
            payload: { error },
          });
        },
        onMessageSent: (contactId, success) => {
          chrome.runtime.sendMessage({
            type: "MESSAGE_SENT",
            payload: { contactId, success },
          });
        },
      }, mediaData);
      sendResponse({ started: true });
      return true;
    }

    case "PAUSE_CAMPAIGN":
      pauseCampaign();
      sendResponse({ paused: true });
      break;

    case "RESUME_CAMPAIGN":
      resumeCampaign();
      sendResponse({ resumed: true });
      break;

    case "STOP_CAMPAIGN":
      stopCampaign();
      sendResponse({ stopped: true });
      break;

    case "PING":
      sendResponse({ pong: true });
      break;
  }
});

// Boot sequence
waitForWhatsApp().then(() => {
  injectBulkPlus();
});
