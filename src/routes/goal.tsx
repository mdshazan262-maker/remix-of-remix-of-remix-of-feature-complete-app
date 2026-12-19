import { createFileRoute } from "@tanstack/react-router";
import { CalendarCheck, IndianRupee, Scale } from "lucide-react";

import { GoalForm } from "@/components/goal-form";
import { SavingsGoalPanel } from "@/components/savings-goal";
import { useMoney } from "@/lib/money-store";

const DESCRIPTION = "Set a positive rupee savings target and date, then follow your progress and daily savings plan.";

export const Route = createFileRoute("/goal")({
  head: () => ({
    meta: [
      { title: "Savings Goal — MoneyWise" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Savings Goal — MoneyWise" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: GoalPage,
});

function GoalPage() {
  const { goal } = useMoney();

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(280px,0.85fr)_minmax(0,1.15fr)]">
      <section className="glass-card rounded-2xl p-5 sm:p-6" aria-labelledby="goal-form-heading">
        <h2 id="goal-form-heading" className="text-base font-semibold">{goal ? "Adjust your target" : "Create a savings goal"}</h2>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Choose what you want to save and when you want to reach it.</p>
        <div className="mt-6">
          <GoalForm key={`${goal?.target ?? "empty"}-${goal?.date ?? ""}`} />
        </div>
      </section>

      <div className="space-y-5">
        <section className="glass-card glow-card rounded-2xl p-5 sm:p-7" aria-labelledby="goal-progress-heading">
          <div className="relative z-10">
            <h2 id="goal-progress-heading" className="mb-5 text-base font-semibold">Your progress</h2>
            <SavingsGoalPanel detailed />
          </div>
        </section>
        <section className="grid gap-3 sm:grid-cols-3" aria-label="How goal progress works">
          <article className="glass-card rounded-2xl p-4">
            <IndianRupee className="size-4 text-primary" />
            <h3 className="mt-3 text-xs font-semibold">Positive target</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Your goal amount must be greater than zero.</p>
          </article>
          <article className="glass-card rounded-2xl p-4">
            <CalendarCheck className="size-4 text-primary" />
            <h3 className="mt-3 text-xs font-semibold">Real target date</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Choose today or a future date for your plan.</p>
          </article>
          <article className="glass-card rounded-2xl p-4">
            <Scale className="size-4 text-primary" />
            <h3 className="mt-3 text-xs font-semibold">Live calculation</h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Your balance drives saved, remaining and daily amounts.</p>
          </article>
        </section>
      </div>
    </div>
  );
}
