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
