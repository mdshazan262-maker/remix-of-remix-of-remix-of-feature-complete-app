import { useState, type FormEvent } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORY_OPTIONS,
  parseEntryForm,
  todayISO,
  type EntryField,
  type EntryType,
  type MoneyEntry,
} from "@/lib/money";
import { useMoney } from "@/lib/money-store";
import { cn } from "@/lib/utils";

interface EntryDialogProps {
  open: boolean;
  entry: MoneyEntry | null;
  initialType: EntryType;
  onOpenChange: (open: boolean) => void;
}

export function EntryDialog({ open, entry, initialType, onOpenChange }: EntryDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto border-border bg-popover text-popover-foreground sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{entry ? "Edit entry" : "Add a money entry"}</DialogTitle>
          <DialogDescription>
            Record money received or spent. Your dashboard updates as soon as you save.
          </DialogDescription>
        </DialogHeader>
        {open ? <EntryForm key={entry?.id ?? "new"} entry={entry} initialType={initialType} onSaved={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EntryForm({ entry, initialType, onSaved }: { entry: MoneyEntry | null; initialType: EntryType; onSaved: () => void }) {
  const { addEntry, updateEntry } = useMoney();
  const [date, setDate] = useState(entry?.date ?? todayISO());
  const [type, setType] = useState<EntryType>(entry?.type ?? initialType);
  const [category, setCategory] = useState(entry?.category ?? CATEGORY_OPTIONS[initialType][0]);
  const [amount, setAmount] = useState(entry?.amount.toString() ?? "");
  const [note, setNote] = useState(entry?.note ?? "");
  const [errors, setErrors] = useState<Partial<Record<EntryField, string>>>({});

  const changeType = (nextType: EntryType) => {
    setType(nextType);
    setCategory(CATEGORY_OPTIONS[nextType][0]);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = parseEntryForm({ date, type, category, amount, note });
    if (!result.success) {
      setErrors(result.errors);
      return;
    }

    if (entry) updateEntry(entry.id, result.data);
    else addEntry(result.data);

    setErrors({});
    toast.success(entry ? "Entry updated" : "Entry added");
    onSaved();
  };

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="space-y-2">
        <Label>Money in or out</Label>
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/60 p-1">
          <button
            type="button"
            onClick={() => changeType("out")}
            aria-pressed={type === "out"}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              type === "out" ? "bg-secondary text-secondary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <ArrowUpRight className="size-4" /> Money out
          </button>
          <button
            type="button"
            onClick={() => changeType("in")}
            aria-pressed={type === "in"}
            className={cn(
              "flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              type === "in" ? "bg-secondary text-secondary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <ArrowDownLeft className="size-4" /> Money in
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="entry-date">Date</Label>
          <Input
            id="entry-date"
            type="date"
            max={todayISO()}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            aria-invalid={Boolean(errors.date)}
            aria-describedby={errors.date ? "entry-date-error" : undefined}
            className="field-control"
            required
          />
          {errors.date ? <p id="entry-date-error" className="text-xs text-destructive">{errors.date}</p> : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="entry-amount">Amount (₹)</Label>
          <Input
            id="entry-amount"
            type="number"
            min="0.01"
            step="0.01"
            inputMode="decimal"
            placeholder="0.00"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={errors.amount ? "entry-amount-error" : undefined}
            className="field-control"
            required
          />
          {errors.amount ? <p id="entry-amount-error" className="text-xs text-destructive">{errors.amount}</p> : null}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="entry-category">Category</Label>
        <select
          id="entry-category"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          aria-invalid={Boolean(errors.category)}
          aria-describedby={errors.category ? "entry-category-error" : undefined}
          className="field-control"
          required
        >
          {CATEGORY_OPTIONS[type].map((option) => <option key={option}>{option}</option>)}
        </select>
        {errors.category ? <p id="entry-category-error" className="text-xs text-destructive">{errors.category}</p> : null}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="entry-note">Note <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <span className="text-xs text-muted-foreground">{note.length}/80</span>
        </div>
        <Textarea
          id="entry-note"
          placeholder="A short description"
          maxLength={80}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          aria-invalid={Boolean(errors.note)}
          aria-describedby={errors.note ? "entry-note-error" : undefined}
          className="min-h-20 resize-none rounded-xl border-input bg-input text-foreground placeholder:text-muted-foreground"
        />
        {errors.note ? <p id="entry-note-error" className="text-xs text-destructive">{errors.note}</p> : null}
      </div>

      <Button type="submit" className="w-full rounded-full bg-primary text-primary-foreground hover:bg-primary/85">
        {entry ? "Save changes" : "Add entry"}
      </Button>
    </form>
  );
}
