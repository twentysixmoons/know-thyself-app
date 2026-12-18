import { useState, type ReactNode } from "react";
import { deleteEntry, type Entry } from "@/lib/entries";
import { useI18n } from "@/lib/i18n";
import { AstroLine } from "@/components/AstroLine";

/** Body-diary card matching the Mind page: tag chips, btn-subtle Edit/Delete
 *  with the same inline confirm. */
export function EntryCard({ e, onEdit, onStatus, icon }: { e: Entry; onEdit?: () => void; onStatus?: (msg: string) => void; icon?: ReactNode }) {
  const { t, locale } = useI18n();
  const d = new Date(e.date + "T12:00");
  const [target, setTarget] = useState<Entry | null>(null);
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const remove = async () => {
    if (!target || deleting) return;
    setDeleting(true);
    try {
      if (!await deleteEntry(target)) {
        setError(t.entryChanged);
        return;
      }
    } catch {
      setError(t.storageFailed);
      return;
    } finally {
      setDeleting(false);
    }
    onStatus?.(t.statusDeleted(t.typeBodyEntry));
  };
  return (
    <article className="paper-card flex gap-4 p-4">
      {e.image && <img src={e.image} alt={`${t.photo}: ${t.regions[e.region]}`} className="h-20 w-20 shrink-0 rounded-md object-cover" />}
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-lg capitalize">{icon && <span aria-hidden="true" className="mr-1 inline-flex align-middle text-ink-muted [&_svg]:size-4">{icon}</span>}{t.regions[e.region]} <span className="text-base font-sans text-ink-muted">· {t[e.feeling ?? "pain"]} · {t.strength} {e.intensity}/5 <span aria-hidden="true" className="ml-1 inline-flex gap-0.5 align-middle">{[1,2,3,4,5].map((n) => <span key={n} className="intensity-dot" data-on={n <= e.intensity} />)}</span></span></h3>
        <p className="mt-1 flex flex-wrap items-center gap-1 text-sm text-ink-muted">
          <time dateTime={e.date}>{d.toLocaleDateString(locale, { dateStyle: "medium" })}</time>
          <AstroLine date={d} />
        </p>
        <p className="mt-1">{e.notes}</p>
        {e.factors.length > 0 && <p className="mt-2 flex flex-wrap gap-1">{e.factors.map((f) => <span key={f} className="chip chip-sm chip-neutral">{t.factorNames[f]}</span>)}</p>}
        <p className="mt-4 flex gap-4 text-sm text-ink-muted">
          {onEdit && <button type="button" className="cursor-pointer underline underline-offset-2 hover:text-ink" onClick={onEdit}>{t.edit}</button>}
          <button type="button" className="cursor-pointer underline underline-offset-2 hover:text-ink" onClick={() => { setTarget(e); setError(""); }}>{t.del}</button>
        </p>
        {target && (
          <div role="alertdialog" aria-label={t.deleteConfirm} className="confirm-warning mt-3">
            <p>{t.deleteConfirm}</p>
            {error && <p role="alert">{error}</p>}
            <div className="mt-3 flex gap-3">
              <button type="button" autoFocus className="btn-ghost flex-1" disabled={deleting} onClick={() => setTarget(null)}>{t.deleteCancel}</button>
              <button type="button" className="btn-primary flex-1" disabled={deleting} onClick={remove}>{t.deleteYes}</button>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
