import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { ALL_FIXTURES, type UIActionEvent, type UIRenderEnvelope } from "@alive-ui/spec";
import { AliveUIRenderer } from "./AliveUIRenderer.js";
import { dispatchUIAction } from "./bridge.js";
import "./styles.css";

export interface EmbeddedPayload {
  mode: "session" | "showcase";
  apiBaseUrl?: string;
  envelope?: UIRenderEnvelope;
  envelopes?: UIRenderEnvelope[];
}

declare global {
  interface Window {
    __ALIVE_UI_PAYLOAD__?: EmbeddedPayload;
  }
}

function buildFallbackPayload(): EmbeddedPayload {
  const envelopes: UIRenderEnvelope[] = Object.entries(ALL_FIXTURES).map(([key, req]) => ({
    uiId: `demo-${key}`,
    request: req,
    createdAt: new Date().toISOString(),
    actions: [],
    status: "open",
  }));
  return { mode: "showcase", envelopes };
}

function App() {
  const payload = window.__ALIVE_UI_PAYLOAD__ ?? buildFallbackPayload();
  const list =
    payload.mode === "showcase"
      ? payload.envelopes ?? []
      : payload.envelope
        ? [payload.envelope]
        : [];

  const [activeId, setActiveId] = useState<string>(() => list[0]?.uiId ?? "");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [events, setEvents] = useState<Array<{ event: UIActionEvent; transport: string }>>(() =>
    (payload.envelope?.actions ?? []).map((event) => ({ event, transport: "history" })),
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const active = list.find((e) => e.uiId === activeId) ?? list[0];

  const handleAction = async (event: UIActionEvent) => {
    const res = await dispatchUIAction(event, payload.apiBaseUrl);
    setEvents((prev) => [{ event, transport: res.transport }, ...prev].slice(0, 20));
  };

  return (
    <div className="aui-shell">
      <div className="aui-topbar">
        <div className="aui-brand">
          <span className="aui-logo">ui</span>
          <span className="aui-brand-title">alive-ui</span>
          <span className="aui-pill accent">v0.1</span>
          {active?.request.interactive && <span className="aui-pill green">interactive</span>}
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {active && <span className="aui-pill">{active.uiId}</span>}
          <button
            type="button"
            className="aui-btn sm"
            onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
          >
            {theme === "dark" ? "☀ Light" : "☾ Dark"}
          </button>
        </div>
      </div>

      {list.length > 1 && (
        <div className="aui-tabs" role="tablist">
          {list.map((env, idx) => (
            <button
              key={env.uiId}
              type="button"
              role="tab"
              aria-selected={env.uiId === active?.uiId}
              className={`aui-tab ${env.uiId === active?.uiId ? "active" : ""}`}
              onClick={() => setActiveId(env.uiId)}
            >
              {idx + 1}. {env.request.title ?? env.uiId}
            </button>
          ))}
        </div>
      )}

      {active ? (
        <AliveUIRenderer
          key={active.uiId}
          uiId={active.uiId}
          request={active.request}
          onAction={handleAction}
        />
      ) : (
        <div className="aui-card">
          <div className="aui-card-body">No UI session loaded.</div>
        </div>
      )}

      <div className="aui-event-log">
        <div className="aui-card-header">
          <div className="aui-card-title">
            <span>Agent Action Loop (UIActionEvent)</span>
            <span className="aui-pill green">{events.length} dispatched</span>
          </div>
          {events.length > 0 && (
            <button type="button" className="aui-btn sm" onClick={() => setEvents([])}>
              Clear
            </button>
          )}
        </div>
        <pre className="aui-event-pre">
          {events.length === 0
            ? "// Interact with any diff hunk, plan step, table row, form, or approval above\n// to inspect the structured UIActionEvent JSON returned to the coding agent."
            : JSON.stringify(
                events.map((e) => ({ transport: e.transport, ...e.event })),
                null,
                2,
              )}
        </pre>
      </div>
    </div>
  );
}

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(<App />);
}
