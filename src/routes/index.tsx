import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  Plus,
  ReceiptText,
  Sparkles,
  Wallet,
} from "lucide-react";

import { AnimatedAmount } from "@/components/animated-amount";
import { MoneyFlowChart, SpendingDonut } from "@/components/dashboard-charts";
import { SavingsGoalPanel } from "@/components/savings-goal";
import { SmartAlerts } from "@/components/smart-alerts";
import { useAppActions } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { formatEntryDate, formatINR, getTotals, sortEntriesNewest } from "@/lib/money";
import { useMoney } from "@/lib/money-store";
import { cn } from "@/lib/utils";

const DESCRIPTION = "See your pocket money balance, spending by category, savings progress and smart daily alerts.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MoneyWise Dashboard — Pocket Money at a Glance" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "MoneyWise Dashboard — Pocket Money at a Glance" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { entries } = useMoney();
  const { openEntry } = useAppActions();
  const totals = getTotals(entries);
  const recentEntries = sortEntriesNewest(entries).slice(0, 5);

  return (
    <div className="space-y-5 lg:space-y-6">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-label="Money overview">
        <article className="glass-card glow-card rounded-2xl p-5 sm:p-6">
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground"><Wallet className="size-4" /> Current balance</div>
              <span className="rounded-full border border-border bg-muted/60 px-3 py-1 text-[0.65rem] text-muted-foreground">All time</span>
            </div>
            <p className={cn("mt-6 text-3xl font-semibold tracking-tight sm:text-4xl", totals.balance < 0 && "text-negative")}>
              <AnimatedAmount value={totals.balance} />
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-muted/55 p-3">
                <p className="flex items-center gap-1.5 text-[0.68rem] text-muted-foreground"><ArrowDownLeft className="size-3 text-positive" /> Money received</p>
                <p className="mt-1.5 text-sm font-semibold text-positive"><AnimatedAmount value={totals.received} maximumFractionDigits={0} /></p>
              </div>
              <div className="rounded-xl bg-muted/55 p-3">
                <p className="flex items-center gap-1.5 text-[0.68rem] text-muted-foreground"><ArrowUpRight className="size-3 text-primary" /> Money spent</p>
                <p className="mt-1.5 text-sm font-semibold"><AnimatedAmount value={totals.spent} maximumFractionDigits={0} /></p>
              </div>
            </div>
            <Button onClick={() => openEntry()} variant="outline" className="mt-5 w-full rounded-full border-border bg-input hover:bg-secondary">
              <Plus className="size-4" /> Record money in or out
            </Button>
          </div>
        </article>

        <article className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Spending by category</h2>
              <p className="mt-1 text-xs text-muted-foreground">Your recorded expenses</p>
            </div>
            <Link to="/insights" className="icon-button size-9" aria-label="Open spending insights"><ChevronRight className="size-4" /></Link>
          </div>
          <SpendingDonut entries={entries} />
        </article>

        <article className="glass-card rounded-2xl p-5 sm:p-6 md:col-span-2 xl:col-span-1">
          <div className="mb-2">
            <h2 className="text-sm font-semibold">Savings goal</h2>
            <p className="mt-1 text-xs text-muted-foreground">Progress from your current balance</p>
          </div>
          <SavingsGoalPanel />
        </article>
      </section>

      <section aria-labelledby="smart-alerts-heading">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 id="smart-alerts-heading" className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-primary" /> Smart alerts</h2>
            <p className="mt-1 text-xs text-muted-foreground">Calculated from your entries and goal</p>
          </div>
          <Link to="/insights" className="flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground">All insights <ArrowRight className="size-3" /></Link>
        </div>
        <SmartAlerts compact />
      </section>

      <section className="grid gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]" aria-label="Activity and recent entries">
        <article className="glass-card rounded-2xl p-4 sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-3 px-1">
            <div>
              <h2 className="text-sm font-semibold">Spending activity</h2>
              <p className="mt-1 text-xs text-muted-foreground">The last 7 days, including today</p>
            </div>
            <span className="rounded-full border border-border bg-muted/60 px-3 py-1.5 text-[0.65rem] text-muted-foreground">1W</span>
          </div>
          <MoneyFlowChart entries={entries} />
        </article>

        <article className="glass-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">Recent entries</h2>
              <p className="mt-1 text-xs text-muted-foreground">Newest records first</p>
            </div>
            <Link to="/entries" className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">View all <ArrowRight className="size-3" /></Link>
          </div>

          {recentEntries.length > 0 ? (
            <ul className="mt-5 divide-y divide-border">
              {recentEntries.map((entry) => (
                <li key={entry.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", entry.type === "in" ? "bg-positive/10 text-positive" : "bg-accent text-accent-foreground")}>
                      {entry.type === "in" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium">{entry.category}</p>
                      <p className="mt-0.5 truncate text-[0.68rem] text-muted-foreground">{entry.note || formatEntryDate(entry.date)}</p>
                    </div>
                  </div>
                  <p className={cn("text-xs font-semibold", entry.type === "in" && "text-positive")}>
                    {entry.type === "in" ? "+" : "−"}{formatINR(entry.amount, 0)}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex min-h-56 flex-col items-center justify-center text-center">
              <ReceiptText className="size-6 text-muted-foreground" />
              <p className="mt-3 text-sm font-medium">Your history is empty</p>
              <p className="mt-1 max-w-52 text-xs leading-relaxed text-muted-foreground">Add your first pocket money entry to start building your picture.</p>
              <Button onClick={() => openEntry()} variant="outline" className="mt-4 rounded-full">Add first entry</Button>
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
