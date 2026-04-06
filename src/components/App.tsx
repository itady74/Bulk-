import { useState, useEffect, useCallback } from "react";
import type { AppView, Language, Contact, Template, Segment, CampaignSettings } from "../utils/types";
import { t, setLanguage, getLanguage, saveLanguage, initLanguage } from "../utils/i18n";
import { getAllContacts, saveContacts, getAllTemplates, getAllSegments, getSettings } from "../utils/storage";
import { Sidebar } from "./Sidebar";
import { Dashboard } from "./Dashboard";
import { ContactsView } from "./ContactsView";
import { CampaignView } from "./CampaignView";
import { TemplateManager } from "./TemplateManager";
import { SegmentsView } from "./SegmentsView";
import { SettingsView } from "./SettingsView";
import { ActionBar } from "./ActionBar";

export const App = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<AppView>("dashboard");
  const [lang, setLang] = useState<Language>(getLanguage());
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [segments, setSegments] = useState<Segment[]>([]);
  const [settings, setSettingsState] = useState<CampaignSettings>({
    minDelay: 5,
    maxDelay: 15,
    dailyLimit: 200,
    personalizeByName: true,
    smartSigns: false,
    invisibleChars: false,
    spintax: false,
  });
  const [, setTick] = useState(0);

  // Force re-render on language change
  const forceUpdate = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    initLanguage().then(() => {
      setLang(getLanguage());
      forceUpdate();
    });
    loadData();
  }, [forceUpdate]);

  const loadData = async () => {
    const [c, t, s, st] = await Promise.all([
      getAllContacts(),
      getAllTemplates(),
      getAllSegments(),
      getSettings(),
    ]);
    setContacts(c);
    setTemplates(t);
    setSegments(s);
    setSettingsState(st);
  };

  const handleLanguageChange = async (newLang: Language) => {
    await saveLanguage(newLang);
    setLang(newLang);
    setLanguage(newLang);
    forceUpdate();
  };

  const handleExtract = async (newContacts: Contact[]) => {
    await saveContacts(newContacts);
    setContacts((prev) => {
      const existing = new Set(prev.map((c) => c.phone));
      const unique = newContacts.filter((c) => !existing.has(c.phone));
      return [...prev, ...unique];
    });
  };

  const toggleSidebar = () => setIsOpen(!isOpen);

  const renderView = () => {
    switch (view) {
      case "dashboard":
        return <Dashboard contacts={contacts} />;
      case "contacts":
        return (
          <ContactsView
            contacts={contacts}
            segments={segments}
            onContactsChange={setContacts}
          />
        );
      case "campaigns":
        return (
          <CampaignView
            contacts={contacts}
            templates={templates}
            segments={segments}
            settings={settings}
          />
        );
      case "templates":
        return (
          <TemplateManager
            templates={templates}
            onTemplatesChange={setTemplates}
          />
        );
      case "segments":
        return (
          <SegmentsView
            segments={segments}
            contacts={contacts}
            onSegmentsChange={setSegments}
          />
        );
      case "settings":
        return (
          <SettingsView
            settings={settings}
            onSettingsChange={setSettingsState}
            language={lang}
            onLanguageChange={handleLanguageChange}
          />
        );
    }
  };

  return (
    <div style={{ pointerEvents: "auto" }}>
      {/* Floating toggle button */}
      <button
        onClick={toggleSidebar}
        className="fixed top-4 right-4 z-[10001] bp-btn bp-btn-primary shadow-lg"
        style={{ borderRadius: "50%", width: 48, height: 48, padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
        title="Bulk+"
      >
        <span className="text-xl font-black">B+</span>
      </button>

      {/* Sidebar Panel */}
      {isOpen && (
        <div className="fixed inset-0 z-[10000]" onClick={(e) => {
          if (e.target === e.currentTarget) setIsOpen(false);
        }}>
          <div
            className="bp-sidebar-enter fixed top-0 right-0 h-full bg-white shadow-2xl flex"
            style={{ width: 380 }}
            dir={lang === "ar" ? "rtl" : "ltr"}
          >
            {/* Navigation */}
            <Sidebar currentView={view} onNavigate={setView} />

            {/* Main content */}
            <div className="flex-1 flex flex-col overflow-hidden">
              {/* Action Bar */}
              <ActionBar onExtract={handleExtract} />

              {/* View content */}
              <div className="flex-1 overflow-y-auto p-4">
                {renderView()}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
