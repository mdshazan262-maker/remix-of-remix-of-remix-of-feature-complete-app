import { createContext, useContext, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  ChartPie,
  CircleHelp,
  HardDrive,
  LayoutDashboard,
  Menu,
  Plus,
  ReceiptText,
  Settings,
  Target,
  Trash2,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { EntryDialog } from "@/components/entry-dialog";
import { GoalForm } from "@/components/goal-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import type { EntryType, MoneyEntry } from "@/lib/money";
import { useMoney } from "@/lib/money-store";
import { cn } from "@/lib/utils";

interface AppActions {
  openEntry: (entry?: MoneyEntry, initialType?: EntryType) => void;
  openGoal: () => void;
}

const AppActionsContext = createContext<AppActions | null>(null);

export function useAppActions(): AppActions {
  const actions = useContext(AppActionsContext);
  if (!actions) throw new Error("useAppActions must be used inside AppShell");
  return actions;
}

const NAV_ITEMS: readonly { to: "/" | "/entries" | "/goal" | "/insights"; label: string; icon: LucideIcon }[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/entries", label: "Money history", icon: ReceiptText },
  { to: "/goal", label: "Savings goal", icon: Target },
  { to: "/insights", label: "Smart insights", icon: ChartPie },
];

const PAGE_COPY: Record<string, { eyebrow: string; title: string }> = {
  "/": { eyebrow: "YOUR MONEY, MADE CLEAR", title: "Welcome to MoneyWise" },
  "/entries": { eyebrow: "EVERY ENTRY, IN ONE PLACE", title: "Your money history" },
  "/goal": { eyebrow: "TURN A PLAN INTO PROGRESS", title: "Your savings goal" },
  "/insights": { eyebrow: "USEFUL, NOT COMPLICATED", title: "Smart money insights" },
};

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const pageCopy = PAGE_COPY[pathname] ?? PAGE_COPY["/"]!;
  const [entryOpen, setEntryOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<MoneyEntry | null>(null);
  const [initialEntryType, setInitialEntryType] = useState<EntryType>("out");
  const [goalOpen, setGoalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // Position of the glass lens in tab widths; fractional while a finger drags it.
  const [mobileNavPosition, setMobileNavPosition] = useState<number | null>(null);
  const [mobileNavSliding, setMobileNavSliding] = useState(false);
  const mobileNavGesture = useRef<{ pointerId: number; startX: number; startY: number; lastX: number; lastTime: number; index: number; sliding: boolean } | null>(null);
  const mobileNavLens = useRef<HTMLSpanElement | null>(null);
  const mobileNavStretchTimer = useRef<number | null>(null);
  const suppressMobileNavClick = useRef(false);
  const activeNavIndex = Math.max(0, NAV_ITEMS.findIndex((item) => pathname === item.to));
  const displayedNavPosition = mobileNavPosition ?? activeNavIndex;
  const displayedNavIndex = Math.max(0, Math.min(NAV_ITEMS.length - 1, Math.round(displayedNavPosition)));

  const setMobileNavStretch = (stretch: number) => {
    if (mobileNavStretchTimer.current !== null) {
      window.clearTimeout(mobileNavStretchTimer.current);
      mobileNavStretchTimer.current = null;
    }
    mobileNavLens.current?.style.setProperty("--nav-stretch", stretch.toFixed(3));
    if (stretch > 0) {
      // The lens relaxes back to its resting shape once the finger stops moving.
      mobileNavStretchTimer.current = window.setTimeout(() => {
        mobileNavStretchTimer.current = null;
        mobileNavLens.current?.style.setProperty("--nav-stretch", "0");
      }, 90);
    }
  };

  useEffect(() => {
    setMobileNavPosition(null);
    setMobileNavSliding(false);
  }, [pathname]);

  useEffect(
    () => () => {
      if (mobileNavStretchTimer.current !== null) window.clearTimeout(mobileNavStretchTimer.current);
    },
    [],
  );

  const handleMobileNavPointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (!(event.target instanceof Element)) return;
    const link = event.target.closest<HTMLElement>("[data-nav-index]");
    const rawIndex = link?.dataset["navIndex"];
    const index = rawIndex === undefined ? -1 : Number(rawIndex);
    if (!Number.isInteger(index) || index < 0 || index >= NAV_ITEMS.length) return;

    mobileNavGesture.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      index,
      sliding: false,
    };
    setMobileNavPosition(index);
  };

  const handleMobileNavPointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    const gesture = mobileNavGesture.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;

    if (!gesture.sliding) {
      const movedX = Math.abs(event.clientX - gesture.startX);
      const movedY = Math.abs(event.clientY - gesture.startY);
      if (movedX < 8 || movedX <= movedY) return;
      gesture.sliding = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setMobileNavSliding(true);
    }

    const track = event.currentTarget.querySelector<HTMLElement>("[data-nav-track]");
    const bounds = track?.getBoundingClientRect();
    if (!bounds || bounds.width === 0) return;
    const lastIndex = NAV_ITEMS.length - 1;
    // Centre the lens under the finger, with a little give past either end.
    const raw = ((event.clientX - bounds.left) / bounds.width) * NAV_ITEMS.length - 0.5;
    const position = raw < 0 ? Math.max(-0.12, raw * 0.3) : raw > lastIndex ? Math.min(lastIndex + 0.12, lastIndex + (raw - lastIndex) * 0.3) : raw;
    gesture.index = Math.max(0, Math.min(lastIndex, Math.round(raw)));

    const elapsed = Math.max(1, event.timeStamp - gesture.lastTime);
    const speed = Math.abs(event.clientX - gesture.lastX) / elapsed;
    gesture.lastX = event.clientX;
    gesture.lastTime = event.timeStamp;
    setMobileNavStretch(Math.min(0.2, speed * 0.14));
    setMobileNavPosition(position);
  };

  const handleMobileNavPointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    const gesture = mobileNavGesture.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    mobileNavGesture.current = null;

    setMobileNavStretch(0);

    if (!gesture.sliding) {
      setMobileNavPosition(null);
      setMobileNavSliding(false);
      return;
    }

    event.preventDefault();
    const item = NAV_ITEMS[gesture.index];
    if (item) {
      suppressMobileNavClick.current = true;
      setMobileNavPosition(gesture.index);
      setMobileNavSliding(false);
      void navigate({ to: item.to });
      window.requestAnimationFrame(() => {
        suppressMobileNavClick.current = false;
      });
    }
  };

  const handleMobileNavPointerCancel = (event: ReactPointerEvent<HTMLElement>) => {
    if (mobileNavGesture.current?.pointerId !== event.pointerId) return;
    mobileNavGesture.current = null;
    setMobileNavStretch(0);
    setMobileNavPosition(null);
    setMobileNavSliding(false);
  };

  const handleMobileNavClickCapture = (event: ReactMouseEvent<HTMLElement>) => {
    if (!suppressMobileNavClick.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressMobileNavClick.current = false;
  };

  const openEntry = (entry?: MoneyEntry, initialType: EntryType = "out") => {
    setEditingEntry(entry ?? null);
    setInitialEntryType(initialType);
    setEntryOpen(true);
  };

  return (
    <AppActionsContext.Provider value={{ openEntry, openGoal: () => setGoalOpen(true) }}>
      <div className="app-background min-h-screen lg:p-6">
        <a href="#main-content" className="skip-link">Skip to main content</a>
        <div className="app-frame mx-auto flex min-h-screen max-w-[1600px] overflow-hidden border-border lg:min-h-[calc(100vh-3rem)] lg:rounded-[1.75rem] lg:border">
          <aside className="hidden w-56 shrink-0 flex-col border-r border-sidebar-border bg-sidebar px-4 py-6 lg:flex xl:w-60 xl:px-5">
            <Brand />
            <nav className="mt-9 space-y-1.5" aria-label="Main navigation">
              <Navigation pathname={pathname} />
            </nav>
            <div className="mt-auto space-y-1.5 border-t border-sidebar-border pt-5">
              <SidebarAction icon={Settings} label="Data settings" onClick={() => setSettingsOpen(true)} />
              <SidebarAction icon={CircleHelp} label="Quick guide" onClick={() => setHelpOpen(true)} />
            </div>
            <p className="mt-5 text-center text-[0.65rem] leading-relaxed text-muted-foreground">
              Private by design.<br />Saved only in this browser.
            </p>
          </aside>

          <div className="min-w-0 flex-1">
            <header className="border-b border-border px-4 pb-4 pt-5 sm:px-6 lg:px-7 lg:pb-5 lg:pt-6">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    className="icon-button lg:hidden"
                    onClick={() => setMobileMenuOpen(true)}
                    aria-label="Open navigation"
                  >
                    <Menu className="size-4" />
                  </button>
                  <div className="min-w-0">
                    <p className="hidden text-[0.6rem] font-semibold tracking-[0.18em] text-primary sm:block">{pageCopy.eyebrow}</p>
                    <h1 key={pathname} className="title-enter mt-1 line-clamp-2 font-display text-base font-semibold leading-tight tracking-tight min-[380px]:text-lg sm:line-clamp-1 sm:text-xl lg:text-2xl">{pageCopy.title}</h1>
                    {pathname === "/" ? <p className="mt-1 hidden text-xs text-muted-foreground sm:block">Here’s your pocket money overview.</p> : null}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Link to="/insights" className="icon-button hidden sm:inline-flex" aria-label="View smart alerts">
                    <Bell className="size-4" />
                  </Link>
                  <button type="button" className="icon-button hidden sm:inline-flex" onClick={() => setSettingsOpen(true)} aria-label="Open data settings">
                    <Settings className="size-4" />
                  </button>
                  <Button
                    onClick={() => openEntry()}
                    aria-label="Add entry"
                    className="rounded-full bg-primary px-3 text-primary-foreground hover:bg-primary/85 sm:px-4"
                  >
                    <Plus className="size-4" />
                    <span className="hidden sm:inline">Add entry</span>
                  </Button>
                  <div className="ml-1 hidden items-center gap-2 border-l border-border pl-3 md:flex" title="Entries are stored on this device">
                    <div className="flex size-9 items-center justify-center rounded-full bg-accent text-accent-foreground">
                      <HardDrive className="size-4" />
                    </div>
                    <div className="hidden xl:block">
                      <p className="text-xs font-medium">Personal space</p>
                      <p className="text-[0.65rem] text-muted-foreground">On this device</p>
                    </div>
                  </div>
                </div>
              </div>

              <nav className="mt-5 hidden gap-2 overflow-x-auto pb-1 sm:flex" aria-label="Page shortcuts">
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    activeOptions={{ exact: item.to === "/" }}
                    className={cn(
                      "shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition-colors",
                      pathname === item.to
                        ? "border-border bg-secondary text-secondary-foreground shadow-sm"
                        : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    {item.label === "Money history" ? "Entries" : item.label === "Smart insights" ? "Insights" : item.label}
                  </Link>
                ))}
              </nav>
            </header>

            <main id="main-content" tabIndex={-1} className="p-4 pb-28 outline-hidden sm:p-6 sm:pb-28 lg:p-7 lg:pb-8">{children}</main>
          </div>
        </div>

        <nav
          className="mobile-glass-nav fixed inset-x-3 z-40 mx-auto max-w-md p-1.5 lg:hidden"
          aria-label="Mobile navigation"
          data-sliding={mobileNavSliding}
          onPointerDown={handleMobileNavPointerDown}
          onPointerMove={handleMobileNavPointerMove}
          onPointerUp={handleMobileNavPointerUp}
          onPointerCancel={handleMobileNavPointerCancel}
          onPointerLeave={(event) => {
            if (mobileNavGesture.current && !mobileNavGesture.current.sliding) {
              handleMobileNavPointerCancel(event);
            }
          }}
          onClickCapture={handleMobileNavClickCapture}
        >
          <div className="mobile-glass-nav-track grid grid-cols-4" data-nav-track>
            <span
              aria-hidden="true"
              className="mobile-glass-nav-indicator"
              style={{ transform: `translate3d(${displayedNavPosition * 100}%, 0, 0)` }}
            >
              <span key={activeNavIndex} ref={mobileNavLens} className="mobile-glass-nav-indicator-surface" />
            </span>
            {NAV_ITEMS.map((item, index) => {
            const Icon = item.icon;
            const active = pathname === item.to;
            const selected = displayedNavIndex === index;
            return (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/" }}
                aria-current={active ? "page" : undefined}
                data-nav-index={index}
                data-selected={selected}
                draggable={false}
                className={cn(
                  "mobile-glass-nav-link flex min-w-0 flex-col items-center gap-1 rounded-full px-1 py-2 text-[0.62rem] font-medium transition-colors duration-150",
                  selected ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <Icon className="mobile-glass-nav-icon size-4" />
                <span className="max-w-full truncate">{item.label === "Money history" ? "History" : item.label === "Smart insights" ? "Insights" : item.label}</span>
              </Link>
            );
            })}
          </div>
        </nav>
      </div>

      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-72 border-sidebar-border bg-sidebar px-4 text-sidebar-foreground">
          <SheetHeader className="px-0 text-left">
            <SheetTitle><Brand /></SheetTitle>
            <SheetDescription>Track pocket money and plan your savings.</SheetDescription>
          </SheetHeader>
          <nav className="space-y-1.5 px-0" aria-label="Mobile menu">
            <Navigation pathname={pathname} onNavigate={() => setMobileMenuOpen(false)} />
          </nav>
          <div className="space-y-1.5 border-t border-sidebar-border px-0 pt-4">
            <SidebarAction icon={Settings} label="Data settings" onClick={() => { setMobileMenuOpen(false); setSettingsOpen(true); }} />
            <SidebarAction icon={CircleHelp} label="Quick guide" onClick={() => { setMobileMenuOpen(false); setHelpOpen(true); }} />
          </div>
        </SheetContent>
      </Sheet>

      <EntryDialog open={entryOpen} entry={editingEntry} initialType={initialEntryType} onOpenChange={setEntryOpen} />

      <Dialog open={goalOpen} onOpenChange={setGoalOpen}>
        <DialogContent className="border-border bg-popover text-popover-foreground sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Set your savings goal</DialogTitle>
            <DialogDescription>Choose a positive rupee target and a realistic target date.</DialogDescription>
          </DialogHeader>
          {goalOpen ? <GoalForm onSaved={() => setGoalOpen(false)} /> : null}
        </DialogContent>
      </Dialog>

      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
      <HelpDialog open={helpOpen} onOpenChange={setHelpOpen} />
      <Toaster position="top-center" richColors />
    </AppActionsContext.Provider>
  );
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-ring">
      <span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <WalletCards className="size-4" />
      </span>
      <span className="font-display text-base font-semibold tracking-tight">MoneyWise</span>
    </Link>
  );
}

