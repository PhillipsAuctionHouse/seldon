import { test, expect } from '@playwright/test';

// L3-16596: real pointer events let React re-render between window mousedown listeners,
// which jsdom/user-event dispatchEvent cannot reproduce.
const STORY = '/?path=/story/components-combobox--multiple-combo-boxes';

test('closes the open ComboBox on the first outside click when another ComboBox has a value', async ({ page }) => {
  await page.goto(STORY);
  const doc = page.frameLocator('main iframe').first();

  await doc.getByTestId('birth-year-combo-box-dropdown').click();
  const content = doc.locator('#birth-year-combo-box-content');
  await expect(content).toBeVisible();

  await doc.getByTestId('seldon-outside-target').click();
  await expect(content).toHaveCount(0);
});

// L3-16896: a Modal cancels wheel scrolling outside its own element, and the ComboBox list renders in a portal
// outside it. jsdom has no scrolling, so only a real wheel event shows whether the list still scrolls.
test('scrolls the country list with the wheel when the combobox CountryPicker is inside a Modal', async ({ page }) => {
  await page.goto('/?path=/story/patterns-countrypicker--combo-box-variant-in-modal');
  const doc = page.frameLocator('main iframe').first();

  await doc.getByRole('button', { name: 'Edit address' }).click();
  await doc.getByTestId('country-picker-countryName-input').click();
  await expect(doc.getByRole('option', { name: 'Hong Kong' })).toBeVisible();
  // The list is not a second dialog on top of the Modal
  await expect(doc.getByRole('dialog')).toHaveCount(1);

  const list = doc.locator('.seldon-combo-box__list');
  await list.hover();
  await page.mouse.wheel(0, 400);

  await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});
