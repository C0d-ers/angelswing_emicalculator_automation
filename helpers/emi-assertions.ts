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

function rowContext(i: number, e: LoanAmortizationFixture['tableRows'][0]): string {
  return `Row ${i + 1} (Month #${e.monthNo}, ${e.monthYear})`;
}

/**
 * Asserts each amortization table row matches expected (month, amounts, balance, loan paid %).
 * On failure, the error message includes the row index, month number, and month/year for easier debugging.
 */
export function verifyAmortizationRows(
  actual: LoanAmortizationFixture,
  expected: LoanAmortizationFixture
): void {
  expect(actual.tableRows.length).toBe(expected.tableRows.length);
  for (let i = 0; i < expected.tableRows.length; i++) {
    const e = expected.tableRows[i];
    const a = actual.tableRows[i];
    const ctx = rowContext(i, e);

    expect(a.monthNo).toBe(e.monthNo);
    expect(a.monthYear).toBe(e.monthYear);

    const principalDiff = Math.abs(a.principal - e.principal);
    if (principalDiff > AMOUNT_TOLERANCE) {
      throw new Error(
        `${ctx}: principal difference ${principalDiff} (actual: ${a.principal}, expected: ${e.principal}) exceeds tolerance ${AMOUNT_TOLERANCE}`
      );
    }
    const interestDiff = Math.abs(a.interest - e.interest);
    if (interestDiff > AMOUNT_TOLERANCE) {
      throw new Error(
        `${ctx}: interest difference ${interestDiff} (actual: ${a.interest}, expected: ${e.interest}) exceeds tolerance ${AMOUNT_TOLERANCE}`
      );
    }
    const totalPaymentDiff = Math.abs(a.totalPayment - e.totalPayment);
    if (totalPaymentDiff > AMOUNT_TOLERANCE) {
      throw new Error(
        `${ctx}: totalPayment difference ${totalPaymentDiff} (actual: ${a.totalPayment}, expected: ${e.totalPayment}) exceeds tolerance ${AMOUNT_TOLERANCE}`
      );
    }
    const balanceDiff = Math.abs(a.balance - e.balance);
    if (balanceDiff > AMOUNT_TOLERANCE) {
      throw new Error(
        `${ctx}: balance difference ${balanceDiff} (actual: ${a.balance}, expected: ${e.balance}) exceeds tolerance ${AMOUNT_TOLERANCE}`
      );
    }
    const percentDiff = Math.abs(a.loanPaidPercent - e.loanPaidPercent);
    if (percentDiff > PERCENT_TOLERANCE) {
      throw new Error(
        `${ctx}: loanPaidPercent difference ${percentDiff} (actual: ${a.loanPaidPercent}, expected: ${e.loanPaidPercent}) exceeds tolerance ${PERCENT_TOLERANCE}`
      );
    }
  }
}
