import { RenderUIRequest, validateRenderUIRequest } from "./schema.js";

/**
 * Use Case 1 (Lead v0.1): Interactive Diff & Plan Review
 */
export const DIFF_PLAN_FIXTURE: RenderUIRequest = validateRenderUIRequest({
  title: "Auth Token Refresh Refactor",
  subtitle: "Review proposed hunks and adjust the execution plan before applying",
  interactive: true,
  blocks: [
    {
      type: "plan",
      id: "plan-auth-refresh",
      title: "Execution Plan",
      description: "Toggle, edit, or reorder steps before the agent runs them.",
      editable: true,
      steps: [
        {
          id: "step-1",
          title: "Add single-flight mutex around refreshAccessToken()",
          detail: "Prevents thundering-herd 401 storms when concurrent requests expire simultaneously.",
          status: "done",
          enabled: true,
        },
        {
          id: "step-2",
          title: "Rotate refresh token cookie with HttpOnly + SameSite=Lax",
          detail: "Updates src/auth/session.ts and invalidates prior token family on reuse.",
          status: "in_progress",
          enabled: true,
        },
        {
          id: "step-3",
          title: "Run auth integration tests against local Postgres",
          detail: "pnpm --filter @app/api test src/auth/refresh.test.ts",
          status: "pending",
          enabled: true,
        },
        {
          id: "step-4",
          title: "Update OpenAPI spec & regenerate client SDK",
          detail: "Optional — skip if frontend types are unchanged.",
          status: "pending",
          enabled: false,
        },
      ],
    },
    {
      type: "diff",
      id: "diff-session-ts",
      file: "src/auth/session.ts",
      language: "typescript",
      approvable: true,
      hunks: [
        {
          id: "hunk-1",
          header: "@@ -42,9 +42,14 @@ export async function refreshAccessToken(ctx: SessionContext)",
          oldStart: 42,
          newStart: 42,
          lines: [
            { kind: "context", oldLine: 42, newLine: 42, content: "export async function refreshAccessToken(ctx: SessionContext) {" },
            { kind: "remove", oldLine: 43, content: "  const next = await issueTokenPair(ctx.userId);" },
            { kind: "add", newLine: 43, content: "  const inflight = refreshLocks.get(ctx.userId);" },
            { kind: "add", newLine: 44, content: "  if (inflight) return inflight;" },
            { kind: "add", newLine: 45, content: "  const promise = issueTokenPair(ctx.userId).finally(() => {" },
            { kind: "add", newLine: 46, content: "    refreshLocks.delete(ctx.userId);" },
            { kind: "add", newLine: 47, content: "  });" },
            { kind: "add", newLine: 48, content: "  refreshLocks.set(ctx.userId, promise);" },
            { kind: "add", newLine: 49, content: "  const next = await promise;" },
            { kind: "context", oldLine: 44, newLine: 50, content: "  await storeRefreshFamily(ctx.familyId, next.refreshHash);" },
            { kind: "context", oldLine: 45, newLine: 51, content: "  return next;" },
            { kind: "context", oldLine: 46, newLine: 52, content: "}" },
          ],
        },
        {
          id: "hunk-2",
          header: "@@ -78,6 +84,8 @@ export function attachSessionCookie(res: Response, token: string)",
          oldStart: 78,
          newStart: 84,
          lines: [
            { kind: "context", oldLine: 78, newLine: 84, content: "export function attachSessionCookie(res: Response, token: string) {" },
            { kind: "remove", oldLine: 79, content: "  res.cookie('sid', token, { httpOnly: true });" },
            { kind: "add", newLine: 85, content: "  res.cookie('sid', token, {" },
            { kind: "add", newLine: 86, content: "    httpOnly: true," },
            { kind: "add", newLine: 87, content: "    secure: process.env.NODE_ENV === 'production'," },
            { kind: "add", newLine: 88, content: "    sameSite: 'lax'," },
            { kind: "add", newLine: 89, content: "  });" },
            { kind: "context", oldLine: 80, newLine: 90, content: "}" },
          ],
        },
      ],
    },
  ],
});

/**
 * Use Case 2: Live Data, Logs & Metrics Explorer
 */
