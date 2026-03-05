# AngelSwing EMI Calculator – Playwright Tests

Automated tests for the [EMI Calculator](https://emicalculator.net/) website. Tests use **sliders only** (no direct input fields), validate results with a **formula**, and check the **payment schedule table** against static CSV data.

---

## Prerequisites

- **Node.js** (v18 or newer)
- **npm** (comes with Node.js)

---

## Quick Start

```bash
# Install dependencies
npm install

# Install Playwright browsers (first time only)
npx playwright install

# Run all tests
npm test
```

---

## Running Tests

| Command | Description |
|--------|-------------|
| `npm test` | Run tests headless (default) |
| `npm run test:headed` | Run with browser visible |
| `npm run test:ui` | Open Playwright UI mode |
| `npm run test:debug` | Run in debug mode |
| `npm run test:report` | Open the last HTML report |

---

## Test Purpose

Tests are in **`tests/emicalculator.spec.ts`** and use a **Page Object** in `pages/emicalculator.page.ts`.

### 1. Sliders + EMI formula

- **What it does:** Sets **Home Loan Amount**, **Interest Rate**, and **Loan Tenure** using **sliders only**, then reads the values back from the page.
- **What it checks:**
  - Page values match the values we set (principal, rate, tenure).
  - Displayed **EMI**, **Total Interest**, and **Total Amount** match our own **EMI formula** (so the site’s math is correct).

### 2. Schedule table vs CSV

- **What it does:** Uses the same inputs (₹23L, 12%, 10 years), switches the schedule to **Calendar year**, and loads expected data from **`tests/fixtures/schedule-expected.csv`**.
- **What it checks:** For each year row (e.g. 2026, 2027, …), the table row contains the expected **Principal**, **Interest**, **Total Payment**, **Balance**, and **Loan Paid %** from the CSV. Rows are found by the year cell id (e.g. `#year2026`).

---

## Project Layout

```
├── tests/
│   ├── emicalculator.spec.ts   # Main test file
│   ├── helpers/
│   │   ├── csv-schedule.ts     # Parse CSV + format values for assertions
│   │   └── slider.ts           # Slider interaction helpers
│   └── fixtures/
│       └── schedule-expected.csv   # Expected schedule (year-wise)
├── pages/
│   └── emicalculator.page.ts   # Page Object for EMI calculator
├── utils/
│   ├── emi-formula.ts          # EMI and total amount calculations
│   └── emi-schedule.ts         # Year-wise schedule calculation (if needed)
├── types/
│   └── schedule.ts             # Types for schedule rows
├── playwright.config.ts
└── package.json
```

---

## Notes

- Tests run against the **live site** https://emicalculator.net/ (no local server).
- Default test timeout is **2 minutes** to allow for slow loads.
- To change the scenario (principal, rate, tenure), update the constants in `emicalculator.spec.ts` and the CSV in `tests/fixtures/schedule-expected.csv` so they stay in sync (see `tests/fixtures/README.md`).
