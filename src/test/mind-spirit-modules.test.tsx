import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GratitudeCard } from "@/components/GratitudeCard";
import { MoodCard } from "@/components/MoodCard";
import { PracticeCard } from "@/components/PracticeCard";
import { I18nProvider } from "@/lib/i18n";
import { clearJournal, journalSnapshot } from "@/lib/journal";

beforeEach(() => {
  clearJournal();
  if (typeof crypto.randomUUID !== "function") {
    vi.stubGlobal("crypto", { ...crypto, randomUUID: () => `test-${Math.random().toString(36).slice(2)}` });
  }
});
afterEach(cleanup);

const renderCard = (card: React.ReactNode) => render(<I18nProvider>{card}</I18nProvider>);

describe("Mind and Spirit entry modules", () => {
  it("saves a gratitude entry from the Mind module", () => {
    renderCard(<GratitudeCard />);
    fireEvent.change(screen.getByLabelText("Gratitude 1"), { target: { value: "Warm morning light" } });
    fireEvent.click(screen.getByRole("button", { name: "Save gratitudes" }));
    const entry = journalSnapshot().find((j) => j.kind === "gratitude");
    expect(entry?.gratitude).toEqual(["Warm morning light"]);
  });

  it("saves a mood entry from the Mind module", () => {
    renderCard(<MoodCard />);
    fireEvent.click(screen.getByRole("button", { name: "Calm" }));
    fireEvent.click(screen.getByRole("button", { name: "Save mood" }));
    const entry = journalSnapshot().find((j) => j.kind === "feelings");
    expect(entry?.moods).toEqual(["calm"]);
  });

  it("saves a spiritual practice entry from the Spirit module", () => {
    renderCard(<PracticeCard />);
    fireEvent.click(screen.getByRole("button", { name: "Meditation" }));
    fireEvent.change(screen.getByLabelText("Notes on my practice"), { target: { value: "Ten quiet minutes" } });
    fireEvent.click(screen.getByRole("button", { name: "Save spiritual practice" }));
    const entry = journalSnapshot().find((j) => j.kind === "practice");
    expect(entry?.practices).toEqual(["meditation"]);
    expect(entry?.text).toBe("Ten quiet minutes");
  });
});
