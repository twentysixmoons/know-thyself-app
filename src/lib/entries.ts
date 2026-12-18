import { useSyncExternalStore } from "react";
import type { RegionId } from "./regions";
import { astroFor, type Phase } from "./astro";

export const FACTORS = ["alcohol","poorSleep","goodSleep","period","stress","lowWater","fall","exercise","meditation","smoked"] as const;
export type Factor = (typeof FACTORS)[number];
/** How the "anything else?" chips are grouped in the entry dialog. */
export const FACTOR_GROUPS: Factor[][] = [
  ["lowWater", "alcohol", "smoked"],
  ["poorSleep", "goodSleep", "meditation"],
  ["period", "exercise", "stress", "fall"],
];
/** Whether the sensation was painful or pleasurable; older entries read as pain. */
export type Feeling = "pain" | "pleasure";
export const KINDS = ["body","mind","spirit"] as const;
export type Kind = (typeof KINDS)[number];

export type Entry = {
  id: string; date: string; region: RegionId; intensity: number; kind: Kind;
  notes: string; factors: Factor[]; image?: string | undefined; createdAt: number; feeling?: Feeling | undefined;
};

const KEY = "knowthyself.entries.v2";
const OLD_KEY = "knowthyself.entries.v1";
/** Old notes used 0-10; convert to the 1-5 intensity scale. */
const toFive = (n: number) => Math.min(5, Math.max(1, Math.round(n / 2)));
const EMPTY: Entry[] = [];
let cache: Entry[] | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const daysAgo = (n: number) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toISOString().slice(0, 10); };
function seed(): Entry[] {
  const s: Omit<Entry, "id" | "createdAt">[] = [
    { date: daysAgo(1), region: "kneeL", intensity: 3, kind: "body", notes: "Slipped on the garden steps. Bruise forming, stiff when bending.", factors: ["fall","alcohol"] },
    { date: daysAgo(4), region: "head", intensity: 2, kind: "body", notes: "Dull headache behind the eyes all afternoon, dry mouth.", factors: ["lowWater","poorSleep"] },
    { date: daysAgo(9), region: "pelvis", intensity: 4, kind: "body", notes: "Cramping, heavy and low. Heat pad helped a little.", factors: ["period"] },
    { date: daysAgo(12), region: "chest", intensity: 2, kind: "spirit", notes: "Heaviness in the heart after a hard conversation. Journaled and lit a candle.", factors: ["stress","meditation"] },
    { date: daysAgo(15), region: "kneeL", intensity: 2, kind: "body", notes: "Same knee aching after a long walk.", factors: ["exercise"] },
    { date: daysAgo(20), region: "head", intensity: 3, kind: "body", notes: "Tension headache, jaw clenched.", factors: ["stress","lowWater"] },
    { date: daysAgo(37), region: "pelvis", intensity: 4, kind: "body", notes: "Period pain, lower back too.", factors: ["period"] },
    { date: daysAgo(38), region: "lowerBack", intensity: 3, kind: "body", notes: "Lower back throbbing with the cramps.", factors: ["period"] },
    { date: daysAgo(26), region: "shoulderL", intensity: 2, kind: "mind", notes: "Carrying worry in my shoulders.", factors: ["stress"] },
  ];
  return s.map((e, i) => ({ ...e, id: `seed-${i}`, createdAt: Date.now() - i }));
}
// Always read the current collection inside a write. A failed read must never
// turn an inaccessible or damaged diary into an empty replacement collection.
function loadEntries(): Entry[] {
  const raw = localStorage.getItem(KEY);
  if (raw !== null) {
    const entries: unknown = JSON.parse(raw);
    if (!Array.isArray(entries)) throw new Error("Invalid diary");
    return entries;
  }
  const old = localStorage.getItem(OLD_KEY);
  return old ? (JSON.parse(old) as Entry[]).map((e) => ({ ...e, intensity: toFive(e.intensity) })) : [];
}

