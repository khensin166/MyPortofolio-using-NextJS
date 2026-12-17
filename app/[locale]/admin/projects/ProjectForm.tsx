import { useState, useEffect } from "react";
import { ClipboardPaste, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import ImageUpload from "@/common/components/elements/ImageUpload";
import { isFormDirty } from "@/common/utils/formatters";

export interface ProjectFormData {
  title: string;
  overview: string;
  description: string;
  features: string[];
  imageSrc: string;
  tags: string[];
  demoUrl: string;
  sourceUrl: string;
  isFeatured: boolean;
  type: string[];
  category: string;
  sourceLang: "en" | "id";
}

interface ProjectFormProps {
  initialData?: any;
  onSubmit: (data: ProjectFormData) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
}

const DEFAULT_CATEGORIES = [
  "Personal Project",
  "Enterprise Project",
  "Internship",
  "Freelance",
  "Landing Page",
  "Open Source",
  "Hackerrank",
];

const DEFAULT_FORM_DATA: ProjectFormData = {
  title: "",
  overview: "",
  description: "",
  features: [],
  imageSrc: "",
  tags: [],
  demoUrl: "",
  sourceUrl: "",
  isFeatured: false,
  type: [],
  category: "Personal Project",
  sourceLang: "en",
};

/**
 * Unwraps potentially stringified JSON (`"{\"en\": ...}"` or `"[\"Web\"]"`) safely.
 */
function unwrapJsonIfString(val: any): any {
  if (typeof val !== "string") return val;
  const trimmed = val.trim();
  if (
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"))
  ) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return val;
    }
  }
  return val;
}

function extractPlainArray(val: any): string[] {
  const unwrapped = unwrapJsonIfString(val);
  if (!unwrapped) return [];
  if (Array.isArray(unwrapped)) {
    return unwrapped.map((item) => String(item ?? "").trim()).filter(Boolean);
  }
  if (typeof unwrapped === "string") {
    return unwrapped.trim() ? [unwrapped.trim()] : [];
  }
  return [];
}

function extractLocalizedString(val: any, lang: "en" | "id"): string {
  const unwrapped = unwrapJsonIfString(val);
  if (!unwrapped) return "";
  if (typeof unwrapped === "string") return unwrapped;
  if (Array.isArray(unwrapped)) return unwrapped.join("\n\n");
  if (typeof unwrapped === "object") {
    const candidate = unwrapped[lang] ?? unwrapped.en ?? unwrapped.id ?? "";
    const inner = unwrapJsonIfString(candidate);
    if (Array.isArray(inner)) return inner.join("\n\n");
    return typeof inner === "string" ? inner : "";
  }
  return "";
}

function extractLocalizedArray(val: any, lang: "en" | "id"): string[] {
  const unwrapped = unwrapJsonIfString(val);
  if (!unwrapped) return [];
  if (Array.isArray(unwrapped)) {
    return unwrapped
      .map((item) => {
        if (item && typeof item === "object") {
          return String(item[lang] ?? item.en ?? item.id ?? "").trim();
        }
        return String(item ?? "").trim();
      })
      .filter(Boolean);
  }
  if (typeof unwrapped === "object") {
    const localized = unwrapped[lang] ?? unwrapped.en ?? unwrapped.id;
    return extractPlainArray(localized);
  }
  return extractPlainArray(unwrapped);
}

/**
 * Membersihkan baris fitur dari format Markdown / bullet list:
 * contoh: `- \`Architected a hybrid...\`` -> `Architected a hybrid...`
 */
export function parseFeatureLines(raw: string): string[] {
  return String(raw || "")
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^(?:[•●▪▸►\-*]|\d+\.)\s+/, "")
        .trim()
        .replace(/^`(.+)`$/, "$1")
        .trim()
    )
    .filter(Boolean);
}

