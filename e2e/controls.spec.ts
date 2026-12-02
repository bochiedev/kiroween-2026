import { expect, test } from '@playwright/test';
import { openSection, press } from './helpers';

test('controls work by keyboard and show visible focus', async ({ page }) => {
  await page.goto('/lab?mode=digital');
  await expect(page.getByRole('heading', { name: 'PaperFault Lab' })).toBeVisible();
  await press(page, 'Send an order');
  await expect(page.getByLabel('Queue contents')).toContainText('order-1');
  const outline = await page.evaluate(() => getComputedStyle(document.activeElement as Element).outlineStyle);
  expect(outline).not.toBe('none');
  await openSection(page, 'Manual controls');
  await press(page, 'Submit order');
  await press(page, 'Take Database down', 'Space');
  await expect(page.getByTestId('status-database')).toContainText('DOWN');
  await press(page, 'Restore Database');
  await expect(page.getByTestId('status-database')).toContainText('UP');
  await press(page, 'Advance one tick');
  await press(page, 'Reset lab');
  await expect(page.getByTestId('queue-empty')).toBeVisible();
});

test('reset stops Play and no stale tick changes the fresh lab', async ({ page }) => {
  await page.goto('/lab?mode=digital');
  await expect(page.getByRole('heading', { name: 'PaperFault Lab' })).toBeVisible();
  await page.getByRole('button', { name: 'Send an order' }).click();
  const play = page.getByRole('button', { name: 'Play' });
  await play.click();
  await expect(page.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'true');
  await openSection(page, 'Manual controls');
  await page.getByRole('button', { name: 'Reset lab' }).click();
  await expect(page.getByTestId('queue-empty')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play' })).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(2500);
  await expect(page.getByTestId('queue-empty')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Play' })).toHaveAttribute('aria-pressed', 'false');
});
