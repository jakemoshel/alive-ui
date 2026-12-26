import crypto from "node:crypto";
import type { RenderUIRequest, UIActionEvent, UIRenderEnvelope } from "@alive-ui/spec";

type ActionListener = (event: UIActionEvent) => void;

export class UISessionStore {
  private readonly sessions = new Map<string, UIRenderEnvelope>();
  private readonly listeners = new Map<string, Set<ActionListener>>();

  create(request: RenderUIRequest, id?: string): UIRenderEnvelope {
    const uiId = id ?? `ui_${crypto.randomBytes(4).toString("hex")}`;
    const envelope: UIRenderEnvelope = {
      uiId,
      request,
      createdAt: new Date().toISOString(),
      actions: [],
      status: "open",
    };
    this.sessions.set(uiId, envelope);
    return envelope;
  }

  get(uiId: string): UIRenderEnvelope | undefined {
    return this.sessions.get(uiId);
  }

  list(): UIRenderEnvelope[] {
    return Array.from(this.sessions.values());
  }

  recordAction(uiId: string, event: UIActionEvent): UIActionEvent {
    const session = this.sessions.get(uiId);
    if (!session) {
      throw new Error(`Unknown UI session: ${uiId}`);
    }
    const enriched: UIActionEvent = {
      ...event,
      uiId,
      timestamp: event.timestamp ?? new Date().toISOString(),
    };
    session.actions.push(enriched);
    session.status = "responded";

    const subs = this.listeners.get(uiId);
    if (subs) {
      for (const fn of subs) {
        fn(enriched);
      }
    }
    return enriched;
  }

  subscribe(uiId: string, listener: ActionListener): () => void {
    let set = this.listeners.get(uiId);
    if (!set) {
      set = new Set();
      this.listeners.set(uiId, set);
    }
    set.add(listener);
    return () => {
      set.delete(listener);
      if (set.size === 0) {
        this.listeners.delete(uiId);
      }
    };
  }

  waitForAction(uiId: string, timeoutMs: number): Promise<UIActionEvent | null> {
    const session = this.sessions.get(uiId);
    if (!session) {
      return Promise.reject(new Error(`Unknown UI session: ${uiId}`));
    }
    const existing = session.actions[session.actions.length - 1];
    if (existing) {
      return Promise.resolve(existing);
    }

    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        unsubscribe();
        resolve(null);
      }, timeoutMs);

      const unsubscribe = this.subscribe(uiId, (event) => {
        clearTimeout(timer);
        unsubscribe();
        resolve(event);
      });
    });
  }
}
