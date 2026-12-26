import { z } from "zod";

export const DiffLineSchema = z.object({
  kind: z.enum(["add", "remove", "context"]),
  content: z.string(),
  oldLine: z.number().int().positive().optional(),
  newLine: z.number().int().positive().optional(),
});

export const DiffHunkSchema = z.object({
  id: z.string().min(1),
  header: z.string(),
  oldStart: z.number().int().nonnegative().default(1),
  newStart: z.number().int().nonnegative().default(1),
  lines: z.array(DiffLineSchema).min(1),
});

export const DiffBlockSchema = z.object({
  type: z.literal("diff"),
  id: z.string().min(1),
  file: z.string().min(1),
  language: z.string().optional(),
  hunks: z.array(DiffHunkSchema).min(1),
  approvable: z.boolean().optional().default(true),
});

export const PlanStepSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  detail: z.string().optional(),
  status: z.enum(["pending", "in_progress", "done", "skipped"]).optional().default("pending"),
  enabled: z.boolean().optional().default(true),
});

export const PlanBlockSchema = z.object({
  type: z.literal("plan"),
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  steps: z.array(PlanStepSchema).min(1),
  editable: z.boolean().optional().default(true),
});

export const TableColumnSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  align: z.enum(["left", "right", "center"]).optional().default("left"),
  format: z.enum(["text", "number", "badge", "mono"]).optional().default("text"),
});

export const TableBlockSchema = z.object({
  type: z.literal("table"),
  id: z.string().min(1),
  title: z.string().optional(),
  columns: z.array(TableColumnSchema).min(1),
  rows: z.array(z.record(z.unknown())),
  filterable: z.boolean().optional().default(true),
  sortable: z.boolean().optional().default(true),
});

export const ChartPointSchema = z.object({
  x: z.union([z.string(), z.number()]),
  y: z.number(),
});

export const ChartSeriesSchema = z.object({
  name: z.string().min(1),
  color: z.string().optional(),
  points: z.array(ChartPointSchema).min(1),
});

export const ChartBlockSchema = z.object({
  type: z.literal("chart"),
  id: z.string().min(1),
  title: z.string().optional(),
  kind: z.enum(["line", "bar", "sparkline"]),
  series: z.array(ChartSeriesSchema).min(1),
  unit: z.string().optional(),
  summary: z.string().optional(),
});

export const FormFieldOptionSchema = z.object({
  label: z.string().min(1),
  value: z.string(),
});

export const FormFieldSchema = z.object({
  name: z.string().min(1),
  label: z.string().min(1),
  kind: z.enum(["text", "textarea", "number", "toggle", "select", "slider", "multiselect"]),
  required: z.boolean().optional().default(false),
  defaultValue: z.unknown().optional(),
  placeholder: z.string().optional(),
  description: z.string().optional(),
  options: z.array(FormFieldOptionSchema).optional(),
  min: z.number().optional(),
  max: z.number().optional(),
  step: z.number().optional(),
});

export const FormBlockSchema = z.object({
  type: z.literal("form"),
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional(),
  fields: z.array(FormFieldSchema).min(1),
  submitLabel: z.string().optional().default("Submit"),
});

export const ActionButtonSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  variant: z.enum(["primary", "secondary", "danger"]).optional().default("secondary"),
});

export const ApprovalBlockSchema = z.object({
  type: z.literal("approval"),
  id: z.string().min(1),
  title: z.string().min(1),
  summary: z.string().min(1),
  details: z.array(z.string()).optional(),
  severity: z.enum(["info", "warning", "danger"]).optional().default("info"),
  actions: z.array(ActionButtonSchema).min(1),
});

export const UIBlockSchema = z.discriminatedUnion("type", [
  DiffBlockSchema,
  PlanBlockSchema,
  TableBlockSchema,
  ChartBlockSchema,
  FormBlockSchema,
  ApprovalBlockSchema,
]);

export const RenderUIRequestSchema = z.object({
  title: z.string().optional(),
  subtitle: z.string().optional(),
  blocks: z.array(UIBlockSchema).min(1),
  interactive: z.boolean().optional().default(false),
});

export const UIActionEventSchema = z.object({
  uiId: z.string().optional(),
  blockId: z.string().min(1),
  action: z.string().min(1),
  payload: z.record(z.unknown()).default({}),
  timestamp: z.string().optional(),
});

export const UIRenderEnvelopeSchema = z.object({
  uiId: z.string().min(1),
  request: RenderUIRequestSchema,
  createdAt: z.string(),
  actions: z.array(UIActionEventSchema).default([]),
  status: z.enum(["open", "responded", "closed"]).default("open"),
});

export type DiffLine = z.infer<typeof DiffLineSchema>;
export type DiffHunk = z.infer<typeof DiffHunkSchema>;
export type DiffBlock = z.infer<typeof DiffBlockSchema>;

export type PlanStep = z.infer<typeof PlanStepSchema>;
export type PlanBlock = z.infer<typeof PlanBlockSchema>;

export type TableColumn = z.infer<typeof TableColumnSchema>;
export type TableBlock = z.infer<typeof TableBlockSchema>;

export type ChartPoint = z.infer<typeof ChartPointSchema>;
export type ChartSeries = z.infer<typeof ChartSeriesSchema>;
export type ChartBlock = z.infer<typeof ChartBlockSchema>;

export type FormFieldOption = z.infer<typeof FormFieldOptionSchema>;
export type FormField = z.infer<typeof FormFieldSchema>;
export type FormBlock = z.infer<typeof FormBlockSchema>;

export type ActionButton = z.infer<typeof ActionButtonSchema>;
export type ApprovalBlock = z.infer<typeof ApprovalBlockSchema>;

