# AGENTS.md — Contributor Agent Guide

This monorepo is built so coding agents can add new block types and host adapters cleanly via PR.

## Commands

```bash
pnpm install
pnpm build      # Builds spec -> renderer-web (singlefile HTML) -> mcp-server -> plugins
pnpm typecheck  # Strict tsc --noEmit across all 5 packages
pnpm test       # Vitest suite across all 5 packages
pnpm demo       # Starts interactive localhost showcase on :4173
```

## Adding a New Block Type

1. **Schema (`packages/spec/src/schema.ts`)**: Add the Zod schema to `UIBlockSchema` and `RENDER_UI_JSON_SCHEMA`. Keep field names compact and token-efficient.
2. **TUI Layout (`packages/spec/src/tui.ts`)**: Add the `switch (block.type)` branch in `renderBlockToTuiLines`. Every returned line MUST satisfy `visibleWidth(line) <= width` at both 80 and 120 columns.
3. **ASCII Fallback (`packages/mcp-server/src/ascii.ts`)**: Add the Markdown/ASCII branch in `renderBlockToAscii`.
4. **Web Renderer (`packages/renderer-web/src/blocks/`)**: Add `<YourBlockView />`, wire it in `AliveUIRenderer.tsx`, and emit a `UIActionEvent` on user interaction.
5. **Tests**: Add validation tests in `packages/spec/src/spec.test.ts` and verify 80-col / 120-col rendering in `plugin-opencode` and `plugin-pi`.

## Code Quality Rules

- No dead wrappers, unused exports, or duplicated helpers across packages.
- No comments that restate the code.
- Every test must assert real behavior and fail if the implementation breaks.
