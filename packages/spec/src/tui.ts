import type { RenderUIRequest, UIBlock } from "./schema.js";

const ANSI_RE = /\x1b\[[0-9;]*m/g;

export const ANSI = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  magenta: "\x1b[35m",
} as const;

export function stripAnsi(text: string): string {
  return text.replace(ANSI_RE, "");
}

export function visibleWidth(text: string): number {
  return Array.from(stripAnsi(text)).length;
}

/**
 * Truncates an ANSI-styled line so its visible width never exceeds maxWidth.
 */
export function truncateAnsi(text: string, maxWidth: number): string {
  if (maxWidth <= 0) return "";
  if (visibleWidth(text) <= maxWidth) return text;

  const limit = Math.max(1, maxWidth - 1);
  let out = "";
  let vis = 0;
  let i = 0;
  let hadAnsi = false;

  while (i < text.length && vis < limit) {
    if (text[i] === "\x1b" && text[i + 1] === "[") {
      const end = text.indexOf("m", i);
      if (end !== -1) {
        out += text.slice(i, end + 1);
        hadAnsi = true;
        i = end + 1;
        continue;
      }
    }
    const cp = text.codePointAt(i)!;
    const ch = String.fromCodePoint(cp);
    out += ch;
    vis += 1;
    i += ch.length;
  }

  return `${out}…${hadAnsi ? ANSI.reset : ""}`;
}

export function padAnsi(text: string, width: number): string {
  const truncated = truncateAnsi(text, width);
  const pad = Math.max(0, width - visibleWidth(truncated));
  return truncated + " ".repeat(pad);
}

export function drawBox(title: string, bodyLines: string[], width: number): string[] {
  const inner = Math.max(10, width - 4);
  const titleText = truncateAnsi(title, Math.max(4, inner - 2));
  const titleFill = Math.max(0, width - 5 - visibleWidth(titleText));
  const top = `╭─ ${ANSI.bold}${titleText}${ANSI.reset} ${"─".repeat(titleFill)}╮`;
  const bottom = `╰${"─".repeat(Math.max(0, width - 2))}╯`;
  const middle = bodyLines.map((line) => `│ ${padAnsi(line, inner)} │`);
  return [top, ...middle, bottom];
}

const SPARK = ["▁", "▂", "▃", "▄", "▅", "▆", "▇", "█"];

export function renderSparkline(values: number[]): string {
  if (values.length === 0) return "";
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(max - min, 1);
  return values
    .map((v) => SPARK[Math.min(SPARK.length - 1, Math.floor(((v - min) / span) * (SPARK.length - 1)))]!)
    .join("");
}

