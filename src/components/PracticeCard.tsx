import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { showStatus } from "@/lib/status";
import { useJournal, saveJournal, deleteEntries, type JournalEntry } from "@/lib/journal";
import { AutoTextarea } from "@/components/JournalComposer";
import { AstroLine } from "@/components/AstroLine";
import { PRACTICES, practiceShade, type Practice } from "@/lib/practices";

const today = () => new Date().toISOString().slice(0, 10);

/** Spiritual practices card — shared by the Spirit page and the unified New
 *  Entry flow. One practice entry per date holds the selected chips and note. */
export function PracticeCard({ editing = null, onDone }: { editing?: JournalEntry | null; onDone?: () => void }) {
  const { t, locale } = useI18n();
  const list = useJournal();
  const [draft, setDraft] = useState<Practice[]>([]);
  const [note, setNote] = useState("");
  const [date, setDate] = useState(today());
  const [dateOpen, setDateOpen] = useState(false);
  const [error, setError] = useState("");
  // Set when a save just cleared the card, so the date pre-fill below doesn't
  // immediately refill it with the entry that was just saved.
  const skipPrefill = useRef(false);

  // A specific entry being edited (deep link or Edit button) populates the form.
  useEffect(() => {
    if (!editing) return;
    setDraft(editing.practices ?? []);
    setNote(editing.text ?? "");
    setDate(editing.date);
    setDateOpen(false);
    setError("");
  }, [editing]);

  // The chips pre-fill with the practices already recorded for the chosen date
  // (unless a specific entry is being edited).
  useEffect(() => {
    if (editing) return;
    if (skipPrefill.current) { skipPrefill.current = false; return; }
    const sameDate = list.filter((j) => j.kind === "practice" && j.date === date);
    const merged = [...new Set(sameDate.flatMap((j) => j.practices ?? []))];
    setDraft(merged);
    setNote(sameDate[0]?.text ?? "");
  }, [date, list, editing]);

  const reset = () => {
    setDraft([]);
    setNote("");
    setDate(today());
    setDateOpen(false);
    setError("");
    onDone?.();
  };

  return (
    <section aria-labelledby="ti" className="paper-card mt-8 p-5">
      <h2 id="ti" className="flex items-center gap-2 font-display text-2xl">{editing ? t.edit : t.practiceStatsTitle}</h2>
      <div role="group" aria-label={t.practiceStatsTitle} className="mt-3 flex flex-wrap gap-2">
        {PRACTICES.map((p, i) => (
          <button key={p} type="button" className="chip chip-lg" aria-pressed={draft.includes(p)}
            style={draft.includes(p)
              ? { background: practiceShade(i), color: "var(--paper-light)", borderColor: practiceShade(i), boxShadow: `0 0 14px 2px color-mix(in oklab, ${practiceShade(i)} 45%, transparent)` }
              : { background: "transparent", color: practiceShade(i), borderColor: practiceShade(i) }}
            onClick={() => { setError(""); setDraft(draft.includes(p) ? draft.filter((x) => x !== p) : [...draft, p]); }}>
            {t.practiceNames[p] ?? p}
          </button>
        ))}
      </div>
      <div className="field mt-3">
        <label htmlFor="practice-note" className="text-sm">{t.notesOnPractice}</label>
        <AutoTextarea id="practice-note" className="input" style={{ minHeight: "6rem" }} maxLength={2000} value={note}
          placeholder={t.notesPh} onChange={(e) => setNote(e.target.value)} />
        {dateOpen ? (
          <input type="date" className="input" value={date} max={today()} onChange={(e) => setDate(e.target.value)} autoFocus />
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-normal"><time dateTime={date}>{new Date(date + "T12:00").toLocaleDateString(locale, { dateStyle: "full" })}</time></p>
              <button type="button" className="cursor-pointer text-sm text-ink-muted underline underline-offset-2 hover:text-ink" onClick={() => setDateOpen(true)}>{t.jChangeDate}</button>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-1 text-sm text-ink-muted">
              <AstroLine date={new Date(date + "T12:00")} />
            </p>
          </>
        )}
      </div>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      <div className="mt-3 flex flex-wrap gap-3">
        <button type="button" className="btn-primary flex-1" onClick={() => {
          if (!draft.length) { setError(t.practiceRequired); return; }
          // One practice entry per date: update the existing one, else create,
          // and collapse any other practice entries sharing that date.
          const sameDate = list.filter((j) => j.kind === "practice" && j.date === date);
          const existing = sameDate[0];
          const savedId = editing?.id ?? existing?.id;
          saveJournal({ id: savedId, date, kind: "practice", text: note.trim(), gratitude: [], moods: [], practices: draft });
          deleteEntries(sameDate.filter((j) => j.id !== savedId).map((j) => j.id));
          skipPrefill.current = true;
          reset();
          showStatus(t.statusSaved(t.typePractice));
        }}>{t.savePractice}</button>
        <button type="button" className="btn-ghost" onClick={reset}>{t.deleteCancel}</button>
      </div>
    </section>
  );
}
