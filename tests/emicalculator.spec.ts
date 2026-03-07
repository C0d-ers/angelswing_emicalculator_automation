import { setTimeout } from 'node:timers/promises';
import { test, expect } from '@playwright/test';
import { EMICalculatorPage } from '../pages/emicalculator.page';
import { calculateEMI, calculateEMIExact, calculateTotalAmount, calculateTotalInterest } from '../utils/emi-formula';
import {
  parseScheduleCSV,
  SCHEDULE_CSV_FIXTURE,
  formatCurrencyForAssertion,
  formatPercentForAssertion,
} from '../helpers/csv-schedule';

const PRINCIPAL = 23_00_000;
const RATE_PERCENT = 12;
const TENURE_YEARS = 10;

test.describe('EMI Calculator (POM)', () => {
  let calculatorPage: EMICalculatorPage;

  test.beforeEach(async ({ page }) => {
    calculatorPage = new EMICalculatorPage(page);
    await calculatorPage.goto();
    await calculatorPage.waitForReady();
  });

  test('Set values using sliders only and verify EMI with formula', async () => {
    // 1. Set values via sliders using constants
    await calculatorPage.setLoanAmountBySliderTo(PRINCIPAL);
    await calculatorPage.setInterestRateBySliderTo(RATE_PERCENT);
    await calculatorPage.setTenureBySliderTo(TENURE_YEARS);

    // 2. Read back from page and cross-check with constants
    const principalFromPage = await calculatorPage.getLoanAmount();
    const rateFromPage = await calculatorPage.getInterestRate();
    const tenureMonthsFromPage = await calculatorPage.getTenureMonths();

    expect(principalFromPage).toBe(PRINCIPAL);
    expect(rateFromPage).toBe(RATE_PERCENT);
    expect(tenureMonthsFromPage).toBe(TENURE_YEARS * 12);

    // 3. Use same page values in formula (exact EMI for totals to match website)
    const expectedEMI = calculateEMI(principalFromPage, rateFromPage, tenureMonthsFromPage);
    const exactEMI = calculateEMIExact(principalFromPage, rateFromPage, tenureMonthsFromPage);
    const expectedTotalAmount = calculateTotalAmount(exactEMI, tenureMonthsFromPage);
    const expectedTotalInterest = calculateTotalInterest(expectedTotalAmount, principalFromPage);

    // 4. Assert displayed amounts match formula result
    const displayedEMI = await calculatorPage.getDisplayedEMI();
    const displayedTotalInterest = await calculatorPage.getDisplayedTotalInterest();
    const displayedTotalAmount = await calculatorPage.getDisplayedTotalAmount();

    expect(displayedEMI).toBe(expectedEMI);
    expect(Math.abs(displayedTotalInterest - expectedTotalInterest)).toBeLessThanOrEqual(1);
    expect(Math.abs(displayedTotalAmount - expectedTotalAmount)).toBeLessThanOrEqual(1);
  });

  test('Validate schedule table against static CSV data', async () => {
    // CSV scenario: same inputs as PRINCIPAL, RATE_PERCENT, TENURE_YEARS (see schedule-expected.csv)
    // Website uses calendar year starting from current date (e.g. March 2026 → first row id="year2026")
    await calculatorPage.setLoanAmountBySliderTo(PRINCIPAL);
    await calculatorPage.setInterestRateBySliderTo(RATE_PERCENT);
    await calculatorPage.setTenureBySliderTo(TENURE_YEARS);
    await calculatorPage.setScheduleYearFormat(true);

    await calculatorPage.waitForScheduleReady();
    const expectedRows = parseScheduleCSV(SCHEDULE_CSV_FIXTURE);

    for (const e of expectedRows) {
      const row = calculatorPage.getScheduleRowByYearId(e.year);

      await expect(row).toContainText(formatCurrencyForAssertion(e.principal));
      await expect(row).toContainText(formatCurrencyForAssertion(e.interest));
      await expect(row).toContainText(formatCurrencyForAssertion(e.totalPayment));
      await expect(row).toContainText(formatCurrencyForAssertion(e.balance));
      await expect(row).toContainText(formatPercentForAssertion(e.loanPaidPercent));
    }
  });
});
