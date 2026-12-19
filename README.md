# MoneyWise — Pocket Money and Savings Tracker

MoneyWise is a browser-based personal finance tracker for students. It records pocket money received and expenses, shows spending by category, and turns a savings target and date into a practical daily plan.

The app opens without login or sign-up. It starts empty: there are no sample accounts, test users or pre-filled personal transactions. Records and the savings goal are stored only in the current browser with `localStorage`.

## Required features

- **F1 — Add an entry:** date, money in/out, category, positive amount in rupees and an optional note. Required fields, invalid amounts, impossible dates and future transaction dates are rejected with clear messages.
- **F2 — Saved history:** records appear newest first and remain after refresh or reopening the same browser.
- **F3 — Edit and delete:** every record can be corrected or removed with confirmation. Totals, charts, savings progress and alerts recalculate immediately.
- **F4 — Filter and search:** search notes and categories, filter by category, and set from/to dates.
- **F5 — Goal and dashboard:** set a positive savings target and a real current/future date. View money received, money spent, current balance, a category chart, seven-day activity and goal progress.
- **F6 — Smart alerts:** daily savings needed from the remaining amount and days left, largest expense-category share, and spending for the last seven days (today plus the previous six days).

## Run locally

```sh
bun install
bun run dev
```

Run the calculation and validation tests:

```sh
bun run test
```

## Data and privacy

There is no account, backend server, analytics tracker or AI service in the app. Data stays in the browser where it was entered. Clearing browser storage removes it; records do not sync to another browser or device. **Data settings** in the sidebar can clear all MoneyWise entries and the goal after confirmation.

## Look and feel

- **Guided first use:** a three-step dashboard checklist helps you record money received, log an expense and set a savings goal. The income shortcut opens the correct entry type automatically.
- **Daily focus:** once setup is complete, the dashboard highlights your calculated savings plan. Rupee amounts retain paise in totals, recent entries and savings progress.
- **Keyboard and phone clarity:** a skip-to-content link, named icon buttons, clearer supporting text and larger form text make the tracker easier to use.
- **Glass bottom bar (phones):** a frosted glass pill with a clear glass drop on the active tab. Press and slide along it and the drop follows your finger, then settles on the tab you release over.
- **Animations:** cards rise into focus when a page opens, amounts count up from zero, history rows slide in one by one, and the savings bar fills with a passing shine. All motion is brief and switches off when the device is set to reduce motion.

## AI tools, app builders, libraries and other tools used

- **Lovable** — AI app builder and development environment.
- **React 19 and TypeScript** — interface and type-safe application logic.
- **TanStack Start and TanStack Router** — application framework, routing and page metadata.
- **TanStack Query** — provided application query context.
- **Vite and Bun** — development server, production build and package/test commands.
- **Tailwind CSS** — responsive utility styling.
- **shadcn/ui and Radix UI** — accessible dialogs, sheets, alerts, inputs and buttons.
- **Recharts** — category and seven-day spending charts.
- **Lucide React** — interface icons.
- **Zod** — URL search/filter parsing.
- **Sonner** — save, edit and delete notifications.
- **Vitest** — validation, ordering and calculation tests.
- **Python Playwright with Chromium** — desktop/mobile interaction and persistence verification.
- **Google Fonts (Manrope)** — interface typography.

No passwords, API keys, secrets or paid services are required by the app.

## Verification

The test suite covers validation, exact decimal totals, savings plans, seven-day spending, history ordering, blocked browser storage, cross-tab record removal and dashboard routing. Browser checks exercise guided setup, entry validation, goals, refresh persistence, search, editing, delete confirmation, phone navigation and data-settings confirmation.

## Submission checklist

- Publish the app and verify the live link in a private/incognito window.
- Add the public GitHub repository link, live app link and explanation-video link to the submission form.
- Keep the explanation video within 2–3 minutes and demonstrate F1–F6.
- Follow the official IAIB screening-round rules and deadlines if they differ from this README.
