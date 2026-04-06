import type { Contact } from "../utils/types";
import { t } from "../utils/i18n";

interface DashboardProps {
  contacts: Contact[];
}

export const Dashboard = ({ contacts }: DashboardProps) => {
  const totalContacts = contacts.length;
  const uniqueGroups = new Set(contacts.map((c) => c.groupName).filter(Boolean)).size;
  const withPhone = contacts.filter((c) => c.phone).length;

  const stats = [
    {
      label: t("totalContacts"),
      value: totalContacts,
      color: "bg-primary/10 text-primary",
      border: "border-primary/20",
    },
    {
      label: t("group"),
      value: uniqueGroups,
      color: "bg-secondary/10 text-secondary",
      border: "border-secondary/20",
    },
    {
      label: t("phone"),
      value: withPhone,
      color: "bg-warning/10 text-yellow-700",
      border: "border-warning/20",
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h2 className="text-lg font-black text-text-primary">
          {t("dashboard")}
        </h2>
        <p className="text-xs text-text-secondary mt-1">
          Bulk+ v1.0.0
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-3">
        {stats.map(({ label, value, color, border }) => (
          <div
            key={label}
            className={`bp-card ${color} ${border} border-2`}
          >
            <div className="text-2xl font-black">{value}</div>
            <div className="text-xs font-bold opacity-70 mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* Recent Groups */}
      {contacts.length > 0 && (
        <div className="bp-card">
          <h3 className="text-sm font-bold text-text-primary mb-3">
            {t("group")}
          </h3>
          <div className="space-y-2">
            {Array.from(new Set(contacts.map((c) => c.groupName).filter(Boolean)))
              .slice(0, 5)
              .map((group) => {
                const count = contacts.filter((c) => c.groupName === group).length;
                return (
                  <div
                    key={group}
                    className="flex items-center justify-between py-1.5 px-3 rounded-lg bg-gray-50"
                  >
                    <span className="text-xs font-semibold truncate">{group}</span>
                    <span className="bp-badge bg-primary/10 text-primary text-[10px]">
                      {count}
                    </span>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Empty State */}
      {contacts.length === 0 && (
        <div className="bp-card text-center py-8">
          <div className="text-4xl mb-3">👥</div>
          <p className="text-sm font-bold text-text-secondary">
            {t("noContacts")}
          </p>
          <p className="text-xs text-text-secondary mt-1 opacity-60">
            {t("extractGroupNumbers")}
          </p>
        </div>
      )}
    </div>
  );
};
