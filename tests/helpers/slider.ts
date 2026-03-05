import { Page } from '@playwright/test';

/**
 * Drag a slider by moving its handle horizontally.
 * Use this when the slider has a draggable handle (e.g. jQuery UI: .ui-slider-handle, noUiSlider: .noUi-handle).
 *
 * @param page - Playwright page
 * @param handleSelector - CSS selector for the slider handle (the thumb you drag)
 * @param options - offsetX: pixels to move (positive = right, negative = left); steps: mouse move steps for smooth drag
 */
export async function dragSliderHandle(
  page: Page,
  handleSelector: string,
  options: { offsetX: number; steps?: number } = { offsetX: 100, steps: 10 }
): Promise<void> {
  const handle = page.locator(handleSelector).first();
  await handle.waitFor({ state: 'visible', timeout: 5000 });
  const box = await handle.boundingBox();
  if (!box) throw new Error(`Slider handle not found or not visible: ${handleSelector}`);

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  const steps = options.steps ?? 10;

  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  await page.mouse.move(centerX + options.offsetX, centerY, { steps });
  await page.mouse.up();
}

/**
 * Set slider value by clicking on the track at a percentage (0–100).
 * Use when the slider moves to the click position (e.g. many range sliders).
 *
 * @param page - Playwright page
 * @param trackSelector - CSS selector for the slider track (the full bar, not the handle)
 * @param percent - 0 to 100, where to click on the track
 */
export async function setSliderByClick(
  page: Page,
  trackSelector: string,
  percent: number
): Promise<void> {
  const track = page.locator(trackSelector).first();
  await track.waitFor({ state: 'visible', timeout: 5000 });
  const box = await track.boundingBox();
  if (!box) throw new Error(`Slider track not found: ${trackSelector}`);

  const x = box.x + (box.width * percent) / 100;
  const y = box.y + box.height / 2;
  await page.mouse.click(x, y);
}
