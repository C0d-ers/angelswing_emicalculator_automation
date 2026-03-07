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

const AMOUNT_TOLERANCE = 1;
const PERCENT_TOLERANCE = 0.5;

// For Set values using sliders only and verify EMI with formula test
const PRINCIPAL = 23_00_000;
const RATE_PERCENT = 12;
const TENURE_YEARS = 10;

// For Download Excel test
const DOWNLOAD_PRINCIPAL = 10_00_000;
const DOWNLOAD_RATE = 6;
const DOWNLOAD_TENURE = 15;

test.describe('EMI Calculator', () => {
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

  test('Download Excel schedule and verify content', async () => {
    await calculatorPage.setLoanAmountBySliderTo(DOWNLOAD_PRINCIPAL);
    await calculatorPage.setInterestRateBySliderTo(DOWNLOAD_RATE);
    await calculatorPage.setTenureBySliderTo(DOWNLOAD_TENURE);
    await calculatorPage.setScheduleYearFormat(true);
    await calculatorPage.waitForScheduleReady();

    const filePath = await calculatorPage.downloadScheduleExcel();

    expect(existsSync(filePath)).toBe(true);
    expect(filePath).toMatch(/\.xlsx$/i);

    const excelRows = readExcelSheetRows(filePath);
    expect(excelRows.length).toBeGreaterThan(0);

    const expected = parseLoanAmortizationCSV(LOAN_AMORTIZATION_CSV_FIXTURE);
    const actual = getExcelAsLoanAmortization(excelRows);

    // 1. Cross-verify Loan EMI, Total Interest, Total Payment using our formula
    const principal = DOWNLOAD_PRINCIPAL;
    const ratePercent = DOWNLOAD_RATE;
    const tenureMonths = DOWNLOAD_TENURE * 12;
    const expectedEMI = calculateEMI(principal, ratePercent, tenureMonths);
    const exactEMI = calculateEMIExact(principal, ratePercent, tenureMonths);
    const expectedTotalAmount = calculateTotalAmount(exactEMI, tenureMonths);
    const expectedTotalInterest = calculateTotalInterest(expectedTotalAmount, principal);

    expect(actual.paymentSummary.emi).toBe(expectedEMI);
    expect(Math.abs(actual.paymentSummary.totalInterest - expectedTotalInterest)).toBeLessThanOrEqual(
      AMOUNT_TOLERANCE
    );
    expect(Math.abs(actual.paymentSummary.totalPayment - expectedTotalAmount)).toBeLessThanOrEqual(
      AMOUNT_TOLERANCE
    );

    // 2. Verify loan details and rest of Excel content against CSV fixture
    expect(actual.loanDetails.principal).toBe(expected.loanDetails.principal);
    expect(actual.loanDetails.ratePercent).toBe(expected.loanDetails.ratePercent);
    expect(actual.loanDetails.tenureMonths).toBe(expected.loanDetails.tenureMonths);

    expect(Math.abs(actual.paymentSummary.emi - expected.paymentSummary.emi)).toBeLessThanOrEqual(
      AMOUNT_TOLERANCE
    );
    expect(
      Math.abs(actual.paymentSummary.totalInterest - expected.paymentSummary.totalInterest)
    ).toBeLessThanOrEqual(AMOUNT_TOLERANCE);
    expect(
      Math.abs(actual.paymentSummary.totalPayment - expected.paymentSummary.totalPayment)
    ).toBeLessThanOrEqual(AMOUNT_TOLERANCE);

    // 3. Amortization table: same row count and match each row (with tolerance)
    expect(actual.tableRows.length).toBe(expected.tableRows.length);
    for (let i = 0; i < expected.tableRows.length; i++) {
      const e = expected.tableRows[i];
      const a = actual.tableRows[i];
      expect(a.monthNo).toBe(e.monthNo);
      expect(a.monthYear).toBe(e.monthYear);
      expect(Math.abs(a.principal - e.principal)).toBeLessThanOrEqual(AMOUNT_TOLERANCE);
      expect(Math.abs(a.interest - e.interest)).toBeLessThanOrEqual(AMOUNT_TOLERANCE);
      expect(Math.abs(a.totalPayment - e.totalPayment)).toBeLessThanOrEqual(AMOUNT_TOLERANCE);
      expect(Math.abs(a.balance - e.balance)).toBeLessThanOrEqual(AMOUNT_TOLERANCE);
      expect(Math.abs(a.loanPaidPercent - e.loanPaidPercent)).toBeLessThanOrEqual(
        PERCENT_TOLERANCE
      );
    }
  });
});
