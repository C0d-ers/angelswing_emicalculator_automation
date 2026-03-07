import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Page } from '@playwright/test';
import { dragSliderHandle, setSliderByClick } from '../helpers/slider';
import type { YearWiseScheduleRow } from '../types/schedule';

// Slider ranges on emicalculator.net (for setting value by clicking track)
const LOAN_AMOUNT_MIN = 0;
const LOAN_AMOUNT_MAX = 20_00_0000; // 200 Lakh
const INTEREST_MIN = 5;
const INTEREST_MAX = 20;
const TENURE_YEARS_MIN = 0;
const TENURE_YEARS_MAX = 30;

//Page Object for EMI Calculator (emicalculator.net).

export class EMICalculatorPage {
  constructor(private readonly page: Page) {}

  // --- Locators ---
  private get form() {
    return this.page.locator('#emicalculatorform');
  }

  private get loanAmountInput() {
    return this.page.locator('#loanamount');
  }

  private get interestRateInput() {
    return this.page.locator('#loaninterest');
  }

  private get loanTermInput() {
    return this.page.locator('#loanterm');
  }

  private get loanAmountSliderHandle() {
    return this.page.locator('#loanamountslider .ui-slider-handle').first();
  }

  private get interestSliderHandle() {
    return this.page.locator('#loaninterestslider .ui-slider-handle').first();
  }

  private get tenureSliderHandle() {
    return this.page.locator('#loantermslider .ui-slider-handle').first();
  }

  private get displayedEMI() {
    return this.page.locator('#emiamount p span');
  }

  private get displayedTotalInterest() {
    return this.page.locator('#emitotalinterest p span');
  }

  private get displayedTotalAmount() {
    return this.page.locator('#emitotalamount p span');
  }

  private get scheduleTable() {
    return this.page.locator('#emipaymenttable');
  }

  getScheduleRowByYearId(yearId: string) {
    return this.page.locator(`tr:has(td#year${yearId})`);
  }

  private get downloadExcelButton() {
    return this.page.getByRole('button', { name: /download excel/i });
  }

  /**
   * Clicks "Download Excel", waits for the download, and saves the file as loan_amortization_schedule.xlsx.
   * @returns Path to the saved file.
   */
  async downloadScheduleExcel(): Promise<string> {
    await this.downloadExcelButton.scrollIntoViewIfNeeded();
    const savePath = join(tmpdir(), `loan_amortization_schedule_${Date.now()}.xlsx`);
    const [download] = await Promise.all([
      this.page.waitForEvent('download', { timeout: 20000 }),
      this.downloadExcelButton.click(),
    ]);
    await download.saveAs(savePath);
    return savePath;
  }

  async goto(): Promise<void> {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
  }

  async waitForReady(): Promise<void> {
    await this.form.waitFor({ state: 'visible', timeout: 15000 });
    await this.loanAmountSliderHandle.waitFor({ state: 'visible', timeout: 10000 });
  }

  async setLoanAmountBySlider(offsetX: number, steps = 10): Promise<void> {
    await dragSliderHandle(this.page, '#loanamountslider .ui-slider-handle', { offsetX, steps });
    await this.page.waitForTimeout(400);
  }

  async setInterestRateBySlider(offsetX: number, steps = 10): Promise<void> {
    await dragSliderHandle(this.page, '#loaninterestslider .ui-slider-handle', { offsetX, steps });
    await this.page.waitForTimeout(400);
  }

  async setTenureBySlider(offsetX: number, steps = 10): Promise<void> {
    await dragSliderHandle(this.page, '#loantermslider .ui-slider-handle', { offsetX, steps });
    await this.page.waitForTimeout(400);
  }

  async setLoanAmountBySliderTo(principal: number): Promise<void> {
    const percent = Math.max(0, Math.min(100, ((principal - LOAN_AMOUNT_MIN) / (LOAN_AMOUNT_MAX - LOAN_AMOUNT_MIN)) * 100));
    await setSliderByClick(this.page, '#loanamountslider', percent);
    await this.page.waitForTimeout(500);
  }

