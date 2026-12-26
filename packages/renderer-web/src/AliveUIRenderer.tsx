import React from "react";
import type { RenderUIRequest, UIActionEvent, UIBlock } from "@alive-ui/spec";
import { DiffBlockView } from "./blocks/DiffBlockView.js";
import { PlanBlockView } from "./blocks/PlanBlockView.js";
import { TableBlockView } from "./blocks/TableBlockView.js";
import { ChartBlockView } from "./blocks/ChartBlockView.js";
import { FormBlockView } from "./blocks/FormBlockView.js";
import { ApprovalBlockView } from "./blocks/ApprovalBlockView.js";

export interface AliveUIRendererProps {
  request: RenderUIRequest;
  uiId?: string;
  onAction?: (event: UIActionEvent) => void;
}

export function AliveUIBlock({
  block,
  onAction,
}: {
  block: UIBlock;
  onAction: (event: UIActionEvent) => void;
}) {
  switch (block.type) {
    case "diff":
      return <DiffBlockView block={block} onAction={onAction} />;
    case "plan":
      return <PlanBlockView block={block} onAction={onAction} />;
    case "table":
      return <TableBlockView block={block} onAction={onAction} />;
    case "chart":
      return <ChartBlockView block={block} />;
    case "form":
      return <FormBlockView block={block} onAction={onAction} />;
    case "approval":
      return <ApprovalBlockView block={block} onAction={onAction} />;
  }
}

export function AliveUIRenderer({ request, uiId, onAction }: AliveUIRendererProps) {
  const emit = (event: UIActionEvent) => {
    const enriched: UIActionEvent = {
      ...event,
      uiId: event.uiId ?? uiId,
      timestamp: event.timestamp ?? new Date().toISOString(),
    };
    onAction?.(enriched);
  };

  return (
    <div className="aui-root">
      {(request.title || request.subtitle) && (
        <div className="aui-header">
          {request.title && <h1>{request.title}</h1>}
          {request.subtitle && <p>{request.subtitle}</p>}
        </div>
      )}
      <div className="aui-stack">
        {request.blocks.map((block) => (
          <AliveUIBlock key={block.id} block={block} onAction={emit} />
        ))}
      </div>
    </div>
  );
}
