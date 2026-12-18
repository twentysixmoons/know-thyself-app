import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { regionScores, useEntries, type Entry } from "@/lib/entries";
import { REGIONS, type RegionId } from "@/lib/regions";
import { suggestions } from "@/lib/suggest";
import { tickSugg, dismissSugg } from "@/lib/sugg-queue";
import { useI18n } from "@/lib/i18n";
import { mindBody, useJournal, type JournalEntry, dreamShade, DREAM_TYPES, MOOD_COLORS, MOOD_NEUTRAL } from "@/lib/journal";
import { practiceColor } from "@/lib/practices";
import { astroFor, SIGN_GLYPH, nextMoonEvent, nextSunSign, useZodiac } from "@/lib/astro";
import { MoonGlyph, SunGlyph } from "@/components/AppHeader";
import { BodyMap } from "@/components/BodyMap";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "Insights — Know Thyself" },
      { name: "description", content: "See which body areas need attention, moon-phase patterns, plus gentle suggestions." },
      { property: "og:title", content: "Insights — Know Thyself" },
      { property: "og:description", content: "Patterns across your body diary, guided by the moon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Insights,
});

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  return (
    <div>
      <div className="flex justify-between text-base"><span className="capitalize">{label}</span><span>{value}</span></div>
      <div className="mt-1 h-3 rounded-full bg-ink/10" aria-hidden="true"><div className="aura-bar h-3 rounded-full" style={{ width: `${max ? (value / max) * 100 : 0}%` }} /></div>
    </div>
  );
}

function Insights() {
  const [unlocked, setUnlocked] = useState(false);
  return unlocked ? <PersonalInsights /> : <DemoInsights onUnlock={() => setUnlocked(true)} />;
}

function DemoInsights({ onUnlock }: { onUnlock: () => void }) {
  const [{ entries, journal }] = useState(makeDemoData);
  return <InsightsContent entries={entries} journal={journal} onUnlock={onUnlock} />;
}

function PersonalInsights() {
  const entries = useEntries();
  const journal = useJournal();
  return <InsightsContent entries={entries} journal={journal} />;
}

