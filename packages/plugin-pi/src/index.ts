import {
  ANSI,
  renderRequestToTuiLines,
  safeValidateRenderUIRequest,
  truncateAnsi,
  type RenderUIRequest,
  type UIActionEvent,
} from "@alive-ui/spec";

export interface PiTuiComponent {
  render(width: number): string[];
  invalidate(): void;
}

export interface PiCustomUIController {
  render(width: number): string[];
  handleInput(input: string): { done: boolean; value?: UIActionEvent };
}

export interface PiExtensionContext {
  ui: {
    custom<T>(factory: () => {
      render(width: number): string[];
      handleInput(input: string): { done: boolean; value?: T };
    }): Promise<T | undefined>;
  };
}

export interface PiToolResult {
  uiId?: string;
  request?: unknown;
  url?: string;
  structuredContent?: {
    uiId?: string;
    request?: unknown;
    url?: string;
  };
}

export class AliveUIPiComponent implements PiTuiComponent {
  private cache: { width: number; lines: string[] } | null = null;

  constructor(
    private readonly request: RenderUIRequest,
    private readonly url?: string,
  ) {}

  render(width: number): string[] {
    const safeWidth = Math.max(24, width);
    if (this.cache && this.cache.width === safeWidth) {
      return this.cache.lines;
    }

    const lines = renderRequestToTuiLines(this.request, safeWidth);
    if (this.url) {
      lines.push(truncateAnsi(`${ANSI.dim}↗ ${this.url}${ANSI.reset}`, safeWidth));
    }
    this.cache = { width: safeWidth, lines };
    return lines;
  }

  invalidate(): void {
    this.cache = null;
  }
}

export function createInteractivePiController(
  request: RenderUIRequest,
  uiId?: string,
): PiCustomUIController {
  const target = request.blocks.find(
    (b) => b.type === "approval" || b.type === "diff" || b.type === "plan" || b.type === "form",
  );

  return {
    render(width: number): string[] {
      const safeWidth = Math.max(24, width);
      const lines = renderRequestToTuiLines(request, safeWidth);
      lines.push(
        truncateAnsi(
          `${ANSI.cyan}Interactive mode: press [1-9] for approval, [a]/[r] for diff, [enter] to confirm, [esc] to cancel${ANSI.reset}`,
          safeWidth,
        ),
      );
      return lines;
    },

    handleInput(input: string): { done: boolean; value?: UIActionEvent } {
      if (input === "\x1b" || input === "q") {
        return { done: true, value: undefined };
      }
      if (!target) {
        return { done: true, value: undefined };
      }

      if (target.type === "approval") {
        const idx = Number(input) - 1;
        const btn = target.actions[idx];
        if (btn) {
          return {
            done: true,
            value: {
              uiId,
              blockId: target.id,
              action: btn.id,
              payload: { decision: btn.id, label: btn.label },
              timestamp: new Date().toISOString(),
            },
          };
        }
      }

      if (target.type === "diff" && (input === "a" || input === "r")) {
        const approve = input === "a";
        return {
          done: true,
          value: {
            uiId,
            blockId: target.id,
            action: "diff_review",
            payload: {
              file: target.file,
              approved: approve ? target.hunks.map((h) => h.id) : [],
              rejected: approve ? [] : target.hunks.map((h) => h.id),
            },
            timestamp: new Date().toISOString(),
          },
        };
      }

      if (target.type === "plan" && (input === "\r" || input === "\n" || input === "enter")) {
        return {
          done: true,
          value: {
            uiId,
            blockId: target.id,
            action: "plan_confirm",
            payload: { steps: target.steps },
            timestamp: new Date().toISOString(),
          },
        };
      }

      if (target.type === "form" && (input === "\r" || input === "\n" || input === "enter")) {
        const defaults = Object.fromEntries(target.fields.map((f) => [f.name, f.defaultValue ?? null]));
        return {
          done: true,
          value: {
            uiId,
            blockId: target.id,
            action: "form_submit",
            payload: defaults,
            timestamp: new Date().toISOString(),
          },
        };
      }

      return { done: false };
    },
  };
}

export function createAliveUIPiExtension() {
  return {
    name: "alive-ui",
    toolName: "render_ui",

    renderCall(args: unknown): PiTuiComponent {
      const parsed = safeValidateRenderUIRequest(args);
      const title = parsed.success ? parsed.data.title ?? `${parsed.data.blocks.length} block(s)` : "UI blocks";
      return {
        render(width: number): string[] {
          return [truncateAnsi(`${ANSI.cyan}◆ render_ui${ANSI.reset} ${title}`, Math.max(24, width))];
        },
        invalidate() {},
      };
    },

    renderResult(result: PiToolResult): PiTuiComponent {
      const rawRequest = result.structuredContent?.request ?? result.request;
      const url = result.structuredContent?.url ?? result.url;
      const parsed = safeValidateRenderUIRequest(rawRequest);

      if (!parsed.success) {
        return {
          render(width: number): string[] {
            return [truncateAnsi(`${ANSI.red}alive-ui: invalid block payload${ANSI.reset}`, Math.max(24, width))];
          },
          invalidate() {},
        };
      }

      return new AliveUIPiComponent(parsed.data, url);
    },

    async promptInteractive(
      ctx: PiExtensionContext,
      request: RenderUIRequest,
      uiId?: string,
    ): Promise<UIActionEvent | undefined> {
      return ctx.ui.custom(() => createInteractivePiController(request, uiId));
    },
  };
}

export default createAliveUIPiExtension;
