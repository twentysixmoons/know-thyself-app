// Gentle-suggestion deck: the day's suggestions stack like cards, and every ✕
// peels the top card off to reveal the one underneath immediately (kept in
// localStorage so dismissed cards stay gone across reloads).
const KEY = "knowthyself.sugg.v1";

export type SuggQueue = { active: string[]; pending: string[]; hidden: string[]; nextPromote: number };

function fresh(allIds: string[]): SuggQueue {
  return { active: [...allIds], pending: [], hidden: [], nextPromote: 0 };
}
function read(): SuggQueue | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "");
    if (s && Array.isArray(s.active) && Array.isArray(s.pending) && Array.isArray(s.hidden)) {
      return { active: s.active, pending: s.pending, hidden: s.hidden, nextPromote: Number(s.nextPromote) || 0 };
    }
  } catch { /* fresh start */ }
  return null;
}
function write(s: SuggQueue) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage full */ }
}

/** Sync the deck with the suggestions the data currently produces. Old queues
 *  (which kept cards waiting in `pending` on a 3-hour timer) fold their
 *  pending cards straight into the deck — the stack replaces the slot system. */
export function tickSugg(allIds: string[]): SuggQueue {
  const stored = read();
  const s = stored ?? fresh(allIds);
  const known = new Set(allIds);
  const seen = new Set<string>();
  const active = [...s.active, ...s.pending].filter((id) => known.has(id) && !seen.has(id) && seen.add(id));
  for (const id of allIds) if (!active.includes(id) && !s.hidden.includes(id)) active.push(id);
  const hidden = s.hidden.filter((id) => known.has(id));
  const next: SuggQueue = { active, pending: [], hidden, nextPromote: 0 };
  if (!stored || JSON.stringify(next) !== JSON.stringify(s)) write(next);
  return next;
}

/** Peel the top card off; the one underneath is revealed immediately. */
export function dismissSugg(id: string): SuggQueue {
  const s = read() ?? { active: [], pending: [], hidden: [], nextPromote: 0 };
  const next: SuggQueue = { ...s, active: s.active.filter((x) => x !== id), hidden: [...s.hidden, id] };
  write(next);
  return next;
}
