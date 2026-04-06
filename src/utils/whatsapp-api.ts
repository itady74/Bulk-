/**
 * WhatsApp Web DOM interaction layer.
 * Uses resilient attribute-based selectors to survive class name changes.
 * Falls back to multiple selector strategies.
 */

import type { Contact, SendMessagePayload } from "./types";

// --- Selector Strategies ---
// WhatsApp Web uses dynamic class names. We target stable attributes
// and DOM structure patterns instead of class names.

const Selectors = {
  /** The main app wrapper */
  appWrapper: '[tabindex="-1"].app-wrapper-web, [data-testid="app-wrapper"]',
  /** Chat list panel */
  chatList: '[data-testid="chat-list"], [aria-label="Chat list"]',
  /** Group info panel header */
  groupHeader: "header",
  /** Participants list in group info */
  participantsList:
    '[data-testid="participants-section"], [data-testid="group-info-participants-section"]',
  /** Individual participant row */
  participantRow:
    '[data-testid="cell-frame-container"], [data-testid="contact-info-contact-row"]',
  /** Conversation panel */
  conversation: '[data-testid="conversation-panel"]',
  /** Message input box */
  messageInput:
    '[data-testid="conversation-compose-box-input"], [contenteditable="true"][data-tab="10"]',
  /** Send button */
  sendButton: '[data-testid="send"], [aria-label="Send"]',
  /** Attachment button */
  attachButton:
    '[data-testid="attach-button"], [data-testid="clip"], [aria-label="Attach"]',
  /** Search input */
  searchInput:
    '[data-testid="chat-list-search"], [data-testid="search-input"]',
  /** Group name in header */
  chatHeaderTitle:
    '[data-testid="conversation-info-header-chat-title"], header span[dir="auto"]',
};

/** Wait for an element matching selector to appear in DOM */
const waitForElement = (
  selector: string,
  timeout = 10000
): Promise<Element | null> => {
  return new Promise((resolve) => {
    const existing = document.querySelector(selector);
    if (existing) return resolve(existing);

    const observer = new MutationObserver(() => {
      const el = document.querySelector(selector);
      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true });

    setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeout);
  });
};

/** Small random delay to mimic human typing */
const humanDelay = (minMs: number, maxMs: number): Promise<void> => {
  const ms = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
  return new Promise((resolve) => setTimeout(resolve, ms));
};

/** Generate a unique ID */
const uid = (): string =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

// --- Public API ---

/**
 * Extract all participants from the currently open group chat.
 * Must have the group info panel open or the group chat selected.
 */
export const extractGroupContacts = async (): Promise<Contact[]> => {
  const contacts: Contact[] = [];

  // Get group name from header
  const headerEl = document.querySelector(Selectors.chatHeaderTitle);
  const groupName = headerEl?.textContent?.trim() || "Unknown Group";

  // Try to open group info by clicking the header
  const header = document.querySelector(
    '[data-testid="conversation-header"], header'
  );
  if (header) {
    (header as HTMLElement).click();
    await humanDelay(800, 1500);
  }

  // Wait for participants section
  await waitForElement(Selectors.participantsList, 5000);
  await humanDelay(500, 1000);

  // Scroll through participants to load all
  const participantsContainer = document.querySelector(
    Selectors.participantsList
  );
  if (participantsContainer) {
    const scrollable =
      participantsContainer.closest('[data-testid="group-info-drawer"]') ||
      participantsContainer.parentElement;
    if (scrollable) {
      // Scroll to load all participants
      for (let i = 0; i < 20; i++) {
        scrollable.scrollTop = scrollable.scrollHeight;
        await humanDelay(300, 600);
        if (
          scrollable.scrollTop + scrollable.clientHeight >=
          scrollable.scrollHeight - 50
        ) {
          break;
        }
      }
    }
  }

  // Extract participant data
  const rows = document.querySelectorAll(Selectors.participantRow);
  rows.forEach((row) => {
    const nameEl = row.querySelector('span[dir="auto"]');
    const name = nameEl?.textContent?.trim() || "";

    // Phone can be in the name span (for unsaved contacts) or
    // in a secondary span. We look for phone number patterns.
    let phone = "";

    // Check if name itself is a phone number
    const phonePattern = /[\+]?[\d\s\-\(\)]{7,}/;
    if (phonePattern.test(name)) {
      phone = name.replace(/[\s\-\(\)]/g, "");
    }

    // Look for phone in other spans
    const spans = row.querySelectorAll("span");
    spans.forEach((span) => {
      const text = span.textContent?.trim() || "";
      if (phonePattern.test(text) && text !== name) {
        phone = text.replace(/[\s\-\(\)]/g, "");
      }
    });

    // Also check data attributes
    const dataJid =
      row.getAttribute("data-jid") ||
      row.querySelector("[data-jid]")?.getAttribute("data-jid");
    if (dataJid && dataJid.includes("@")) {
      const jidPhone = dataJid.split("@")[0];
      if (/^\d+$/.test(jidPhone)) {
        phone = "+" + jidPhone;
      }
    }

    if (name || phone) {
      contacts.push({
        id: uid(),
        phone: phone || "",
        name: name || phone,
        groupName,
        segments: [],
        extractedAt: Date.now(),
      });
    }
  });

  return contacts;
};

