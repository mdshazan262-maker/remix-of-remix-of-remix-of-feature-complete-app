import { CalendarDays, ChartPie, Lightbulb } from "lucide-react";

import { getSmartAlerts } from "@/lib/money";
import { useMoney } from "@/lib/money-store";
import { cn } from "@/lib/utils";

const ALERT_ICONS = {
  savings: Lightbulb,
  category: ChartPie,
  week: CalendarDays,
};

export function SmartAlerts({ compact = false }: { compact?: boolean }) {
  const { entries, goal } = useMoney();
  const alerts = getSmartAlerts(entries, goal);
  const visibleAlerts = compact ? alerts.slice(0, 2) : alerts;

  return (
    <div className={cn("grid gap-3", compact ? "md:grid-cols-2" : "lg:grid-cols-3")}>
      {visibleAlerts.map((alert) => {
        const Icon = ALERT_ICONS[alert.id];
        return (
          <article key={alert.id} className="glass-card rounded-2xl p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="shrink-0 rounded-xl bg-accent p-2.5 text-accent-foreground">
                <Icon className="size-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold">{alert.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">{alert.message}</p>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}