export function renderBlockToTuiLines(block: UIBlock, width: number): string[] {
  const inner = Math.max(10, width - 4);

  switch (block.type) {
    case "diff": {
      const body: string[] = [];
      for (const hunk of block.hunks) {
        body.push(`${ANSI.cyan}${hunk.header}${ANSI.reset}`);
        for (const line of hunk.lines) {
          if (line.kind === "add") {
            body.push(`${ANSI.green}+ ${line.content}${ANSI.reset}`);
          } else if (line.kind === "remove") {
            body.push(`${ANSI.red}- ${line.content}${ANSI.reset}`);
          } else {
            body.push(`${ANSI.dim}  ${line.content}${ANSI.reset}`);
          }
        }
      }
      if (block.approvable) {
        body.push(`${ANSI.dim}[a] Approve all  [r] Reject all  [enter] Submit review${ANSI.reset}`);
      }
      return drawBox(`DIFF ${block.file}`, body, width);
    }

    case "plan": {
      const body = block.steps.map((s, i) => {
        const box = s.enabled === false ? "[ ]" : s.status === "done" ? `${ANSI.green}[✓]${ANSI.reset}` : `${ANSI.cyan}[●]${ANSI.reset}`;
        return `${box} ${i + 1}. ${s.title} ${ANSI.dim}(${s.status})${ANSI.reset}`;
      });
      if (block.editable) {
        body.push(`${ANSI.dim}[space] Toggle step  [↑/↓] Reorder  [enter] Confirm plan${ANSI.reset}`);
      }
      return drawBox(`PLAN ${block.title}`, body, width);
    }

    case "table": {
      const colCount = block.columns.length;
      const colW = Math.max(6, Math.floor((inner - (colCount - 1) * 3) / colCount));
      const header = block.columns.map((c) => `${ANSI.bold}${padAnsi(c.label, colW)}${ANSI.reset}`).join(" │ ");
      const sep = block.columns.map(() => "─".repeat(colW)).join("─┼─");
      const rows = block.rows.map((r) =>
        block.columns.map((c) => padAnsi(String(r[c.key] ?? ""), colW)).join(" │ "),
      );
      return drawBox(block.title ?? "TABLE", [header, sep, ...rows], width);
    }

    case "chart": {
      const body: string[] = [];
      const allVals = block.series.flatMap((s) => s.points.map((p) => p.y));
      const maxVal = Math.max(...allVals, 1);

      if (block.kind === "bar") {
        const s = block.series[0]!;
        const barMax = Math.max(8, inner - 22);
        for (const pt of s.points) {
          const fill = Math.max(1, Math.round((pt.y / maxVal) * barMax));
          const label = padAnsi(String(pt.x), 10);
          body.push(`${label} ${ANSI.magenta}${"█".repeat(fill)}${ANSI.reset} ${pt.y}${block.unit ? ` ${block.unit}` : ""}`);
        }
      } else {
        for (const s of block.series) {
          const vals = s.points.map((p) => p.y);
          const latest = vals[vals.length - 1];
          body.push(
            `${padAnsi(s.name, 10)} ${ANSI.cyan}${renderSparkline(vals)}${ANSI.reset}  latest: ${latest}${block.unit ? ` ${block.unit}` : ""}`,
          );
        }
      }
      if (block.summary) {
        body.push(`${ANSI.dim}${block.summary}${ANSI.reset}`);
      }
      return drawBox(`CHART ${block.title ?? block.kind}`, body, width);
    }

    case "form": {
      const body = block.fields.map((f) => {
        const val = f.defaultValue !== undefined ? JSON.stringify(f.defaultValue) : "—";
        return `${ANSI.bold}${f.label}${ANSI.reset} ${ANSI.dim}(${f.kind})${ANSI.reset}: ${val}`;
      });
      body.push(`${ANSI.cyan}[ ${block.submitLabel ?? "Submit"} ]${ANSI.reset}`);
      return drawBox(`FORM ${block.title}`, body, width);
    }

    case "approval": {
      const tone = block.severity === "danger" ? ANSI.red : block.severity === "warning" ? ANSI.yellow : ANSI.cyan;
      const body = [block.summary];
      if (block.details) {
        for (const d of block.details) body.push(`${ANSI.dim}• ${d}${ANSI.reset}`);
      }
      const actions = block.actions.map((a, i) => `${tone}[${i + 1}] ${a.label}${ANSI.reset}`).join("  ");
      body.push(actions);
      return drawBox(`APPROVAL ${block.title}`, body, width);
    }
  }
}

export function renderRequestToTuiLines(request: RenderUIRequest, width: number): string[] {
  const safeWidth = Math.max(24, width);
  const lines: string[] = [];
  if (request.title) {
    lines.push(truncateAnsi(`${ANSI.bold}${request.title}${ANSI.reset}`, safeWidth));
  }
  if (request.subtitle) {
    lines.push(truncateAnsi(`${ANSI.dim}${request.subtitle}${ANSI.reset}`, safeWidth));
  }
  for (const block of request.blocks) {
    lines.push(...renderBlockToTuiLines(block, safeWidth));
  }
  return lines;
}
