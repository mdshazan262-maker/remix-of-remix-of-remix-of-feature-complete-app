import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { AnimatedAmount } from "@/components/animated-amount";

afterEach(cleanup);

it("shows the real balance immediately when a page opens", () => {
  render(<AnimatedAmount value={500.25} />);
  expect(screen.getByText("₹500.25")).toBeInTheDocument();
});