function Navigation({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <>
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.to;
        return (
          <Link
            key={item.to}
            to={item.to}
            onClick={onNavigate}
            activeOptions={{ exact: item.to === "/" }}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm"
                : "text-muted-foreground hover:bg-muted hover:text-sidebar-foreground",
            )}
          >
            <Icon className={cn("size-4", active && "text-primary")} />
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

function SidebarAction({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
    >
      <Icon className="size-4" /> {label}
    </button>
  );
}

function SettingsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { entries, goal, clearAll } = useMoney();
  const [confirming, setConfirming] = useState(false);

  const changeOpen = (nextOpen: boolean) => {
    if (!nextOpen) setConfirming(false);
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="border-border bg-popover text-popover-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Your data, your device</DialogTitle>
          <DialogDescription>
            MoneyWise has no account or server. Entries and your goal stay in this browser’s local storage.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-xl bg-muted p-4 text-sm">
          <p><span className="font-semibold">{entries.length}</span> saved {entries.length === 1 ? "entry" : "entries"}</p>
          <p className="mt-1 text-muted-foreground">{goal ? "One savings goal saved" : "No savings goal set"}</p>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Clearing browser data or using another device will not carry these records over.
        </p>
        {entries.length > 0 || goal ? (
          confirming ? (
            <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4">
              <p className="text-sm font-semibold">Clear everything?</p>
              <p className="mt-1 text-xs text-muted-foreground">This permanently removes all entries and your savings goal from this browser.</p>
              <div className="mt-4 flex gap-2">
                <Button variant="outline" onClick={() => setConfirming(false)} className="flex-1">Cancel</Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() => {
                    clearAll();
                    setConfirming(false);
                    onOpenChange(false);
                    toast.success("MoneyWise data cleared");
                  }}
                >
                  <Trash2 className="size-4" /> Clear all
                </Button>
              </div>
            </div>
          ) : (
            <Button variant="outline" onClick={() => setConfirming(true)} className="w-full text-destructive hover:text-destructive">
              <Trash2 className="size-4" /> Clear my MoneyWise data
            </Button>
          )
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function HelpDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-border bg-popover text-popover-foreground sm:max-w-md">
        <DialogHeader>
          <DialogTitle>A quick MoneyWise guide</DialogTitle>
          <DialogDescription>Three small steps to understand your pocket money.</DialogDescription>
        </DialogHeader>
        <ol className="space-y-4 text-sm">
          <li className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs">1</span><p><strong>Add money in or out.</strong><br /><span className="text-muted-foreground">Include the date, category and amount. A note is optional.</span></p></li>
          <li className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs">2</span><p><strong>Check your dashboard.</strong><br /><span className="text-muted-foreground">Totals, charts and alerts update whenever you edit or delete.</span></p></li>
          <li className="flex gap-3"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-accent text-xs">3</span><p><strong>Set a dated goal.</strong><br /><span className="text-muted-foreground">MoneyWise calculates the daily saving needed from your balance.</span></p></li>
        </ol>
      </DialogContent>
    </Dialog>
  );
}
