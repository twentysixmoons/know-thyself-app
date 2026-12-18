import { BodyMap } from "@/components/BodyMap";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { REGIONS, type RegionId } from "@/lib/regions";

export function BodyAreaPicker({ onPick }: { onPick: (regions: RegionId[]) => void }) {
  const { t } = useI18n();
  return (
    <section aria-labelledby="feel">
      <h1 id="feel" className="text-center font-display text-3xl sm:text-4xl">{t.howFeel}</h1>
      <p className="mt-3 text-center text-base text-ink-muted">{t.tapHint}</p>
      <div className="paper-card mt-5 p-5 sm:p-7">
        <div className="body-map-frame">
          {/* The silhouette stays tappable; the chakra tracking lives on Insights now. */}
          <BodyMap onPick={onPick} />
        </div>
        <details className="mt-5">
          <summary className="btn-subtle inline-flex cursor-pointer text-sm">{t.orChoose}</summary>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-left sm:grid-cols-3">
            {REGIONS.map((r) => (
              <li key={r.id}><Button type="button" variant="outline" className="chip chip-body h-auto min-h-9 w-full whitespace-normal capitalize" onClick={() => onPick([r.id])}>{t.regions[r.id]}</Button></li>
            ))}
          </ul>
        </details>
      </div>
    </section>
  );
}