export default function ProjectForm({
  initialData,
  onSubmit,
  onCancel,
  isSubmitting,
}: ProjectFormProps) {
  const [formData, setFormData] = useState<ProjectFormData>(DEFAULT_FORM_DATA);
  const [initialFormData, setInitialFormData] = useState<ProjectFormData>(DEFAULT_FORM_DATA);
  const [tagInput, setTagInput] = useState("");
  const [typeInput, setTypeInput] = useState("");
  const [featureInput, setFeatureInput] = useState("");
  const [showBulkFeatureBox, setShowBulkFeatureBox] = useState(false);
  const [bulkFeatureText, setBulkFeatureText] = useState("");

  useEffect(() => {
    if (initialData) {
      const lang: "en" | "id" = initialData.sourceLang === "id" ? "id" : "en";

      const initial: ProjectFormData = {
        sourceLang: lang,
        title: initialData.title || "",
        overview: extractLocalizedString(initialData.overview, lang),
        description: extractLocalizedString(initialData.description, lang),
        features: extractLocalizedArray(initialData.features, lang),
        imageSrc: initialData.imageSrc || "",
        tags: extractPlainArray(initialData.tags),
        demoUrl: initialData.demoUrl || "",
        sourceUrl: initialData.sourceUrl || "",
        isFeatured: Boolean(initialData.isFeatured),
        type: extractPlainArray(initialData.type),
        category: initialData.category || "Personal Project",
      };

      setFormData(initial);
      setInitialFormData(initial);
    } else {
      setFormData(DEFAULT_FORM_DATA);
      setInitialFormData(DEFAULT_FORM_DATA);
    }
  }, [initialData]);

  // Update localized fields when sourceLang toggles while editing an existing project
  const handleSourceLangChange = (newLang: "en" | "id") => {
    if (initialData) {
      setFormData((prev) => ({
        ...prev,
        sourceLang: newLang,
        overview: extractLocalizedString(initialData.overview, newLang) || prev.overview,
        description: extractLocalizedString(initialData.description, newLang) || prev.description,
        features:
          extractLocalizedArray(initialData.features, newLang).length > 0
            ? extractLocalizedArray(initialData.features, newLang)
            : prev.features,
      }));
    } else {
      setFormData((prev) => ({ ...prev, sourceLang: newLang }));
    }
  };

  const commitTag = () => {
    const trimmed = tagInput.trim();
    if (!trimmed) return;
    setFormData((prev) => ({ ...prev, tags: [...prev.tags, trimmed] }));
    setTagInput("");
  };

  const commitType = () => {
    const trimmed = typeInput.trim();
    if (!trimmed) return;
    setFormData((prev) => ({ ...prev, type: [...prev.type, trimmed] }));
    setTypeInput("");
  };

  const commitFeature = (rawValue?: string) => {
    const source = rawValue !== undefined ? rawValue : featureInput;
    const items = parseFeatureLines(source);
    if (items.length === 0) return;
    setFormData((prev) => ({
      ...prev,
      features: [...prev.features, ...items],
    }));
    if (rawValue === undefined) {
      setFeatureInput("");
    }
  };

  const commitBulkFeatures = () => {
    const items = parseFeatureLines(bulkFeatureText);
    if (items.length === 0) return;
    setFormData((prev) => ({
      ...prev,
      features: [...prev.features, ...items],
    }));
    setBulkFeatureText("");
    setShowBulkFeatureBox(false);
  };

  const updateFeatureAt = (index: number, newValue: string) => {
    setFormData((prev) => {
      const updated = [...prev.features];
      updated[index] = newValue;
      return { ...prev, features: updated };
    });
  };

  const removeFeature = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      features: prev.features.filter((_, i) => i !== index),
    }));
  };

  const clearAllFeatures = () => {
    setFormData((prev) => ({ ...prev, features: [] }));
  };

  const removeArrayItem = (field: "tags" | "type", index: number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: prev[field].filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTags = tagInput.trim()
      ? [...formData.tags, tagInput.trim()]
      : formData.tags;
    const finalTypes = typeInput.trim()
      ? [...formData.type, typeInput.trim()]
      : formData.type;

    const pendingSingle = parseFeatureLines(featureInput);
    const pendingBulk = showBulkFeatureBox ? parseFeatureLines(bulkFeatureText) : [];
    const finalFeatures = [
      ...formData.features.map((f) => f.trim()).filter(Boolean),
      ...pendingSingle,
      ...pendingBulk,
    ];

    if (tagInput) setTagInput("");
    if (typeInput) setTypeInput("");
    if (featureInput) setFeatureInput("");
    if (bulkFeatureText) {
      setBulkFeatureText("");
      setShowBulkFeatureBox(false);
    }

    onSubmit({
      ...formData,
      tags: finalTags,
      type: finalTypes,
      features: finalFeatures,
    });
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && tagInput.trim()) {
      e.preventDefault();
      commitTag();
    }
  };

  const handleAddType = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && typeInput.trim()) {
      e.preventDefault();
      commitType();
    }
  };

  const handleAddFeature = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && featureInput.trim()) {
      e.preventDefault();
      commitFeature();
    }
  };

  const handleFeaturePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    if (pasted && /\r?\n/.test(pasted)) {
      e.preventDefault();
      commitFeature(pasted);
    }
  };

  const categoryOptions = DEFAULT_CATEGORIES.includes(formData.category)
    ? DEFAULT_CATEGORIES
    : [formData.category, ...DEFAULT_CATEGORIES].filter(Boolean);

  const hasPendingInputs = Boolean(
    tagInput.trim() ||
      typeInput.trim() ||
      featureInput.trim() ||
      (showBulkFeatureBox && bulkFeatureText.trim())
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Basic Info */}
        <div className="space-y-4 md:col-span-2">
          {/* Source Language Selection */}
          <div className="mb-4 space-y-1 rounded-xl border border-primary/20 bg-primary/5 p-4">
            <label className="flex items-center gap-2 text-sm font-medium text-primary">
              <Sparkles className="h-4 w-4" />
              Source Language (Auto Translate)
            </label>
            <p className="mb-3 text-xs text-muted-foreground">
              Write in your preferred language. The backend Self-Hosted LibreTranslate API automatically translates only modified fields when you save.
            </p>
            <div className="flex gap-4">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="sourceLang"
                  value="en"
                  checked={formData.sourceLang === "en"}
                  onChange={() => handleSourceLangChange("en")}
                  className="text-primary focus:ring-primary"
                />
                <span className="text-sm font-medium">English</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="sourceLang"
                  value="id"
                  checked={formData.sourceLang === "id"}
                  onChange={() => handleSourceLangChange("id")}
                  className="text-primary focus:ring-primary"
                />
                <span className="text-sm font-medium">Indonesian</span>
              </label>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Project Title</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <label className="text-sm font-medium">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
              >
                {categoryOptions.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                id="isFeatured"
                checked={formData.isFeatured}
                onChange={(e) => setFormData({ ...formData, isFeatured: e.target.checked })}
                className="rounded border-border text-primary focus:ring-primary"
              />
              <label htmlFor="isFeatured" className="cursor-pointer text-sm font-medium">
                Featured Project (Show on Homepage)
              </label>
            </div>
          </div>
        </div>

        {/* URLs */}
        <div className="space-y-1 md:col-span-1">
          <label className="text-sm font-medium">Demo URL</label>
          <input
            type="url"
            value={formData.demoUrl}
            onChange={(e) => setFormData({ ...formData, demoUrl: e.target.value })}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>
        <div className="space-y-1 md:col-span-1">
          <label className="text-sm font-medium">Source URL (GitHub/GitLab)</label>
          <input
            type="url"
            value={formData.sourceUrl}
            onChange={(e) => setFormData({ ...formData, sourceUrl: e.target.value })}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="space-y-1 md:col-span-2">
          <ImageUpload
            value={formData.imageSrc}
            onChange={(url) => setFormData({ ...formData, imageSrc: url })}
            label="Image Source URL / Project Banner"
            placeholder="/images/projects/project1.png or https://..."
          />
        </div>

        {/* Arrays: Tags & Type */}
        <div className="space-y-1 md:col-span-1">
          <label className="text-sm font-medium">Technologies (Tags)</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleAddTag}
              placeholder="e.g. Go, Docker, Grafana"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={commitTag}
              disabled={!tagInput.trim()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {formData.tags.map((tag, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs font-medium"
              >
                {tag}
                <button
                  type="button"
                  onClick={() => removeArrayItem("tags", idx)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        </div>

        <div className="space-y-1 md:col-span-1">
          <label className="text-sm font-medium">Platform Type</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={typeInput}
              onChange={(e) => setTypeInput(e.target.value)}
              onKeyDown={handleAddType}
              placeholder="Web, Mobile, Backend & Infrastructure..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={commitType}
              disabled={!typeInput.trim()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {formData.type.map((t, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1 text-xs font-medium"
              >
                {t}
                <button
                  type="button"
                  onClick={() => removeArrayItem("type", idx)}
                  className="text-muted-foreground hover:text-destructive"
                >
                  &times;
                </button>
              </span>
            ))}
          </div>
        </div>

        {/* Translation Fields */}
        <div className="space-y-1 md:col-span-2">
          <label className="text-sm font-medium">
            Overview ({formData.sourceLang === "en" ? "English" : "Indonesian"})
          </label>
          <p className="text-xs text-muted-foreground">
            Short 1–2 sentence pitch shown on Project Cards and as the top subtitle on the Detail page.
          </p>
          <textarea
            required
            value={formData.overview}
            onChange={(e) => setFormData({ ...formData, overview: e.target.value })}
            className="min-h-[80px] w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>

        <div className="space-y-1 md:col-span-2">
          <label className="text-sm font-medium">
            Full Description ({formData.sourceLang === "en" ? "English" : "Indonesian"})
          </label>
          <p className="text-xs text-muted-foreground">
            In-depth background &amp; architecture shown below the banner. Supports paragraphs and bullet lines (
            <code>• </code> or <code>- </code> with <code>Title: details</code> auto-bolding).
          </p>
          <textarea
            required
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="min-h-[150px] w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </div>

        {/* Key Features List with Inline Edit, Per-Item Delete Button & Bulk Markdown Paste */}
        <div className="space-y-2.5 md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label className="text-sm font-medium">
                Key Features ({formData.sourceLang === "en" ? "English" : "Indonesian"})
                {formData.features.length > 0 && (
                  <span className="ml-2 rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                    {formData.features.length}
                  </span>
                )}
              </label>
              <p className="text-xs text-muted-foreground">
                Press Enter or click Add per item, or use Bulk Paste for multi-line Markdown bullets. Each added item can be edited or deleted directly below.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowBulkFeatureBox((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                {showBulkFeatureBox ? "Hide Bulk Paste" : "Bulk Paste"}
              </button>
              {formData.features.length > 1 && (
                <button
                  type="button"
                  onClick={clearAllFeatures}
                  className="inline-flex items-center gap-1 rounded-lg border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-xs font-medium text-destructive hover:bg-destructive/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear All
                </button>
              )}
            </div>
          </div>

          {showBulkFeatureBox && (
            <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3">
              <textarea
                value={bulkFeatureText}
                onChange={(e) => setBulkFeatureText(e.target.value)}
                placeholder={"Paste multiple bullet lines here (one feature per line), e.g.:\n- `Architected a hybrid multi-environment ETL pipeline...`\n- `Built 4 independent Go stream workers...`"}
                className="min-h-[110px] w-full rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus:border-primary"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBulkFeatureText("");
                    setShowBulkFeatureBox(false);
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={commitBulkFeatures}
                  disabled={!bulkFeatureText.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:brightness-110 disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add All Lines
                </button>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <input
              type="text"
              value={featureInput}
              onChange={(e) => setFeatureInput(e.target.value)}
              onKeyDown={handleAddFeature}
              onPaste={handleFeaturePaste}
              placeholder="Type a key feature and press Enter (or paste multiple lines)..."
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              type="button"
              onClick={() => commitFeature()}
              disabled={!featureInput.trim()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-border bg-secondary px-3 py-2 text-xs font-medium hover:bg-muted disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </div>

          {formData.features.length > 0 && (
            <ul className="mt-2 space-y-2">
              {formData.features.map((feat, idx) => (
                <li
                  key={idx}
                  className="flex items-center gap-2 rounded-lg border border-border bg-secondary/30 p-2"
                >
                  <span className="w-6 shrink-0 text-center text-xs font-semibold text-muted-foreground">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    value={feat}
                    onChange={(e) => updateFeatureAt(idx, e.target.value)}
                    className="w-full rounded-md border border-border/70 bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-primary"
                  />
                  <button
                    type="button"
                    onClick={() => removeFeature(idx)}
                    title="Delete this feature"
                    aria-label={`Delete feature ${idx + 1}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-destructive/30 bg-destructive/10 px-2.5 py-1.5 text-xs font-medium text-destructive transition hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="flex justify-end gap-3 border-t border-border pt-6">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="rounded-lg px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={
            isSubmitting ||
            Boolean(
              initialData &&
                !isFormDirty(formData, initialFormData) &&
                !hasPendingInputs
            )
          }
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:brightness-110 disabled:opacity-50"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {initialData ? "Save Changes" : "Create Project"}
        </button>
      </div>
    </form>
  );
}