function readLocal(): Entry[] {
  if (!cache) {
    try { cache = loadEntries(); } catch { cache = EMPTY; }
  }
  return cache;
}

function refresh(event: StorageEvent) {
  if (event.key !== null && event.key !== KEY && event.key !== OLD_KEY) return;
  cache = null;
  emit();
}

function subscribe(listener: () => void) {
  if (!listeners.size) {
    cache = null;
    window.addEventListener("storage", refresh);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener("storage", refresh);
  };
}

export function useEntries() {
  return useSyncExternalStore(subscribe, readLocal, () => EMPTY);
}

// A single replacement makes multi-area saves all-or-nothing, even at quota.
async function changeEntries(change: (current: Entry[]) => Entry[] | null) {
  const commit = () => {
    const current = loadEntries();
    const next = change(current);
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    cache = next ?? current;
    emit();
    return next !== null;
  };
  return navigator.locks ? navigator.locks.request(KEY, commit) : commit();
}

type Draft = Omit<Entry, "id" | "createdAt">;

function unchanged(list: Entry[], original: Entry) {
  return JSON.stringify(list.find((item) => item.id === original.id)) === JSON.stringify(original);
}

export function saveEntries(drafts: Draft[], original?: Entry | null) {
  return changeEntries((list) => {
    if (original && !unchanged(list, original)) return null;
    const additions: Entry[] = [];
    for (const [index, draft] of drafts.entries()) {
      if (index === 0 && original) {
        list = list.map((item) => item.id === original.id ? { ...item, ...draft } : item);
      } else {
        additions.unshift({ ...draft, id: crypto.randomUUID(), createdAt: Date.now() });
      }
    }
    return [...additions, ...list];
  });
}

export function deleteEntry(original: Entry) {
  return changeEntries((list) => unchanged(list, original) ? list.filter((x) => x.id !== original.id) : null);
}

export function clearEntries() { return changeEntries(() => []); }

/** Recency-weighted attention score per region: each entry adds intensity/5, fading over ~30 days. */
export function regionScores(entries: Entry[], now = new Date()) {
  const out: Partial<Record<RegionId, number>> = {};
  for (const e of entries) {
    const age = Math.max(0, (now.getTime() - new Date(e.date + "T12:00").getTime()) / 86400000);
    out[e.region] = (out[e.region] ?? 0) + (e.intensity / 5) * Math.exp(-age / 30);
  }
  return out;
}
export const phaseOf = (e: Entry): Phase => astroFor(new Date(e.date + "T12:00")).phase;
export const sortByDate = (l: Entry[]) => [...l].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

/** Full backup: body notes plus mind-diary entries. */
export function exportEntries(journal: unknown[] = []) {
  const blob = new Blob([JSON.stringify({ app: "know-thyself", version: 2, body: readLocal(), journal }, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `know-thyself-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}
/** Accepts new full backups ({ body, journal }) and older body-only arrays. */
export async function importEntries(file: File, restoreJournal?: (items: unknown[]) => number): Promise<number> {
  const raw = JSON.parse(await file.text());
  const data = Array.isArray(raw) ? raw : raw?.body;
  if (!Array.isArray(data)) throw new Error("bad");
  const mind = !Array.isArray(raw) && Array.isArray(raw?.journal) && restoreJournal ? restoreJournal(raw.journal) : 0;
  const ok = data.filter((x) => x && typeof x.id === "string" && typeof x.date === "string" && typeof x.region === "string");
  const uuid = /^[0-9a-f-]{36}$/i;
  const items = (ok as Entry[]).map((x) => (uuid.test(x.id) ? x : { ...x, id: crypto.randomUUID() }));
  await changeEntries((current) => {
    const byId = new Map(current.map((x) => [x.id, x]));
    items.forEach((x) => byId.set(x.id, x));
    return [...byId.values()];
  });
  return ok.length + mind;
}
