import { ClientOnly } from "@tanstack/react-router";
import { ChartNoAxesColumnIncreasing, IndianRupee } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { formatINR, getCategoryBreakdown, getDailyFlow, type MoneyEntry } from "@/lib/money";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

export function SpendingDonut({ entries }: { entries: MoneyEntry[] }) {
  const breakdown = getCategoryBreakdown(entries);
  const total = breakdown.reduce((sum, item) => sum + item.amount, 0);

  if (breakdown.length === 0) {
    return (
      <div className="flex min-h-56 flex-col items-center justify-center px-5 text-center">
        <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
          <ChartNoAxesColumnIncreasing className="size-5" />
        </div>
        <p className="text-sm font-medium">No expenses yet</p>
        <p className="mt-1 max-w-48 text-xs leading-relaxed text-muted-foreground">
          Your category chart will appear after you add money out.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="relative mx-auto h-40 max-w-64">
        <ClientOnly fallback={<div className="h-full" />}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={breakdown}
                dataKey="amount"
                nameKey="category"
                innerRadius={48}
                outerRadius={68}
                paddingAngle={4}
                stroke="none"
                isAnimationActive={false}
              >
                {breakdown.map((item, index) => (
                  <Cell key={item.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => formatINR(Number(value))}
                contentStyle={{
                  backgroundColor: "var(--popover)",
                  border: "1px solid var(--border)",
                  borderRadius: "12px",
                  color: "var(--foreground)",
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </ClientOnly>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <IndianRupee className="size-3.5 text-muted-foreground" />
          <span className="mt-0.5 max-w-24 truncate text-sm font-semibold">{formatINR(total, 0)}</span>
          <span className="text-[0.65rem] text-muted-foreground">total spent</span>
        </div>
      </div>
      <ul className="mt-3 space-y-2">
        {breakdown.slice(0, 4).map((item, index) => (
          <li key={item.category} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 text-xs">
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
            />
            <span className="truncate text-muted-foreground">{item.category}</span>
            <span className="font-medium">{Math.round(item.share)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MoneyFlowChart({ entries }: { entries: MoneyEntry[] }) {
  const data = getDailyFlow(entries);
  const hasExpenses = data.some((day) => day.spent > 0);

  if (!hasExpenses) {
    return (
      <div className="flex h-64 flex-col items-center justify-center px-5 text-center">
        <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
          <ChartNoAxesColumnIncreasing className="size-5" />
        </div>
        <p className="text-sm font-medium">Your 7-day spending line starts here</p>
        <p className="mt-1 text-xs text-muted-foreground">Add an expense to see daily movement.</p>
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ClientOnly fallback={<div className="h-full" />}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 12, right: 8, left: -14, bottom: 0 }}>
            <defs>
              <linearGradient id="spending-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.38} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
            <XAxis dataKey="label" axisLine={false} tickLine={false} dy={8} />
            <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `₹${Number(value)}`} width={54} />
            <Tooltip
              formatter={(value) => [formatINR(Number(value)), "Spent"]}
              labelFormatter={(_, payload) => {
                const item = payload[0]?.payload as { date?: string } | undefined;
                return item?.date ?? "";
              }}
              contentStyle={{
                backgroundColor: "var(--popover)",
                border: "1px solid var(--border)",
                borderRadius: "12px",
                color: "var(--foreground)",
              }}
              labelStyle={{ color: "var(--muted-foreground)" }}
            />
            <Area
              type="monotone"
              dataKey="spent"
              stroke="var(--chart-1)"
              strokeWidth={2.2}
              fill="url(#spending-fill)"
              activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--card)", strokeWidth: 3 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ClientOnly>
    </div>
  );
}
