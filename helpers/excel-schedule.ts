import { readFileSync } from 'node:fs';
import * as XLSX from 'xlsx';
import type { LoanAmortizationFixture } from './loan-amortization-csv';

/**
 * Read the first sheet of an Excel file and return rows as array of arrays (cell values).
 * Used to verify downloaded loan_amortization_schedule.xlsx content.
 */
export function readExcelSheetRows(filePath: string): unknown[][] {
  const buffer = readFileSync(filePath);
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) throw new Error('Excel file has no sheets');
  const sheet = workbook.Sheets[firstSheetName];
  const data = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    header: 1,
    defval: '',
    raw: false,
  }) as unknown[][];
  return data;
}

/**
 * Flatten all cell values from the sheet into a single string for quick "contains" checks.
 */
export function getExcelSheetAsFlatText(filePath: string): string {
  const rows = readExcelSheetRows(filePath);
  return rows
    .flat()
    .map((cell) => String(cell ?? '').trim())
    .filter(Boolean)
    .join(' ');
}

function cellStr(rows: unknown[][], r: number, c: number): string {
  const row = rows[r];
  if (!row || !Array.isArray(row)) return '';
  const cell = row[c];
  return String(cell ?? '').trim();
}

function cellNum(rows: unknown[][], r: number, c: number): number {
  const s = cellStr(rows, r, c).replace(/,/g, '');
  return parseFloat(s) || 0;
}

/**
 * Extract loan details, payment summary and table rows from Excel sheet (same layout as loan_amortization_schedule.csv).
 */
export function getExcelAsLoanAmortization(rows: unknown[][]): LoanAmortizationFixture {
  let principal = 0,
    ratePercent = 0,
    tenureMonths = 0;
  let emi = 0,
    totalInterest = 0,
    totalPayment = 0;
  const tableRows: LoanAmortizationFixture['tableRows'] = [];
  let tableStartRow = -1;

  for (let r = 0; r < rows.length; r++) {
    const a = cellStr(rows, r, 0).toLowerCase();
    const b = cellStr(rows, r, 1);
    const bNum = parseFloat(b.replace(/,/g, '')) || 0;

    if (a.includes('home loan amount') || a === 'home loan amount') principal = bNum;
    else if (a.includes('interest rate') && a.includes('%')) ratePercent = bNum;
    else if (a.includes('loan tenure') && a.includes('month')) tenureMonths = bNum;
    else if (a.includes('loan emi') || a === 'loan emi') emi = bNum;
    else if (a.includes('total interest payable')) totalInterest = bNum;
    else if (a.includes('total payment') && a.includes('principal')) totalPayment = bNum;
    else if (a === 'month #' || a === 'month & year') {
      tableStartRow = r + 1;
      break;
    }
  }

  if (tableStartRow >= 0) {
    for (let r = tableStartRow; r < rows.length; r++) {
      const monthNo = cellNum(rows, r, 0);
      if (monthNo < 1 || monthNo > 200) continue;
      const monthYear = cellStr(rows, r, 1);
      const principalVal = cellNum(rows, r, 2);
      const interestVal = cellNum(rows, r, 3);
      const totalPaymentVal = cellNum(rows, r, 4);
      const balanceVal = cellNum(rows, r, 5);
      const loanPaidPercent = cellNum(rows, r, 6);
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

  return {
    loanDetails: { principal, ratePercent, tenureMonths },
    paymentSummary: { emi, totalInterest, totalPayment },
    tableRows,
  };
}
