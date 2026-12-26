import React, { useMemo, useState } from "react";
import type { TableBlock, UIActionEvent } from "@alive-ui/spec";

export function TableBlockView({
  block,
  onAction,
}: {
  block: TableBlock;
  onAction: (event: UIActionEvent) => void;
}) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = block.rows;
    if (q) {
      rows = rows.filter((row) =>
        block.columns.some((col) => String(row[col.key] ?? "").toLowerCase().includes(q)),
      );
    }
    if (sortKey) {
      rows = [...rows].sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (typeof av === "number" && typeof bv === "number") {
          return sortDir === "asc" ? av - bv : bv - av;
        }
        return sortDir === "asc"
          ? String(av ?? "").localeCompare(String(bv ?? ""))
          : String(bv ?? "").localeCompare(String(av ?? ""));
      });
    }
    return rows;
  }, [block.columns, block.rows, query, sortDir, sortKey]);

  const onSort = (key: string) => {
    if (!block.sortable) return;
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const badgeTone = (val: string) => {
    const u = val.toUpperCase();
    if (u.includes("500") || u.includes("ERR") || u.includes("FAIL")) return "red";
    if (u.includes("429") || u.includes("WARN") || u.includes("RATE")) return "amber";
    if (u.includes("200") || u.includes("OK") || u.includes("PASS")) return "green";
    return "accent";
  };

  return (
    <section className="aui-card" data-block-id={block.id} data-block-type="table">
      <header className="aui-card-header">
        <div className="aui-card-title">
          <span>{block.title ?? "Data Explorer"}</span>
          <span className="aui-pill">{filtered.length} rows</span>
        </div>
        {block.filterable && (
          <div style={{ width: 220, maxWidth: "100%" }}>
            <input
              className="aui-input"
              placeholder="Filter rows..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        )}
      </header>

      <div className="aui-table-wrap">
        <table className="aui-table">
          <thead>
            <tr>
              {block.columns.map((col) => (
                <th
                  key={col.key}
                  className={block.sortable ? "sortable" : ""}
                  style={{ textAlign: col.align ?? "left" }}
                  onClick={() => onSort(col.key)}
                >
                  {col.label}
                  {sortKey === col.key ? (sortDir === "asc" ? " ↑" : " ↓") : ""}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, idx) => (
              <tr
                key={idx}
                style={selectedIdx === idx ? { background: "var(--accent-bg)" } : undefined}
                onClick={() => {
                  setSelectedIdx(idx);
                  onAction({
                    blockId: block.id,
                    action: "table_row_select",
                    payload: { index: idx, row },
                  });
                }}
              >
                {block.columns.map((col) => {
                  const raw = row[col.key];
                  const str = raw == null ? "—" : String(raw);
                  return (
                    <td
                      key={col.key}
                      style={{ textAlign: col.align ?? "left" }}
                      className={col.format === "mono" || col.format === "number" ? "aui-mono" : ""}
                    >
                      {col.format === "badge" ? (
                        <span className={`aui-pill ${badgeTone(str)}`}>{str}</span>
                      ) : col.format === "number" && typeof raw === "number" ? (
                        raw.toLocaleString()
                      ) : (
                        str
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={block.columns.length} style={{ textAlign: "center", color: "var(--text-dim)", padding: 20 }}>
                  No rows match “{query}”
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
