import {
  ANSI,
  parsePartialRenderUI,
  renderRequestToTuiLines,
  safeValidateRenderUIRequest,
  truncateAnsi,
  type RenderUIRequest,
  type UIActionEvent,
} from "@alive-ui/spec";

export interface OpenCodeToolPart {
  tool: string;
  state: "pending" | "running" | "completed" | "error";
  input?: unknown;
  metadata?: {
    uiId?: string;
    request?: unknown;
    url?: string;
    actions?: UIActionEvent[];
  };
  error?: string;
}

export interface OpenCodeToolRenderProps {
  /** Getter-backed reactive prop matching SolidJS / OpenTUI conventions */
  readonly part: OpenCodeToolPart;
  readonly width?: number;
  readonly onAction?: (event: UIActionEvent) => void;
}

export interface OpenCodeToolView {
  render: (width?: number) => string[];
  handleKey: (key: string) => UIActionEvent | null;
}

export interface OpenCodeTuiContext {
  ui: {
    tool: {
      register: (
        toolName: string,
        renderer: (props: OpenCodeToolRenderProps) => OpenCodeToolView,
      ) => void;
    };
  };
}

/**
 * Isolates plugin rendering errors so a malformed block never crashes the host TUI.
 */
export function withPluginBoundary(fn: () => string[], width: number): string[] {
  try {
    return fn();
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return [truncateAnsi(`${ANSI.red}[alive-ui PluginBoundary] ${msg}${ANSI.reset}`, Math.max(24, width))];
  }
}

function extractRequest(part: OpenCodeToolPart): { request: RenderUIRequest | null; streaming: boolean } {
  const candidate = part.metadata?.request ?? part.input;

  if (typeof candidate === "string") {
    const partial = parsePartialRenderUI(candidate);
    if (partial.blocks.length > 0) {
      return {
        request: {
          title: partial.title,
          subtitle: partial.subtitle,
          interactive: partial.interactive ?? false,
          blocks: partial.blocks,
        },
        streaming: !partial.complete,
      };
    }
    return { request: null, streaming: true };
  }

  const parsed = safeValidateRenderUIRequest(candidate);
  if (parsed.success) {
    return { request: parsed.data, streaming: part.state === "running" || part.state === "pending" };
  }
  return { request: null, streaming: part.state === "running" || part.state === "pending" };
}

export function createOpenCodeRenderUIView(props: OpenCodeToolRenderProps): OpenCodeToolView {
  const render = (overrideWidth?: number): string[] => {
    const width = Math.max(24, overrideWidth ?? props.width ?? 80);
    return withPluginBoundary(() => {
      const part = props.part;
      if (part.state === "error") {
        return [truncateAnsi(`${ANSI.red}alive-ui error: ${part.error ?? "unknown"}${ANSI.reset}`, width)];
      }

      const { request, streaming } = extractRequest(part);
      if (!request) {
        return [truncateAnsi(`${ANSI.dim}alive-ui: waiting for UI blocks…${ANSI.reset}`, width)];
      }

      const lines = renderRequestToTuiLines(request, width);
      if (streaming) {
        lines.push(truncateAnsi(`${ANSI.cyan}⟳ streaming blocks…${ANSI.reset}`, width));
      }
      if (part.metadata?.url) {
        lines.push(truncateAnsi(`${ANSI.dim}↗ ${part.metadata.url}${ANSI.reset}`, width));
      }
      return lines;
    }, width);
  };

  const handleKey = (key: string): UIActionEvent | null => {
    const part = props.part;
    const { request } = extractRequest(part);
    if (!request) return null;

    const uiId = part.metadata?.uiId;
    const first = request.blocks[0];
    if (!first) return null;

    let event: UIActionEvent | null = null;
    if (first.type === "diff" && (key === "a" || key === "r")) {
      const decision = key === "a" ? "approved" : "rejected";
      event = {
        uiId,
        blockId: first.id,
        action: "diff_review",
        payload: {
          file: first.file,
          approved: decision === "approved" ? first.hunks.map((h) => h.id) : [],
          rejected: decision === "rejected" ? first.hunks.map((h) => h.id) : [],
        },
        timestamp: new Date().toISOString(),
      };
    } else if (first.type === "approval") {
      const idx = Number(key) - 1;
      const btn = first.actions[idx];
      if (btn) {
        event = {
          uiId,
          blockId: first.id,
          action: btn.id,
          payload: { decision: btn.id, label: btn.label },
          timestamp: new Date().toISOString(),
        };
      }
    } else if (first.type === "plan" && key === "enter") {
      event = {
        uiId,
        blockId: first.id,
        action: "plan_confirm",
        payload: { steps: first.steps },
        timestamp: new Date().toISOString(),
      };
    }

    if (event) {
      props.onAction?.(event);
    }
    return event;
  };

  return { render, handleKey };
}

export function registerAliveUIOpenCodePlugin(context: OpenCodeTuiContext): void {
  context.ui.tool.register("render_ui", (props) => createOpenCodeRenderUIView(props));
}

export default registerAliveUIOpenCodePlugin;
