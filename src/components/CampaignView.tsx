import { useState, useRef, useCallback } from "react";
import type { Contact, Template, Segment, CampaignSettings, MediaType } from "../utils/types";
import { t } from "../utils/i18n";

interface CampaignViewProps {
  contacts: Contact[];
  templates: Template[];
  segments: Segment[];
  settings: CampaignSettings;
}

type CampaignState = "idle" | "running" | "paused" | "completed";

export const CampaignView = ({
  contacts,
  templates,
  segments,
  settings,
}: CampaignViewProps) => {
  const [message, setMessage] = useState("");
  const [selectedContactIds, setSelectedContactIds] = useState<Set<string>>(new Set());
  const [selectedSegment, setSelectedSegment] = useState<string>("");
  const [mediaFile, setMediaFile] = useState<{ type: MediaType; data: string; fileName: string } | null>(null);
  const [campaignState, setCampaignState] = useState<CampaignState>("idle");
  const [progress, setProgress] = useState({ sent: 0, failed: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredContacts = selectedSegment
    ? contacts.filter((c) => c.segments.includes(selectedSegment))
    : contacts;

  const selectedContacts =
    selectedContactIds.size > 0
      ? contacts.filter((c) => selectedContactIds.has(c.id))
      : filteredContacts;

  const handleTemplateSelect = (templateId: string) => {
    const tmpl = templates.find((t) => t.id === templateId);
    if (tmpl) setMessage(tmpl.body);
  };

  const handleMediaAttach = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      let type: MediaType = "document";
      if (file.type.startsWith("image/")) type = "image";
      else if (file.type.startsWith("video/")) type = "video";

      setMediaFile({
        type,
        data: reader.result as string,
        fileName: file.name,
      });
    };
    reader.readAsDataURL(file);
  };

  const handleStart = useCallback(async () => {
    if (!message.trim() || selectedContacts.length === 0) return;

    setCampaignState("running");
    setProgress({ sent: 0, failed: 0, total: selectedContacts.length });

    // Send to content script via background
    chrome.runtime.sendMessage({
      type: "FORWARD_TO_CONTENT",
      payload: {
        type: "START_CAMPAIGN",
        payload: {
          contacts: selectedContacts,
          messageTemplate: message,
          settings,
          mediaData: mediaFile,
        },
      },
    });

    // Listen for progress updates
    const listener = (msg: any) => {
      if (msg.type === "CAMPAIGN_PROGRESS") {
        setProgress(msg.payload);
      } else if (msg.type === "CAMPAIGN_COMPLETE") {
        setProgress((p) => ({ ...p, ...msg.payload }));
        setCampaignState("completed");
        chrome.runtime.onMessage.removeListener(listener);
      } else if (msg.type === "CAMPAIGN_ERROR") {
        setCampaignState("paused");
      }
    };
    chrome.runtime.onMessage.addListener(listener);
  }, [message, selectedContacts, settings, mediaFile]);

  const handlePause = () => {
    chrome.runtime.sendMessage({
      type: "FORWARD_TO_CONTENT",
      payload: { type: "PAUSE_CAMPAIGN" },
    });
    setCampaignState("paused");
  };

  const handleResume = () => {
    chrome.runtime.sendMessage({
      type: "FORWARD_TO_CONTENT",
      payload: { type: "RESUME_CAMPAIGN" },
    });
    setCampaignState("running");
  };

  const handleStop = () => {
    chrome.runtime.sendMessage({
      type: "FORWARD_TO_CONTENT",
      payload: { type: "STOP_CAMPAIGN" },
    });
    setCampaignState("completed");
  };

  const progressPct =
    progress.total > 0
      ? Math.round(((progress.sent + progress.failed) / progress.total) * 100)
      : 0;

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-black text-text-primary">
        {t("campaigns")}
      </h2>

      {/* Campaign Running View */}
      {campaignState !== "idle" && (
        <div className="bp-card space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-bold">{t("campaignProgress")}</span>
            <span
              className={`bp-badge ${
                campaignState === "running"
                  ? "bg-primary/10 text-primary"
                  : campaignState === "paused"
                  ? "bg-warning/10 text-yellow-700"
                  : "bg-gray-100 text-text-secondary"
              }`}
            >
              {campaignState === "running"
                ? t("sending")
                : campaignState === "paused"
                ? t("pending")
                : t("completed")}
            </span>
          </div>

          {/* Progress Bar */}
          <div className="bp-progress">
            <div className="bp-progress-bar" style={{ width: `${progressPct}%` }} />
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-lg font-black text-primary">{progress.sent}</div>
              <div className="text-[10px] font-bold text-text-secondary">{t("sent")}</div>
            </div>
            <div>
              <div className="text-lg font-black text-danger">{progress.failed}</div>
              <div className="text-[10px] font-bold text-text-secondary">{t("failed")}</div>
            </div>
            <div>
              <div className="text-lg font-black text-text-secondary">
                {progress.total - progress.sent - progress.failed}
              </div>
              <div className="text-[10px] font-bold text-text-secondary">{t("pending")}</div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex gap-2">
            {campaignState === "running" && (
              <>
                <button onClick={handlePause} className="bp-btn bp-btn-ghost border border-warning text-warning flex-1 text-xs">
                  {t("stopCampaign")}
                </button>
                <button onClick={handleStop} className="bp-btn bp-btn-danger flex-1 text-xs">
                  {t("cancel")}
                </button>
              </>
            )}
            {campaignState === "paused" && (
              <>
                <button onClick={handleResume} className="bp-btn bp-btn-primary flex-1 text-xs">
                  {t("resumeCampaign")}
                </button>
                <button onClick={handleStop} className="bp-btn bp-btn-danger flex-1 text-xs">
                  {t("cancel")}
                </button>
              </>
            )}
            {campaignState === "completed" && (
              <button
                onClick={() => {
                  setCampaignState("idle");
                  setProgress({ sent: 0, failed: 0, total: 0 });
                }}
                className="bp-btn bp-btn-primary flex-1 text-xs"
              >
                {t("newCampaign")}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Compose View */}
      {campaignState === "idle" && (
        <>
          {/* Target Selection */}
          <div className="bp-card space-y-3">
            <h3 className="text-sm font-bold">{t("selectContacts")}</h3>

            {segments.length > 0 && (
              <select
                value={selectedSegment}
                onChange={(e) => setSelectedSegment(e.target.value)}
                className="bp-input"
              >
                <option value="">{t("selectSegment")}</option>
                {segments.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            )}

            <div className="bp-badge bg-gray-100 text-text-primary">
              {selectedContacts.length} {t("contacts").toLowerCase()} {t("selected").toLowerCase()}
            </div>
          </div>

          {/* Template Selection */}
          {templates.length > 0 && (
            <div className="bp-card space-y-2">
              <h3 className="text-sm font-bold">{t("templates")}</h3>
              <select
                onChange={(e) => handleTemplateSelect(e.target.value)}
                className="bp-input"
                defaultValue=""
              >
                <option value="" disabled>
                  {t("templates")}...
                </option>
                {templates.map((tmpl) => (
                  <option key={tmpl.id} value={tmpl.id}>{tmpl.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Message Composer */}
          <div className="bp-card space-y-3">
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t("messagePlaceholder")}
              className="bp-input min-h-[100px] resize-y"
              rows={4}
            />

            {/* Media attachment */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/mp4,.pdf,.docx"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex gap-2">
              <button onClick={handleMediaAttach} className="bp-btn bp-btn-ghost text-[11px] border border-gray-200">
                {t("addMedia")}
              </button>
              {mediaFile && (
                <div className="bp-badge bg-secondary/10 text-secondary">
                  {mediaFile.type}: {mediaFile.fileName}
                  <button
                    onClick={() => setMediaFile(null)}
                    className="ml-1 text-danger"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Anti-ban warning */}
          <div className="bg-warning/10 border-2 border-warning/20 rounded-xl p-3 text-xs text-yellow-800 font-medium">
            {t("antibanWarning")}
          </div>

          {/* Send Button */}
          <button
            onClick={handleStart}
            disabled={!message.trim() || selectedContacts.length === 0}
            className="bp-btn bp-btn-primary w-full text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {t("sendMessages")} ({selectedContacts.length})
          </button>
        </>
      )}
    </div>
  );
};
