# alive-ui

**Open-source Intelligent UI spec, MCP server, web renderer, and native TUI plugins for coding agents.**

One compact block spec + one MCP server that lets any coding agent render live, interactive UIs natively inside **OpenCode**, **Pi.dev**, **Claude Desktop / VS Code / Goose / LibreChat / T3 Code (MCP Apps)**, and **Claude Code / Codex** — and lets you drop the exact same React blocks straight into your own app.

## Why alive-ui?

Coding agents still dump walls of static Markdown for diffs, execution plans, query tables, latency metrics, config forms, and approval gates. Existing GenUI tools are either closed inside one chat app, web-only without terminal support, or read-only without a structured callback loop.

`alive-ui` solves this with four primitives:

1. **One Cross-Harness Block Spec (`@alive-ui/spec`)** — Compact, token-efficient Zod schemas + JSON Schema + streaming partial-JSON parser that compile to both rich web UIs and native terminal UIs from a single `render_ui` call.
2. **Unified Bidirectional Action Loop (`UIActionEvent`)** — Approving diff hunks, toggling/reordering plan steps, selecting table rows, submitting forms, or clicking approval gates returns structured JSON straight back into the active agent turn across web and terminal hosts.
3. **Dual-Use Blocks ("Show Me" + "Ship It")** — Use the blocks mid-session to review agent work, or import `<AliveUIRenderer />` and individual block views directly into your own React project.
4. **Auto-Detecting Multi-Host Distribution** — Native TUI in OpenCode and Pi.dev, single-file interactive HTML via MCP Apps (`_meta.ui.resourceUri`) in Claude Desktop / VS Code / Goose / LibreChat / T3 Code, and clean Markdown/ASCII + localhost interactive fallback in text-only CLIs (Claude Code, Codex).

## Architecture

```text
Any Coding Agent (Claude, GPT, Gemini, Local)
        │
        ▼  calls MCP tool: render_ui(RenderUIRequest)
┌───────────────────────────────────────────────────────┐
│  @alive-ui/mcp-server                                 │
│  • Validates compact block spec (Zod / @alive-ui/spec)│
│  • Manages stateful sessions & UIActionEvent callbacks│
│  • Emits _meta.ui.resourceUri (MCP Apps HTML bundle)  │
│  • Serves localhost HTTP + SSE fallback + ASCII view  │
└───────────┬───────────────────┬───────────────────────┘
            │                   │
            ▼                   ▼
   @alive-ui/renderer-web   Native TUI Adapters
   (React single-file HTML) • @alive-ui/plugin-opencode (OpenTUI)
   Claude Desktop, VS Code, • @alive-ui/plugin-pi (Pi TUI)
   Goose, LibreChat, T3*    • CLI fallback (Claude Code, Codex)
```

## Monorepo Packages

| Package | Description |
| --- | --- |
| [`packages/spec`](./packages/spec) | `@alive-ui/spec` — Zod schemas for all 6 v0.1 blocks, `RenderUIRequest`, `UIActionEvent`, JSON Schema export, streaming partial-JSON parser, fixtures, and ANSI-aware TUI layout primitives. |
| [`packages/renderer-web`](./packages/renderer-web) | `@alive-ui/renderer-web` — High-taste React block components + Vite single-file HTML bundle (`dist/bundle/app.html`) with MCP Apps `postMessage` and localhost HTTP action bridge. |
| [`packages/mcp-server`](./packages/mcp-server) | `@alive-ui/mcp-server` — MCP server (`render_ui`, `get_ui_response`), `ui://alive-ui/session/{uiId}` MCP Apps resource provider, Markdown/ASCII fallback, and localhost HTTP + SSE server. |
| [`packages/plugin-opencode`](./packages/plugin-opencode) | `@alive-ui/plugin-opencode` — Native OpenCode TUI plugin (`context.ui.tool.register("render_ui", ...)`) with getter-backed reactive streaming props, `PluginBoundary`, and keyboard actions. |
| [`packages/plugin-pi`](./packages/plugin-pi) | `@alive-ui/plugin-pi` — Native Pi.dev extension (`renderCall` / `renderResult` returning a `visibleWidth()`-safe `Component` + `ctx.ui.custom()` interactive controller). |

## v0.1 Block Catalog & Core Use Cases

| Use Case | Blocks | Inline User Actions (`UIActionEvent`) |
| --- | --- | --- |
| **1. Interactive Diff & Plan Review** (Lead) | `diff`, `plan` | Approve/reject individual hunks, toggle/edit/reorder plan steps, submit structured review (`diff_review`, `plan_confirm`). |
| **2. Live Data, Logs & Metrics Explorer** | `chart`, `table` | Inspect interactive SVG `line` / `bar` / `sparkline` charts, filter and sort SQL/log rows (`table_row_select`). |
| **3. Structured Approvals & Config Forms** | `form`, `approval` | Fill text, textarea, number, toggle, select, slider, and multiselect fields; click severity-styled approval buttons (`form_submit`, `<action.id>`). |

See runnable JSON payloads in [`examples/`](./examples):
- [`examples/diff-plan.json`](./examples/diff-plan.json)
- [`examples/metrics-logs.json`](./examples/metrics-logs.json)
- [`examples/approval-form.json`](./examples/approval-form.json)

## Quick Start

```bash
pnpm install
pnpm build
pnpm typecheck
pnpm test
pnpm demo
```

`pnpm demo` starts the interactive showcase on `http://127.0.0.1:4173` with all 3 core use cases pre-loaded and a live **Agent Action Loop (`UIActionEvent`)** JSON inspector.

## Host Setup

### Claude Desktop / VS Code / Goose / LibreChat (MCP Apps)

```json
{
  "mcpServers": {
    "alive-ui": {
      "command": "npx",
      "args": ["-y", "@alive-ui/mcp-server"]
    }
  }
}
```

### Claude Code / Codex CLI

```bash
claude mcp add alive-ui -- npx -y @alive-ui/mcp-server
```

Text-only hosts automatically receive a clean Markdown/ASCII view plus an interactive `http://127.0.0.1:<port>/ui/<id>` URL.

### OpenCode

```ts
import registerAliveUIOpenCodePlugin from "@alive-ui/plugin-opencode";

export default registerAliveUIOpenCodePlugin;
```

### Pi.dev

```ts
import createAliveUIPiExtension from "@alive-ui/plugin-pi";

export default createAliveUIPiExtension();
```

### Drop-in React Usage ("Ship It")

```tsx
import { AliveUIRenderer } from "@alive-ui/renderer-web";
import { DIFF_PLAN_FIXTURE } from "@alive-ui/spec";

export function ReviewPanel() {
  return (
    <AliveUIRenderer
      request={DIFF_PLAN_FIXTURE}
      onAction={(event) => console.log("Structured UIActionEvent:", event)}
    />
  );
}
```

## Contributing

See [`AGENTS.md`](./AGENTS.md) for agent-first instructions on adding new block types and [`CONTRIBUTING.md`](./CONTRIBUTING.md) for PR guidelines.

## License

[MIT](./LICENSE)
