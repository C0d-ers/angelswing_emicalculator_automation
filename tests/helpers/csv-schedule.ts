import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { YearWiseScheduleRow } from '../../types/schedule';

/**
 * Parse a CSV file with schedule columns into YearWiseScheduleRow[].
 * CSV header: year,principal,interest,totalPayment,balance,loanPaidPercent
 */
export function parseScheduleCSV(csvPath: string): YearWiseScheduleRow[] {
  const content = readFileSync(csvPath, 'utf-8');
  const lines = content.trim().split(/\r?\n/).filter((line) => line.trim());
  if (lines.length < 2) return [];
  const header = lines[0].toLowerCase();
  const rows: YearWiseScheduleRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    if (values.length < 6) continue;
    const percentRaw = String(values[5]).trim();
    const loanPaidPercent = percentRaw ? parseFloat(percentRaw.replace('%', '')) || 0 : 0;
    rows.push({
      year: String(values[0]).trim(),
      principal: Number(values[1]) || 0,
      interest: Number(values[2]) || 0,
      totalPayment: Number(values[3]) || 0,
      balance: Number(values[4]) || 0,
      loanPaidPercent,
    });
  }
  return rows;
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

/** Path to the default schedule fixture (for Principal=23L, 12%, 10 years). */
export const SCHEDULE_CSV_FIXTURE = join(__dirname, '../fixtures/schedule-expected.csv');

/** Format number as Indian currency for table assertion (e.g. 126799 -> "₹ 1,26,799"). */
export function formatCurrencyForAssertion(n: number): string {
  const s = Math.round(n).toString();
  if (s.length <= 3) return `₹ ${s}`;
  const lastThree = s.slice(-3);
  const rest = s.slice(0, -3);
  const withComma = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `₹ ${withComma},${lastThree}`;
}

/** Format percentage for table assertion to match site display (e.g. 17.5 -> "17.50%"). */
export function formatPercentForAssertion(n: number): string {
  return `${Number(n).toFixed(2)}%`;
}
