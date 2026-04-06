/**
 * Bulk Message Sending Engine
 * Handles throttled, personalized message dispatch with anti-ban measures.
 */

import type {
  Campaign,
  CampaignSettings,
  Contact,
  SendMessagePayload,
} from "../utils/types";
import { sendMessage } from "../utils/whatsapp-api";

export interface SenderCallbacks {
  onProgress: (sent: number, failed: number, total: number) => void;
  onComplete: (sent: number, failed: number) => void;
  onError: (error: string) => void;
  onMessageSent: (contactId: string, success: boolean) => void;
}

let isRunning = false;
let isPaused = false;
let shouldStop = false;

/** Randomized delay between messages to mimic human behavior */
const getRandomDelay = (min: number, max: number): number => {
  return Math.floor(Math.random() * (max - min + 1) + min) * 1000;
};

/** Process Spintax like {Hello|Hi} */
const processSpintax = (text: string): string => {
  return text.replace(/\{([^{}]+)\}/g, (match, contents) => {
    const parts = contents.split('|');
    return parts[Math.floor(Math.random() * parts.length)];
  });
};

/** Generate Smart Sign from name */
const generateSmartSign = (name: string): string => {
  if (!name) return "";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return name; // Warning: only one name
  const rand = Math.random();
  if (rand < 0.33) return `${parts[0][0].toUpperCase()}${parts[1][0].toUpperCase()}`; // MM
  if (rand < 0.66) return `${parts[0][0].toUpperCase()} ${parts[1]}`; // M Mahdy
  return `${parts[0]} ${parts[1][0].toUpperCase()}`; // Mohtady M
};

/** Inject invisible characters for anti-ban */
const insertInvisibleChars = (text: string): string => {
  const invisibles = ['\u200B', '\u200C', '\u200D'];
  return text.split('').map(char => {
    // 5% chance to insert an invisible char right after this character
    return Math.random() < 0.05 ? char + invisibles[Math.floor(Math.random() * invisibles.length)] : char;
  }).join('');
};

/** Personalize message with contact data and smart features */
const personalizeMessage = (
  template: string,
  contact: Contact,
  settings: CampaignSettings
): string => {
  let msg = template;
  
  if (settings.spintax) {
    msg = processSpintax(msg);
  }

  let finalName = contact.name || "";
  if (settings.smartSigns && finalName) {
    finalName = generateSmartSign(finalName);
  }

  // Replace standard variables
  msg = msg.replace(/\[Name\]/gi, finalName);
  msg = msg.replace(/\[Phone\]/gi, contact.phone || "");
  msg = msg.replace(/\[Group\]/gi, contact.groupName || "");

  if (settings.invisibleChars) {
    msg = insertInvisibleChars(msg);
  }

  return msg;
};

/** Check daily sending limit */
const checkDailyLimit = async (limit: number): Promise<boolean> => {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: "GET_DAILY_COUNT" },
      (response) => {
        resolve((response?.count || 0) < limit);
      }
    );
  });
};

/** Increment daily counter */
const incrementDailyCount = (): Promise<number> => {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(
      { type: "INCREMENT_DAILY_COUNT" },
      (response) => {
        resolve(response?.count || 0);
      }
    );
  });
};

/**
 * Start a bulk sending campaign.
 */
export const startCampaign = async (
  contacts: Contact[],
  messageTemplate: string,
  settings: CampaignSettings,
  callbacks: SenderCallbacks,
  mediaData?: { type: string; data: string; fileName: string }
): Promise<void> => {
  if (isRunning) {
    callbacks.onError("A campaign is already running");
    return;
  }

  isRunning = true;
  isPaused = false;
  shouldStop = false;

  let sent = 0;
  let failed = 0;
  const total = contacts.length;

  for (let i = 0; i < contacts.length; i++) {
    // Check stop signal
    if (shouldStop) break;

    // Handle pause
    while (isPaused && !shouldStop) {
      await new Promise((r) => setTimeout(r, 500));
    }
    if (shouldStop) break;

    // Check daily limit
    const withinLimit = await checkDailyLimit(settings.dailyLimit);
    if (!withinLimit) {
      callbacks.onError(
        `Daily sending limit (${settings.dailyLimit}) reached. Campaign paused.`
      );
      isPaused = true;
      while (isPaused && !shouldStop) {
        await new Promise((r) => setTimeout(r, 1000));
      }
      if (shouldStop) break;
    }

    const contact = contacts[i];

    // Personalize the message
    const personalizedMessage = settings.personalizeByName
      ? personalizeMessage(messageTemplate, contact, settings)
      : messageTemplate;

    // Build payload
    const payload: SendMessagePayload = {
      phone: contact.phone,
      message: personalizedMessage,
    };

    if (mediaData) {
      payload.mediaType = mediaData.type as any;
      payload.mediaData = mediaData.data;
      payload.mediaFileName = mediaData.fileName;
    }

    try {
      const success = await sendMessage(payload);
      if (success) {
        sent++;
        await incrementDailyCount();
        callbacks.onMessageSent(contact.id, true);
      } else {
        failed++;
        callbacks.onMessageSent(contact.id, false);
      }
    } catch {
      failed++;
      callbacks.onMessageSent(contact.id, false);
    }

    callbacks.onProgress(sent, failed, total);

    // Anti-ban delay between messages
    if (i < contacts.length - 1) {
      const delay = getRandomDelay(settings.minDelay, settings.maxDelay);
      await new Promise((r) => setTimeout(r, delay));
    }
  }

  isRunning = false;
  callbacks.onComplete(sent, failed);
};

/** Pause the running campaign */
export const pauseCampaign = (): void => {
  isPaused = true;
};

/** Resume a paused campaign */
export const resumeCampaign = (): void => {
  isPaused = false;
};

/** Stop the running campaign */
export const stopCampaign = (): void => {
  shouldStop = true;
  isPaused = false;
};

/** Check if a campaign is currently running */
export const isCampaignRunning = (): boolean => isRunning;

/** Check if a campaign is paused */
export const isCampaignPaused = (): boolean => isPaused;
