import { ALL_FIXTURES } from "@alive-ui/spec";
import { startLocalHttpServer } from "./http.js";
import { UISessionStore } from "./store.js";

async function main() {
  const store = new UISessionStore();
  for (const [slug, fixture] of Object.entries(ALL_FIXTURES)) {
    store.create(fixture, `demo-${slug}`);
  }

  const port = Number(process.env.ALIVE_UI_PORT ?? 4173);
  const host = process.env.ALIVE_UI_HOST ?? "127.0.0.1";
  const httpServer = await startLocalHttpServer(store, { host, port });

  console.log(`alive-ui interactive showcase running at ${httpServer.url}`);
  for (const s of store.list()) {
    console.log(`  • ${s.request.title}: ${httpServer.url}/ui/${s.uiId}`);
  }

  store.list().forEach((s) => {
    store.subscribe(s.uiId, (ev) => {
      console.log(`[UIActionEvent] ${JSON.stringify(ev)}`);
    });
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
