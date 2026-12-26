import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { APPROVAL_FORM_FIXTURE, DIFF_PLAN_FIXTURE, METRICS_LOGS_FIXTURE } from "@alive-ui/spec";
import {
  UISessionStore,
  createAliveUIMcpServer,
  renderBlocksToAscii,
  startLocalHttpServer,
} from "./index.js";

describe("@alive-ui/mcp-server", () => {
  it("renders clean ASCII/Markdown fallback for all 6 block types", () => {
    const out1 = renderBlocksToAscii(DIFF_PLAN_FIXTURE, "http://127.0.0.1:4173/ui/test");
    expect(out1).toContain("### Plan: Execution Plan");
    expect(out1).toContain("### Diff: `src/auth/session.ts`");
    expect(out1).toContain("Interactive UI: http://127.0.0.1:4173/ui/test");

    const out2 = renderBlocksToAscii(METRICS_LOGS_FIXTURE);
    expect(out2).toContain("### P95 Request Latency (ms) (line)");
    expect(out2).toContain("| Endpoint | Status | P95 (ms) | Rows Scanned | Worker |");

    const out3 = renderBlocksToAscii(APPROVAL_FORM_FIXTURE);
    expect(out3).toContain("### Form: Canary Rollout Settings");
    expect(out3).toContain("### Approval [warning]: Approve Database Migration #042");
  });

  it("completes full MCP render_ui -> resource read -> HTTP action -> get_ui_response round-trip", async () => {
    const store = new UISessionStore();
    const httpServer = await startLocalHttpServer(store, { port: 0 });
    const { server } = createAliveUIMcpServer({ store, httpBaseUrl: httpServer.url });

    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test-agent", version: "0.1.0" });

    await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);

    try {
      const renderRes = await client.callTool({
        name: "render_ui",
        arguments: DIFF_PLAN_FIXTURE,
      });

      const meta = renderRes._meta as { ui?: { resourceUri?: string } } | undefined;
      const structured = renderRes.structuredContent as { uiId: string; resourceUri: string; url: string };

      expect(structured.uiId).toMatch(/^ui_/);
      expect(meta?.ui?.resourceUri).toBe(`ui://alive-ui/session/${structured.uiId}`);
      expect(structured.url).toBe(`${httpServer.url}/ui/${structured.uiId}`);

      // Read MCP Apps HTML resource
      const resource = await client.readResource({ uri: structured.resourceUri });
      const content = resource.contents[0];
      expect(content?.mimeType).toBe("text/html;profile=mcp-app");
      expect("text" in content! && content.text).toContain("window.__ALIVE_UI_PAYLOAD__=");

      // Verify HTTP endpoint serves the same session HTML and accepts UIActionEvent
      const pageRes = await fetch(structured.url);
      expect(pageRes.status).toBe(200);
      expect(await pageRes.text()).toContain(structured.uiId);

      const waiter = store.waitForAction(structured.uiId, 2000);

      const postRes = await fetch(`${httpServer.url}/api/ui/${structured.uiId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blockId: "diff-session-ts",
          action: "diff_review",
          payload: { approved: ["hunk-1"], rejected: ["hunk-2"] },
        }),
      });
      expect(postRes.status).toBe(200);

      const awaited = await waiter;
      expect(awaited?.action).toBe("diff_review");
      expect(awaited?.payload).toEqual({ approved: ["hunk-1"], rejected: ["hunk-2"] });

      // Agent calls get_ui_response to read back structured JSON
      const responseRes = await client.callTool({
        name: "get_ui_response",
        arguments: { uiId: structured.uiId },
      });
      const respStructured = responseRes.structuredContent as {
        status: string;
        actions: Array<{ blockId: string; action: string }>;
      };
      expect(respStructured.status).toBe("responded");
      expect(respStructured.actions).toHaveLength(1);
      expect(respStructured.actions[0]?.blockId).toBe("diff-session-ts");

      // Invalid action returns 400 and unknown session returns 404
      const badRes = await fetch(`${httpServer.url}/api/ui/${structured.uiId}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invalid: true }),
      });
      expect(badRes.status).toBe(400);

      const missingRes = await fetch(`${httpServer.url}/ui/nonexistent`);
      expect(missingRes.status).toBe(404);
    } finally {
      await client.close();
      await server.close();
      await httpServer.close();
    }
  });
});
