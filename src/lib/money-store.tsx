import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";

import {
  isStoredEntry,
  isStoredGoal,
  type EntryInput,
  type MoneyEntry,
  type SavingsGoal,
} from "@/lib/money";

const STORAGE_KEY = "moneywise.browser-data.v1";

interface MoneyStore {
  entries: MoneyEntry[];
  goal: SavingsGoal | null;
  addEntry: (input: EntryInput) => MoneyEntry;
  updateEntry: (id: string, input: EntryInput) => void;
  deleteEntry: (id: string) => void;
  saveGoal: (goal: SavingsGoal) => void;
  clearAll: () => void;
}

const MoneyStoreContext = createContext<MoneyStore | null>(null);

export function MoneyProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<MoneyEntry[]>([]);
  const [goal, setGoal] = useState<SavingsGoal | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const readFailed = useRef(false);
  const lastSaved = useRef<string | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const stored = JSON.parse(raw) as { entries?: unknown; goal?: unknown };
        if (!stored || typeof stored !== "object" || !Array.isArray(stored.entries)) throw new Error("Invalid saved records");
        lastSaved.current = raw;
        if (Array.isArray(stored.entries)) setEntries(stored.entries.filter(isStoredEntry));
        if (isStoredGoal(stored.goal)) setGoal(stored.goal);
      }
    } catch {
      readFailed.current = true;
      setStorageError(true);
      toast.error("Saved data could not be opened. Check this browser’s storage settings before adding entries.");
    } finally {
      setHasLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!hasLoaded || readFailed.current) return;
    const serialized = JSON.stringify({ entries, goal });
    if (serialized === lastSaved.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, serialized);
      lastSaved.current = serialized;
      setStorageError(false);
    } catch {
      setStorageError(true);
      toast.error("This browser could not save your latest change. Check its storage settings.");
    }
  }, [entries, goal, hasLoaded]);

  useEffect(() => {
    const syncOtherTab = (event: StorageEvent) => {
      if (event.storageArea && event.storageArea !== window.localStorage) return;
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      if (!event.newValue) {
        lastSaved.current = JSON.stringify({ entries: [], goal: null });
        setEntries([]);
        setGoal(null);
        return;
      }
      try {
        const stored = JSON.parse(event.newValue) as { entries?: unknown; goal?: unknown };
        if (!stored || typeof stored !== "object" || !Array.isArray(stored.entries)) return;
        if (event.newValue === lastSaved.current) return;
        lastSaved.current = event.newValue;
        setEntries(Array.isArray(stored.entries) ? stored.entries.filter(isStoredEntry) : []);
        setGoal(isStoredGoal(stored.goal) ? stored.goal : null);
      } catch {
        // Ignore malformed changes from another tab; this tab keeps its valid state.
      }
    };
    window.addEventListener("storage", syncOtherTab);
    return () => window.removeEventListener("storage", syncOtherTab);
  }, []);

  const addEntry = useCallback((input: EntryInput) => {
    const entry: MoneyEntry = {
      ...input,
      id: window.crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    };
    setEntries((current) => [...current, entry]);
    return entry;
  }, []);

  const updateEntry = useCallback((id: string, input: EntryInput) => {
    setEntries((current) =>
      current.map((entry) => (entry.id === id ? { ...entry, ...input } : entry)),
    );
  }, []);

  const deleteEntry = useCallback((id: string) => {
    setEntries((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const saveGoal = useCallback((nextGoal: SavingsGoal) => setGoal(nextGoal), []);

  const clearAll = useCallback(() => {
    readFailed.current = false;
    lastSaved.current = null;
    setStorageError(false);
    setEntries([]);
    setGoal(null);
  }, []);

  const value = useMemo(
    () => ({ entries, goal, addEntry, updateEntry, deleteEntry, saveGoal, clearAll }),
    [entries, goal, addEntry, updateEntry, deleteEntry, saveGoal, clearAll],
  );

  if (!hasLoaded) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">
        Opening MoneyWise…
      </div>
    );
  }

  return <MoneyStoreContext.Provider value={value}>
    {storageError ? <div role="alert" className="border-b border-destructive/40 bg-popover px-4 py-3 text-center text-sm text-foreground">Browser storage is unavailable or unreadable. Changes may not survive a refresh. Existing saved data has not been replaced.</div> : null}
    {children}
  </MoneyStoreContext.Provider>;
}

export function useMoney(): MoneyStore {
  const store = useContext(MoneyStoreContext);
  if (!store) throw new Error("useMoney must be used inside MoneyProvider");
  return store;
}
