/**
 * Bulk+ Background Service Worker (Manifest V3)
 * Handles message routing, alarms, and campaign state management.
 */

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === "install") {
    // Set default settings on first install
    chrome.storage.local.set({
      bulkplus_lang: "en",
      bulkplus_settings: {
        minDelay: 5,
        maxDelay: 15,
        dailyLimit: 200,
        personalizeByName: true,
      },
      bulkplus_daily_count: 0,
      bulkplus_daily_date: new Date().toDateString(),
    });
  }
});

// Reset daily counter at midnight
chrome.alarms.create("bulkplus_daily_reset", {
  periodInMinutes: 60,
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "bulkplus_daily_reset") {
    chrome.storage.local.get("bulkplus_daily_date", (result) => {
      const today = new Date().toDateString();
      if (result.bulkplus_daily_date !== today) {
        chrome.storage.local.set({
          bulkplus_daily_count: 0,
          bulkplus_daily_date: today,
        });
      }
    });
  }
});

// Message routing between popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { type, payload } = message;

  switch (type) {
    case "OPEN_WHATSAPP": {
      chrome.tabs.create({ url: "https://web.whatsapp.com" });
      sendResponse({ success: true });
      break;
    }

    case "GET_WHATSAPP_TAB": {
      chrome.tabs.query({ url: "https://web.whatsapp.com/*" }, (tabs) => {
        sendResponse({ tab: tabs[0] || null });
      });
      return true; // async response
    }

    case "FORWARD_TO_CONTENT": {
      // Forward message to WhatsApp Web content script
      chrome.tabs.query({ url: "https://web.whatsapp.com/*" }, (tabs) => {
        if (tabs[0]?.id) {
          chrome.tabs.sendMessage(
            tabs[0].id,
            payload,
            (response) => {
              sendResponse(response);
            }
          );
        } else {
          sendResponse({ error: "WhatsApp Web tab not found" });
        }
      });
      return true; // async response
    }

    case "INCREMENT_DAILY_COUNT": {
      chrome.storage.local.get(
        ["bulkplus_daily_count", "bulkplus_daily_date"],
        (result) => {
          const today = new Date().toDateString();
          let count = result.bulkplus_daily_count || 0;
          if (result.bulkplus_daily_date !== today) {
            count = 0;
          }
          count++;
          chrome.storage.local.set({
            bulkplus_daily_count: count,
            bulkplus_daily_date: today,
          });
          sendResponse({ count });
        }
      );
      return true;
    }

    case "GET_DAILY_COUNT": {
      chrome.storage.local.get(
        ["bulkplus_daily_count", "bulkplus_daily_date"],
        (result) => {
          const today = new Date().toDateString();
          if (result.bulkplus_daily_date !== today) {
            sendResponse({ count: 0 });
          } else {
            sendResponse({ count: result.bulkplus_daily_count || 0 });
          }
        }
      );
      return true;
    }
  }
});

// Handle extension icon click — focus or open WhatsApp Web
chrome.action.onClicked.addListener(() => {
  chrome.tabs.query({ url: "https://web.whatsapp.com/*" }, (tabs) => {
    if (tabs[0]) {
      chrome.tabs.update(tabs[0].id!, { active: true });
      chrome.windows.update(tabs[0].windowId!, { focused: true });
    } else {
      chrome.tabs.create({ url: "https://web.whatsapp.com" });
    }
  });
});
