import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { parseGoalForm, todayISO, type GoalField, type SavingsGoal } from "@/lib/money";
import { useMoney } from "@/lib/money-store";

export function GoalForm({ onSaved }: { onSaved?: () => void }) {
  const { goal, saveGoal } = useMoney();
  const [target, setTarget] = useState(goal?.target.toString() ?? "");
  const [date, setDate] = useState(goal?.date ?? "");
  const [errors, setErrors] = useState<Partial<Record<GoalField, string>>>({});

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = parseGoalForm({ target, date });
    if (!result.success) {
      setErrors(result.errors);
      return;
    }

    const nextGoal: SavingsGoal = result.data;
    saveGoal(nextGoal);
    setErrors({});
    toast.success("Savings goal saved");
    onSaved?.();
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label htmlFor="goal-target">Target amount (₹)</Label>
        <Input
          id="goal-target"
          type="number"
          min="0.01"
          step="0.01"
          inputMode="decimal"
          placeholder="e.g. 2000"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          aria-invalid={Boolean(errors.target)}
          aria-describedby={errors.target ? "goal-target-error" : undefined}
          className="field-control"
          required
        />
        {errors.target ? <p id="goal-target-error" className="text-xs text-destructive">{errors.target}</p> : null}
      </div>
      <div className="space-y-2">
        <Label htmlFor="goal-date">Target date</Label>
        <Input
          id="goal-date"
          type="date"
          min={todayISO()}
          value={date}
          onChange={(event) => setDate(event.target.value)}
          aria-invalid={Boolean(errors.date)}
          aria-describedby={errors.date ? "goal-date-error" : undefined}
          className="field-control"
          required
        />
        {errors.date ? <p id="goal-date-error" className="text-xs text-destructive">{errors.date}</p> : null}
      </div>
      <Button type="submit" className="w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/85">
        {goal ? "Update savings goal" : "Save savings goal"}
      </Button>
    </form>
  );
}
