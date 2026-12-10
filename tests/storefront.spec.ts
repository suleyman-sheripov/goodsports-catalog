import { expect, test } from '@playwright/test';

test('loads the home page and changes each campaign with its own image and action', async ({ page }) => {
  await page.goto('./');
  const slides = page.locator('.hero-options button');
  const banner = page.locator('.hero-banner');
  await expect(slides).toHaveCount(4);
  await page.evaluate(() => document.fonts.ready);
  const initialHeight = await banner.evaluate(element => element.getBoundingClientRect().height);
  for (const [index, title, image] of [
    [0, 'Играй в своём', 'football'],
    [1, 'Футзалки', 'futsal'],
    [2, 'Ищете надёжного поставщика?', 'dealers'],
    [3, 'Экипировка команд под ключ', 'teams'],
  ] as const) {
    await slides.nth(index).click();
    await expect(slides.nth(index)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(title);
    await expect(page.locator('#hero-photo')).toHaveAttribute('src', `media/banner-${image}.webp`);
    await expect.poll(() => page.locator('#hero-photo').evaluate((photo: HTMLImageElement) => photo.naturalWidth)).toBeGreaterThan(0);
    expect(await banner.evaluate(element => element.getBoundingClientRect().height)).toBe(initialHeight);
  }
  await expect(page.locator('.quick-grid a')).toHaveCount(6);
  await expect(page.locator('.product-row .card')).toHaveCount(13);
});

test('opens the catalog from the header and sorts a category', async ({ page }, testInfo) => {
  await page.goto('./');
  const item = page.locator('.browse-item[data-browse=men]');
  if (testInfo.project.name === 'mobile') await item.getByRole('button').tap();
  else await item.hover();
  await expect(page.locator('#browse-panel')).toBeVisible();
  await expect(page.locator('.browse-footer a')).toHaveText('Показать все');
  await page.goto('?category=futzalki');
  await expect(page.locator('.product-grid .card').first()).toBeVisible();
  await page.locator('#sort-products').selectOption('low');
  const prices = await page.locator('.card-price').allTextContents();
  const values = prices.map(price => Number(price.replace(/[^\d,]/g, '').replace(',', '.'))).filter(Boolean);
  expect(values.length).toBeGreaterThan(1);
  expect(values).toEqual([...values].sort((a, b) => a - b));
});

test('preserves product links, gallery, sizes, and favorites across routes', async ({ page }) => {
  await page.goto('./');
  await page.locator('.card-image[href*="FN4191001-000-WOM"]').click();
  await expect(page).toHaveURL(/\?product=FN4191001-000-WOM/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ветровка Windbreaker Black');
  const original = await page.locator('#product-photo').getAttribute('src');
  await page.getByRole('button', { name: 'Фото 2', exact: true }).click();
  await expect(page.locator('#product-photo')).not.toHaveAttribute('src', original!);
  await page.getByRole('button', { name: 'XS', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Размер XS выбран');
  await page.locator('.product-save').click();
  await expect(page.locator('.product-save')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('?saved=1');
  await expect(page.locator('.product-grid .card')).toHaveCount(1);
  await page.locator('.product-grid .favorite').click();
  await expect(page.getByText('Список пока пуст')).toBeVisible();
});
