import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MoneyProvider, useMoney } from "@/lib/money-store";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

function Probe() {
  const { entries, goal } = useMoney();
  return <p>{entries.length} entries; {goal ? "goal saved" : "no goal"}</p>;
}

afterEach(() => { cleanup(); vi.restoreAllMocks(); window.localStorage.clear(); });

describe("browser records", () => {
  it("preserves unreadable data rather than overwriting it on opening", async () => {
    window.localStorage.setItem("moneywise.browser-data.v1", "null");
    const write = vi.spyOn(Storage.prototype, "setItem");
    render(<MoneyProvider><Probe /></MoneyProvider>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Existing saved data has not been replaced.");
    expect(write).not.toHaveBeenCalled();
    expect(window.localStorage.getItem("moneywise.browser-data.v1")).toBe("null");
  });

  it("does not echo an incoming tab update back into browser storage", async () => {
    render(<MoneyProvider><Probe /></MoneyProvider>);
    expect(await screen.findByText("0 entries; no goal")).toBeInTheDocument();
    const write = vi.spyOn(Storage.prototype, "setItem");
    write.mockClear();
    const incoming = JSON.stringify({ entries: [], goal: { target: 200, date: "2026-12-20" } });
    act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "moneywise.browser-data.v1", newValue: incoming })); });
    expect(await screen.findByText("0 entries; goal saved")).toBeInTheDocument();
    expect(write).not.toHaveBeenCalled();
  });

  it("keeps the app usable when browser storage is blocked", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    render(<MoneyProvider><Probe /></MoneyProvider>);
    expect(await screen.findByText("0 entries; no goal")).toBeInTheDocument();
  });

  it("clears the visible records when another tab removes the store", async () => {
    window.localStorage.setItem("moneywise.browser-data.v1", JSON.stringify({ entries: [{ id: "one", date: "2026-12-18", type: "in", category: "Gift", amount: 100, note: "", createdAt: "2026-12-18T10:00:00Z" }], goal: { target: 200, date: "2026-12-20" } }));
    render(<MoneyProvider><Probe /></MoneyProvider>);
    expect(await screen.findByText("1 entries; goal saved")).toBeInTheDocument();
    act(() => { window.dispatchEvent(new StorageEvent("storage", { key: "moneywise.browser-data.v1", newValue: null })); });
    await waitFor(() => expect(screen.getByText("0 entries; no goal")).toBeInTheDocument());
  });
});