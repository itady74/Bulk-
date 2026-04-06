import { useState } from "react";
import type { Contact, Segment } from "../utils/types";
import { t } from "../utils/i18n";
import { saveSegment, deleteSegment as deleteSegmentFn, saveContacts } from "../utils/storage";

interface SegmentsViewProps {
  segments: Segment[];
  contacts: Contact[];
  onSegmentsChange: (segments: Segment[]) => void;
}

const COLORS = [
  "#58cc02", "#ce82ff", "#ffc800", "#ff4b4b", "#1cb0f6",
  "#ff9600", "#a560e8", "#2bb8a4", "#ff86d0",
];

export const SegmentsView = ({
  segments,
  contacts,
  onSegmentsChange,
}: SegmentsViewProps) => {
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const [color, setColor] = useState(COLORS[0]);

  const handleCreate = async () => {
    if (!name.trim()) return;

    const segment: Segment = {
      id: `seg-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      name,
      color,
      contactIds: [],
      createdAt: Date.now(),
    };

    await saveSegment(segment);
    onSegmentsChange([...segments, segment]);
    setName("");
    setIsCreating(false);
  };

  const handleDelete = async (id: string) => {
    await deleteSegmentFn(id);
    onSegmentsChange(segments.filter((s) => s.id !== id));
  };

  const getContactCount = (segment: Segment) => {
    return contacts.filter((c) => c.segments.includes(segment.id)).length;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black text-text-primary">
          {t("segments")}
        </h2>
        <button
          onClick={() => setIsCreating(true)}
          className="bp-btn bp-btn-primary text-xs"
        >
          + {t("createSegment")}
        </button>
      </div>

      {/* Create Form */}
      {isCreating && (
        <div className="bp-card space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("segmentName")}
            className="bp-input"
          />

          {/* Color Picker */}
          <div className="flex gap-2 flex-wrap">
            {COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-7 h-7 rounded-full border-2 transition-transform ${
                  color === c ? "scale-125 border-gray-800" : "border-transparent"
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>

          <div className="flex gap-2">
            <button onClick={handleCreate} className="bp-btn bp-btn-primary text-xs flex-1">
              {t("save")}
            </button>
            <button
              onClick={() => setIsCreating(false)}
              className="bp-btn bp-btn-ghost text-xs border border-gray-200 flex-1"
            >
              {t("cancel")}
            </button>
          </div>
        </div>
      )}

      {/* Segments List */}
      <div className="space-y-2">
        {segments.map((segment) => (
          <div key={segment.id} className="bp-card flex items-center gap-3">
            <div
              className="w-4 h-4 rounded-full flex-shrink-0"
              style={{ backgroundColor: segment.color }}
            />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-bold truncate">{segment.name}</div>
              <div className="text-[10px] text-text-secondary">
                {getContactCount(segment)} {t("contacts").toLowerCase()}
              </div>
            </div>
            <button
              onClick={() => handleDelete(segment.id)}
              className="text-xs text-danger font-bold"
            >
              {t("delete")}
            </button>
          </div>
        ))}

        {segments.length === 0 && !isCreating && (
          <div className="text-center py-8 text-text-secondary">
            <div className="text-3xl mb-2">🏷️</div>
            <p className="text-xs font-medium">{t("createSegment")}</p>
          </div>
        )}
      </div>
    </div>
  );
};
