import { describe, expect, it } from "vitest";
import {
  APPROVAL_FORM_FIXTURE,
  DIFF_PLAN_FIXTURE,
  METRICS_LOGS_FIXTURE,
  visibleWidth,
  type UIActionEvent,
} from "@alive-ui/spec";
import {
  registerAliveUIOpenCodePlugin,
  type OpenCodeToolPart,
  type OpenCodeToolRenderProps,
  type OpenCodeToolView,
} from "./index.js";

describe("@alive-ui/plugin-opencode", () => {
  it("registers render_ui and renders all 3 fixtures within 80-col and 120-col widths", () => {
    const registry = new Map<string, (props: OpenCodeToolRenderProps) => OpenCodeToolView>();
    registerAliveUIOpenCodePlugin({
      ui: {
        tool: {
          register: (name, fn) => registry.set(name, fn),
        },
      },
    });

    const factory = registry.get("render_ui");
    expect(factory).toBeDefined();

    for (const width of [80, 120]) {
      for (const fixture of [DIFF_PLAN_FIXTURE, METRICS_LOGS_FIXTURE, APPROVAL_FORM_FIXTURE]) {
        let currentPart: OpenCodeToolPart = {
          tool: "render_ui",
          state: "completed",
          metadata: {
            uiId: "ui_test",
            request: fixture,
            url: "http://127.0.0.1:4173/ui/ui_test",
          },
        };

        const view = factory!({
          get part() {
            return currentPart;
          },
          width,
        });

        const lines = view.render(width);
        expect(lines.length).toBeGreaterThan(5);
        for (const line of lines) {
          expect(visibleWidth(line)).toBeLessThanOrEqual(width);
        }
      }
    }
  });

  it("reactively re-renders as getter-backed part updates from streaming to complete and dispatches keyboard actions", () => {
    const fullJson = JSON.stringify(DIFF_PLAN_FIXTURE);
    const partialJson = fullJson.slice(0, fullJson.indexOf('"type":"diff"') + 35);

    let currentPart: OpenCodeToolPart = {
      tool: "render_ui",
      state: "running",
      input: partialJson,
    };

    const actions: UIActionEvent[] = [];
    let factory!: (props: OpenCodeToolRenderProps) => OpenCodeToolView;
    registerAliveUIOpenCodePlugin({
      ui: { tool: { register: (_name, fn) => (factory = fn) } },
    });

    const view = factory({
      get part() {
        return currentPart;
      },
      onAction: (ev) => actions.push(ev),
    });

    const streamingLines = view.render(80).join("\n");
    expect(streamingLines).toContain("PLAN Execution Plan");
    expect(streamingLines).toContain("streaming blocks");

    // Update part to completed with diff block first
    currentPart = {
      tool: "render_ui",
      state: "completed",
      metadata: {
        uiId: "ui_live",
        request: {
          title: "Diff Only",
          interactive: true,
          blocks: [DIFF_PLAN_FIXTURE.blocks[1]!],
        },
      },
    };

    const completedLines = view.render(80).join("\n");
    expect(completedLines).toContain("DIFF src/auth/session.ts");
    expect(completedLines).not.toContain("streaming blocks");

    const ev = view.handleKey("a");
    expect(ev?.action).toBe("diff_review");
    expect(ev?.payload.approved).toEqual(["hunk-1", "hunk-2"]);
    expect(actions).toHaveLength(1);
  });
});