  async setInterestRateBySliderTo(annualRatePercent: number): Promise<void> {
    const percent = Math.max(0, Math.min(100, ((annualRatePercent - INTEREST_MIN) / (INTEREST_MAX - INTEREST_MIN)) * 100));
    await setSliderByClick(this.page, '#loaninterestslider', percent);
    await this.page.waitForTimeout(500);
  }

  async setTenureBySliderTo(years: number): Promise<void> {
    await this.page.locator('#loanyears').check();
    await this.page.waitForTimeout(100);
    const percent = Math.max(0, Math.min(100, ((years - TENURE_YEARS_MIN) / (TENURE_YEARS_MAX - TENURE_YEARS_MIN)) * 100));
    await setSliderByClick(this.page, '#loantermslider', percent);
    await this.page.waitForTimeout(500);
  }

  async getLoanAmount(): Promise<number> {
    const raw = await this.loanAmountInput.inputValue();
    return parseIndianNumber(raw);
  }

  async getInterestRate(): Promise<number> {
    const raw = await this.interestRateInput.inputValue();
    return parseIndianNumber(raw);
  }

  async getTenureValue(): Promise<number> {
    const raw = await this.loanTermInput.inputValue();
    return parseIndianNumber(raw);
  }

  async isTenureInMonths(): Promise<boolean> {
    const moChecked = await this.page.locator('#loanmonths').isChecked();
    return !!moChecked;
  }

  async getTenureMonths(): Promise<number> {
    const value = await this.getTenureValue();
    const inMonths = await this.isTenureInMonths();
    return inMonths ? value : value * 12;
  }

  async getDisplayedEMI(): Promise<number> {
    const text = await this.displayedEMI.textContent();
    if (!text) throw new Error('EMI element empty');
    return parseIndianNumber(text.trim());
  }

  async getDisplayedTotalInterest(): Promise<number> {
    const text = await this.displayedTotalInterest.textContent();
    if (!text) throw new Error('Total Interest element empty');
    return parseIndianNumber(text.trim());
  }

  async getDisplayedTotalAmount(): Promise<number> {
    const text = await this.displayedTotalAmount.textContent();
    if (!text) throw new Error('Total Amount element empty');
    return parseIndianNumber(text.trim());
  }

  async waitForScheduleReady(): Promise<void> {
    await this.scheduleTable.waitFor({ state: 'visible', timeout: 15000 });
    await this.page.waitForTimeout(800);
  }

  /**
   * Set year format for schedule (calendar year or financial year).
   * @param calendarYear - true = Calendar Year wise, false = Financial Year wise
   */
  async setScheduleYearFormat(calendarYear: boolean): Promise<void> {
    await this.page.locator('#yearformat').selectOption(calendarYear ? 'calendaryear' : 'financialyear');
    await this.page.waitForTimeout(500);
  }


