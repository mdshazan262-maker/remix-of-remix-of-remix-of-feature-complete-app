import { describe, expect, it } from "vitest";

import {
  getCategoryBreakdown,
  getSavingsMetrics,
  getSmartAlerts,
  getTotals,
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
  it("rejects amounts below one paise instead of saving a zero entry", () => {
    const result = parseEntryForm({ date: "2026-12-18", type: "out", category: "Travel", amount: "0.001", note: "" }, "2026-12-18");
    expect(result).toEqual({ success: false, errors: { amount: "Amount must be at least ₹0.01." } });
  });

  it("rejects amounts that cannot safely be represented in paise", () => {
    const result = parseEntryForm({ date: "2026-12-18", type: "out", category: "Travel", amount: "1e308", note: "" }, "2026-12-18");
    expect(result.success).toBe(false);
  });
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
  it("rejects a target below one paise", () => {
    expect(parseGoalForm({ target: "0.001", date: "2026-12-18" }, "2026-12-18")).toEqual({ success: false, errors: { target: "Target must be at least ₹0.01." } });
  });

  it("keeps decimal money totals and remaining savings exact", () => {
    const entries = [entry({ type: "in", category: "Gift", amount: 0.1 }), entry({ type: "in", category: "Gift", amount: 0.2 }), entry({ amount: 0.3 })];
    expect(getTotals(entries)).toEqual({ received: 0.3, spent: 0.3, balance: 0 });
    expect(getSavingsMetrics(entries, { target: 0.5, date: "2026-12-20" }, "2026-12-18")?.remaining).toBe(0.5);
  });

  it("includes today and the preceding six days in weekly spending", () => {
    const entries = [entry({ date: "2026-12-12", amount: 25 }), entry({ date: "2026-12-18", amount: 75 }), entry({ date: "2026-12-11", amount: 500 })];
    expect(getSmartAlerts(entries, null, "2026-12-18")[2]?.message).toBe("You spent ₹100 this week, including today and the previous 6 days.");
  });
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
