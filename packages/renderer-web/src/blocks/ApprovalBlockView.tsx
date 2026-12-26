import React, { useState } from "react";
import type { ActionButton, ApprovalBlock, UIActionEvent } from "@alive-ui/spec";

export function ApprovalBlockView({
  block,
  onAction,
}: {
  block: ApprovalBlock;
  onAction: (event: UIActionEvent) => void;
}) {
  const [chosen, setChosen] = useState<ActionButton | null>(null);

  const pick = (btn: ActionButton) => {
    setChosen(btn);
    onAction({
      blockId: block.id,
      action: btn.id,
      payload: {
        decision: btn.id,
        label: btn.label,
      },
    });
  };

  const severityTone =
    block.severity === "danger" ? "red" : block.severity === "warning" ? "amber" : "accent";

  return (
    <section className="aui-card" data-block-id={block.id} data-block-type="approval">
      <div className={`aui-approval-bar ${block.severity ?? "info"}`} />
      <header className="aui-card-header">
        <div className="aui-card-title">
          <span>{block.title}</span>
          <span className={`aui-pill ${severityTone}`}>{block.severity ?? "info"}</span>
        </div>
        {chosen && <span className="aui-pill green">Selected: {chosen.label}</span>}
      </header>

      <div className="aui-card-body">
        <p style={{ margin: 0, fontSize: 13.5 }}>{block.summary}</p>
        {block.details && block.details.length > 0 && (
          <ul
            style={{
              margin: "10px 0 0",
              paddingLeft: 18,
              color: "var(--text-muted)",
              fontSize: 12.5,
              fontFamily: "var(--font-mono)",
            }}
          >
            {block.details.map((d, i) => (
              <li key={i} style={{ marginBottom: 4 }}>
                {d}
              </li>
            ))}
          </ul>
        )}
      </div>

      <footer className="aui-card-footer">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {block.actions.map((btn) => (
            <button
              key={btn.id}
              type="button"
              className={`aui-btn ${btn.variant === "primary" ? "primary" : btn.variant === "danger" ? "danger" : ""}`}
              onClick={() => pick(btn)}
            >
              {chosen?.id === btn.id ? "✓ " : ""}
              {btn.label}
            </button>
          ))}
        </div>
      </footer>
    </section>
  );
}
