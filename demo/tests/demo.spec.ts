import { expect, test } from '@playwright/test';

test('persists individual and combined changes across reloads', async ({ page }) => {
  await page.goto('/');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const stored = () => page.evaluate(() => JSON.parse(localStorage.globalStorage));
  await expect(button('1')).toHaveAttribute('aria-pressed', 'true');
  await button('2').click();
  await button('Green').click();
  await page.reload();
  await expect(button('2')).toHaveAttribute('aria-pressed', 'true');
  await expect(button('Green')).toHaveAttribute('aria-pressed', 'true');

  await expect(page.getByRole('img', { name: '2, Green. Saved' })).toBeVisible();

  await button('Remove number').click();
  await expect.poll(stored).toEqual({ color: 'Green' });
  await button('Remove color').click();
  await page.reload();
  await expect(button('Remove number')).toBeDisabled();
  await expect(button('Remove color')).toBeDisabled();
  expect(await stored()).toEqual({});

  await button('Set 4 & Black').click();
  await expect(button('Set 4 & Black')).toHaveAttribute('aria-pressed', 'true');
  await button('Storage inspector').click();
  await expect(page.getByText(/"buttonSelected": 4/)).toContainText('"color": "Black"');
  expect(await stored()).toEqual({ buttonSelected: 4, color: 'Black' });
  await button('Storage inspector').click();
  await expect(button('Storage inspector')).toHaveAttribute('aria-expanded', 'false');
});

test('preserves unreadable data until the user chooses to delete it', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Saved').waitFor();
  await page.evaluate(() => localStorage.setItem('globalStorage', '{bad'));
  await page.reload();
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByRole('alert')).toHaveText('Could not load saved state.');
  expect(await page.evaluate(() => localStorage.globalStorage)).toBe('{bad');
  await page.getByRole('button', { name: 'Delete demo record' }).click();
  await expect(page.getByText('Saved')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('globalStorage'))).toBeNull();
});

test('keeps the previous selection when a write fails and lets the user retry', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByText('Saved').waitFor();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      Storage.prototype.setItem = original;
      throw new Error('Storage full');
    };
  });
  const blue = page.getByRole('button', { name: 'Blue' });
  await blue.click();
  await expect(page.getByRole('alert')).toContainText('Could not save');
  await expect(page.getByText('Saved')).toHaveCount(0);
  await expect(blue).toHaveAttribute('aria-pressed', 'false');
  await blue.click();
  await expect(blue).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('reads the original demo format without replacing the stored record', async ({ page }) => {
  const legacy = { buttonSelected: 'No', color: 'Red' };
  await page.addInitScript((record) => {
    localStorage.setItem('globalStorage', JSON.stringify(record));
  }, legacy);
  await page.goto('/');
  await expect(page.getByText('–')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Red' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  expect(await page.evaluate(() => JSON.parse(localStorage.globalStorage))).toEqual(legacy);
});
