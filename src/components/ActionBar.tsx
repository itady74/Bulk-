import { useState } from "react";
import type { Contact } from "../utils/types";
import { t } from "../utils/i18n";
import { scrapeContacts } from "../content/scraper";

interface ActionBarProps {
  onExtract: (contacts: Contact[]) => void;
}

export const ActionBar = ({ onExtract }: ActionBarProps) => {
  const [isExtracting, setIsExtracting] = useState(false);
  const [lastCount, setLastCount] = useState<number | null>(null);

  const handleExtractGroup = async () => {
    setIsExtracting(true);
    try {
      const contacts = await scrapeContacts("group");
      setLastCount(contacts.length);
      onExtract(contacts);
    } catch (err) {
      console.error("[Bulk+] Extraction error:", err);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleExtractChats = async () => {
    setIsExtracting(true);
    try {
      const contacts = await scrapeContacts("chatlist");
      setLastCount(contacts.length);
      onExtract(contacts);
    } catch (err) {
      console.error("[Bulk+] Extraction error:", err);
    } finally {
      setIsExtracting(false);
    }
  };

  return (
    <div className="px-4 py-3 border-b-2 border-gray-100 space-y-2">
      <div className="flex gap-2">
        <button
          onClick={handleExtractGroup}
          disabled={isExtracting}
          className="bp-btn bp-btn-primary text-xs flex-1"
        >
          {isExtracting ? (
            <span className="animate-pulse">{t("extracting")}</span>
          ) : (
            t("extractGroupNumbers")
          )}
        </button>
        <button
          onClick={handleExtractChats}
          disabled={isExtracting}
          className="bp-btn bp-btn-ghost text-xs border-2 border-gray-200"
          style={{ borderBottomWidth: "4px" }}
        >
          {t("extractContacts")}
        </button>
      </div>

      {lastCount !== null && (
        <div className="bp-badge bg-primary/10 text-primary">
          +{lastCount} {t("contacts").toLowerCase()}
        </div>
      )}
    </div>
  );
};
