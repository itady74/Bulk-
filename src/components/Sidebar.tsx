import type { AppView } from "../utils/types";
import { t } from "../utils/i18n";

interface SidebarProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
}

const navItems: { view: AppView; icon: string; labelKey: string }[] = [
  { view: "dashboard", icon: "📊", labelKey: "dashboard" },
  { view: "contacts", icon: "👥", labelKey: "contacts" },
  { view: "campaigns", icon: "📨", labelKey: "campaigns" },
  { view: "templates", icon: "📝", labelKey: "templates" },
  { view: "segments", icon: "🏷️", labelKey: "segments" },
  { view: "settings", icon: "⚙️", labelKey: "settings" },
];

export const Sidebar = ({ currentView, onNavigate }: SidebarProps) => {
  return (
    <div className="w-16 bg-gray-50 border-r border-gray-200 flex flex-col items-center py-4 gap-1">
      {/* Logo */}
      <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center mb-4" style={{ borderBottom: "3px solid #46a302" }}>
        <span className="text-white font-black text-sm">B+</span>
      </div>

      {/* Nav items */}
      {navItems.map(({ view, icon, labelKey }) => (
        <button
          key={view}
          onClick={() => onNavigate(view)}
          className={`w-12 h-12 rounded-xl flex flex-col items-center justify-center transition-all duration-150 ${
            currentView === view
              ? "bg-primary/10 text-primary"
              : "text-gray-500 hover:bg-gray-100"
          }`}
          title={t(labelKey)}
        >
          <span className="text-lg">{icon}</span>
          <span className="text-[9px] font-bold mt-0.5 leading-none">
            {t(labelKey).slice(0, 6)}
          </span>
        </button>
      ))}
    </div>
  );
};
