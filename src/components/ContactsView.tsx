import { useState, useMemo } from "react";
import type { Contact, Segment } from "../utils/types";
import { t } from "../utils/i18n";
import {
  deleteContact,
  clearContacts,
  exportToCSV,
  downloadFile,
  saveContacts,
} from "../utils/storage";

interface ContactsViewProps {
  contacts: Contact[];
  segments: Segment[];
  onContactsChange: (contacts: Contact[]) => void;
}

export const ContactsView = ({
  contacts,
  segments,
  onContactsChange,
}: ContactsViewProps) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [filterGroup, setFilterGroup] = useState<string>("");

  const groups = useMemo(
    () => Array.from(new Set(contacts.map((c) => c.groupName).filter(Boolean))),
    [contacts]
  );

  const filtered = useMemo(() => {
    return contacts.filter((c) => {
      const matchesSearch =
        !searchQuery ||
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.phone.includes(searchQuery);
      const matchesGroup = !filterGroup || c.groupName === filterGroup;
      return matchesSearch && matchesGroup;
    });
  }, [contacts, searchQuery, filterGroup]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const selectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((c) => c.id)));
    }
  };

  const handleDelete = async () => {
    for (const id of selectedIds) {
      await deleteContact(id);
    }
    const remaining = contacts.filter((c) => !selectedIds.has(c.id));
    onContactsChange(remaining);
    setSelectedIds(new Set());
  };

  const handleExportCSV = () => {
    const toExport = selectedIds.size > 0
      ? contacts.filter((c) => selectedIds.has(c.id))
      : filtered;
    const csv = exportToCSV(toExport);
    downloadFile(csv, "bulkplus_contacts.csv", "text/csv;charset=utf-8");
  };

  const handleClearAll = async () => {
    await clearContacts();
    onContactsChange([]);
    setSelectedIds(new Set());
  };

  const handleImport = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      const text = await file.text();
      const lines = text.split("\n").slice(1); // skip header
      const imported: Contact[] = lines
        .filter((l) => l.trim())
        .map((line) => {
          const parts = line.match(/(?:"[^"]*"|[^,])+/g) || [];
          const name = (parts[0] || "").replace(/"/g, "").trim();
          const phone = (parts[1] || "").replace(/"/g, "").trim();
          const group = (parts[2] || "").replace(/"/g, "").trim();
          return {
            id: `import-${Date.now()}-${Math.random().toString(36).slice(2)}`,
            phone,
            name,
            groupName: group,
            segments: [],
            extractedAt: Date.now(),
          };
        });

      await saveContacts(imported);
      onContactsChange([...contacts, ...imported]);
    };
    input.click();
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black text-text-primary">
          {t("contacts")}
        </h2>
        <span className="bp-badge bg-primary/10 text-primary">
          {contacts.length}
        </span>
      </div>

      {/* Search & Filter */}
      <div className="space-y-2">
        <input
          type="text"
          placeholder={t("search")}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="bp-input"
        />
        {groups.length > 0 && (
          <select
            value={filterGroup}
            onChange={(e) => setFilterGroup(e.target.value)}
            className="bp-input"
          >
            <option value="">{t("selectGroups")}</option>
            {groups.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2 flex-wrap">
        <button onClick={selectAll} className="bp-btn bp-btn-ghost text-[11px] border border-gray-200">
          {selectedIds.size === filtered.length ? t("deselectAll") : t("selectAll")}
        </button>
        <button onClick={handleExportCSV} className="bp-btn bp-btn-ghost text-[11px] border border-gray-200">
          {t("exportCSV")}
        </button>
        <button onClick={handleImport} className="bp-btn bp-btn-ghost text-[11px] border border-gray-200">
          {t("importContacts")}
        </button>
        {selectedIds.size > 0 && (
          <button onClick={handleDelete} className="bp-btn bp-btn-danger text-[11px]">
            {t("delete")} ({selectedIds.size})
          </button>
        )}
        {contacts.length > 0 && (
          <button onClick={handleClearAll} className="bp-btn bp-btn-ghost text-[11px] text-danger border border-danger/30">
            {t("delete")} {t("selectAll")}
          </button>
        )}
      </div>

      {/* Contact List */}
      <div className="space-y-1 max-h-[50vh] overflow-y-auto">
        {filtered.map((contact) => (
          <div
            key={contact.id}
            className={`flex items-center gap-3 p-2.5 rounded-xl cursor-pointer transition-colors ${
              selectedIds.has(contact.id) ? "bg-primary/10" : "hover:bg-gray-50"
            }`}
            onClick={() => toggleSelect(contact.id)}
          >
            {/* Checkbox */}
            <div
              className={`w-5 h-5 rounded-lg border-2 flex items-center justify-center flex-shrink-0 transition-colors ${
                selectedIds.has(contact.id)
                  ? "bg-primary border-primary text-white"
                  : "border-gray-300"
              }`}
            >
              {selectedIds.has(contact.id) && (
                <span className="text-xs">✓</span>
              )}
            </div>

            {/* Avatar */}
            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-500 flex-shrink-0">
              {(contact.name || "?")[0].toUpperCase()}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold truncate">{contact.name}</div>
              <div className="text-[10px] text-text-secondary truncate">
                {contact.phone}
                {contact.groupName && ` · ${contact.groupName}`}
              </div>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-6 text-text-secondary text-xs">
          {t("noContacts")}
        </div>
      )}
    </div>
  );
};
