import { expect } from '@playwright/test';
import {
  calculateEMI,
  calculateEMIExact,
  calculateTotalAmount,
  calculateTotalInterest,
} from '../utils/emi-formula';
import { AMOUNT_TOLERANCE, PERCENT_TOLERANCE } from '../config/test-data';
import type { LoanAmortizationFixture } from './loan-amortization-csv';

/**
 * Asserts that payment summary (EMI, total interest, total payment) matches formula results for the given inputs.
 */
export function verifyFormulaCalculations(
  actual: LoanAmortizationFixture,
  principal: number,
  ratePercent: number,
  tenureYears: number
): void {
  const tenureMonths = tenureYears * 12;
  const roundedEMI = calculateEMI(principal, ratePercent, tenureMonths);
  const preciseEMI = calculateEMIExact(principal, ratePercent, tenureMonths);
  const expectedTotalAmount = calculateTotalAmount(preciseEMI, tenureMonths);
  const expectedTotalInterest = calculateTotalInterest(expectedTotalAmount, principal);

  expect(actual.paymentSummary.emi).toBe(roundedEMI);
  expect(Math.abs(actual.paymentSummary.totalInterest - expectedTotalInterest)).toBeLessThanOrEqual(
    AMOUNT_TOLERANCE
  );
  expect(Math.abs(actual.paymentSummary.totalPayment - expectedTotalAmount)).toBeLessThanOrEqual(
    AMOUNT_TOLERANCE
  );
}

/**
 * Asserts loan details and payment summary match the CSV fixture (with tolerance for amounts).
 */
export function verifyAgainstCSVFixture(
  actual: LoanAmortizationFixture,
  expected: LoanAmortizationFixture
): void {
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
}

/**
 * Asserts each amortization table row matches expected (month, amounts, balance, loan paid %).
 */
export function verifyAmortizationRows(
  actual: LoanAmortizationFixture,
  expected: LoanAmortizationFixture
): void {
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
    expect(Math.abs(a.loanPaidPercent - e.loanPaidPercent)).toBeLessThanOrEqual(PERCENT_TOLERANCE);
  }
}