  async getScheduleTableData(): Promise<YearWiseScheduleRow[]> {
    const table = this.scheduleTable.locator('table');
    await table.waitFor({ state: 'visible', timeout: 5000 });
    const headerCells = await table.locator('thead th').allTextContents();
    const normalized = headerCells.map((h) => h.toLowerCase().replace(/\s+/g, ' ').trim());
    const idx = {
      year: normalized.findIndex((h) => h.includes('year')),
      principal: normalized.findIndex((h) => h.includes('principal')),
      interest: normalized.findIndex((h) => h.includes('interest')),
      totalPayment: normalized.findIndex((h) => h.includes('total') || h.includes('payment')),
      balance: normalized.findIndex((h) => h.includes('balance') || h.includes('outstanding')),
      loanPaid: normalized.findIndex((h) => h.includes('loan') || h.includes('paid') || h.includes('%')),
    };
    if (idx.year < 0 || idx.principal < 0 || idx.interest < 0) {
      throw new Error(`Schedule table columns not found. Headers: ${headerCells.join(' | ')}`);
    }
    const rows: YearWiseScheduleRow[] = [];
    const trs = table.locator('tbody tr');
    const count = await trs.count();
    for (let i = 0; i < count; i++) {
      const tds = trs.nth(i).locator('td');
      const cellCount = await tds.count();
      const get = (index: number) => (index >= 0 && index < cellCount ? tds.nth(index).textContent() : null);
      const yearRaw = await get(idx.year);
      if (!yearRaw?.trim()) continue;
      const year = yearRaw.trim();
      // Only year-level rows (skip month rows: Jan, Feb, etc.)
      if (!/^\d{4}$|^Year\s*\d+$/i.test(year) && !/^\d+$/.test(year)) continue;
      const principal = parseCell(await get(idx.principal));
      const interest = parseCell(await get(idx.interest));
      const totalPayment = idx.totalPayment >= 0 ? parseCell(await get(idx.totalPayment)) : principal + interest;
      const balance = idx.balance >= 0 ? parseCell(await get(idx.balance)) : 0;
      const loanPaidPercent = idx.loanPaid >= 0 ? parsePercent(await get(idx.loanPaid)) : 0;
      rows.push({ year, principal, interest, totalPayment, balance, loanPaidPercent });
    }
    return rows;
  }


  async getScheduleChartData(): Promise<YearWiseScheduleRow[]> {
    const result = await this.page.evaluate(() => {
      const win = window as Window & { Highcharts?: { charts: Array<{ xAxis?: Array<{ categories: string[] }>; series?: Array<{ name: string; data: Array<{ y: number }> }> }> } };
      const H = win.Highcharts;
      if (!H?.charts) return null;
      const charts = H.charts;
      let chart: (typeof charts)[0] | undefined;
      for (let i = 0; i < charts.length; i++) {
        const c = charts[i];
        if ((c?.series?.length ?? 0) >= 2 && c.xAxis?.[0]?.categories?.length) {
          chart = c;
          break;
        }
      }
      if (!chart?.xAxis?.[0]?.categories?.length || !chart.series?.length) return null;
      const categories = chart.xAxis[0].categories as string[];
      const series = chart.series;
      const principalData = series.find((s) => /principal/i.test(s.name))?.data ?? series[0]?.data;
      const interestData = series.find((s) => /interest/i.test(s.name))?.data ?? series[1]?.data;
      if (!principalData?.length || !interestData?.length) return null;
      const rows: Array<{ year: string; principal: number; interest: number; totalPayment: number; balance: number; loanPaidPercent: number }> = [];
      let runningBalance: number | null = null;
      const totalPrincipal = principalData.reduce((sum: number, d: { y: number }) => sum + (d.y ?? 0), 0);
      let paidSoFar = 0;
      for (let i = 0; i < categories.length; i++) {
        const principal = principalData[i]?.y ?? 0;
        const interest = interestData[i]?.y ?? 0;
        paidSoFar += principal;
        const totalPayment = principal + interest;
        const loanPaidPercent = totalPrincipal > 0 ? (paidSoFar / totalPrincipal) * 100 : 0;
        rows.push({
          year: String(categories[i]),
          principal,
          interest,
          totalPayment,
          balance: runningBalance ?? 0,
          loanPaidPercent,
        });
      }
      return rows;
    });
    if (!result?.length) return [];
    return result;
  }
}

function parseCell(text: string | null): number {
  if (text == null || !text.trim()) return 0;
  return parseIndianNumber(text.trim());
}

function parsePercent(text: string | null): number {
  if (text == null || !text.trim()) return 0;
  const cleaned = text.replace(/%/g, '').replace(/,/g, '').trim();
  const n = parseFloat(cleaned);
  return Number.isNaN(n) ? 0 : n;
}

export function parseIndianNumber(s: string): number {
  const cleaned = s.replace(/,/g, '').trim();
  const num = parseFloat(cleaned);
  if (Number.isNaN(num)) throw new Error(`Invalid number: ${s}`);
  return num;
}

