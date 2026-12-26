# alive-ui

Open-source Intelligent UI spec, MCP server, web renderer, and native TUI plugins that let any coding agent render live, interactive UIs natively inside **OpenCode**, **Pi.dev**, **Claude Desktop / VS Code / Goose / LibreChat / T3 Code (MCP Apps)**, and **Claude Code / Codex**.

## Packages

| Package | Role |
| --- | --- |
| `@alive-ui/spec` | Compact Zod schemas for all 6 v0.1 blocks (`diff`, `plan`, `table`, `chart`, `form`, `approval`), JSON Schema export, streaming partial-JSON parser, and ANSI-aware TUI layout primitives. |
| `@alive-ui/renderer-web` | High-taste React components (dual-use: mid-session agent cards or drop-in project components) + single-file self-contained HTML bundle for MCP Apps (`_meta.ui.resourceUri`) and localhost. |
| `@alive-ui/mcp-server` | MCP server exposing `render_ui` and `get_ui_response`, `ui://alive-ui/session/{id}` MCP Apps resource, ASCII/Markdown fallback, and local HTTP + SSE action server. |
| `@alive-ui/plugin-opencode` | Native OpenCode TUI plugin (`context.ui.tool.register("render_ui", ...)`) with getter-backed reactive props, streaming block rendering, `PluginBoundary`, and keyboard actions. |
| `@alive-ui/plugin-pi` | Native Pi.dev extension (`renderCall` / `renderResult` returning a `visibleWidth()`-safe `Component` + `ctx.ui.custom()` interactive controller). |

## Quick Start

```bash
pnpm install
pnpm build
pnpm test
pnpm demo
```

Open `http://127.0.0.1:4173` to interact with all 3 v0.1 core use cases (Interactive Diff & Plan Review, Live Data/Logs/Metrics Explorer, and Structured Approvals & Config Forms) and watch `UIActionEvent` payloads fire live.

## Host Setup

### Claude Desktop / VS Code / Goose / LibreChat (MCP Apps)

Add to your MCP config:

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

Text-only hosts receive a clean Markdown/ASCII fallback plus a live `http://127.0.0.1:<port>/ui/<id>` link for full interactive review.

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

## License

MIT
