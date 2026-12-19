import { CalendarDays, Pencil, Target } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAppActions } from "@/components/app-shell";
import { formatEntryDate, formatINR, getSavingsMetrics } from "@/lib/money";
import { useMoney } from "@/lib/money-store";

export function SavingsGoalPanel({ detailed = false }: { detailed?: boolean }) {
  const { entries, goal } = useMoney();
  const { openGoal } = useAppActions();
  const metrics = getSavingsMetrics(entries, goal);

  if (!goal || !metrics) {
    return (
      <div className="flex min-h-52 flex-col items-center justify-center text-center">
        <div className="rounded-full bg-accent p-3 text-accent-foreground"><Target className="size-5" /></div>
        <h3 className="mt-4 text-sm font-semibold">What are you saving for?</h3>
        <p className="mt-1 max-w-52 text-xs leading-relaxed text-muted-foreground">
          Set an amount and target date to get a daily savings plan.
        </p>
        <Button
          onClick={openGoal}
          className="mt-5 rounded-full bg-primary px-5 text-primary-foreground hover:bg-primary/85"
        >
          Set savings goal
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-muted-foreground">Target amount</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">{formatINR(goal.target, 0)}</p>
        </div>
        <button type="button" onClick={openGoal} className="icon-button size-9" aria-label="Edit savings goal">
          <Pencil className="size-3.5" />
        </button>
      </div>
      <div className="mt-5 flex items-center justify-between gap-3 text-xs">
        <span className="text-muted-foreground">{formatINR(metrics.saved, 0)} saved</span>
        <span className="font-medium">{Math.round(metrics.progress)}%</span>
      </div>
      <div
        className="progress-track mt-2 h-2"
        role="progressbar"
        aria-label="Savings goal progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(metrics.progress)}
      >
        <div className="progress-fill" style={{ width: `${metrics.progress}%` }} />
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-muted/65 p-3">
          <p className="text-[0.68rem] text-muted-foreground">Still needed</p>
          <p className="mt-1 text-sm font-semibold">{formatINR(metrics.remaining, 0)}</p>
        </div>
        <div className="rounded-xl bg-muted/65 p-3">
          <p className="text-[0.68rem] text-muted-foreground">Daily plan</p>
          <p className="mt-1 text-sm font-semibold">{formatINR(Math.ceil(metrics.dailyAmount), 0)}</p>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
        <CalendarDays className="size-3.5 shrink-0" />
        <span>
          {formatEntryDate(goal.date)} · {metrics.isPast ? "date passed" : metrics.daysRemaining === 0 ? "due today" : `${metrics.daysRemaining} days left`}
        </span>
      </div>
      {detailed ? (
        <p className="mt-5 rounded-xl border border-border bg-muted/35 p-3 text-xs leading-relaxed text-muted-foreground">
          Progress uses your current balance: money received minus money spent. Editing or deleting an entry recalculates it instantly.
        </p>
      ) : null}
    </div>
  );
}
