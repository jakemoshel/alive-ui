import React, { useState } from "react";
import type { PlanBlock, PlanStep, UIActionEvent } from "@alive-ui/spec";

export function PlanBlockView({
  block,
  onAction,
}: {
  block: PlanBlock;
  onAction: (event: UIActionEvent) => void;
}) {
  const [steps, setSteps] = useState<PlanStep[]>(() => block.steps.map((s) => ({ ...s })));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const enabledCount = steps.filter((s) => s.enabled !== false).length;

  const toggleStep = (id: string) => {
    setSteps((prev) =>
      prev.map((s) => (s.id === id ? { ...s, enabled: s.enabled === false } : s)),
    );
    setConfirmed(false);
  };

  const moveStep = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= steps.length) return;
    setSteps((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      if (item) next.splice(target, 0, item);
      return next;
    });
    setConfirmed(false);
  };

  const updateTitle = (id: string, title: string) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, title } : s)));
    setConfirmed(false);
  };

  const confirmPlan = () => {
    setConfirmed(true);
    onAction({
      blockId: block.id,
      action: "plan_confirm",
      payload: {
        steps: steps.map((s, order) => ({
          id: s.id,
          order,
          title: s.title,
          enabled: s.enabled !== false,
          status: s.status,
        })),
      },
    });
  };

  const statusTone = (status?: string) => {
    if (status === "done") return "green";
    if (status === "in_progress") return "accent";
    if (status === "skipped") return "red";
    return "";
  };

  return (
    <section className="aui-card" data-block-id={block.id} data-block-type="plan">
      <header className="aui-card-header">
        <div>
          <div className="aui-card-title">
            <span>{block.title}</span>
            <span className="aui-pill accent">
              {enabledCount}/{steps.length} active
            </span>
          </div>
          {block.description && (
            <div style={{ color: "var(--text-muted)", fontSize: 12, marginTop: 2 }}>
              {block.description}
            </div>
          )}
        </div>
      </header>

      <div className="aui-card-body">
        {steps.map((step, idx) => {
          const isEnabled = step.enabled !== false;
          return (
            <div className={`aui-plan-step ${isEnabled ? "" : "disabled"}`} key={step.id}>
              <input
                type="checkbox"
                checked={isEnabled}
                disabled={!block.editable}
                onChange={() => toggleStep(step.id)}
                style={{ marginTop: 3, accentColor: "var(--accent)", cursor: "pointer" }}
              />
              <div className="aui-plan-step-body">
                {editingId === step.id ? (
                  <input
                    className="aui-input"
                    value={step.title}
                    autoFocus
                    onChange={(e) => updateTitle(step.id, e.target.value)}
                    onBlur={() => setEditingId(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === "Escape") setEditingId(null);
                    }}
                  />
                ) : (
                  <div
                    className="aui-plan-step-title"
                    onClick={() => block.editable && setEditingId(step.id)}
                    title={block.editable ? "Click to edit step" : undefined}
                    style={{ cursor: block.editable ? "text" : "default" }}
                  >
                    {idx + 1}. {step.title}
                  </div>
                )}
                {step.detail && <div className="aui-plan-step-detail">{step.detail}</div>}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                <span className={`aui-pill ${statusTone(step.status)}`}>{step.status}</span>
                {block.editable && (
                  <>
                    <button
                      type="button"
                      className="aui-btn sm"
                      disabled={idx === 0}
                      onClick={() => moveStep(idx, -1)}
                      aria-label="Move up"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="aui-btn sm"
                      disabled={idx === steps.length - 1}
                      onClick={() => moveStep(idx, 1)}
                      aria-label="Move down"
                    >
                      ↓
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {block.editable && (
        <footer className="aui-card-footer">
          <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
            Click any step title to edit inline · reorder with ↑/↓
          </span>
          <button type="button" className="aui-btn primary" onClick={confirmPlan}>
            {confirmed ? "✓ Plan Sent to Agent" : "Confirm Plan"}
          </button>
        </footer>
      )}
    </section>
  );
}
