export const AMOUNT_TOLERANCE = 1;

export const PERCENT_TOLERANCE = 0.5;

/** Inputs for "Set values using sliders only" */
export const SLIDER_SCHEDULE_TEST = {
  principal: 23_00_000,
  ratePercent: 12,
  tenureYears: 10,
} as const;

/** Inputs for "Download Excel schedule" test. Must match fixtures/loan_amortization_schedule.csv. */
export const DOWNLOAD_EXCEL_TEST = {
  principal: 10_00_000,
  ratePercent: 6,
  tenureYears: 15,
} as const;
