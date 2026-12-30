import type { TourChatMessage, TourSearch } from "@/lib/tour-chat/types";

const KEY = "af-chat-visit-v1";
const IDLE_MS = 30 * 60_000;

type Visit = {
  id: string;
  updated: number;
  open: boolean;
  leadStep: "askName" | "confirmName" | "askEmail" | "done" | null;
  leadName: string;
  leadEmail: string;
  leadTurns: TourChatMessage[];
  pendingName: string;
  emailAttempts: number;
  messages: TourChatMessage[];
  quickReplies?: string[];
  choiceLinks?: (string | null)[];
  search?: TourSearch;
  busyUntil: number;
  fallback: boolean;
};

const empty: Visit = {
  id: "", updated: 0, open: false, leadStep: null, leadName: "", leadEmail: "",
  leadTurns: [], pendingName: "", emailAttempts: 0, messages: [],
  busyUntil: 0, fallback: false,
};

function active(visit: Visit | null): visit is Visit {
  return !!visit?.id && Array.isArray(visit.messages) && Array.isArray(visit.leadTurns)
    && visit.updated > Date.now() - IDLE_MS;
}

function restore(): Visit {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (active(saved)) return saved;
    sessionStorage.removeItem(KEY);
  } catch { /* A blocked storage API should not prevent chatting. */ }
  return empty;
}

// Session storage survives reloads but is private to the tab. Other live tabs
// exchange snapshots directly, without storing contact details in localStorage.
export function createChatSession() {
  let visit = restore();
  let partial = "";
  let snapshot = { visit, partial };
  let channel: BroadcastChannel | undefined;
  let timer: number | undefined;
  const listeners = new Set<() => void>();

  function notify() {
    snapshot = { visit, partial };
    listeners.forEach((listener) => listener());
  }

  function schedule() {
    window.clearTimeout(timer);
    if (!visit.id) return;
    const deadline = visit.busyUntil || visit.updated + IDLE_MS;
    timer = window.setTimeout(() => {
      if (!active(visit)) {
        save(empty);
      } else if (visit.busyUntil && visit.busyUntil <= Date.now()) {
        // The tab sending the question might have been closed mid-request.
        update({ busyUntil: 0, fallback: true });
      } else schedule();
    }, Math.max(0, deadline - Date.now()));
  }

  function save(next: Visit, preview = "") {
    visit = next;
    partial = preview;
    try {
      if (visit.id) sessionStorage.setItem(KEY, JSON.stringify(visit));
      else sessionStorage.removeItem(KEY);
    } catch { /* Keep the in-memory copy. */ }
    schedule();
    notify();
  }

  function publish() {
    if (active(visit)) channel?.postMessage({ type: "state", visit, partial });
  }

  function update(patch: Partial<Visit>) {
    save({
      ...visit, ...patch,
      id: visit.id || crypto.randomUUID(),
      updated: Math.max(Date.now(), visit.updated + 1),
    }, patch.busyUntil === 0 ? "" : partial);
    publish();
  }

  function progress(text: string) {
    partial = text;
    notify();
    channel?.postMessage({ type: "progress", id: visit.id, busyUntil: visit.busyUntil, text });
  }

  function receive({ data }: MessageEvent) {
    if (data?.type === "hello") {
      publish();
    } else if (data?.type === "progress" && visit.id === data.id &&
      visit.busyUntil && visit.busyUntil === data.busyUntil) {
      partial = data.text;
      notify();
    } else if (data?.type === "state" && active(data.visit)) {
      const next: Visit = data.visit;
      // An already identified conversation must never be replaced by another tab's.
      if (active(visit) && (visit.id !== next.id || visit.updated >= next.updated ||
        visit.messages.length > next.messages.length ||
        (visit.leadStep === "done" && visit.leadEmail !== next.leadEmail))) return;
      save(next, data.partial);
    }
  }

  function sync() {
    if (visit.id && !active(visit)) save(empty);
    channel?.postMessage({ type: "hello" });
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    try {
      channel = new BroadcastChannel(KEY);
      channel.onmessage = receive;
    } catch { /* Same-tab navigation still works without BroadcastChannel. */ }
    schedule();
    sync();
    window.addEventListener("pageshow", sync);
    return () => {
      listeners.delete(listener);
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", sync);
      channel?.close();
      channel = undefined;
    };
  }

  // Hold one lock for the entire request. A simultaneous submit in another
  // window keeps its draft instead of issuing a second request for the same turn.
  async function send(expected: Visit, work: () => Promise<void>) {
    const run = async () => {
      if (visit === expected && !visit.busyUntil && active(visit)) await work();
    };
    if (!navigator.locks) return run();
    await navigator.locks.request("af-chat-" + expected.id, { ifAvailable: true },
      async lock => { if (lock) await run(); });
  }

  return { subscribe, getSnapshot: () => snapshot, update, progress, send };
}
