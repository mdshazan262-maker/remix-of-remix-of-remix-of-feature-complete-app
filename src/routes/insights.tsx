import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, ReceiptText, Wallet } from "lucide-react";

import { SpendingDonut } from "@/components/dashboard-charts";
import { SmartAlerts } from "@/components/smart-alerts";
import { formatINR, getTotals, shiftISODate, todayISO } from "@/lib/money";
import { useMoney } from "@/lib/money-store";

const DESCRIPTION = "See dynamic savings, category-share and seven-day spending alerts calculated from your own entries.";

export const Route = createFileRoute("/insights")({
  head: () => ({
    meta: [
      { title: "Smart Money Insights — MoneyWise" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Smart Money Insights — MoneyWise" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: InsightsPage,
});

function InsightsPage() {
  const { entries } = useMoney();
  const today = todayISO();
  const start = shiftISODate(today, -6);
  const weekEntries = entries.filter((entry) => entry.date >= start && entry.date <= today);
  const weekTotals = getTotals(weekEntries);

  return (
    <div className="space-y-5">
      <section aria-labelledby="insights-alerts-heading">
        <h2 id="insights-alerts-heading" className="text-sm font-semibold">Alerts that change with your data</h2>
        <p className="mt-1 text-xs text-muted-foreground">No outside account or AI service—just clear calculations from this browser.</p>
        <div className="mt-4"><SmartAlerts /></div>
      </section>

      <section className="grid items-start gap-5 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.1fr)]">
        <article className="glass-card rounded-2xl p-5 sm:p-6">
          <h2 className="text-sm font-semibold">Category breakdown</h2>
          <p className="mt-1 text-xs text-muted-foreground">Each category’s share of all spending</p>
          <div className="mt-4"><SpendingDonut entries={entries} /></div>
        </article>

        <article className="glass-card glow-card rounded-2xl p-5 sm:p-6">
          <div className="@container relative z-10">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">This week</h2>
                <p className="mt-1 text-xs text-muted-foreground">Today and the previous 6 days</p>
              </div>
              <CalendarDays className="size-5 text-primary" />
            </div>
            <div className="mt-6 grid gap-3 @md:grid-cols-3">
              <div className="rounded-xl bg-muted/55 p-4">
                <Wallet className="size-4 text-muted-foreground" />
                <p className="mt-3 text-[0.68rem] text-muted-foreground">Received</p>
                <p className="mt-1 text-lg font-semibold text-positive">{formatINR(weekTotals.received, 0)}</p>
              </div>
              <div className="rounded-xl bg-muted/55 p-4">
                <Wallet className="size-4 text-muted-foreground" />
                <p className="mt-3 text-[0.68rem] text-muted-foreground">Spent</p>
                <p className="mt-1 text-lg font-semibold">{formatINR(weekTotals.spent, 0)}</p>
              </div>
              <div className="rounded-xl bg-muted/55 p-4">
                <ReceiptText className="size-4 text-muted-foreground" />
                <p className="mt-3 text-[0.68rem] text-muted-foreground">Entries</p>
                <p className="mt-1 text-lg font-semibold">{weekEntries.length}</p>
              </div>
            </div>
            <div className="mt-5 rounded-xl border border-border bg-input p-4 text-xs leading-relaxed text-muted-foreground">
              {weekEntries.length > 0
                ? `Your current weekly balance change is ${formatINR(weekTotals.balance)}. Use the money history page to inspect each record.`
                : "No records fall within this 7-day window yet. Add an entry dated within the last week to fill this summary."}
            </div>
          </div>
        </article>
      </section>
    </div>
  );
}
