import type { UIActionEvent } from "@alive-ui/spec";

export interface ActionDispatchResult {
  transport: "mcp-apps" | "http" | "local";
  ok: boolean;
  error?: string;
}

/**
 * Dispatches a UIActionEvent back to the active coding agent via:
 * 1. MCP Apps iframe postMessage bridge (Claude Desktop, VS Code, Goose, LibreChat, T3 Code)
 * 2. Localhost HTTP callback endpoint (POST /api/ui/:id/action)
 */
export async function dispatchUIAction(
  event: UIActionEvent,
  apiBaseUrl?: string,
): Promise<ActionDispatchResult> {
  // 1. MCP Apps postMessage protocol when hosted inside an iframe
  if (typeof window !== "undefined" && window.parent && window.parent !== window) {
    try {
      window.parent.postMessage(
        {
          jsonrpc: "2.0",
          method: "ui/action",
          params: event,
        },
        "*",
      );
      return { transport: "mcp-apps", ok: true };
    } catch (err) {
      return {
        transport: "mcp-apps",
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  // 2. Localhost HTTP fallback server
  if (apiBaseUrl && event.uiId) {
    try {
      const res = await fetch(`${apiBaseUrl.replace(/\/$/, "")}/api/ui/${encodeURIComponent(event.uiId)}/action`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
      });
      return { transport: "http", ok: res.ok, error: res.ok ? undefined : `HTTP ${res.status}` };
    } catch (err) {
      return {
        transport: "http",
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }

  return { transport: "local", ok: true };
}
