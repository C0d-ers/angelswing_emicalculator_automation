import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface LoanAmortizationFixture {
  loanDetails: { principal: number; ratePercent: number; tenureMonths: number };
  paymentSummary: { emi: number; totalInterest: number; totalPayment: number };
  tableRows: Array<{
    monthNo: number;
    monthYear: string;
    principal: number;
    interest: number;
    totalPayment: number;
    balance: number;
    loanPaidPercent: number;
  }>;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      inQuotes = !inQuotes;
    } else if ((c === ',' && !inQuotes) || c === '\t') {
      result.push(current.trim());
      current = '';
    } else {
      current += c;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parse loan_amortization_schedule.csv fixture (loan details + payment summary + month-wise table).
 */
export function parseLoanAmortizationCSV(csvPath: string): LoanAmortizationFixture {
  const content = readFileSync(csvPath, 'utf-8');
  const lines = content.trim().split(/\r?\n/);
  let principal = 0,
    ratePercent = 0,
    tenureMonths = 0;
  let emi = 0,
    totalInterest = 0,
    totalPayment = 0;
  const tableRows: LoanAmortizationFixture['tableRows'] = [];
  let inTable = false;

  for (let i = 0; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length === 0) continue;
    const first = String(values[0]).trim();

    if (first === 'Home Loan Amount' && values[1] !== undefined) {
      principal = Number(String(values[1]).replace(/,/g, '')) || 0;
    } else if (first.startsWith('Interest Rate') && values[1] !== undefined) {
      ratePercent = Number(String(values[1]).replace(/,/g, '')) || 0;
    } else if (first === 'Loan Tenure (months)' && values[1] !== undefined) {
      tenureMonths = Number(String(values[1]).replace(/,/g, '')) || 0;
    } else if (first === 'Loan EMI' && values[1] !== undefined) {
      emi = Number(String(values[1]).replace(/,/g, '')) || 0;
    } else if (first === 'Total Interest Payable' && values[1] !== undefined) {
      totalInterest = Number(String(values[1]).replace(/,/g, '')) || 0;
    } else if (first.startsWith('Total Payment') && values[1] !== undefined) {
      totalPayment = Number(String(values[1]).replace(/,/g, '')) || 0;
    } else if (first === 'Loan Amortization Table') {
      inTable = false; // next line is header
    } else if (first === 'Month #' || first === 'Month & Year') {
      inTable = true; // next lines are data
      continue;
    } else if (inTable && values.length >= 7) {
      const monthNo = Number(values[0]) || 0;
      if (monthNo >= 1 && monthNo <= 180) {
        const monthYear = String(values[1] ?? '').trim();
        const principalVal = Number(String(values[2]).replace(/,/g, '')) || 0;
        const interestVal = Number(String(values[3]).replace(/,/g, '')) || 0;
        const totalPaymentVal = Number(String(values[4]).replace(/,/g, '')) || 0;
        const balanceVal = Number(String(values[5]).replace(/,/g, '')) || 0;
        const loanPaidRaw = String(values[6] ?? '').replace(/,/g, '').replace(/%/g, '').trim();
        const loanPaidPercent = parseFloat(loanPaidRaw) || 0;
        tableRows.push({
          monthNo,
          monthYear,
          principal: principalVal,
          interest: interestVal,
          totalPayment: totalPaymentVal,
          balance: balanceVal,
          loanPaidPercent,
        });
      }
    }
  }

  return {
    loanDetails: { principal, ratePercent, tenureMonths },
    paymentSummary: { emi, totalInterest, totalPayment },
    tableRows,
  };
}

export const LOAN_AMORTIZATION_CSV_FIXTURE = join(
  __dirname,
  '../fixtures/loan_amortization_schedule.csv'
);
