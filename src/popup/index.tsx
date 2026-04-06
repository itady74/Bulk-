import { createRoot } from "react-dom/client";
import { useState, useEffect } from "react";
import "../styles/globals.css";
import { initLanguage, t } from "../utils/i18n";

const Popup = () => {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    initLanguage();

    // Check if WhatsApp Web tab exists
    chrome.runtime.sendMessage({ type: "GET_WHATSAPP_TAB" }, (response) => {
      setIsConnected(!!response?.tab);
    });
  }, []);

  const handleOpen = () => {
    chrome.runtime.sendMessage({ type: "OPEN_WHATSAPP" });
    window.close();
  };

  const handleFocus = () => {
    chrome.runtime.sendMessage({ type: "GET_WHATSAPP_TAB" }, (response) => {
      if (response?.tab?.id) {
        chrome.tabs.update(response.tab.id, { active: true });
        window.close();
      }
    });
  };

  return (
    <div className="w-72 p-4 space-y-4" style={{ fontFamily: "'Nunito', sans-serif" }}>
      {/* Header */}
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center"
          style={{ borderBottom: "3px solid #46a302" }}
        >
          <span className="text-white font-black text-sm">B+</span>
        </div>
        <div>
          <h1 className="text-base font-black text-text-primary">Bulk+</h1>
          <p className="text-[10px] text-text-secondary">{t("version")} 1.0.0</p>
        </div>
      </div>

      {/* Status */}
      <div
        className={`bp-card flex items-center gap-2 ${
          isConnected ? "bg-primary/5 border-primary/20" : "bg-gray-50"
        }`}
      >
        <div
          className={`w-2 h-2 rounded-full ${
            isConnected ? "bg-primary" : "bg-gray-400"
          }`}
        />
        <span className="text-xs font-bold">
          {isConnected ? t("statusConnected") : t("statusReady")}
        </span>
      </div>

      {/* Actions */}
      {isConnected ? (
        <button onClick={handleFocus} className="bp-btn bp-btn-primary w-full text-sm">
          {t("openWhatsApp")}
        </button>
      ) : (
        <button onClick={handleOpen} className="bp-btn bp-btn-primary w-full text-sm">
          {t("openWhatsApp")}
        </button>
      )}
    </div>
  );
};

const root = document.getElementById("popup-root");
if (root) {
  initLanguage().then(() => {
    createRoot(root).render(<Popup />);
  });
}
