import type { CampaignSettings, Language } from "../utils/types";
import { t } from "../utils/i18n";
import { saveSettings } from "../utils/storage";

interface SettingsViewProps {
  settings: CampaignSettings;
  onSettingsChange: (settings: CampaignSettings) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
}

export const SettingsView = ({
  settings,
  onSettingsChange,
  language,
  onLanguageChange,
}: SettingsViewProps) => {
  const updateSetting = async <K extends keyof CampaignSettings>(
    key: K,
    value: CampaignSettings[K]
  ) => {
    const updated = { ...settings, [key]: value };
    onSettingsChange(updated);
    await saveSettings(updated);
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-black text-text-primary">
        {t("settings")}
      </h2>

      {/* Language */}
      <div className="bp-card space-y-2">
        <h3 className="text-sm font-bold">{t("language")}</h3>
        <div className="flex gap-2">
          <button
            onClick={() => onLanguageChange("en")}
            className={`bp-btn text-xs flex-1 ${
              language === "en" ? "bp-btn-primary" : "bp-btn-ghost border border-gray-200"
            }`}
          >
            {t("english")}
          </button>
          <button
            onClick={() => onLanguageChange("ar")}
            className={`bp-btn text-xs flex-1 ${
              language === "ar" ? "bp-btn-primary" : "bp-btn-ghost border border-gray-200"
            }`}
          >
            {t("arabic")}
          </button>
        </div>
      </div>

      {/* Delay Settings */}
      <div className="bp-card space-y-3">
        <h3 className="text-sm font-bold">{t("delay")}</h3>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-[10px] font-bold text-text-secondary block mb-1">
              {t("minDelay")}
            </label>
            <input
              type="number"
              value={settings.minDelay}
              onChange={(e) =>
                updateSetting("minDelay", Math.max(1, parseInt(e.target.value) || 1))
              }
              min={1}
              className="bp-input"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-text-secondary block mb-1">
              {t("maxDelay")}
            </label>
            <input
              type="number"
              value={settings.maxDelay}
              onChange={(e) =>
                updateSetting("maxDelay", Math.max(settings.minDelay, parseInt(e.target.value) || 5))
              }
              min={1}
              className="bp-input"
            />
          </div>
        </div>
      </div>

      {/* Daily Limit */}
      <div className="bp-card space-y-2">
        <h3 className="text-sm font-bold">{t("dailyLimit")}</h3>
        <input
          type="number"
          value={settings.dailyLimit}
          onChange={(e) =>
            updateSetting("dailyLimit", Math.max(1, parseInt(e.target.value) || 50))
          }
          min={1}
          max={1000}
          className="bp-input"
        />
        <p className="text-[10px] text-text-secondary">
          {t("antibanWarning")}
        </p>
      </div>

      {/* Personalization & Smart Features */}
      <div className="bp-card space-y-3">
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            className={`w-10 h-6 rounded-full relative transition-colors ${
              settings.personalizeByName ? "bg-primary" : "bg-gray-300"
            }`}
            onClick={() =>
              updateSetting("personalizeByName", !settings.personalizeByName)
            }
          >
            <div
              className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all shadow ${
                settings.personalizeByName ? "left-5" : "left-1"
              }`}
            />
          </div>
          <span className="text-sm font-bold">
            [Name] {t("templates")}
          </span>
        </label>
        
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            className={`w-10 h-6 rounded-full relative transition-colors ${
              settings.smartSigns ? "bg-primary" : "bg-gray-300"
            }`}
            onClick={() =>
              updateSetting("smartSigns", !settings.smartSigns)
            }
          >
            <div
              className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all shadow ${
                settings.smartSigns ? "left-5" : "left-1"
              }`}
            />
          </div>
          <div>
            <span className="text-sm font-bold block">Smart Signs (MM, M Mahdy)</span>
            <span className="text-[10px] text-text-secondary">Suggests abbreviations for names. Warnings for single-word names.</span>
          </div>
        </label>

        <label className="flex items-center gap-3 cursor-pointer">
          <div
            className={`w-10 h-6 rounded-full relative transition-colors ${
              settings.invisibleChars ? "bg-primary" : "bg-gray-300"
            }`}
            onClick={() =>
              updateSetting("invisibleChars", !settings.invisibleChars)
            }
          >
            <div
              className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all shadow ${
                settings.invisibleChars ? "left-5" : "left-1"
              }`}
            />
          </div>
          <div>
            <span className="text-sm font-bold block">Invisible Anti-ban Chars</span>
            <span className="text-[10px] text-text-secondary">Injects hidden characters to make each message slightly unique.</span>
          </div>
        </label>

        <label className="flex items-center gap-3 cursor-pointer">
          <div
            className={`w-10 h-6 rounded-full relative transition-colors ${
              settings.spintax ? "bg-primary" : "bg-gray-300"
            }`}
            onClick={() =>
              updateSetting("spintax", !settings.spintax)
            }
          >
            <div
              className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all shadow ${
                settings.spintax ? "left-5" : "left-1"
              }`}
            />
          </div>
          <div>
            <span className="text-sm font-bold block">Spintax (e.g., {"{Hi|Hello}"})</span>
            <span className="text-[10px] text-text-secondary">Randomly picks words matching the spin format.</span>
          </div>
        </label>
      </div>

      {/* Support */}
      <div className="bp-card text-center">
        <p className="text-xs text-text-secondary">
          Bulk+ {t("version")} 1.0.0
        </p>
        <button className="bp-btn bp-btn-ghost text-xs mt-2 text-primary font-bold">
          {t("support")}
        </button>
      </div>
    </div>
  );
};
