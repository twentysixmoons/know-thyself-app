import { Root, List, Trigger, Content } from "@radix-ui/react-tabs";
import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { BodyAreaPicker } from "@/components/BodyAreaPicker";
import { EntryDialog } from "@/components/EntryDialog";
import { GratitudeCard } from "@/components/GratitudeCard";
import { JournalComposer } from "@/components/JournalComposer";
import { MoodCard } from "@/components/MoodCard";
import { PracticeCard } from "@/components/PracticeCard";
import { sortByDate, useEntries } from "@/lib/entries";
import { useI18n } from "@/lib/i18n";
import type { RegionId } from "@/lib/regions";
import { showStatus } from "@/lib/status";

export const Route = createFileRoute("/new-entry")({
  component: NewEntry,
});

function NewEntry() {
  const { t } = useI18n();
  const entries = useEntries();
  const bodyTab = useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState("body");
  const [regions, setRegions] = useState<RegionId[]>([]);
  const tabs = [
    { id: "body", label: t.filterBody },
    { id: "mind", label: t.filterMind },
    { id: "spirit", label: t.filterSpirit },
  ];

  return (
    <Root value={tab} onValueChange={setTab} className="mx-auto w-full max-w-2xl px-5 py-8">
      <h1 className="sr-only">{t.navNewEntry}</h1>
      <List aria-label={t.navNewEntry} className="flex flex-wrap justify-center gap-1.5">
        {tabs.map(({ id, label }) => (
          <Trigger key={id} value={id} ref={id === "body" ? bodyTab : undefined} className="btn-subtle data-[state=active]:!bg-[color-mix(in_oklab,var(--btn-orange)_12%,transparent)]">
            {label}
          </Trigger>
        ))}
      </List>
      <Content value="body" forceMount hidden={tab !== "body"} className="mt-6">
        {regions[0] ? (
          <EntryDialog inline region={regions[0]} regions={regions} history={sortByDate(entries)}
            onClose={() => {
              setRegions([]);
              if (bodyTab.current?.getAttribute("aria-selected") === "true") bodyTab.current.focus();
            }} onSaved={showStatus} />
        ) : (
          <BodyAreaPicker onPick={setRegions} />
        )}
      </Content>
      <Content value="mind" forceMount hidden={tab !== "mind"}>
        <JournalComposer startOpen moodKind="daily" onStatus={showStatus} />
        <GratitudeCard />
        <MoodCard />
      </Content>
      <Content value="spirit" forceMount hidden={tab !== "spirit"}>
        <JournalComposer startOpen moodKind="dream" onStatus={showStatus} />
        <PracticeCard />
      </Content>
    </Root>
  );
}
