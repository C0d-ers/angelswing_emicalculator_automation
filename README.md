# AngelSwing EMI Calculator – Playwright Tests

Automated tests for the [EMI Calculator](https://emicalculator.net/) website. Tests use **sliders only** (no direct input fields), validate results with a **formula**, and check the **schedule table** and **downloaded Excel** against CSV fixtures.

---

## Prerequisites

- **Node.js** (v18 or newer)
- **npm** (comes with Node.js)

---

## Quick Start

```bash
npm install
npx playwright install   # First time only: install browsers
npm test                 # Run all tests headless
```

---

## How to Run Tests

All commands use the scripts defined in **`package.json`**:

| Script | Command | Description |
|--------|---------|-------------|
| `test` | `npm test` | Run all tests headless (default). |
| `test:headed` | `npm run test:headed` | Run tests with the browser window visible. |
| `test:ui` | `npm run test:ui` | Open Playwright UI mode to run and debug tests. |
| `test:debug` | `npm run test:debug` | Run tests in debug mode (step through, inspect). |
| `test:report` | `npm run test:report` | Open the last HTML test report (after a run). |

**Examples:**

```bash
npm test
npm run test:headed
npm run test:ui
npm run test:debug
npm run test:report
```

---

## What the Tests Do

Tests live in **`tests/emicalculator.spec.ts`** and use the **Page Object** in `pages/emicalculator.page.ts`. Test data (principal, rate, tenure) is in **`config/test-data.ts`**.

1. **Set values using sliders only and verify EMI with formula**  
   Sets Home Loan Amount, Interest Rate, and Loan Tenure via sliders, reads values back from the page, and checks that displayed EMI, Total Interest, and Total Payment match our formula.

2. **Validate schedule table against static CSV data**  
   Uses the same scenario as the first test, switches to Calendar year, and compares each year row in the schedule table to **`fixtures/schedule-expected.csv`** (principal, interest, total payment, balance, loan paid %).

3. **Download Excel schedule and verify content**  
   Uses a separate scenario (see `config/test-data.ts` → `DOWNLOAD_EXCEL_TEST`), downloads the Excel file, then verifies: formula (EMI/totals), loan details and payment summary, and the full amortization table against **`fixtures/loan_amortization_schedule.csv`**.

---

## Architecture

- **Page Object Model (POM):** UI interaction is encapsulated in **`pages/emicalculator.page.ts`**. Specs call methods like `setLoanAmountBySliderTo()`, `getDisplayedEMI()`, `downloadScheduleExcel()` instead of using locators directly. This keeps tests readable and isolates changes to the page.
- **Layered structure:** Specs (`tests/`) drive the flow; the **page object** performs actions and exposes data; **helpers** provide parsing (CSV, Excel), formatting, slider interaction, and reusable assertions; **utils** hold the EMI formula; **config** holds test data and tolerances; **fixtures** hold expected CSV data.
- **Single spec file:** All tests live in **`tests/emicalculator.spec.ts`** with a shared `beforeEach` (goto, waitForReady). Test data is centralized in **`config/test-data.ts`** so changing scenarios does not scatter edits across specs.
- **Data-driven checks:** Schedule and Excel checks compare against CSV fixtures rather than hardcoding values in the spec, making it easy to update expected data or add scenarios by editing fixtures and config.

---

## Regression Strategy

- **Scope:** The suite acts as a **regression pack** for the EMI calculator: sliders, displayed EMI/totals, schedule table, and Excel download. Any change to calculations, table rendering, or export should be validated by these tests.
- **When we run:** On every **push** and **pull request** to the default branch via GitHub Actions, so regressions are caught before merge. Locally, run **`npm test`** (or `npm run test:headed` / `test:ui`) after code or fixture changes.
- **What we protect:** (1) **Formula correctness** – EMI and totals are rechecked with our own formula. (2) **Schedule table** – year-wise principal, interest, total payment, balance, and loan paid % match the CSV. (3) **Excel export** – downloaded file matches fixture (formula, loan details, full amortization table). (4) **Slider behaviour** – values are set only via sliders and read back from the page.
- **Failure handling:** In CI, a failed run uploads the **playwright-report** artifact so you can open the HTML report and see traces/screenshots without re-running locally.

---

## Execution Steps

1. **Install dependencies:** `npm install`
2. **Install browsers (first time only):** `npx playwright install` (or in CI: `npx playwright install --with-deps chromium`)
3. **Run the suite:** `npm test` (headless). For a visible browser: `npm run test:headed`. For UI/debug: `npm run test:ui` or `npm run test:debug`.
4. **View report after a run:** `npm run test:report` opens the last HTML report. In CI, download the **playwright-report** artifact from the Actions run when a test fails.

---

## CI/CD (GitHub Actions)

The workflow in **`.github/workflows/playwright.yml`** runs the Playwright test suite on every **push** and **pull request** to `main`. It installs dependencies, installs Chromium, runs `npm test`, and on failure uploads the **playwright-report** artifact (retained 7 days) so you can download and open the HTML report from the Actions tab.

---

## Configuration

- **Base URL:** Set in **`playwright.config.ts`** as `baseURL` (default: `https://emicalculator.net/`). Override with the `BASE_URL` env var if needed.
- **Test timeout:** 2 minutes per test (in `playwright.config.ts`).
- **Test data:** Inputs and tolerances are in **`config/test-data.ts`**. Keep them in sync with the CSV fixtures when you change scenarios (see `fixtures/README.md`).

---

## Project Layout

```
├── .github/
│   └── workflows/
│       └── playwright.yml     # CI: runs tests on push/PR
├── playwright.config.ts
├── package.json
├── config/
│   └── test-data.ts           # Test inputs and tolerances
├── tests/
│   └── emicalculator.spec.ts
├── fixtures/
│   ├── schedule-expected.csv  # Year-wise schedule (test 2)
│   ├── loan_amortization_schedule.csv  # Full amortization (test 3)
│   └── README.md
├── helpers/
│   ├── csv-schedule.ts        # Parse schedule CSV + formatters
│   ├── loan-amortization-csv.ts
│   ├── excel-schedule.ts
│   ├── emi-assertions.ts
│   ├── slider.ts
│   └── README.md
├── pages/
│   └── emicalculator.page.ts
├── utils/
│   └── emi-formula.ts
└── types/
    └── schedule.ts
```

---

## Notes

- To change a test scenario, update **`config/test-data.ts`** and the corresponding CSV in **`fixtures/`** so they stay in sync.
- See **`helpers/README.md`** for a short summary of what each helper file does.
