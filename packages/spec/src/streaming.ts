import { UIBlock, UIBlockSchema } from "./schema.js";

export interface PartialRenderUIResult {
  complete: boolean;
  title?: string;
  subtitle?: string;
  interactive?: boolean;
  blocks: UIBlock[];
  raw?: unknown;
}

/**
 * Best-effort repairs a truncated JSON string (such as an in-flight LLM tool call)
 * so that valid prefixes can be parsed into objects during streaming.
 */
export function parsePartialJson(input: string): { value: unknown; complete: boolean } | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  try {
    return { value: JSON.parse(trimmed), complete: true };
  } catch {
    // Fall through to partial repair.
  }

  let inString = false;
  let escaped = false;
  const stack: string[] = [];
  let out = "";

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]!;
    out += ch;

    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{") {
      stack.push("}");
    } else if (ch === "[") {
      stack.push("]");
    } else if (ch === "}" || ch === "]") {
      if (stack.length > 0 && stack[stack.length - 1] === ch) {
        stack.pop();
      }
    }
  }

  if (inString) {
    if (escaped) {
      out = out.slice(0, -1);
    }
    out += '"';
  }

  // Strip dangling colon/key, half-typed key, or trailing commas before closing containers.
  const candidates = [
    out,
    out.replace(/,\s*$/, ""),
    out.replace(/,\s*"[^"]*"\s*:\s*$/, ""),
    out.replace(/"[^"]*"\s*:\s*$/, ""),
    out.replace(/,\s*"[^"]*"\s*$/, ""),
    out.replace(/"[^"]*"\s*$/, ""),
    out.replace(/:\s*$/, ": null"),
  ];

  const closer = [...stack].reverse().join("");

  for (const base of candidates) {
    const cleaned = base.replace(/,\s*([}\]])/g, "$1").replace(/,\s*$/, "");
    try {
      const parsed = JSON.parse(cleaned + closer);
      return { value: parsed, complete: false };
    } catch {
      // Try next candidate
    }
  }

  return null;
}

/**
 * Parses a streaming RenderUIRequest JSON chunk into whatever complete, valid
 * UIBlocks have arrived so far.
 */
export function parsePartialRenderUI(chunk: string): PartialRenderUIResult {
  const parsed = parsePartialJson(chunk);
  if (!parsed || typeof parsed.value !== "object" || parsed.value === null) {
    return { complete: false, blocks: [] };
  }

  const obj = parsed.value as Record<string, unknown>;
  const blocks: UIBlock[] = [];

  if (Array.isArray(obj.blocks)) {
    for (const candidate of obj.blocks) {
      const validated = UIBlockSchema.safeParse(candidate);
      if (validated.success) {
        blocks.push(validated.data);
      }
    }
  }

  const result: PartialRenderUIResult = {
    complete: parsed.complete && blocks.length > 0,
    blocks,
    raw: obj,
  };

  if (typeof obj.title === "string") result.title = obj.title;
  if (typeof obj.subtitle === "string") result.subtitle = obj.subtitle;
  if (typeof obj.interactive === "boolean") result.interactive = obj.interactive;

  return result;
}
