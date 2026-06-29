// Client-only store for pending sightings submitted from the terminal.
// Persists to localStorage and is merged into the live Threat Map feed.

export type LocalSighting = {
  sighting_id: number;
  sighting_date: string;
  location: string;
  craft_type: string;
  credibility_score: number;
  confirmed: boolean;
  local: true;
};

const KEY = "aegis.local-sightings.v1";
const listeners = new Set<() => void>();

const EMPTY: LocalSighting[] = [];
let cache: LocalSighting[] = EMPTY;

function read(): LocalSighting[] {
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as LocalSighting[];
    // Return cached reference if contents unchanged (stable snapshot for useSyncExternalStore)
    if (cache.length === parsed.length && cache.every((c, i) => c.sighting_id === parsed[i].sighting_id)) {
      return cache;
    }
    cache = parsed;
    return cache;
  } catch {
    return EMPTY;
  }
}

export const serverSnapshot = (): LocalSighting[] => EMPTY;

function write(next: LocalSighting[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(KEY, JSON.stringify(next));
  listeners.forEach((l) => l());
}

export const localSightings = {
  get: read,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  add(s: Omit<LocalSighting, "sighting_id" | "local">) {
    const current = read();
    const id = -Date.now(); // negative IDs to avoid clashing with lakehouse IDs
    const entry: LocalSighting = { ...s, sighting_id: id, local: true };
    cache = [entry, ...current].slice(0, 50);
    write(cache);
    return entry;
  },
};
