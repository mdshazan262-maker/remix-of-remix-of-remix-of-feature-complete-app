import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, FilterX, Pencil, Plus, ReceiptText, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { useAppActions } from "@/components/app-shell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  ALL_CATEGORIES,
  formatEntryDate,
  formatINR,
  sortEntriesNewest,
  type MoneyEntry,
} from "@/lib/money";
import { useMoney } from "@/lib/money-store";
import { cn } from "@/lib/utils";

const DESCRIPTION = "Search, filter, edit and delete your saved MoneyWise pocket money entries, newest first.";

export const Route = createFileRoute("/entries")({
  validateSearch: z.object({
    q: z.string().optional(),
    category: z.string().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
  }),
  head: () => ({
    meta: [
      { title: "Money History — MoneyWise" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Money History — MoneyWise" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EntriesPage,
});

function EntriesPage() {
  const { entries } = useMoney();
  const { openEntry } = useAppActions();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const updateFilter = (key: "q" | "category" | "from" | "to", value: string) => {
    void navigate({
      to: ".",
      replace: true,
      search: (previous) => {
        const next = { ...previous };
        if (value) next[key] = value;
        else delete next[key];
        return next;
      },
    });
  };

  const query = (search.q ?? "").trim().toLowerCase();
  const filteredEntries = sortEntriesNewest(entries).filter((entry) => {
    const matchesQuery = !query || `${entry.category} ${entry.note}`.toLowerCase().includes(query);
    const matchesCategory = !search.category || entry.category === search.category;
    const matchesFrom = !search.from || entry.date >= search.from;
    const matchesTo = !search.to || entry.date <= search.to;
    return matchesQuery && matchesCategory && matchesFrom && matchesTo;
  });
  const hasFilters = Boolean(search.q || search.category || search.from || search.to);

  return (
    <div className="space-y-5">
      <section className="glass-card rounded-2xl p-4 sm:p-6" aria-labelledby="filter-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="filter-heading" className="text-sm font-semibold">Find an entry</h2>
            <p className="mt-1 text-xs text-muted-foreground">Search notes, filter a category or narrow the dates.</p>
          </div>
          {hasFilters ? (
            <Button variant="ghost" size="sm" onClick={() => void navigate({ to: "/entries", search: {} })} className="text-muted-foreground">
              <FilterX className="size-4" /> Clear filters
            </Button>
          ) : null}
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          <div className="space-y-2 sm:col-span-2 md:col-span-3 xl:col-span-1">
            <Label htmlFor="entry-search">Search</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="entry-search"
                type="search"
                placeholder="Note or category"
                value={search.q ?? ""}
                onChange={(event) => updateFilter("q", event.target.value)}
                className="field-control pl-9"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="category-filter">Category</Label>
            <select id="category-filter" value={search.category ?? ""} onChange={(event) => updateFilter("category", event.target.value)} className="field-control">
              <option value="">All categories</option>
              {ALL_CATEGORIES.map((category) => <option key={category}>{category}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="from-date">From date</Label>
            <Input id="from-date" type="date" value={search.from ?? ""} max={search.to || undefined} onChange={(event) => updateFilter("from", event.target.value)} className="field-control" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="to-date">To date</Label>
            <Input id="to-date" type="date" value={search.to ?? ""} min={search.from || undefined} onChange={(event) => updateFilter("to", event.target.value)} className="field-control" />
          </div>
        </div>
      </section>

      <section className="glass-card rounded-2xl" aria-labelledby="history-heading">
        <div className="flex items-center justify-between gap-3 border-b border-border p-4 sm:p-6">
          <div>
            <h2 id="history-heading" className="text-sm font-semibold">Saved history</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              {filteredEntries.length} {filteredEntries.length === 1 ? "record" : "records"}{hasFilters ? " match your filters" : ", newest first"}
            </p>
          </div>
          <Button onClick={() => openEntry()} aria-label="Add history entry" className="rounded-full bg-primary text-primary-foreground hover:bg-primary/85">
            <Plus className="size-4" /><span className="hidden sm:inline">Add entry</span>
          </Button>
        </div>

        {filteredEntries.length > 0 ? (
          <ul className="divide-y divide-border px-4 sm:px-6">
            {filteredEntries.map((entry) => <EntryRow key={entry.id} entry={entry} />)}
          </ul>
        ) : (
          <div className="flex min-h-72 flex-col items-center justify-center px-5 text-center">
            <ReceiptText className="size-7 text-muted-foreground" />
            <h3 className="mt-4 text-sm font-semibold">{hasFilters ? "No entries match" : "No entries yet"}</h3>
            <p className="mt-1 max-w-64 text-xs leading-relaxed text-muted-foreground">
              {hasFilters ? "Try clearing a filter or using a different search." : "Your saved records will stay here after you refresh or reopen this browser."}
            </p>
            <Button
              onClick={hasFilters ? () => void navigate({ to: "/entries", search: {} }) : () => openEntry()}
              variant="outline"
              className="mt-5 rounded-full"
            >
              {hasFilters ? "Clear filters" : "Add your first entry"}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

function EntryRow({ entry }: { entry: MoneyEntry }) {
  const { deleteEntry } = useMoney();
  const { openEntry } = useAppActions();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const description = entry.note || "No note";

  return (
    <li className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 py-4 md:grid-cols-[minmax(0,1.5fr)_minmax(110px,0.7fr)_auto_auto] md:py-4">
      <div className="flex min-w-0 items-center gap-3">
        <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", entry.type === "in" ? "bg-positive/10 text-positive" : "bg-accent text-accent-foreground")}>
          {entry.type === "in" ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{entry.category}</p>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <p className="text-right text-xs text-muted-foreground md:text-left">{formatEntryDate(entry.date)}</p>
      <p className={cn("min-w-0 truncate pl-13 text-sm font-semibold md:pl-0 md:text-right", entry.type === "in" && "text-positive")}>
        {entry.type === "in" ? "+" : "−"}{formatINR(entry.amount)}
      </p>
      <div className="flex justify-end gap-1">
        <button type="button" onClick={() => openEntry(entry)} className="icon-button size-9" aria-label={`Edit ${entry.category} entry dated ${entry.date}`}>
          <Pencil className="size-3.5" />
        </button>
        <button type="button" onClick={() => setDeleteOpen(true)} className="icon-button size-9 hover:text-destructive" aria-label={`Delete ${entry.category} entry dated ${entry.date}`}>
          <Trash2 className="size-3.5" />
        </button>
      </div>
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent className="border-border bg-popover text-popover-foreground">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this entry?</AlertDialogTitle>
            <AlertDialogDescription>
              {entry.category} · {formatINR(entry.amount)} · {formatEntryDate(entry.date)}. Your totals, charts and alerts will update immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep entry</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/85"
              onClick={() => {
                deleteEntry(entry.id);
                toast.success("Entry deleted");
              }}
            >
              Delete entry
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}
