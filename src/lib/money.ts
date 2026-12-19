export const CATEGORY_OPTIONS = {
  in: ["Pocket money", "Gift", "Scholarship", "Other income"],
  out: ["Food & snacks", "Travel", "Books", "Entertainment", "Other"],
} as const;

export const ALL_CATEGORIES = [...CATEGORY_OPTIONS.in, ...CATEGORY_OPTIONS.out];

export type EntryType = keyof typeof CATEGORY_OPTIONS;

export interface EntryInput {
  date: string;
  type: EntryType;
  category: string;
  amount: number;
  note: string;
}

export interface MoneyEntry extends EntryInput {
  id: string;
  createdAt: string;
}

export interface SavingsGoal {
  target: number;
  date: string;
}

export interface EntryFormValues {
  date: string;
  type: EntryType;
  category: string;
  amount: string;
  note: string;
}

export interface GoalFormValues {
  target: string;
  date: string;
}

export type EntryField = keyof EntryFormValues;
export type GoalField = keyof GoalFormValues;

export type EntryParseResult =
  | { success: true; data: EntryInput }
  | { success: false; errors: Partial<Record<EntryField, string>> };

export type GoalParseResult =
  | { success: true; data: SavingsGoal }
  | { success: false; errors: Partial<Record<GoalField, string>> };

