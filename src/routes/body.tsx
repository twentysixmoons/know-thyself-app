import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { BodyAreaPicker } from "@/components/BodyAreaPicker";
import { EntryDialog } from "@/components/EntryDialog";
import { EntryCard } from "@/components/EntryCard";
import { sortByDate, useEntries, type Entry } from "@/lib/entries";
import { type RegionId } from "@/lib/regions";
import { useI18n } from "@/lib/i18n";
import { showStatus } from "@/lib/status";

export const Route = createFileRoute("/body")({
  head: () => ({
    meta: [
      { title: "Body — Know Thyself" },
      { name: "description", content: "Tap the body to log pain and feelings. Soft auras and sidereal moon guidance reveal what needs care." },
      { property: "og:title", content: "Body — Know Thyself" },
      { property: "og:description", content: "A holistic body diary with auras, moon phases and gentle suggestions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useI18n();
  const entries = useEntries();
  const [region, setRegion] = useState<RegionId | null>(null);
  const [picked, setPicked] = useState<RegionId[]>([]);
  const [editing, setEditing] = useState<Entry | null>(null);
  
  const sorted = sortByDate(entries);

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <div className="mx-auto flex max-w-2xl flex-col gap-20 text-center">
        <BodyAreaPicker onPick={(regions) => {
          if (!regions[0]) return;
          setEditing(null);
          setPicked(regions);
          setRegion(regions[0]);
        }} />
        <section aria-labelledby="log">
          <h2 id="log" className="text-center font-display text-3xl">{t.bodyRecent}</h2>
          {sorted.length === 0 ? <p className="mt-4 text-center">{t.noEntries}</p> : (
            <ul className="mt-8 space-y-5 text-left">
              {sorted.slice(0, 3).map((e) => (
                <li key={e.id}><EntryCard e={e} onEdit={() => { setEditing(e); setRegion(e.region); }} onStatus={showStatus} /></li>
              ))}
            </ul>
          )}
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/log" search={{ filter: "body" }} className="btn-primary">{t.viewAllEntries} →</Link>
            <Link to="/insights" className="btn-ghost">{t.viewInsights}</Link>
          </div>
        </section>
      </div>
      <EntryDialog region={region} regions={picked} editing={editing} history={sorted} onClose={() => { setRegion(null); setEditing(null); }} onSaved={showStatus} />
    </div>
  );
}