/**
 * Extract contacts from the currently visible chat list.
 */
export const extractChatListContacts = async (): Promise<Contact[]> => {
  const contacts: Contact[] = [];

  const chatList = document.querySelector(Selectors.chatList);
  if (!chatList) return contacts;

  const chatRows = chatList.querySelectorAll(
    '[data-testid="cell-frame-container"], [data-testid="list-item"]'
  );

  chatRows.forEach((row) => {
    const nameEl = row.querySelector('span[dir="auto"]');
    const name = nameEl?.textContent?.trim() || "";

    const dataJid =
      row.getAttribute("data-jid") ||
      row.querySelector("[data-jid]")?.getAttribute("data-jid");
    let phone = "";
    if (dataJid && dataJid.includes("@s.whatsapp.net")) {
      phone = "+" + dataJid.split("@")[0];
    }

    if (name && phone) {
      contacts.push({
        id: uid(),
        phone,
        name,
        segments: [],
        extractedAt: Date.now(),
      });
    }
  });

  return contacts;
};

/**
 * Open a chat by phone number using WhatsApp Web's search.
 */
export const openChat = async (phone: string): Promise<boolean> => {
  // Clean phone number
  const cleanPhone = phone.replace(/[^\d+]/g, "").replace(/^\+/, "");

  // Use the wa.me deep link strategy via the search box
  const searchInput = (await waitForElement(
    Selectors.searchInput,
    5000
  )) as HTMLElement | null;
  if (!searchInput) return false;

  searchInput.click();
  await humanDelay(300, 500);

  // Clear existing text and type the phone number
  searchInput.focus();
  document.execCommand("selectAll");
  document.execCommand("insertText", false, cleanPhone);
  await humanDelay(1000, 2000);

  // Click the first matching result
  const firstResult = await waitForElement(
    `[data-testid="cell-frame-container"]`,
    5000
  );
  if (firstResult) {
    (firstResult as HTMLElement).click();
    await humanDelay(500, 1000);
    return true;
  }

  return false;
};

/**
 * Type and send a text message in the currently open chat.
 */
export const sendTextMessage = async (text: string): Promise<boolean> => {
  const input = (await waitForElement(
    Selectors.messageInput,
    5000
  )) as HTMLElement | null;
  if (!input) return false;

  // Focus and type the message
  input.focus();
  await humanDelay(200, 400);

  // Use execCommand to properly trigger React's change detection
  document.execCommand("insertText", false, text);
  await humanDelay(300, 600);

  // Click send
  const sendBtn = (await waitForElement(
    Selectors.sendButton,
    3000
  )) as HTMLElement | null;
  if (sendBtn) {
    sendBtn.click();
    await humanDelay(200, 500);
    return true;
  }

  // Fallback: press Enter
  input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await humanDelay(200, 500);
  return true;
};

/**
 * Send a complete message (text + optional media) to a specific phone number.
 */
export const sendMessage = async (
  payload: SendMessagePayload
): Promise<boolean> => {
  const chatOpened = await openChat(payload.phone);
  if (!chatOpened) return false;

  await humanDelay(500, 1000);

  // If media is attached, handle media sending
  if (payload.mediaType && payload.mediaData) {
    const attached = await attachMedia(
      payload.mediaData,
      payload.mediaFileName || "file"
    );
    if (!attached) return false;
    await humanDelay(500, 1000);
  }

  // Personalize message
  return sendTextMessage(payload.message);
};

/**
 * Attach media by simulating file input.
 */
const attachMedia = async (
  dataUrl: string,
  fileName: string
): Promise<boolean> => {
  const attachBtn = (await waitForElement(
    Selectors.attachButton,
    3000
  )) as HTMLElement | null;
  if (!attachBtn) return false;

  attachBtn.click();
  await humanDelay(500, 1000);

  // Find the file input that appears after clicking attach
  const fileInput = document.querySelector(
    'input[type="file"]'
  ) as HTMLInputElement | null;
  if (!fileInput) return false;

  // Convert data URL to File
  const response = await fetch(dataUrl);
  const blob = await response.blob();
  const file = new File([blob], fileName, { type: blob.type });

  // Create a DataTransfer to set files
  const dt = new DataTransfer();
  dt.items.add(file);
  fileInput.files = dt.files;

  // Trigger change event
  fileInput.dispatchEvent(new Event("change", { bubbles: true }));
  await humanDelay(1000, 2000);

  return true;
};

/**
 * Get the injection point for the Bulk+ action bar.
 */
export const getInjectionPoint = (): Element | null => {
  return document.querySelector(Selectors.appWrapper);
};

/**
 * Check if we're on WhatsApp Web and it's loaded.
 */
export const isWhatsAppReady = (): boolean => {
  return !!document.querySelector(Selectors.appWrapper);
};
