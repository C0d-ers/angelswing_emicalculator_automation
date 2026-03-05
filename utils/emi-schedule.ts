import type { YearWiseScheduleRow } from '../types/schedule';

/**
 * Compute year-wise amortization schedule (calendar years).
 * Returns one row per year with principal, interest, total payment, balance, loan paid %.
 */
export function getYearWiseSchedule(
  principal: number,
  annualInterestRatePercent: number,
  tenureMonths: number
): YearWiseScheduleRow[] {
  if (principal <= 0 || tenureMonths <= 0) return [];
  const r = (annualInterestRatePercent / 100) / 12;
  const emi = (principal * r * Math.pow(1 + r, tenureMonths)) / (Math.pow(1 + r, tenureMonths) - 1);
  const rows: YearWiseScheduleRow[] = [];
  let balance = principal;
  let totalPrincipalPaid = 0;
  let monthIndex = 0;
  let yearIndex = 0;
  while (monthIndex < tenureMonths && balance > 0) {
    let yearPrincipal = 0;
    let yearInterest = 0;
    const monthsInThisYear = Math.min(12, tenureMonths - monthIndex);
    for (let m = 0; m < monthsInThisYear; m++) {
      const interestMonth = Math.round(balance * r);
      const principalMonth = Math.round(emi - interestMonth);
      const principalActual = Math.min(principalMonth, balance);
      yearPrincipal += principalActual;
      yearInterest += interestMonth;
      balance -= principalActual;
      totalPrincipalPaid += principalActual;
      monthIndex++;
    }
    const totalPayment = yearPrincipal + yearInterest;
    const loanPaidPercent = principal > 0 ? (totalPrincipalPaid / principal) * 100 : 0;
    rows.push({
      year: `Year ${yearIndex + 1}`,
      principal: yearPrincipal,
      interest: yearInterest,
      totalPayment,
      balance: Math.round(balance),
      loanPaidPercent: Math.round(loanPaidPercent * 100) / 100,
    });
    yearIndex++;
  }
  return rows;
}