export const METRICS_LOGS_FIXTURE: RenderUIRequest = validateRenderUIRequest({
  title: "API Gateway Latency & Query Explorer",
  subtitle: "Last 15 minutes across us-east-1 production workers",
  interactive: false,
  blocks: [
    {
      type: "chart",
      id: "chart-p95-latency",
      title: "P95 Request Latency (ms)",
      kind: "line",
      unit: "ms",
      summary: "Spike at 14:20 correlated with connection pool saturation on replica-02",
      series: [
        {
          name: "p95",
          color: "#38bdf8",
          points: [
            { x: "14:05", y: 42 },
            { x: "14:10", y: 46 },
            { x: "14:15", y: 51 },
            { x: "14:20", y: 184 },
            { x: "14:25", y: 129 },
            { x: "14:30", y: 64 },
            { x: "14:35", y: 45 },
          ],
        },
        {
          name: "p50",
          color: "#34d399",
          points: [
            { x: "14:05", y: 16 },
            { x: "14:10", y: 18 },
            { x: "14:15", y: 19 },
            { x: "14:20", y: 44 },
            { x: "14:25", y: 31 },
            { x: "14:30", y: 20 },
            { x: "14:35", y: 17 },
          ],
        },
      ],
    },
    {
      type: "chart",
      id: "chart-token-throughput",
      title: "Agent Tool Calls / Min",
      kind: "bar",
      unit: "calls",
      series: [
        {
          name: "render_ui",
          color: "#a78bfa",
          points: [
            { x: "OpenCode", y: 142 },
            { x: "Pi.dev", y: 98 },
            { x: "Claude", y: 215 },
            { x: "VS Code", y: 164 },
            { x: "Codex", y: 87 },
          ],
        },
      ],
    },
    {
      type: "table",
      id: "table-slow-queries",
      title: "Slowest Endpoints & SQL Traces",
      filterable: true,
      sortable: true,
      columns: [
        { key: "endpoint", label: "Endpoint", align: "left", format: "mono" },
        { key: "status", label: "Status", align: "center", format: "badge" },
        { key: "p95_ms", label: "P95 (ms)", align: "right", format: "number" },
        { key: "rows", label: "Rows Scanned", align: "right", format: "number" },
        { key: "worker", label: "Worker", align: "left", format: "text" },
      ],
      rows: [
        { endpoint: "POST /v1/auth/refresh", status: "200 OK", p95_ms: 184, rows: 14200, worker: "replica-02" },
        { endpoint: "GET /v1/sessions/feed", status: "200 OK", p95_ms: 112, rows: 8910, worker: "replica-01" },
        { endpoint: "POST /v1/billing/sync", status: "429 RATE", p95_ms: 96, rows: 540, worker: "primary-01" },
        { endpoint: "GET /v1/metrics/rollup", status: "200 OK", p95_ms: 58, rows: 3120, worker: "replica-02" },
        { endpoint: "DELETE /v1/tokens/old", status: "500 ERR", p95_ms: 241, rows: 48200, worker: "primary-01" },
      ],
    },
  ],
});

/**
 * Use Case 3: Structured Approvals & Config Forms
 */
export const APPROVAL_FORM_FIXTURE: RenderUIRequest = validateRenderUIRequest({
  title: "Production Rollout & Canary Configuration",
  subtitle: "Configure rollout guardrails and confirm deployment",
  interactive: true,
  blocks: [
    {
      type: "form",
      id: "form-canary-config",
      title: "Canary Rollout Settings",
      description: "Values return as structured JSON directly to the coding agent.",
      submitLabel: "Apply Rollout Config",
      fields: [
        {
          name: "environment",
          label: "Target Environment",
          kind: "select",
          required: true,
          defaultValue: "staging",
          options: [
            { label: "Staging (us-east-1)", value: "staging" },
            { label: "Production Canary", value: "prod-canary" },
            { label: "Production Full", value: "prod-full" },
          ],
        },
        {
          name: "trafficPercent",
          label: "Canary Traffic %",
          kind: "slider",
          min: 5,
          max: 100,
          step: 5,
          defaultValue: 20,
          description: "Percentage of live requests routed to the new revision.",
        },
        {
          name: "autoRollback",
          label: "Auto-rollback on >1% 5xx",
          kind: "toggle",
          defaultValue: true,
        },
        {
          name: "notifyChannels",
          label: "Notification Targets",
          kind: "multiselect",
          defaultValue: ["slack-deploys", "pagerduty"],
          options: [
            { label: "#deploys", value: "slack-deploys" },
            { label: "PagerDuty", value: "pagerduty" },
            { label: "GitHub Release", value: "github" },
          ],
        },
        {
          name: "releaseNote",
          label: "Release Note",
          kind: "text",
          placeholder: "Single-flight refresh token mutex + SameSite cookie hardening",
        },
      ],
    },
    {
      type: "approval",
      id: "approval-prod-migrate",
      title: "Approve Database Migration #042",
      summary: "Adds CONCURRENTLY index on refresh_tokens(family_id, revoked_at) — zero-downtime lock.",
      severity: "warning",
      details: [
        "Table: public.refresh_tokens (~2.4M rows)",
        "Estimated duration: ~18 seconds on primary-01",
        "Rollback: DROP INDEX CONCURRENTLY idx_refresh_tokens_family;",
      ],
      actions: [
        { id: "approve", label: "Approve & Run Migration", variant: "primary" },
        { id: "dry_run", label: "Dry-Run EXPLAIN Only", variant: "secondary" },
        { id: "reject", label: "Reject", variant: "danger" },
      ],
    },
  ],
});

export const ALL_FIXTURES: Record<string, RenderUIRequest> = {
  "diff-plan": DIFF_PLAN_FIXTURE,
  "metrics-logs": METRICS_LOGS_FIXTURE,
  "approval-form": APPROVAL_FORM_FIXTURE,
};
