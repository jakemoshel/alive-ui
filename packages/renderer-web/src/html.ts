import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { UIRenderEnvelope } from "@alive-ui/spec";
import type { EmbeddedPayload } from "./app-entry.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let cachedBundleHtml: string | null = null;

function loadBundleHtml(): string {
  if (cachedBundleHtml) return cachedBundleHtml;

  const candidates = [
    path.resolve(__dirname, "bundle/app.html"),
    path.resolve(__dirname, "../dist/bundle/app.html"),
  ];

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      cachedBundleHtml = fs.readFileSync(candidate, "utf8");
      return cachedBundleHtml;
    }
  }

  throw new Error(
    `alive-ui web bundle not found. Run "pnpm --filter @alive-ui/renderer-web build" first. Checked: ${candidates.join(", ")}`,
  );
}

function safeSerialize(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e");
}

function injectPayload(html: string, payload: EmbeddedPayload, pageTitle?: string): string {
  const script = `<script>window.__ALIVE_UI_PAYLOAD__=${safeSerialize(payload)};</script>`;
  let result = html.replace("</head>", `${script}</head>`);
  if (pageTitle) {
    const escapedTitle = pageTitle.replace(/[<>&]/g, "");
    result = result.replace(/<title>.*?<\/title>/, `<title>${escapedTitle} — alive-ui</title>`);
  }
  return result;
}

export function renderSingleFileHtml(
  envelope: UIRenderEnvelope,
  options?: { apiBaseUrl?: string },
): string {
  const html = loadBundleHtml();
  return injectPayload(
    html,
    {
      mode: "session",
      apiBaseUrl: options?.apiBaseUrl,
      envelope,
    },
    envelope.request.title ?? envelope.uiId,
  );
}

export function renderShowcaseHtml(
  envelopes: UIRenderEnvelope[],
  options?: { apiBaseUrl?: string },
): string {
  const html = loadBundleHtml();
  return injectPayload(
    html,
    {
      mode: "showcase",
      apiBaseUrl: options?.apiBaseUrl,
      envelopes,
    },
    "Interactive Showcase",
  );
}
