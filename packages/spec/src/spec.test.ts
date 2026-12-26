import { describe, expect, it } from "vitest";
import {
  ALL_FIXTURES,
  ANSI,
  DIFF_PLAN_FIXTURE,
  RENDER_UI_JSON_SCHEMA,
  parsePartialJson,
  parsePartialRenderUI,
  renderSparkline,
  safeValidateRenderUIRequest,
  truncateAnsi,
  validateRenderUIRequest,
  validateUIActionEvent,
  visibleWidth,
} from "./index.js";

describe("@alive-ui/spec", () => {
  it("validates all 3 core v0.1 fixture suites covering all 6 block types", () => {
    const seenTypes = new Set<string>();
    for (const fixture of Object.values(ALL_FIXTURES)) {
      const parsed = validateRenderUIRequest(fixture);
      expect(parsed.blocks.length).toBeGreaterThan(0);
      for (const b of parsed.blocks) {
        seenTypes.add(b.type);
      }
    }
    expect(seenTypes).toEqual(new Set(["diff", "plan", "table", "chart", "form", "approval"]));
  });

  it("rejects empty blocks array or unknown block type", () => {
    expect(safeValidateRenderUIRequest({ blocks: [] }).success).toBe(false);
    expect(
      safeValidateRenderUIRequest({
        blocks: [{ type: "unknown_widget", id: "x" }],
      }).success,
    ).toBe(false);
  });

  it("validates UIActionEvent with defaults", () => {
    const ev = validateUIActionEvent({
      blockId: "diff-session-ts",
      action: "approve_hunks",
      payload: { approved: ["hunk-1"], rejected: ["hunk-2"] },
    });
    expect(ev.blockId).toBe("diff-session-ts");
    expect(ev.payload).toEqual({ approved: ["hunk-1"], rejected: ["hunk-2"] });
  });

  it("exports a valid JSON Schema for LLM tool definitions", () => {
    expect(RENDER_UI_JSON_SCHEMA.title).toBe("RenderUIRequest");
    expect(RENDER_UI_JSON_SCHEMA.properties.blocks.items.oneOf).toHaveLength(6);
  });

  it("streams partial JSON and extracts complete blocks progressively", () => {
    const full = JSON.stringify(DIFF_PLAN_FIXTURE);
    // Cut midway through the second block (diff) so the first block (plan) is complete
    const diffIdx = full.indexOf('"type":"diff"');
    expect(diffIdx).toBeGreaterThan(0);
    const partialSlice = full.slice(0, diffIdx + 40);

    const streamed = parsePartialRenderUI(partialSlice);
    expect(streamed.complete).toBe(false);
    expect(streamed.title).toBe(DIFF_PLAN_FIXTURE.title);
    expect(streamed.blocks.length).toBe(1);
    expect(streamed.blocks[0]?.type).toBe("plan");

    const completed = parsePartialRenderUI(full);
    expect(completed.complete).toBe(true);
    expect(completed.blocks.length).toBe(2);
  });

  it("repairs truncated JSON strings and dangling keys", () => {
    const repaired = parsePartialJson('{"title":"Streaming UI","blocks":[{"type":"approval"');
    expect(repaired).not.toBeNull();
    expect(repaired?.complete).toBe(false);
    expect((repaired?.value as { title: string }).title).toBe("Streaming UI");
  });

  it("truncates ANSI-styled text without exceeding visibleWidth and renders sparklines", () => {
    const styled = `${ANSI.green}hello world this is a long line${ANSI.reset}`;
    const cut = truncateAnsi(styled, 10);
    expect(visibleWidth(cut)).toBe(10);
    expect(cut.endsWith(ANSI.reset)).toBe(true);
    expect(renderSparkline([0, 50, 100])).toBe("▁▄█");
  });
});
