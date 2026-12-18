import { useEffect, useState } from "react";
import { Smile } from "lucide-react";
import { MOODS, saveJournal, type JournalEntry, type Mood } from "@/lib/journal";
import { useI18n } from "@/lib/i18n";
import { showStatus } from "@/lib/status";
import { AstroLine } from "@/components/AstroLine";

const today = () => new Date().toISOString().slice(0, 10);

/** Standalone mood/feelings entry card — shared by the Mind page and the
 *  unified New Entry flow. Moods save as their own mind-diary entries. */
export function MoodCard({ editing = null, onDone }: { editing?: JournalEntry | null; onDone?: () => void }) {
  const { t, locale } = useI18n();
  const [draft, setDraft] = useState<Mood[]>([]);
  const [date, setDate] = useState(today());
  const [dateOpen, setDateOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!editing) return;
    setDraft(editing.moods);
    setDate(editing.date);
    setDateOpen(false);
    setError("");
  }, [editing]);

  const reset = () => {
    setDraft([]);
    setDateOpen(false);
    setError("");
    onDone?.();
  };

  return (
    <section aria-labelledby="feel" className="paper-card mt-4 p-5">
      <h2 id="feel" className="flex items-center gap-2 font-display text-2xl"><Smile className="size-5 text-[var(--moss-deep)]" aria-hidden="true" />{editing ? t.edit : t.feelingsCard}</h2>
      <div role="group" aria-label={t.jMoods} className="mt-3 flex flex-wrap gap-2">
        {MOODS.map((m) => (
          <button key={m} type="button" className="chip" aria-pressed={draft.includes(m)} onClick={() => { setError(""); setDraft(draft.includes(m) ? draft.filter((x) => x !== m) : [...draft, m]); }}>
            {t.moods[m]}
          </button>
        ))}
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
          if (!draft.length) { setError(t.moodRequired); return; }
          if (editing) saveJournal({ id: editing.id, date, kind: "feelings", text: "", gratitude: [], moods: draft });
          else saveJournal({ date, kind: "feelings", text: "", gratitude: [], moods: draft });
          showStatus(t.statusSaved(t.typeFeeling));
          reset();
        }}>{t.saveMood}</button>
        <button type="button" className="btn-ghost" onClick={reset}>{t.deleteCancel}</button>
      </div>
    </section>
  );
}
