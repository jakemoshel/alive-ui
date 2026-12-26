import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { RenderUIRequestSchema, UIBlockSchema } from "@alive-ui/spec";
import { renderSingleFileHtml } from "@alive-ui/renderer-web";
import { renderBlocksToAscii } from "./ascii.js";
import { UISessionStore } from "./store.js";

export interface AliveUIMcpServerOptions {
  store?: UISessionStore;
  httpBaseUrl?: string;
}

export function createAliveUIMcpServer(options?: AliveUIMcpServerOptions) {
  const store = options?.store ?? new UISessionStore();
  const httpBaseUrl = options?.httpBaseUrl;

  const server = new McpServer({
    name: "alive-ui",
    version: "0.1.0",
  });

  server.resource(
    "alive-ui-session",
    new ResourceTemplate("ui://alive-ui/session/{uiId}", { list: undefined }),
    async (uri, variables) => {
      const uiId = String(variables.uiId ?? "");
      const session = store.get(uiId);
      if (!session) {
        throw new Error(`UI session not found: ${uiId}`);
      }
      const html = renderSingleFileHtml(session, { apiBaseUrl: httpBaseUrl });
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "text/html;profile=mcp-app",
            text: html,
          },
        ],
      };
    },
  );

  server.tool(
    "render_ui",
    "Render live, interactive Intelligent UI blocks (diff, plan, table, chart, form, approval) across MCP Apps hosts, native TUI plugins (OpenCode, Pi.dev), and text CLIs.",
    {
      title: z.string().optional(),
      subtitle: z.string().optional(),
      blocks: z.array(UIBlockSchema).min(1),
      interactive: z.boolean().optional(),
      waitForResponseMs: z.number().int().nonnegative().max(120_000).optional(),
    },
    async (args) => {
      const request = RenderUIRequestSchema.parse({
        title: args.title,
        subtitle: args.subtitle,
        blocks: args.blocks,
        interactive: args.interactive ?? false,
      });

      const session = store.create(request);
      const resourceUri = `ui://alive-ui/session/${session.uiId}`;
      const interactiveUrl = httpBaseUrl ? `${httpBaseUrl}/ui/${session.uiId}` : undefined;
      const ascii = renderBlocksToAscii(request, interactiveUrl);

      let responseAction = null;
      if (request.interactive && args.waitForResponseMs && args.waitForResponseMs > 0) {
        responseAction = await store.waitForAction(session.uiId, args.waitForResponseMs);
      }

      return {
        content: [{ type: "text", text: ascii }],
        structuredContent: {
          uiId: session.uiId,
          resourceUri,
          url: interactiveUrl,
          request,
          action: responseAction,
        },
        _meta: {
          ui: {
            resourceUri,
          },
        },
      };
    },
  );

  server.tool(
    "get_ui_response",
    "Retrieve structured UIActionEvent responses submitted by the user for a previously rendered UI session.",
    {
      uiId: z.string().min(1),
      waitMs: z.number().int().nonnegative().max(120_000).optional(),
    },
    async ({ uiId, waitMs }) => {
      const session = store.get(uiId);
      if (!session) {
        return {
          isError: true,
          content: [{ type: "text", text: `Unknown UI session: ${uiId}` }],
        };
      }

      if (session.actions.length === 0 && waitMs && waitMs > 0) {
        await store.waitForAction(uiId, waitMs);
      }

      return {
        content: [{ type: "text", text: JSON.stringify(session.actions, null, 2) }],
        structuredContent: {
          uiId,
          status: session.status,
          actions: session.actions,
        },
      };
    },
  );

  return { server, store };
}
