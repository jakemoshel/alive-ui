import React, { useMemo, useState } from "react";
import type { DiffBlock, UIActionEvent } from "@alive-ui/spec";

type HunkDecision = "pending" | "approved" | "rejected";

export function DiffBlockView({
  block,
  onAction,
}: {
  block: DiffBlock;
  onAction: (event: UIActionEvent) => void;
}) {
  const [decisions, setDecisions] = useState<Record<string, HunkDecision>>(() =>
    Object.fromEntries(block.hunks.map((h) => [h.id, "pending"])),
  );
  const [collapsed, setCollapsed] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const stats = useMemo(() => {
    let added = 0;
    let removed = 0;
    for (const h of block.hunks) {
      for (const l of h.lines) {
        if (l.kind === "add") added++;
        if (l.kind === "remove") removed++;
      }
    }
    return { added, removed };
  }, [block.hunks]);

  const setAll = (status: HunkDecision) => {
    setDecisions(Object.fromEntries(block.hunks.map((h) => [h.id, status])));
    setSubmitted(false);
  };

  const toggleHunk = (hunkId: string, decision: HunkDecision) => {
    setDecisions((prev) => ({
      ...prev,
      [hunkId]: prev[hunkId] === decision ? "pending" : decision,
    }));
    setSubmitted(false);
  };

  const submitReview = () => {
    const approved = Object.entries(decisions)
      .filter(([, d]) => d === "approved")
      .map(([id]) => id);
    const rejected = Object.entries(decisions)
      .filter(([, d]) => d === "rejected")
      .map(([id]) => id);
    const pending = Object.entries(decisions)
      .filter(([, d]) => d === "pending")
      .map(([id]) => id);

    setSubmitted(true);
    onAction({
      blockId: block.id,
      action: "diff_review",
      payload: {
        file: block.file,
        approved,
        rejected,
        pending,
        decisions,
      },
    });
  };

  const approvedCount = Object.values(decisions).filter((d) => d === "approved").length;
  const rejectedCount = Object.values(decisions).filter((d) => d === "rejected").length;

  return (
    <section className="aui-card" data-block-id={block.id} data-block-type="diff">
      <header className="aui-card-header">
        <div className="aui-card-title">
          <button
            type="button"
            className="aui-btn sm"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand diff" : "Collapse diff"}
          >
            {collapsed ? "▸" : "▾"}
          </button>
          <span className="aui-mono">{block.file}</span>
          {block.language && <span className="aui-pill">{block.language}</span>}
          <span className="aui-pill green">+{stats.added}</span>
          <span className="aui-pill red">-{stats.removed}</span>
        </div>

        {block.approvable && (
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            <button type="button" className="aui-btn sm success" onClick={() => setAll("approved")}>
              Approve all
            </button>
            <button type="button" className="aui-btn sm danger" onClick={() => setAll("rejected")}>
              Reject all
            </button>
          </div>
        )}
      </header>

      {!collapsed && (
        <div>
          {block.hunks.map((hunk) => {
            const state = decisions[hunk.id] ?? "pending";
            return (
              <div className="aui-hunk" key={hunk.id}>
                <div className="aui-hunk-bar">
                  <span>{hunk.header}</span>
                  {block.approvable && (
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {state !== "pending" && (
                        <span className={`aui-pill ${state === "approved" ? "green" : "red"}`}>
                          {state}
                        </span>
                      )}
                      <button
                        type="button"
                        className={`aui-btn sm ${state === "approved" ? "success" : ""}`}
                        onClick={() => toggleHunk(hunk.id, "approved")}
                      >
                        ✓ Approve
                      </button>
                      <button
                        type="button"
                        className={`aui-btn sm ${state === "rejected" ? "danger" : ""}`}
                        onClick={() => toggleHunk(hunk.id, "rejected")}
                      >
                        ✕ Reject
                      </button>
                    </div>
                  )}
                </div>
                <div className="aui-diff-lines">
                  {hunk.lines.map((line, idx) => (
                    <div key={idx} className={`aui-diff-line ${line.kind}`}>
                      <span className="aui-diff-ln">{line.oldLine ?? ""}</span>
                      <span className="aui-diff-ln">{line.newLine ?? ""}</span>
                      <span className="aui-diff-sigil">
                        {line.kind === "add" ? "+" : line.kind === "remove" ? "-" : " "}
                      </span>
                      <span>{line.content}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {block.approvable && (
        <footer className="aui-card-footer">
          <span style={{ color: "var(--text-muted)", fontSize: 12 }}>
            {approvedCount} approved · {rejectedCount} rejected ·{" "}
            {block.hunks.length - approvedCount - rejectedCount} pending
          </span>
          <button type="button" className="aui-btn primary" onClick={submitReview}>
            {submitted ? "✓ Review Sent to Agent" : "Submit Diff Review"}
          </button>
        </footer>
      )}
    </section>
  );
}
