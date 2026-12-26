import { renderSparkline, type RenderUIRequest, type UIBlock } from "@alive-ui/spec";

function renderBlockToAscii(block: UIBlock): string {
  switch (block.type) {
    case "diff": {
      const lines = [`### Diff: \`${block.file}\``];
      for (const h of block.hunks) {
        lines.push(`\`${h.header}\``);
        lines.push("```diff");
        for (const l of h.lines) {
          const prefix = l.kind === "add" ? "+" : l.kind === "remove" ? "-" : " ";
          lines.push(`${prefix}${l.content}`);
        }
        lines.push("```");
      }
      return lines.join("\n");
    }

    case "plan": {
      const lines = [`### Plan: ${block.title}`];
      for (const step of block.steps) {
        const mark = step.enabled === false ? " " : step.status === "done" ? "x" : "~";
        lines.push(`- [${mark}] ${step.title} (${step.status})`);
      }
      return lines.join("\n");
    }

    case "table": {
      const lines = block.title ? [`### ${block.title}`] : [];
      const headers = block.columns.map((c) => c.label);
      lines.push(`| ${headers.join(" | ")} |`);
      lines.push(`| ${headers.map(() => "---").join(" | ")} |`);
      for (const row of block.rows) {
        const cells = block.columns.map((c) => String(row[c.key] ?? ""));
        lines.push(`| ${cells.join(" | ")} |`);
      }
      return lines.join("\n");
    }

    case "chart": {
      const lines = [`### ${block.title ?? "Chart"} (${block.kind})`];
      for (const s of block.series) {
        const vals = s.points.map((p) => p.y);
        const latest = vals[vals.length - 1];
        const unit = block.unit ? ` ${block.unit}` : "";
        lines.push(`- ${s.name}: ${renderSparkline(vals)} (latest: ${latest}${unit})`);
      }
      if (block.summary) lines.push(`> ${block.summary}`);
      return lines.join("\n");
    }

    case "form": {
      const lines = [`### Form: ${block.title}`];
      for (const f of block.fields) {
        const def = f.defaultValue !== undefined ? ` = ${JSON.stringify(f.defaultValue)}` : "";
        lines.push(`- **${f.label}** (\`${f.name}\`, ${f.kind}${f.required ? ", required" : ""})${def}`);
      }
      return lines.join("\n");
    }

    case "approval": {
      const lines = [`### Approval [${block.severity}]: ${block.title}`, block.summary];
      if (block.details) {
        for (const d of block.details) lines.push(`- ${d}`);
      }
      lines.push(`Actions: ${block.actions.map((a) => `[${a.label}]`).join("  ")}`);
      return lines.join("\n");
    }
  }
}

export function renderBlocksToAscii(request: RenderUIRequest, interactiveUrl?: string): string {
  const parts: string[] = [];
  if (request.title) parts.push(`## ${request.title}`);
  if (request.subtitle) parts.push(request.subtitle);
  for (const block of request.blocks) {
    parts.push(renderBlockToAscii(block));
  }
  if (interactiveUrl) {
    parts.push(`---\nInteractive UI: ${interactiveUrl}`);
  }
  return parts.join("\n\n");
}
