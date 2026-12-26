#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { startLocalHttpServer } from "./http.js";
import { createAliveUIMcpServer } from "./server.js";
import { UISessionStore } from "./store.js";

async function main() {
  const store = new UISessionStore();
  const port = Number(process.env.ALIVE_UI_PORT ?? 0);
  const httpServer = await startLocalHttpServer(store, { port });

  const { server } = createAliveUIMcpServer({
    store,
    httpBaseUrl: httpServer.url,
  });

  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`[alive-ui] MCP server ready (localhost fallback: ${httpServer.url})\n`);

  const shutdown = async () => {
    await httpServer.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  process.stderr.write(`[alive-ui] fatal: ${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
});
