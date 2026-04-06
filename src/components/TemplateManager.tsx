import { useState } from "react";
import type { Template } from "../utils/types";
import { t } from "../utils/i18n";
import { saveTemplate, deleteTemplate as deleteTemplateFn } from "../utils/storage";

interface TemplateManagerProps {
  templates: Template[];
  onTemplatesChange: (templates: Template[]) => void;
}

export const TemplateManager = ({
  templates,
  onTemplatesChange,
}: TemplateManagerProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [name, setName] = useState("");
  const [body, setBody] = useState("");

  const handleNew = () => {
    setEditingTemplate(null);
    setName("");
    setBody("");
    setIsEditing(true);
  };

  const handleEdit = (tmpl: Template) => {
    setEditingTemplate(tmpl);
    setName(tmpl.name);
    setBody(tmpl.body);
    setIsEditing(true);
  };

  const handleSave = async () => {
    if (!name.trim() || !body.trim()) return;

    const template: Template = editingTemplate
      ? { ...editingTemplate, name, body, updatedAt: Date.now() }
      : {
          id: `tmpl-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          name,
          body,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };

    await saveTemplate(template);

    if (editingTemplate) {
      onTemplatesChange(
        templates.map((t) => (t.id === template.id ? template : t))
      );
    } else {
      onTemplatesChange([...templates, template]);
    }

    setIsEditing(false);
  };

  const handleDelete = async (id: string) => {
    await deleteTemplateFn(id);
    onTemplatesChange(templates.filter((t) => t.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-black text-text-primary">
          {t("templates")}
        </h2>
        <button onClick={handleNew} className="bp-btn bp-btn-primary text-xs">
          + {t("createTemplate")}
        </button>
      </div>

      {/* Edit Form */}
      {isEditing && (
        <div className="bp-card space-y-3">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t("templateName")}
            className="bp-input"
          />
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={t("templateBody")}
            className="bp-input min-h-[80px] resize-y"
            rows={4}
          />
          <p className="text-[10px] text-text-secondary">
            Variables: [Name], [Phone], [Group]
          </p>
          <div className="flex gap-2">
            <button onClick={handleSave} className="bp-btn bp-btn-primary text-xs flex-1">
              {t("save")}
            </button>
            <button
              onClick={() => setIsEditing(false)}
              className="bp-btn bp-btn-ghost text-xs border border-gray-200 flex-1"
            >
              {t("cancel")}
            </button>
          </div>
        </div>
      )}

      {/* Template List */}
      <div className="space-y-2">
        {templates.map((tmpl) => (
          <div key={tmpl.id} className="bp-card">
            <div className="flex items-start justify-between mb-2">
              <h4 className="text-sm font-bold">{tmpl.name}</h4>
              <div className="flex gap-1">
                <button
                  onClick={() => handleEdit(tmpl)}
                  className="text-xs text-primary font-bold"
                >
                  {t("editTemplate")}
                </button>
                <button
                  onClick={() => handleDelete(tmpl.id)}
                  className="text-xs text-danger font-bold ml-2"
                >
                  {t("delete")}
                </button>
              </div>
            </div>
            <p className="text-xs text-text-secondary whitespace-pre-wrap line-clamp-3">
              {tmpl.body}
            </p>
          </div>
        ))}

        {templates.length === 0 && !isEditing && (
          <div className="text-center py-8 text-text-secondary">
            <div className="text-3xl mb-2">📝</div>
            <p className="text-xs font-medium">{t("createTemplate")}</p>
          </div>
        )}
      </div>
    </div>
  );
};
