import http from "node:http";
import type { AddressInfo } from "node:net";
import { validateUIActionEvent } from "@alive-ui/spec";
import { renderShowcaseHtml, renderSingleFileHtml } from "@alive-ui/renderer-web";
import type { UISessionStore } from "./store.js";

export interface LocalHttpServer {
  url: string;
  port: number;
  close: () => Promise<void>;
}

function readJsonBody(req: http.IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > 1024 * 1024) {
        reject(new Error("Payload too large"));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch (err) {
        reject(err);
      }
    });
    req.on("error", reject);
  });
}

export async function startLocalHttpServer(
  store: UISessionStore,
  options?: { host?: string; port?: number },
): Promise<LocalHttpServer> {
  const host = options?.host ?? "127.0.0.1";
  const requestedPort = options?.port ?? 0;

  let baseUrl = "";

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", baseUrl || `http://${host}`);
    const pathname = url.pathname;

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    if (req.method === "GET" && pathname === "/") {
      const html = renderShowcaseHtml(store.list(), { apiBaseUrl: baseUrl });
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }

    if (req.method === "GET" && pathname === "/api/sessions") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ sessions: store.list() }));
      return;
    }

    const uiMatch = pathname.match(/^\/ui\/([^/]+)$/);
    if (req.method === "GET" && uiMatch) {
      const uiId = decodeURIComponent(uiMatch[1]!);
      const session = store.get(uiId);
      if (!session) {
        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end(`UI session not found: ${uiId}`);
        return;
      }
      const html = renderSingleFileHtml(session, { apiBaseUrl: baseUrl });
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }

    const actionMatch = pathname.match(/^\/api\/ui\/([^/]+)\/action$/);
    if (req.method === "POST" && actionMatch) {
      const uiId = decodeURIComponent(actionMatch[1]!);
      if (!store.get(uiId)) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: `Unknown UI session: ${uiId}` }));
        return;
      }
      try {
        const body = await readJsonBody(req);
        const event = validateUIActionEvent(body);
        const recorded = store.recordAction(uiId, event);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ ok: true, event: recorded }));
      } catch (err) {
        res.writeHead(400, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: err instanceof Error ? err.message : "Invalid action payload" }));
      }
      return;
    }

    const sseMatch = pathname.match(/^\/api\/ui\/([^/]+)\/events$/);
    if (req.method === "GET" && sseMatch) {
      const uiId = decodeURIComponent(sseMatch[1]!);
      if (!store.get(uiId)) {
        res.writeHead(404, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ error: `Unknown UI session: ${uiId}` }));
        return;
      }
      res.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      });
      const unsubscribe = store.subscribe(uiId, (event) => {
        res.write(`event: action\ndata: ${JSON.stringify(event)}\n\n`);
      });
      req.on("close", unsubscribe);
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not found");
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(requestedPort, host, () => resolve());
  });

  const addr = server.address() as AddressInfo;
  baseUrl = `http://${host}:${addr.port}`;

  return {
    url: baseUrl,
    port: addr.port,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}
