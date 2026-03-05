/**
 * EMI (Equated Monthly Installment) formula.
 * E = P * r * (1 + r)^n / ((1 + r)^n - 1)
 * where:
 *   P = Principal (loan amount)
 *   r = monthly interest rate = (annual rate % / 100) / 12
 *   n = tenure in months
 */
export function calculateEMI(
  principal: number,
  annualInterestRatePercent: number,
  tenureMonths: number
): number {
  return Math.round(calculateEMIExact(principal, annualInterestRatePercent, tenureMonths));
}

/**
 * Exact EMI (no rounding). Use this for total amount / total interest so we match
 * sites that use exact EMI × n (e.g. emicalculator.net).
 */
export function calculateEMIExact(
  principal: number,
  annualInterestRatePercent: number,
  tenureMonths: number
): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  const r = (annualInterestRatePercent / 100) / 12;
  const n = tenureMonths;
  if (r === 0) return principal / n;
  const factor = Math.pow(1 + r, n);
  return (principal * r * factor) / (factor - 1);
}

/** Total amount payable = EMI * n. Use exact EMI to match website totals. */
export function calculateTotalAmount(emi: number, tenureMonths: number): number {
  return Math.round(emi * tenureMonths);
}

/** Total interest = Total amount - Principal. */
export function calculateTotalInterest(totalAmount: number, principal: number): number {
  return totalAmount - principal;
}
