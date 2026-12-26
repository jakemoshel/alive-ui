import React, { useState } from "react";
import type { FormBlock, FormField, UIActionEvent } from "@alive-ui/spec";

function initialFieldValue(field: FormField): unknown {
  if (field.defaultValue !== undefined) return field.defaultValue;
  switch (field.kind) {
    case "toggle":
      return false;
    case "number":
    case "slider":
      return field.min ?? 0;
    case "multiselect":
      return [];
    case "select":
      return field.options?.[0]?.value ?? "";
    default:
      return "";
  }
}

export function FormBlockView({
  block,
  onAction,
}: {
  block: FormBlock;
  onAction: (event: UIActionEvent) => void;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries(block.fields.map((f) => [f.name, initialFieldValue(f)])),
  );
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const setField = (name: string, val: unknown) => {
    setValues((prev) => ({ ...prev, [name]: val }));
    setSubmitted(false);
    setError(null);
  };

  const toggleChip = (name: string, optVal: string) => {
    const current = Array.isArray(values[name]) ? (values[name] as string[]) : [];
    const next = current.includes(optVal)
      ? current.filter((v) => v !== optVal)
      : [...current, optVal];
    setField(name, next);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    for (const f of block.fields) {
      if (f.required) {
        const v = values[f.name];
        if (v === "" || v == null || (Array.isArray(v) && v.length === 0)) {
          setError(`"${f.label}" is required.`);
          return;
        }
      }
    }
    setSubmitted(true);
    onAction({
      blockId: block.id,
      action: "form_submit",
      payload: values,
    });
  };

  return (
    <form className="aui-card" onSubmit={handleSubmit} data-block-id={block.id} data-block-type="form">
      <header className="aui-card-header">
        <div>
          <div className="aui-card-title">{block.title}</div>
          {block.description && (
            <div style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 2 }}>
              {block.description}
            </div>
          )}
        </div>
      </header>

      <div className="aui-card-body">
        {block.fields.map((field) => {
          const val = values[field.name];
          return (
            <div className="aui-field" key={field.name}>
              <div className="aui-field-label">
                <span>
                  {field.label}
                  {field.required && <span style={{ color: "var(--red)" }}> *</span>}
                </span>
                {field.kind === "slider" && <span className="aui-pill accent">{String(val)}</span>}
              </div>

              {field.kind === "text" && (
                <input
                  className="aui-input"
                  type="text"
                  placeholder={field.placeholder}
                  value={String(val ?? "")}
                  onChange={(e) => setField(field.name, e.target.value)}
                />
              )}

              {field.kind === "textarea" && (
                <textarea
                  className="aui-input"
                  rows={3}
                  placeholder={field.placeholder}
                  value={String(val ?? "")}
                  onChange={(e) => setField(field.name, e.target.value)}
                />
              )}

              {field.kind === "number" && (
                <input
                  className="aui-input"
                  type="number"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={Number(val ?? 0)}
                  onChange={(e) => setField(field.name, Number(e.target.value))}
                />
              )}

              {field.kind === "select" && (
                <select
                  className="aui-input"
                  value={String(val ?? "")}
                  onChange={(e) => setField(field.name, e.target.value)}
                >
                  {(field.options ?? []).map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}

              {field.kind === "slider" && (
                <input
                  type="range"
                  min={field.min ?? 0}
                  max={field.max ?? 100}
                  step={field.step ?? 1}
                  value={Number(val ?? 0)}
                  onChange={(e) => setField(field.name, Number(e.target.value))}
                  style={{ width: "100%", accentColor: "var(--accent)" }}
                />
              )}

              {field.kind === "toggle" && (
                <label className="aui-toggle" onClick={() => setField(field.name, !Boolean(val))}>
                  <span className={`aui-switch ${val ? "on" : ""}`}>
                    <span className="aui-switch-knob" />
                  </span>
                  <span style={{ fontSize: 12.5, color: "var(--text-muted)" }}>
                    {val ? "Enabled" : "Disabled"}
                  </span>
                </label>
              )}

              {field.kind === "multiselect" && (
                <div className="aui-chips">
                  {(field.options ?? []).map((opt) => {
                    const selected = Array.isArray(val) && (val as string[]).includes(opt.value);
                    return (
                      <button
                        type="button"
                        key={opt.value}
                        className={`aui-chip ${selected ? "selected" : ""}`}
                        onClick={() => toggleChip(field.name, opt.value)}
                      >
                        {selected ? "✓ " : ""}
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              )}

              {field.description && <div className="aui-field-desc">{field.description}</div>}
            </div>
          );
        })}

        {error && <div style={{ color: "var(--red)", fontSize: 12.5, marginTop: 8 }}>{error}</div>}
      </div>

      <footer className="aui-card-footer">
        <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
          Returns structured JSON to agent
        </span>
        <button type="submit" className="aui-btn primary">
          {submitted ? "✓ Submitted" : block.submitLabel ?? "Submit"}
        </button>
      </footer>
    </form>
  );
}