export function todayISO(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function isValidISODate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));

  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export function shiftISODate(value: string, days: number): string {
  const shifted = new Date(`${value}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  const milliseconds = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(milliseconds / 86_400_000);
}

export function parseEntryForm(values: EntryFormValues, today = todayISO()): EntryParseResult {
  const errors: Partial<Record<EntryField, string>> = {};
  const amount = Number(values.amount);
  const categories: readonly string[] = CATEGORY_OPTIONS[values.type];

  if (!values.date) errors.date = "Choose the transaction date.";
  else if (!isValidISODate(values.date)) errors.date = "Enter a real calendar date.";
  else if (values.date > today) errors.date = "The transaction date cannot be in the future.";

  if (!values.category) errors.category = "Choose a category.";
  else if (!categories.includes(values.category)) errors.category = "Choose a category for this entry type.";

  if (!values.amount.trim()) errors.amount = "Enter an amount.";
  else if (!Number.isFinite(amount) || amount <= 0) errors.amount = "Amount must be greater than zero.";
  else if (amount < 0.01) errors.amount = "Amount must be at least ₹0.01.";
  else if (!Number.isSafeInteger(Math.round(amount * 100))) errors.amount = "Enter a smaller amount.";

  if (values.note.trim().length > 80) errors.note = "Keep the note to 80 characters or fewer.";

  if (Object.keys(errors).length > 0) return { success: false, errors };

  return {
    success: true,
    data: {
      date: values.date,
      type: values.type,
      category: values.category,
      amount: Math.round(amount * 100) / 100,
      note: values.note.trim(),
    },
  };
}

export function parseGoalForm(values: GoalFormValues, today = todayISO()): GoalParseResult {
  const errors: Partial<Record<GoalField, string>> = {};
  const target = Number(values.target);

  if (!values.target.trim()) errors.target = "Enter your savings target.";
  else if (!Number.isFinite(target) || target <= 0) errors.target = "Target must be greater than zero.";
  else if (target < 0.01) errors.target = "Target must be at least ₹0.01.";
  else if (!Number.isSafeInteger(Math.round(target * 100))) errors.target = "Enter a smaller target.";

  if (!values.date) errors.date = "Choose a target date.";
  else if (!isValidISODate(values.date)) errors.date = "Enter a real calendar date.";
  else if (values.date < today) errors.date = "Choose today or a future date.";

  if (Object.keys(errors).length > 0) return { success: false, errors };

  return {
    success: true,
    data: { target: Math.round(target * 100) / 100, date: values.date },
  };
}

export function sortEntriesNewest(entries: MoneyEntry[]): MoneyEntry[] {
  return [...entries].sort((a, b) => {
    const dateOrder = b.date.localeCompare(a.date);
    return dateOrder || b.createdAt.localeCompare(a.createdAt);
  });
}

export function getTotals(entries: MoneyEntry[]) {
  const paise = entries.reduce(
    (totals, entry) => {
      if (entry.type === "in") totals.received += Math.round(entry.amount * 100);
      else totals.spent += Math.round(entry.amount * 100);
      return totals;
    },
    { received: 0, spent: 0 },
  );
  return { received: paise.received / 100, spent: paise.spent / 100, balance: (paise.received - paise.spent) / 100 };
}

export interface CategoryAmount {
  category: string;
  amount: number;
  share: number;
}

export function getCategoryBreakdown(entries: MoneyEntry[]): CategoryAmount[] {
  const amounts = new Map<string, number>();
  let spent = 0;

  for (const entry of entries) {
    if (entry.type !== "out") continue;
    amounts.set(entry.category, (amounts.get(entry.category) ?? 0) + entry.amount);
    spent += entry.amount;
  }

  return [...amounts.entries()]
    .map(([category, amount]) => ({
      category,
      amount,
      share: spent > 0 ? Math.round((amount / spent) * 10_000) / 100 : 0,
    }))
    .sort((a, b) => b.amount - a.amount);
}

export function getSavingsMetrics(entries: MoneyEntry[], goal: SavingsGoal | null, today = todayISO()) {
  if (!goal) return null;

  const balance = getTotals(entries).balance;
  const saved = Math.max(0, balance);
  const remaining = Math.max(0, Math.round((goal.target - saved) * 100) / 100);
  const daysRemaining = Math.max(0, daysBetween(today, goal.date));
  const progress = Math.min(100, (saved / goal.target) * 100);
  const dailyAmount = remaining === 0 ? 0 : daysRemaining === 0 ? remaining : remaining / daysRemaining;

  return {
    balance,
    saved,
    remaining,
    daysRemaining,
    progress,
    dailyAmount,
    isPast: goal.date < today,
  };
}

export function getPeriodSpending(entries: MoneyEntry[], start: string, end: string): number {
  return entries.reduce(
    (total, entry) =>
      entry.type === "out" && entry.date >= start && entry.date <= end ? total + entry.amount : total,
    0,
  );
}

export function getDailyFlow(entries: MoneyEntry[], today = todayISO()) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = shiftISODate(today, index - 6);
    const dayEntries = entries.filter((entry) => entry.date === date);
    const totals = getTotals(dayEntries);
    return {
      date,
      label: new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "UTC" }).format(
        new Date(`${date}T00:00:00Z`),
      ),
      received: totals.received,
      spent: totals.spent,
    };
  });
}

export interface SmartAlert {
  id: "savings" | "category" | "week";
  title: string;
  message: string;
}

export function getSmartAlerts(
  entries: MoneyEntry[],
  goal: SavingsGoal | null,
  today = todayISO(),
): SmartAlert[] {
  const metrics = getSavingsMetrics(entries, goal, today);
  const breakdown = getCategoryBreakdown(entries);
  const topCategory = breakdown[0];
  const weekSpent = getPeriodSpending(entries, shiftISODate(today, -6), today);

  let savingsAlert: SmartAlert;
  if (!goal || !metrics) {
    savingsAlert = {
      id: "savings",
      title: "Give your savings a deadline",
      message: "Set a target and date to see exactly how much to save each day.",
    };
  } else if (metrics.remaining === 0) {
    savingsAlert = {
      id: "savings",
      title: "Savings goal reached",
      message: "Your current balance covers the target. You can now set a new goal.",
    };
  } else if (metrics.isPast) {
    savingsAlert = {
      id: "savings",
      title: "Your goal needs a new date",
      message: `${formatINR(metrics.remaining)} is still needed. Choose a future date for a new daily plan.`,
    };
  } else if (metrics.daysRemaining === 0) {
    savingsAlert = {
      id: "savings",
      title: "Your goal is due today",
      message: `Save ${formatINR(metrics.remaining)} today to reach your goal.`,
    };
  } else {
    savingsAlert = {
      id: "savings",
      title: "Your daily savings plan",
      message: `Save ${formatINR(Math.ceil(metrics.dailyAmount))} a day to reach your goal in ${metrics.daysRemaining} ${metrics.daysRemaining === 1 ? "day" : "days"}.`,
    };
  }

  return [
    savingsAlert,
    topCategory
      ? {
          id: "category",
          title: "Your biggest spending category",
          message: `${topCategory.category} make up ${Math.round(topCategory.share)}% of your spending.`,
        }
      : {
          id: "category",
          title: "See where your money goes",
          message: "Add an expense to reveal its share of your total spending.",
        },
    {
      id: "week",
      title: "Your last 7 days",
      message:
        weekSpent > 0
          ? `You spent ${formatINR(weekSpent)} this week, including today and the previous 6 days.`
          : "No expenses recorded in the last 7 days. Keep logging to spot changes here.",
    },
  ];
}

export function formatINR(value: number, maximumFractionDigits = 2): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits,
  }).format(value);
}

export function formatEntryDate(value: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

export function isStoredEntry(value: unknown): value is MoneyEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<MoneyEntry>;
  const categories: readonly string[] = entry.type === "in" || entry.type === "out" ? CATEGORY_OPTIONS[entry.type] : [];

  return (
    typeof entry.id === "string" &&
    typeof entry.createdAt === "string" &&
    typeof entry.date === "string" &&
    isValidISODate(entry.date) &&
    (entry.type === "in" || entry.type === "out") &&
    typeof entry.category === "string" &&
    categories.includes(entry.category) &&
    typeof entry.amount === "number" &&
    Number.isFinite(entry.amount) &&
    entry.amount > 0 &&
    typeof entry.note === "string" &&
    entry.note.length <= 80
  );
}

export function isStoredGoal(value: unknown): value is SavingsGoal {
  if (!value || typeof value !== "object") return false;
  const goal = value as Partial<SavingsGoal>;
  return (
    typeof goal.target === "number" &&
    Number.isFinite(goal.target) &&
    goal.target > 0 &&
    typeof goal.date === "string" &&
    isValidISODate(goal.date)
  );
}
