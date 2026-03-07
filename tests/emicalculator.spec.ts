import { test, expect } from '@playwright/test';
import { EMICalculatorPage } from '../pages/emicalculator.page';
import {
  calculateEMI,
  calculateEMIExact,
  calculateTotalAmount,
  calculateTotalInterest,
} from '../utils/emi-formula';
import {
  parseScheduleCSV,
  SCHEDULE_CSV_FIXTURE,
  formatCurrencyForAssertion,
  formatPercentForAssertion,
} from '../helpers/csv-schedule';
import { readExcelSheetRows, getExcelAsLoanAmortization } from '../helpers/excel-schedule';
import {
  parseLoanAmortizationCSV,
  LOAN_AMORTIZATION_CSV_FIXTURE,
} from '../helpers/loan-amortization-csv';
import { existsSync } from 'node:fs';
import { AMOUNT_TOLERANCE, SLIDER_SCHEDULE_TEST, DOWNLOAD_EXCEL_TEST } from '../config/test-data';
import {
  verifyFormulaCalculations,
  verifyAgainstCSVFixture,
  verifyAmortizationRows,
} from '../helpers/emi-assertions';

test.describe('EMI Calculator', () => {
  let calculatorPage: EMICalculatorPage;

  test.beforeEach(async ({ page }) => {
    calculatorPage = new EMICalculatorPage(page);
    await calculatorPage.goto();
    await calculatorPage.waitForReady();
  });

  test('Set values using sliders only and verify EMI with formula', async () => {
    const { principal, ratePercent, tenureYears } = SLIDER_SCHEDULE_TEST;
    await calculatorPage.setLoanAmountBySliderTo(principal);
    await calculatorPage.setInterestRateBySliderTo(ratePercent);
    await calculatorPage.setTenureBySliderTo(tenureYears);

    const principalFromPage = await calculatorPage.getLoanAmount();
    const rateFromPage = await calculatorPage.getInterestRate();
    const tenureMonthsFromPage = await calculatorPage.getTenureMonths();

    expect(principalFromPage).toBe(principal);
    expect(rateFromPage).toBe(ratePercent);
    expect(tenureMonthsFromPage).toBe(tenureYears * 12);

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
    expect(Math.abs(displayedTotalInterest - expectedTotalInterest)).toBeLessThanOrEqual(
      AMOUNT_TOLERANCE
    );
    expect(Math.abs(displayedTotalAmount - expectedTotalAmount)).toBeLessThanOrEqual(
      AMOUNT_TOLERANCE
    );
  });

  test('Validate schedule table against static CSV data', async () => {
    const { principal, ratePercent, tenureYears } = SLIDER_SCHEDULE_TEST;
    await calculatorPage.setLoanAmountBySliderTo(principal);
    await calculatorPage.setInterestRateBySliderTo(ratePercent);
    await calculatorPage.setTenureBySliderTo(tenureYears);
    // Calendar year so row ids (#year2026, #year2027…) match schedule-expected.csv.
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

  test('Download Excel schedule and verify content', async () => {
    const { principal, ratePercent, tenureYears } = DOWNLOAD_EXCEL_TEST;
    await calculatorPage.setLoanAmountBySliderTo(principal);
    await calculatorPage.setInterestRateBySliderTo(ratePercent);
    await calculatorPage.setTenureBySliderTo(tenureYears);
    // Calendar year so schedule matches loan_amortization_schedule.csv layout.
    await calculatorPage.setScheduleYearFormat(true);
    await calculatorPage.waitForScheduleReady();

    const filePath = await calculatorPage.downloadScheduleExcel();

    expect(existsSync(filePath)).toBe(true);
    expect(filePath).toMatch(/\.xlsx$/i);

    const excelRows = readExcelSheetRows(filePath);
    expect(excelRows.length).toBeGreaterThan(0);

    const expected = parseLoanAmortizationCSV(LOAN_AMORTIZATION_CSV_FIXTURE);
    const actual = getExcelAsLoanAmortization(excelRows);

    verifyFormulaCalculations(actual, principal, ratePercent, tenureYears);
    verifyAgainstCSVFixture(actual, expected);
    verifyAmortizationRows(actual, expected);
  });
});