export type UIBlock = z.infer<typeof UIBlockSchema>;
export type RenderUIRequest = z.infer<typeof RenderUIRequestSchema>;
export type RenderUIRequestInput = z.input<typeof RenderUIRequestSchema>;
export type UIActionEvent = z.infer<typeof UIActionEventSchema>;
export type UIRenderEnvelope = z.infer<typeof UIRenderEnvelopeSchema>;

export function validateRenderUIRequest(input: unknown): RenderUIRequest {
  return RenderUIRequestSchema.parse(input);
}

export function safeValidateRenderUIRequest(input: unknown) {
  return RenderUIRequestSchema.safeParse(input);
}

export function validateUIActionEvent(input: unknown): UIActionEvent {
  return UIActionEventSchema.parse(input);
}

export const RENDER_UI_JSON_SCHEMA = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "RenderUIRequest",
  type: "object",
  required: ["blocks"],
  properties: {
    title: { type: "string", description: "Optional heading for the rendered UI panel." },
    subtitle: { type: "string", description: "Optional concise subtitle." },
    interactive: {
      type: "boolean",
      default: false,
      description: "If true, indicates the agent expects a structured UIActionEvent response.",
    },
    blocks: {
      type: "array",
      minItems: 1,
      items: {
        oneOf: [
          {
            type: "object",
            required: ["type", "id", "file", "hunks"],
            properties: {
              type: { const: "diff" },
              id: { type: "string" },
              file: { type: "string" },
              language: { type: "string" },
              approvable: { type: "boolean", default: true },
              hunks: {
                type: "array",
                items: {
                  type: "object",
                  required: ["id", "header", "lines"],
                  properties: {
                    id: { type: "string" },
                    header: { type: "string" },
                    oldStart: { type: "integer" },
                    newStart: { type: "integer" },
                    lines: {
                      type: "array",
                      items: {
                        type: "object",
                        required: ["kind", "content"],
                        properties: {
                          kind: { enum: ["add", "remove", "context"] },
                          content: { type: "string" },
                          oldLine: { type: "integer" },
                          newLine: { type: "integer" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          {
            type: "object",
            required: ["type", "id", "title", "steps"],
            properties: {
              type: { const: "plan" },
              id: { type: "string" },
              title: { type: "string" },
              description: { type: "string" },
              editable: { type: "boolean", default: true },
              steps: {
                type: "array",
                items: {
                  type: "object",
                  required: ["id", "title"],
                  properties: {
                    id: { type: "string" },
                    title: { type: "string" },
                    detail: { type: "string" },
                    status: { enum: ["pending", "in_progress", "done", "skipped"] },
                    enabled: { type: "boolean" },
                  },
                },
              },
            },
          },
          {
            type: "object",
            required: ["type", "id", "columns", "rows"],
            properties: {
              type: { const: "table" },
              id: { type: "string" },
              title: { type: "string" },
              filterable: { type: "boolean", default: true },
              sortable: { type: "boolean", default: true },
              columns: {
                type: "array",
                items: {
                  type: "object",
                  required: ["key", "label"],
                  properties: {
                    key: { type: "string" },
                    label: { type: "string" },
                    align: { enum: ["left", "right", "center"] },
                    format: { enum: ["text", "number", "badge", "mono"] },
                  },
                },
              },
              rows: { type: "array", items: { type: "object" } },
            },
          },
          {
            type: "object",
            required: ["type", "id", "kind", "series"],
            properties: {
              type: { const: "chart" },
              id: { type: "string" },
              title: { type: "string" },
              kind: { enum: ["line", "bar", "sparkline"] },
              unit: { type: "string" },
              summary: { type: "string" },
              series: {
                type: "array",
                items: {
                  type: "object",
                  required: ["name", "points"],
                  properties: {
                    name: { type: "string" },
                    color: { type: "string" },
                    points: {
                      type: "array",
                      items: {
                        type: "object",
                        required: ["x", "y"],
                        properties: {
                          x: { type: ["string", "number"] },
                          y: { type: "number" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          {
            type: "object",
            required: ["type", "id", "title", "fields"],
            properties: {
              type: { const: "form" },
              id: { type: "string" },
              title: { type: "string" },
              description: { type: "string" },
              submitLabel: { type: "string" },
              fields: {
                type: "array",
                items: {
                  type: "object",
                  required: ["name", "label", "kind"],
                  properties: {
                    name: { type: "string" },
                    label: { type: "string" },
                    kind: {
                      enum: ["text", "textarea", "number", "toggle", "select", "slider", "multiselect"],
                    },
                    required: { type: "boolean" },
                    defaultValue: {},
                    placeholder: { type: "string" },
                    description: { type: "string" },
                    options: {
                      type: "array",
                      items: {
                        type: "object",
                        required: ["label", "value"],
                        properties: {
                          label: { type: "string" },
                          value: { type: "string" },
                        },
                      },
                    },
                    min: { type: "number" },
                    max: { type: "number" },
                    step: { type: "number" },
                  },
                },
              },
            },
          },
          {
            type: "object",
            required: ["type", "id", "title", "summary", "actions"],
            properties: {
              type: { const: "approval" },
              id: { type: "string" },
              title: { type: "string" },
              summary: { type: "string" },
              details: { type: "array", items: { type: "string" } },
              severity: { enum: ["info", "warning", "danger"] },
              actions: {
                type: "array",
                items: {
                  type: "object",
                  required: ["id", "label"],
                  properties: {
                    id: { type: "string" },
                    label: { type: "string" },
                    variant: { enum: ["primary", "secondary", "danger"] },
                  },
                },
              },
            },
          },
        ],
      },
    },
  },
} as const;
