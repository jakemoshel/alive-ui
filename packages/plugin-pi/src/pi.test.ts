import { describe, expect, it } from "vitest";
import {
  APPROVAL_FORM_FIXTURE,
  DIFF_PLAN_FIXTURE,
  METRICS_LOGS_FIXTURE,
  visibleWidth,
  type UIActionEvent,
} from "@alive-ui/spec";
import { createAliveUIPiExtension } from "./index.js";

describe("@alive-ui/plugin-pi", () => {
  it("renders all 3 fixtures strictly within 80-col and 120-col visibleWidth()", () => {
    const ext = createAliveUIPiExtension();

    for (const width of [80, 120]) {
      for (const fixture of [DIFF_PLAN_FIXTURE, METRICS_LOGS_FIXTURE, APPROVAL_FORM_FIXTURE]) {
        const callComp = ext.renderCall(fixture);
        for (const line of callComp.render(width)) {
          expect(visibleWidth(line)).toBeLessThanOrEqual(width);
        }

        const resultComp = ext.renderResult({
          structuredContent: {
            uiId: "ui_pi_1",
            request: fixture,
            url: "http://127.0.0.1:4173/ui/ui_pi_1",
          },
        });

        const lines = resultComp.render(width);
        expect(lines.length).toBeGreaterThan(5);
        for (const line of lines) {
          expect(visibleWidth(line)).toBeLessThanOrEqual(width);
        }

        // Verify caching and invalidate()
        expect(resultComp.render(width)).toBe(lines);
        resultComp.invalidate();
        expect(resultComp.render(width)).not.toBe(lines);
      }
    }
  });

  it("collects structured UIActionEvent via ctx.ui.custom()", async () => {
    const ext = createAliveUIPiExtension();
    const approvalOnly = {
      title: "Migration Gate",
      interactive: true,
      blocks: [APPROVAL_FORM_FIXTURE.blocks[1]!],
    };

    const action = await ext.promptInteractive(
      {
        ui: {
          async custom<T>(factory: () => {
            render(width: number): string[];
            handleInput(input: string): { done: boolean; value?: T };
          }) {
            const ctrl = factory();
            const rendered = ctrl.render(80);
            for (const line of rendered) {
              expect(visibleWidth(line)).toBeLessThanOrEqual(80);
            }
            // Press '1' to select the first approval button
            const step = ctrl.handleInput("1");
            expect(step.done).toBe(true);
            return step.value;
          },
        },
      },
      approvalOnly,
      "ui_pi_approval",
    );

    const typed = action as UIActionEvent;
    expect(typed.uiId).toBe("ui_pi_approval");
    expect(typed.blockId).toBe("approval-prod-migrate");
    expect(typed.action).toBe("approve");
  });
});
