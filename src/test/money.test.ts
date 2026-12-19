import { describe, expect, it } from "vitest";

import {
  getCategoryBreakdown,
  getSavingsMetrics,
  getSmartAlerts,
  parseEntryForm,
  parseGoalForm,
  sortEntriesNewest,
  type MoneyEntry,
} from "@/lib/money";

function entry(overrides: Partial<MoneyEntry> = {}): MoneyEntry {
  return {
    id: "entry-1",
    date: "2026-12-18",
    type: "out",
    category: "Food & snacks",
    amount: 45,
    note: "",
    createdAt: "2026-12-18T10:00:00.000Z",
    ...overrides,
  };
}

describe("entry validation", () => {
  it("rejects blank and negative amounts", () => {
    const blank = parseEntryForm({ date: "2026-12-18", type: "out", category: "Travel", amount: "", note: "" }, "2026-12-18");
    const negative = parseEntryForm({ date: "2026-12-18", type: "out", category: "Travel", amount: "-10", note: "" }, "2026-12-18");
    expect(blank.success).toBe(false);
    expect(negative.success).toBe(false);
  });

  it("rejects impossible and future transaction dates", () => {
    const impossible = parseEntryForm({ date: "2026-02-30", type: "out", category: "Books", amount: "100", note: "" }, "2026-12-18");
    const future = parseEntryForm({ date: "2026-12-19", type: "out", category: "Books", amount: "100", note: "" }, "2026-12-18");
    expect(impossible.success).toBe(false);
    expect(future.success).toBe(false);
  });

  it("accepts a valid positive entry and trims its optional note", () => {
    const result = parseEntryForm({ date: "2026-12-18", type: "in", category: "Pocket money", amount: "500", note: "  Weekly allowance  " }, "2026-12-18");
    expect(result).toEqual({
      success: true,
      data: { date: "2026-12-18", type: "in", category: "Pocket money", amount: 500, note: "Weekly allowance" },
    });
  });
});

describe("history ordering", () => {
  it("sorts by newest transaction date and then newest creation time", () => {
    const older = entry({ id: "older", date: "2026-12-17" });
    const firstCreated = entry({ id: "first", createdAt: "2026-12-18T09:00:00.000Z" });
    const lastCreated = entry({ id: "last", createdAt: "2026-12-18T11:00:00.000Z" });
    expect(sortEntriesNewest([older, firstCreated, lastCreated]).map((item) => item.id)).toEqual(["last", "first", "older"]);
  });
});

describe("goal and smart alert calculations", () => {
  it("calculates the remaining amount, days and daily saving from the balance", () => {
    const entries = [entry({ type: "in", category: "Pocket money", amount: 900 }), entry({ amount: 100 })];
    const metrics = getSavingsMetrics(entries, { target: 2000, date: "2027-01-07" }, "2026-12-18");
    expect(metrics?.remaining).toBe(1200);
    expect(metrics?.daysRemaining).toBe(20);
    expect(metrics?.dailyAmount).toBe(60);
    expect(getSmartAlerts(entries, { target: 2000, date: "2027-01-07" }, "2026-12-18")[0]?.message).toBe(
      "Save ₹60 a day to reach your goal in 20 days.",
    );
  });

  it("calculates category share from recorded expenses only", () => {
    const entries = [
      entry({ amount: 45 }),
      entry({ id: "travel", category: "Travel", amount: 55 }),
      entry({ id: "income", type: "in", category: "Pocket money", amount: 1000 }),
    ];
    const breakdown = getCategoryBreakdown(entries);
    expect(breakdown[0]).toEqual({ category: "Travel", amount: 55, share: 55 });
    expect(breakdown[1]).toEqual({ category: "Food & snacks", amount: 45, share: 45 });
  });

  it("rejects a past goal date", () => {
    const result = parseGoalForm({ target: "2000", date: "2026-12-17" }, "2026-12-18");
    expect(result.success).toBe(false);
  });
});
