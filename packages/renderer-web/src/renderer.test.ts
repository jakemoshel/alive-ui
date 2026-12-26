import { describe, expect, it } from "vitest";
import { DIFF_PLAN_FIXTURE, type UIRenderEnvelope } from "@alive-ui/spec";
import { renderShowcaseHtml, renderSingleFileHtml } from "./html.js";

describe("@alive-ui/renderer-web", () => {
  it("generates a self-contained single-file HTML bundle with safely escaped payload", () => {
    const envelope: UIRenderEnvelope = {
      uiId: "ui-test-1",
      request: {
        ...DIFF_PLAN_FIXTURE,
        title: "Safe </script> Title",
      },
      createdAt: "2026-12-26T00:00:00.000Z",
      actions: [],
      status: "open",
    };

    const html = renderSingleFileHtml(envelope, { apiBaseUrl: "http://127.0.0.1:4173" });
    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain("window.__ALIVE_UI_PAYLOAD__=");
    expect(html).not.toContain("Safe </script> Title");
    expect(html).toContain("\\u003c/script\\u003e");
  });

  it("generates multi-session showcase HTML", () => {
    const html = renderShowcaseHtml([
      {
        uiId: "demo-1",
        request: DIFF_PLAN_FIXTURE,
        createdAt: "2026-12-26T00:00:00.000Z",
        actions: [],
        status: "open",
      },
    ]);
    expect(html).toContain('"mode":"showcase"');
  });
});
