import { afterEach, describe, expect, it, vi } from "vitest";
import { deleteEntry, saveEntries, type Entry } from "@/lib/entries";

const key = "knowthyself.entries.v2";
const draft = { date: "2026-01-01", region: "head", intensity: 3, kind: "body", notes: "Head note", factors: [] } as const;
const note = () => ({ ...draft, factors: [] });
const stored = (): Entry[] => JSON.parse(localStorage.getItem(key) ?? "[]");

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("Body storage", () => {
  it("leaves all entries intact when a multi-area write fails", async () => {
    await saveEntries([note()]);
    const original = stored();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("Quota"); });
    await expect(saveEntries([note(), { ...note(), region: "chest" }])).rejects.toThrow("Quota");
    expect(stored()).toEqual(original);
  });

  it("preserves newly written entries and rejects stale edits and deletes", async () => {
    await saveEntries([note()]);
    const original = stored()[0]!;
    localStorage.setItem(key, JSON.stringify([{ ...original, notes: "Other tab’s edit" }]));
    expect(await saveEntries([note()], original)).toBe(false);
    expect(await deleteEntry(original)).toBe(false);
    await saveEntries([{ ...note(), notes: "New note" }]);
    expect(stored().map((entry) => entry.notes)).toEqual(["New note", "Other tab’s edit"]);
  });
});
