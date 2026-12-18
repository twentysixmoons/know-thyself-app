import { useEffect, useState } from "react";
import { Heart, Plus, X } from "lucide-react";
import { saveJournal, type JournalEntry } from "@/lib/journal";
import { useI18n } from "@/lib/i18n";
import { showStatus } from "@/lib/status";
import { AstroLine } from "@/components/AstroLine";

const today = () => new Date().toISOString().slice(0, 10);

/** Standalone gratitude entry card — shared by the Mind page and the unified
 *  New Entry flow. Gratitudes save as their own mind-diary entries. */
export function GratitudeCard({ editing = null, onDone }: { editing?: JournalEntry | null; onDone?: () => void }) {
  const { t, locale } = useI18n();
  const [draft, setDraft] = useState<string[]>([""]);
  const [date, setDate] = useState(today());
  const [dateOpen, setDateOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return;
    setDraft(editing.gratitude.length ? editing.gratitude : [""]);
    setDate(editing.date);
    setDateOpen(false);
    setError("");
  }, [editing]);

  const reset = () => {
    setDraft([""]);
    setDateOpen(false);
    setError("");
    onDone?.();
  };

  return (
    <section aria-labelledby="grat" className="paper-card mt-4 p-5">
      <h2 id="grat" className="flex items-center gap-2 font-display text-2xl"><Heart className="size-5 text-[var(--btn-red)]" aria-hidden="true" />{editing ? t.edit : t.gratitudeCard}</h2>
      <div className="mt-3 flex flex-col gap-2">
        {draft.map((n, i) => (
          <div key={i} className="relative">
            <input className="input pr-10" value={n} maxLength={300} aria-label={t.jNicePh(i + 1)} placeholder={t.gratitudePh}
              onChange={(e) => setDraft(draft.map((x, k) => (k === i ? e.target.value : x)))} />
            <button type="button" aria-label={t.removeRow} title={t.removeRow}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted/50 transition hover:text-ink"
              onClick={() => setDraft(draft.length > 1 ? draft.filter((_, k) => k !== i) : [""])}>
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ))}
        <button type="button" className="btn-ghost self-start" onClick={() => {
          // "Add gratitude" keeps the written text and opens a new row —
          // nothing reaches the journal until "Save gratitudes".
          if (!draft[draft.length - 1]?.trim()) return;
          setDraft([...draft, ""]);
        }}>
          <Plus className="h-5 w-5" aria-hidden="true" />{t.jAddGratitude}
        </button>
      </div>
      <div className="mt-3">
        {dateOpen ? (
          <input type="date" className="input" value={date} max={today()} onChange={(e) => setDate(e.target.value)} autoFocus />
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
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
          if (!draft.some((n) => n.trim())) { setError(t.gratitudeRequired); return; }
          const gratitude = draft.map((n) => n.trim().slice(0, 300));
          if (editing) saveJournal({ id: editing.id, date, kind: "gratitude", text: "", gratitude, moods: [] });
          else saveJournal({ date, kind: "gratitude", text: "", gratitude, moods: [] });
          showStatus(t.statusSaved(t.typeGratitude));
          reset();
        }}>{t.saveGratitudes}</button>
        <button type="button" className="btn-ghost" onClick={reset}>{t.deleteCancel}</button>
      </div>
    </section>
  );
}
