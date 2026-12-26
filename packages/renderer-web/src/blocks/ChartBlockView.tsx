import React, { useState } from "react";
import type { ChartBlock } from "@alive-ui/spec";

const DEFAULT_COLORS = ["#38bdf8", "#34d399", "#a78bfa", "#fbbf24", "#fb7185"];

export function ChartBlockView({ block }: { block: ChartBlock }) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const allValues = block.series.flatMap((s) => s.points.map((p) => p.y));
  const maxVal = Math.max(...allValues, 1);
  const minVal = block.kind === "bar" ? 0 : Math.min(...allValues, 0);
  const range = Math.max(maxVal - minVal, 1);

  const primarySeries = block.series[0]!;
  const pointCount = primarySeries.points.length;

  const width = 640;
  const height = block.kind === "sparkline" ? 72 : 210;
  const padL = block.kind === "sparkline" ? 8 : 44;
  const padR = 16;
  const padT = 16;
  const padB = block.kind === "sparkline" ? 8 : 28;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const xPos = (i: number) =>
    pointCount <= 1 ? padL + plotW / 2 : padL + (i / (pointCount - 1)) * plotW;
  const yPos = (y: number) => padT + plotH - ((y - minVal) / range) * plotH;

  const latest = primarySeries.points[primarySeries.points.length - 1];

  return (
    <section className="aui-card" data-block-id={block.id} data-block-type="chart">
      <header className="aui-card-header">
        <div className="aui-card-title">
          <span>{block.title ?? "Metrics"}</span>
          <span className="aui-pill">{block.kind}</span>
          {latest && (
            <span className="aui-pill accent">
              latest: {latest.y}
              {block.unit ? ` ${block.unit}` : ""}
            </span>
          )}
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", fontSize: 12 }}>
          {block.series.map((s, si) => {
            const color = s.color ?? DEFAULT_COLORS[si % DEFAULT_COLORS.length]!;
            return (
              <span key={s.name} style={{ display: "inline-flex", alignItems: "center", gap: 5, color: "var(--text-muted)" }}>
                <span style={{ width: 8, height: 8, borderRadius: 99, background: color, display: "inline-block" }} />
                {s.name}
              </span>
            );
          })}
        </div>
      </header>

      <div className="aui-card-body">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: "100%", height: "auto", display: "block", overflow: "visible" }}
          onMouseLeave={() => setHoverIdx(null)}
        >
          {block.kind !== "sparkline" &&
            [0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padT + plotH * (1 - t);
              const val = Math.round(minVal + range * t);
              return (
                <g key={t}>
                  <line x1={padL} x2={width - padR} y1={y} y2={y} stroke="var(--border)" strokeDasharray="3 3" />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill="var(--text-dim)"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

          {block.kind === "bar" ? (
            primarySeries.points.map((pt, i) => {
              const slotW = plotW / Math.max(pointCount, 1);
              const barW = Math.min(44, slotW * 0.58);
              const bx = padL + i * slotW + (slotW - barW) / 2;
              const by = yPos(pt.y);
              const bh = Math.max(padT + plotH - by, 2);
              const color = primarySeries.color ?? DEFAULT_COLORS[0]!;
              const isHover = hoverIdx === i;
              return (
                <g key={String(pt.x)} onMouseEnter={() => setHoverIdx(i)} style={{ cursor: "pointer" }}>
                  <rect
                    x={bx}
                    y={by}
                    width={barW}
                    height={bh}
                    rx={5}
                    fill={color}
                    fillOpacity={isHover ? 1 : 0.8}
                  />
                  <text
                    x={bx + barW / 2}
                    y={by - 6}
                    textAnchor="middle"
                    fill="var(--text)"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    {pt.y}
                  </text>
                  <text
                    x={bx + barW / 2}
                    y={height - 8}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="10.5"
                  >
                    {String(pt.x)}
                  </text>
                </g>
              );
            })
          ) : (
            <>
              {block.series.map((s, si) => {
                const color = s.color ?? DEFAULT_COLORS[si % DEFAULT_COLORS.length]!;
                const pts = s.points.map((p, i) => `${xPos(i)},${yPos(p.y)}`).join(" ");
                return (
                  <g key={s.name}>
                    <polyline
                      fill="none"
                      stroke={color}
                      strokeWidth={2.2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      points={pts}
                    />
                    {s.points.map((p, i) => (
                      <circle
                        key={i}
                        cx={xPos(i)}
                        cy={yPos(p.y)}
                        r={hoverIdx === i ? 5 : 3}
                        fill={color}
                        onMouseEnter={() => setHoverIdx(i)}
                        style={{ cursor: "pointer" }}
                      />
                    ))}
                  </g>
                );
              })}

              {block.kind !== "sparkline" &&
                primarySeries.points.map((pt, i) => (
                  <text
                    key={i}
                    x={xPos(i)}
                    y={height - 8}
                    textAnchor="middle"
                    fill="var(--text-muted)"
                    fontSize="10"
                    fontFamily="var(--font-mono)"
                  >
                    {String(pt.x)}
                  </text>
                ))}
            </>
          )}
        </svg>

        {hoverIdx !== null && primarySeries.points[hoverIdx] && (
          <div style={{ marginTop: 8, display: "flex", gap: 12, flexWrap: "wrap", fontSize: 12 }} className="aui-mono">
            <span style={{ color: "var(--text-muted)" }}>x={String(primarySeries.points[hoverIdx]!.x)}</span>
            {block.series.map((s) => (
              <span key={s.name}>
                {s.name}: <strong>{s.points[hoverIdx]?.y}</strong>
                {block.unit ? ` ${block.unit}` : ""}
              </span>
            ))}
          </div>
        )}

        {block.summary && (
          <div style={{ marginTop: 10, fontSize: 12.5, color: "var(--text-muted)" }}>{block.summary}</div>
        )}
      </div>
    </section>
  );
}
