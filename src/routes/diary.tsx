import { createFileRoute, Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { deleteJournal, dreamShade, DREAM_TYPES, useJournal, MOOD_COLORS, MOOD_NEUTRAL, type JournalEntry } from "@/lib/journal";
import { useI18n } from "@/lib/i18n";
import { showStatus } from "@/lib/status";
import { JournalComposer } from "@/components/JournalComposer";
import { GratitudeCard } from "@/components/GratitudeCard";
import { MoodCard } from "@/components/MoodCard";
import { AstroLine } from "@/components/AstroLine";

export const Route = createFileRoute("/diary")({
  head: () => ({
    meta: [
      { title: "What's on your mind? — Know Thyself" },
      { name: "description", content: "Journal how your mind feels, note three nice things from your day and add a photo." },
      { property: "og:title", content: "What's on your mind? — Know Thyself" },
      { property: "og:description", content: "A gentle journal for your mind, with daily gratitude." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Diary,
});

function Diary() {
  const { t, locale } = useI18n();
  const list = useJournal();
  const [editing, setEditing] = useState<JournalEntry | null>(null);
  
  const [confirmId, setConfirmId] = useState<string | null>(null);

  /** Deep link: /diary#<entry id> (from the Insights page) opens that entry in
   *  its matching card — reflections in the composer, gratitude and feelings in
   *  their own cards. Dreams live on the Spirit tab. */
  const hash = useRouterState({ select: (s) => s.location.hash });
  useEffect(() => {
    if (!hash) return;
    const found = list.find((x) => x.id === hash);
    if (!found) return;
    if (found.kind === "daily") setEditing(found);
    else if (found.kind === "gratitude") setEditingGratitude(found);
    else if (found.kind === "feelings") setEditingFeelings(found);
  }, [hash, list]);

  const sorted = [...list].filter((j) => j.kind !== "dream" && j.kind !== "practice").sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
  const [editingGratitude, setEditingGratitude] = useState<JournalEntry | null>(null);
  const [editingFeelings, setEditingFeelings] = useState<JournalEntry | null>(null);

  return (
    <div className="mx-auto max-w-2xl px-5 py-8">
      <h1 className="text-center font-display text-3xl sm:text-4xl">{t.jTitle}</h1>
      <p className="mt-2 text-center text-lg text-ink-muted">{t.jIntro}</p>

      <JournalComposer moodKind="daily" editing={editing} onClear={() => setEditing(null)} onStatus={showStatus} />

      {/* Standalone mind-diary entries — gratitude and feelings save as their
          own entries, which then appear in the recent list and Entries page. */}
      <GratitudeCard editing={editingGratitude} onDone={() => setEditingGratitude(null)} />
      <MoodCard editing={editingFeelings} onDone={() => setEditingFeelings(null)} />

      <h2 className="mt-10 text-center font-display text-2xl">{t.mindRecent}</h2>
      {sorted.length === 0 ? <p className="mt-6 text-center">{t.jEmpty}</p> : (
        <ul className="mt-6 space-y-5">
          {sorted.slice(0, 3).map((j) => {
            const d = new Date(j.date + "T12:00");
            const isGratitude = j.kind === "gratitude";
            const isFeelings = j.kind === "feelings";
            return (
              <li key={j.id}>
                <article className="paper-card p-4">
                  <h3 className="font-display text-lg">{isGratitude ? t.gratitudeCard : isFeelings ? t.feelingsCard : (j.title || t.jNoTitle)}</h3>
                  <p className="mt-1 text-sm text-ink-muted">
                    <time dateTime={j.date}>{d.toLocaleDateString(locale, { dateStyle: "full" })}</time>
                  </p>

                  {j.kind === "dream" ? (
                    <p className="mt-2 flex flex-wrap gap-1">
                      <span className="chip chip-sm chip-neutral">{t.jDreamTag}</span>
                      {j.dreamTypes?.map((d) => <span key={d} className="chip chip-sm" style={{ background: dreamShade(DREAM_TYPES.indexOf(d)), color: "var(--paper-light)", borderColor: "transparent" }}>{t.dreamTypes[d]}</span>)}
                      {j.symbols?.filter((s) => s.trim()).map((s) => <span key={s} className="chip chip-sm chip-neutral">{s}</span>)}
                    </p>
                  ) : isGratitude ? (
                    <ol className="mt-2 list-decimal space-y-1 pl-6">{j.gratitude.filter((g) => g.trim()).map((g, i) => <li key={i}>{g}</li>)}</ol>
                  ) : (
                    j.moods.length > 0 && (
                      <p className="mt-2 flex flex-wrap gap-1">
                        {j.moods.map((m) => <span key={m} className="chip chip-sm" style={{ background: MOOD_COLORS[m] ?? MOOD_NEUTRAL, borderColor: "transparent" }}>{t.moods[m] ?? m}</span>)}
                      </p>
                    )
                  )}

                  <p className="mt-2 flex flex-wrap items-center gap-1 text-sm text-ink-muted">
                    <AstroLine date={d} />
                  </p>

                  {j.text && <p className="mt-3 whitespace-pre-line">{j.text}</p>}

                  {j.kind !== "dream" && !isGratitude && j.gratitude.some((g) => g.trim()) && (
                    <div className="mt-3">
                      <p className="text-sm text-ink-muted">{t.jGratefulLead}</p>
                      <ol className="mt-1 list-decimal space-y-1 pl-6">{j.gratitude.filter((g) => g.trim()).map((g, i) => <li key={i}>{g}</li>)}</ol>
                    </div>
                  )}

                  {j.kind !== "dream" && !isGratitude && j.image && <img src={j.image} alt={t.photo} className="mt-3 max-h-80 w-full rounded-md object-cover" />}

                  <p className="mt-4 flex gap-4 text-sm text-ink-muted">
                    <button type="button" className="cursor-pointer underline underline-offset-2 hover:text-ink" onClick={() => {
                      if (isGratitude) setEditingGratitude(j);
                      else if (isFeelings) setEditingFeelings(j);
                      else setEditing(j);
                    }}>{t.edit}</button>
                    <button type="button" className="cursor-pointer underline underline-offset-2 hover:text-ink" onClick={() => setConfirmId(j.id)}>{t.del}</button>
                  </p>

                  {confirmId === j.id && (
                    <div role="alertdialog" aria-label={t.deleteConfirm} className="confirm-warning mt-3">
                      <p>{t.deleteConfirm}</p>
                      <div className="mt-3 flex gap-3">
                        <button type="button" autoFocus className="btn-ghost flex-1" onClick={() => setConfirmId(null)}>{t.deleteCancel}</button>
                        <button type="button" className="btn-primary flex-1" onClick={() => { deleteJournal(j.id); setConfirmId(null); showStatus(t.statusDeleted(j.kind === "dream" ? t.typeDream : j.kind === "gratitude" ? t.typeGratitude : j.kind === "feelings" ? t.typeFeeling : t.typeReflection)); }}>{t.deleteYes}</button>
                      </div>
                    </div>
                  )}
                </article>
              </li>
            );
          })}
        </ul>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/log" search={{ filter: "mind" }} className="btn-primary">{t.viewAllEntries} →</Link>
        <Link to="/insights" className="btn-ghost">{t.viewInsights}</Link>
      </div>
    </div>
  );
}
