/**
 * One row of year-wise schedule data (table or chart).
 * All monetary values in rupees (number). loanPaidPercent is 0–100.
 */
export interface YearWiseScheduleRow {
  year: string;
  principal: number;
  interest: number;
  totalPayment: number;
  balance: number;
  loanPaidPercent: number;
}