function InsightsContent({ entries, journal, onUnlock }: {
  entries: Entry[];
  journal: JournalEntry[];
  onUnlock?: () => void;
}) {
  const { t, locale } = useI18n();
  const [dismissed, setDismissed] = useState<string[]>([]);
  const isDemo = !!onUnlock;
  const cardClass = isDemo ? "paper-card opacity-40" : "paper-card";

  const scores = regionScores(entries);
  // "Areas asking for attention" counts only painful entries.
  const painScores = regionScores(entries.filter((e) => (e.feeling ?? "pain") === "pain"));
  const top = (Object.entries(painScores) as [RegionId, number][]).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const count = (f: (e: Entry) => boolean) => entries.filter(f).length;
  const painCount = (r: RegionId) => entries.filter((e) => e.region === r && (e.feeling ?? "pain") === "pain").length;
  const sideOf = (e: Entry) => REGIONS.find((r) => r.id === e.region)?.side;
  const left = count((e) => sideOf(e) === "L"), right = count((e) => sideOf(e) === "R");
  const sugg = suggestions(entries, painScores);
  const dreams = journal.filter((j) => j.kind === "dream");
  const practiceEntries = journal.filter((j) => j.kind === "practice");
  const practiceDays = new Set(practiceEntries.map((j) => j.date)).size;
  const dreamTypeCounts = new Map<string, number>();
  dreams.forEach((d) => (d.dreamTypes?.length ? d.dreamTypes : [""]).forEach((d) => dreamTypeCounts.set(d, (dreamTypeCounts.get(d) ?? 0) + 1)));
  const dreamTypeTop = [...dreamTypeCounts.entries()].sort((x, y) => y[1] - x[1]);
  const dreamTotal = dreams.length || 1;
  // Whole percentages that always sum to exactly 100 (largest-remainder rounding).
  const dreamPcts = new Map<string, number>();
  {
    const frac = dreamTypeTop.map(([, n]) => (n / dreamTotal) * 100);
    const pcts = frac.map((f) => Math.floor(f));
    let left = 100 - pcts.reduce((s, p) => s + p, 0);
    frac.map((f, i) => ({ i, f: f - Math.floor(f) })).sort((x, y) => y.f - x.f).slice(0, left).forEach(({ i }) => pcts[i]!++);
    dreamTypeTop.forEach(([d], i) => dreamPcts.set(d, pcts[i]!));
  }
  const mb = mindBody(entries, journal);
  const mbSugg: string[] = [];
  if (mb.heavyPain !== null && mb.lightPain !== null && mb.heavyPain > mb.lightPain + 0.3) mbSugg.push(t.mbSuggHeavy);
  if (mb.gratefulPain !== null && mb.otherPain !== null && mb.gratefulPain < mb.otherPain) mbSugg.push(t.mbSuggGrateful);
  if (mb.lightPain !== null && mb.lightPain >= 4) mbSugg.push(t.mbSuggDoctor);
  const moodCounts = new Map<string, number>();
  journal.forEach((j) => j.moods.forEach((m) => moodCounts.set(m, (moodCounts.get(m) ?? 0) + 1)));
  const moodTop = [...moodCounts.entries()].sort((x, y) => y[1] - x[1]);
  const moodTotal = moodTop.reduce((s, [, n]) => s + n, 0) || 1;
  const practiceCounts = new Map<string, number>();
  practiceEntries.forEach((j) => (j.practices ?? []).forEach((p) => practiceCounts.set(p, (practiceCounts.get(p) ?? 0) + 1)));
  const practiceTop = [...practiceCounts.entries()].sort((x, y) => y[1] - x[1]);
  // Days covered by practice records, out of the days since the journal began.
  const practiceDateCount = new Set(practiceEntries.map((j) => j.date)).size;
  const allDates = [...journal.map((j) => j.date), ...practiceEntries.map((j) => j.date)].sort();
  const journalStart = allDates[0];
  const journalSpanDays = journalStart ? Math.round((Date.now() - new Date(journalStart + "T12:00").getTime()) / 86400000) + 1 : 0;
  const practiceShadeFor = (p: string) => practiceColor(p);
  // Whole percentages that always sum to exactly 100 (largest-remainder rounding).
  const moodPcts = new Map<string, number>();
  {
    const frac = moodTop.map(([, n]) => (n / moodTotal) * 100);
    const pcts = frac.map((f) => Math.floor(f));
    let left = 100 - pcts.reduce((s, p) => s + p, 0);
    frac.map((f, i) => ({ i, f: f - Math.floor(f) })).sort((a, b) => b.f - a.f).slice(0, left).forEach(({ i }) => pcts[i]!++);
    moodTop.forEach(([m], i) => moodPcts.set(m, pcts[i]!));
  }

  const zodiac = useZodiac();
  const skyDate = isDemo ? new Date("2026-06-24T12:00:00Z") : new Date();
  const a = astroFor(skyDate, zodiac);
  const m = nextMoonEvent(skyDate);
  const mDays = Math.round(m.days);
  const sunNext = nextSunSign(skyDate, zodiac);
  const sunDays = Math.round(sunNext.days);
  const allCards: { id: string; level: "gentle" | "care" | "doctor"; text: string }[] = [
    ...sugg.map((s) => ({ id: `${s.key}:${s.region ?? ""}`, level: s.level, text: t.sugg[s.key]?.(s.region ? t.regions[s.region] : "") ?? "" })),
    ...mbSugg.map((m) => ({ id: m, level: "care" as const, text: m })),
  ].filter((c) => c.text);
  const allIds = allCards.map((card) => card.id);
  const idsKey = allIds.join("|");
  const [queue, setQueue] = useState(() => isDemo ? null : tickSugg(allIds));
  useEffect(() => {
    if (isDemo) return;
    setQueue(tickSugg(allIds));
    const timer = setInterval(() => setQueue((q) => {
      const next = tickSugg(allIds);
      return JSON.stringify(q) === JSON.stringify(next) ? q : next;
    }), 30000);
    return () => clearInterval(timer);
  }, [idsKey, isDemo]); // eslint-disable-line react-hooks/exhaustive-deps
  const dismiss = (id: string) => {
    if (isDemo) setDismissed((ids) => [...ids, id]);
    else setQueue(dismissSugg(id));
  };
  const visible = isDemo
    ? allCards.filter(({ id }) => !dismissed.includes(id))
    : (queue?.active ?? []).flatMap((id) => allCards.filter((card) => card.id === id));

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <h1 id="insights" className="scroll-mt-6 text-center font-display text-3xl sm:text-5xl">{t.patternsTitle}</h1>
      <p className="mx-auto mt-2 max-w-2xl text-center text-lg text-ink-muted">{t.patternsIntro}</p>
      {onUnlock && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
          <p className="text-sm text-ink-muted">{t.insightsPreview}</p>
          <button type="button" className="btn-primary" onClick={onUnlock}>{t.insightsUnlock}</button>
        </div>
      )}

      <section aria-labelledby="mn sn" className={`${cardClass} mt-8 p-5 text-center`}>
        {/* One shared grid: every row's height is shared by both columns, so a
            wrapped line on one side can't push that side's other rows out of
            alignment (the desktop columns and the phone grid stay matched).
            Headings are visually hidden but keep the labelled-by anchors. */}
        <div className="grid grid-cols-2">
          <div className="flex flex-col items-center justify-center">
            <h2 id="mn" className="sr-only">{t.moon}</h2>
            <MoonGlyph illumination={a.illumination} waxing={a.waxing} size={48} />
          </div>
          <div className="flex flex-col items-center justify-center">
            <h2 id="sn" className="sr-only">{t.sun}</h2>
            <SunGlyph eclipse={a.solarEclipse} size={48} />
          </div>

          <p className="mt-2 flex flex-col items-center justify-center text-sm font-semibold"><span aria-hidden="true" className="zodiac-glyph mb-1 block text-lg leading-none">{SIGN_GLYPH[a.moonSign]}</span>{t.signs[a.moonSign]}</p>
          <p className="mt-2 flex flex-col items-center justify-center text-sm font-semibold"><span aria-hidden="true" className="zodiac-glyph mb-1 block text-lg leading-none">{SIGN_GLYPH[a.sunSign]}</span>{t.signs[a.sunSign]}</p>

          <p className="mt-1 flex items-center justify-center text-xs">{t.phases[a.phase]}</p>
          <p className="mt-1 flex items-center justify-center text-xs">{a.solarEclipse ? t.eclipse : t.sun}</p>

          <p className="mt-1 flex items-center justify-center text-[0.65rem] sm:text-[0.75rem] text-ink-muted">{t.moonTarget[m.target]} {mDays === 0 ? t.moonTonight : t.moonInDays(mDays)}</p>
          <p className="mt-1 flex items-center justify-center text-[0.65rem] sm:text-[0.75rem] text-ink-muted">{sunNext.days < 0.5 ? t.sunToday : t.sunIn(t.signs[sunNext.sign], Math.max(1, sunDays))}</p>
        </div>
      </section>

      <section aria-labelledby="sg" className={`${cardClass} mt-8 p-5 pb-7 text-center`}>
        <h2 id="sg" className="text-center font-display text-2xl">{t.suggestionsTitle}</h2>
        {visible.length === 0 ? (
          <p className="mt-3 p-2 text-center">
            <span className="block font-display font-bold">{t.suggNoneTitle}</span>
            <span className="mt-2 block">{t.suggNoneBody}</span>
          </p>
        ) : (
          <div className="relative mx-auto mt-4 max-w-md">
            {visible.length > 2 && <div aria-hidden="true" className="paper-card sugg-card absolute inset-x-6 top-3 h-full opacity-30" />}
            {visible.length > 1 && <div aria-hidden="true" className="paper-card sugg-card absolute inset-x-3 top-1.5 h-full opacity-60" />}
            <div key={visible[0]!.id} className={`paper-card sugg-card sugg-${visible[0]!.level} sugg-top relative p-5 pr-12`}>
              <button type="button" onClick={() => dismiss(visible[0]!.id)} aria-label={t.dismiss}
                className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full text-ink-muted transition hover:bg-muted hover:text-foreground">✕</button>
              <p>{visible[0]!.text}</p>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="mood" className={`${cardClass} mt-8 p-5 text-center`}>
        <h2 id="mood" className="text-center font-display text-2xl">{t.moodLogTitle}</h2>
        {moodTop.length === 0 ? (
          <>
            <p className="mt-2">{t.moodLogEmpty}</p>
            <Link to="/diary" className="btn-primary mt-3 inline-flex">{t.addMindEntry}</Link>
          </>
        ) : (
          <div className="mt-3">
            <div className="mx-auto flex h-4 max-w-md overflow-hidden rounded-full" aria-hidden="true">
              {moodTop.map(([m, n]) => (
                <span key={m} style={{ width: `${(n / moodTotal) * 100}%`, background: MOOD_COLORS[m] ?? MOOD_NEUTRAL }} />
              ))}
            </div>
            <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
              {moodTop.map(([m]) => (
                <li key={m} className="chip chip-sm" style={{ background: `color-mix(in oklab, ${MOOD_COLORS[m] ?? MOOD_NEUTRAL} 55%, var(--ink))`, color: "var(--paper-light)", borderColor: "transparent" }}>
                  {t.moods[m] ?? m} · {moodPcts.get(m)}%
                </li>
              ))}
            </ul>
            <p className="mt-3 flex flex-wrap justify-center gap-2 text-sm text-ink-muted">
              <Link to="/diary" className="underline underline-offset-2 hover:text-ink">{t.addNewMind}</Link>
              {` ${t.orSeparator} `}
              <Link to="/log" search={{ filter: "mind" }} className="underline underline-offset-2 hover:text-ink">{t.viewMindEntries}</Link>
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="pr" className={`${cardClass} mt-8 p-5`}>
        <h2 id="pr" className="text-center font-display text-2xl">{t.practiceStatsTitle}</h2>
        {practiceTop.length === 0 ? (
          <>
            <p className="mt-2">{t.practiceEmpty}</p>
            <Link to="/spirit" className="btn-primary mt-3 inline-flex">{t.addPractice}</Link>
          </>
        ) : (
          <>
            <p className="mt-2 text-center text-ink-muted">{t.practiceSpan(practiceDateCount, journalSpanDays)}</p>
            <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
              {practiceTop.map(([p, n]) => (
                <li key={p} className="chip chip-sm" style={{ background: practiceShadeFor(p), color: "var(--paper-light)", borderColor: "transparent" }}>{t.practiceNames[p] ?? p} · {n}×</li>
              ))}
            </ul>
            <p className="mt-3 flex flex-wrap justify-center gap-2 text-sm text-ink-muted">
              <Link to="/spirit" className="underline underline-offset-2 hover:text-ink">{t.addNewPractice}</Link>
              {` ${t.orSeparator} `}
              <Link to="/log" search={{ filter: "dream" }} className="underline underline-offset-2 hover:text-ink">{t.viewSpiritEntries}</Link>
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="dst" className={`${cardClass} mt-8 p-5`}>
        <h2 id="dst" className="text-center font-display text-2xl">{t.dreamStatsTitle}</h2>
        {dreams.length === 0 ? (
          <>
            <p className="mt-2">{t.dreamEmpty}</p>
            <Link to="/spirit" className="btn-primary mt-3 inline-flex">{t.addDreamBtn}</Link>
          </>
        ) : (
          <div className="mt-3 text-center">
            <p className="text-lg">{t.dreamCount(dreams.length)}</p>
            {dreamTypeTop.length > 0 && (
              <>
                <div className="mt-2 flex h-4 overflow-hidden rounded-full" aria-hidden="true">
                  {dreamTypeTop.map(([d], i) => (
                    <span key={d} style={{ width: `${(dreamTypeCounts.get(d) ?? 0) / dreamTotal * 100}%`, background: dreamShade((DREAM_TYPES as readonly string[]).indexOf(d)) }} />
                  ))}
                </div>
                <ul className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {dreamTypeTop.map(([d, n]) => (
                    <li key={d} className="chip chip-sm" style={{ background: `color-mix(in oklab, ${dreamShade((DREAM_TYPES as readonly string[]).indexOf(d))} 60%, var(--ink))`, color: "var(--paper-light)", borderColor: "transparent" }}>
                      {d === "" ? t.dreamNoType : t.dreamTypes[d] ?? d} · {dreamPcts.get(d)}%
                    </li>
                  ))}
                </ul>
              </>
            )}
            <p className="mt-3 flex flex-wrap justify-center gap-2 text-sm text-ink-muted">
              <Link to="/spirit" className="underline underline-offset-2 hover:text-ink">{t.addNewDream}</Link>
              {` ${t.orSeparator} `}
              <Link to="/log" search={{ filter: "dream" }} className="underline underline-offset-2 hover:text-ink">{t.viewDreamEntries}</Link>
            </p>
          </div>
        )}
      </section>

      <section aria-labelledby="at" className={`${cardClass} mt-8 p-5`}>
        <h2 id="at" className="text-center font-display text-2xl">{t.activatedAreas}</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-sm text-ink-muted">{t.activatedHint}</p>
        {top.length > 0 && (left > 0 || right > 0) && (
          <p className="mx-auto mt-1 max-w-xl text-center text-sm text-ink-muted">
            {left > right ? t.sidesNote(t.left, left) : right > left ? t.sidesNote(t.right, right) : t.sidesEven(left)}
          </p>
        )}
        <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-center sm:justify-center sm:gap-8">
          {/* Left: the colored body map. Right: the ranked bars. */}
          <div className="w-[180px] shrink-0">
            <BodyMap scores={scores} />
          </div>
          <div className="w-full max-w-sm">
            {top.length === 0 ? (
              <p className="text-center text-ink-muted">{t.bodyEmpty}</p>
            ) : (
              <div className="space-y-3">{top.map(([r]) => <Bar key={r} label={`${t.regions[r]} · ${t.notesCount(painCount(r))}`} value={painCount(r)} max={Math.max(...top.map(([x]) => painCount(x)))} />)}</div>
            )}
          </div>
        </div>
        {/* Links sit at the very bottom, below the body and the chart. */}
        <p className="mt-4 flex flex-wrap justify-center gap-2 text-sm text-ink-muted">
          {top.length === 0 ? (
            <Link to="/body" className="btn-primary inline-flex">{t.recordBodyEntry}</Link>
          ) : (
            <>
              <Link to="/body" className="underline underline-offset-2 hover:text-ink">{t.addNewBody}</Link>
              {` ${t.orSeparator} `}
              <Link to="/log" search={{ filter: "body" }} className="underline underline-offset-2 hover:text-ink">{t.viewBodyEntries}</Link>
            </>
          )}
        </p>
      </section>
      <footer className="mt-8 px-5 text-center text-white">
        <h2 className="font-display text-xl">{t.creatorsHello}</h2>
        <p className="mt-3">
          {t.creatorsVic(<a href="https://fulsomeswitch.com/" className="underline underline-offset-2">Vic</a>)}
        </p>
        <p className="mt-1">
          {t.creatorsDiana(<a href="https://neumoire.com/" className="underline underline-offset-2">Neumoire</a>)}
        </p>
      </footer>
    </div>
  );
}


function makeDemoData() {
  const stamp = (daysAgo: number) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    return { date: date.toISOString().slice(0, 10), createdAt: date.getTime() };
  };
  const bodySamples = [
    [1, "upperBack", 4], [2, "neck", 3], [3, "upperBack", 3],
    [5, "head", 2], [6, "shoulderL", 3], [9, "neck", 2],
  ] as const;
  const entries: Entry[] = bodySamples.map(([day, region, intensity]) => ({
    ...stamp(day), id: `demo-body-${day}`, kind: "body", region, intensity, notes: "", factors: [],
  }));
  const journalSamples: (Omit<JournalEntry, "id" | "date" | "createdAt" | "text" | "gratitude" | "moods"> & {
    day: number;
    moods?: JournalEntry["moods"];
  })[] = [
    { day: 1, kind: "feelings", moods: ["anxious", "numb"] },
    { day: 2, kind: "feelings", moods: ["calm"] },
    { day: 3, kind: "feelings", moods: ["anxious"] },
    { day: 5, kind: "feelings", moods: ["calm", "happy"] },
    { day: 6, kind: "feelings", moods: ["calm", "grateful"] },
    { day: 1, kind: "dream", dreamTypes: ["lucid"] },
    { day: 4, kind: "dream", dreamTypes: ["standard"] },
    { day: 7, kind: "dream", dreamTypes: ["vivid"] },
    { day: 8, kind: "dream", dreamTypes: ["standard"] },
    { day: 2, kind: "practice", practices: ["meditation", "journaling"] },
    { day: 4, kind: "practice", practices: ["meditation"] },
    { day: 8, kind: "practice", practices: ["yoga"] },
  ];
  const journal: JournalEntry[] = journalSamples.map(({ day, moods = [], ...sample }, index) => ({
    ...sample, ...stamp(day), id: `demo-journal-${index}`, text: "", gratitude: [], moods,
  }));
  return { entries, journal };
}
