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

// L3-16896: a click on a field that holds a picked country used to leave the caret in its text, so the next
// keystrokes were added to it ("+44France") and the list came up empty. Only real pointer and key events show
// where a browser puts the caret: fill() and clear() replace the text themselves.
for (const { mode, story, field, picked, option } of [
  {
    mode: 'country',
    story: 'combo-box-variant',
    field: 'country-picker-countryName-input',
    picked: 'United States',
    option: 'France',
  },
  {
    mode: 'phone',
    story: 'combo-box-variant-phone-code',
    field: 'country-picker-phoneCountryCode-input',
    picked: '+44',
    option: 'France +33',
  },
]) {
  test(`typing after a click replaces the picked value in the combobox CountryPicker, ${mode} mode`, async ({
    page,
  }) => {
    await page.goto(`/?path=/story/patterns-countrypicker--${story}`);
    const doc = page.frameLocator('main iframe').first();
    const input = doc.getByTestId(field);
    await expect(input).toHaveValue(picked);

    await input.click();
    await expect(doc.getByRole('option', { name: 'Hong Kong' })).toBeVisible();
    await page.keyboard.type('France');

    await expect(input).toHaveValue('France');
    await expect(doc.getByRole('option')).toHaveCount(1);

    await doc.getByRole('option', { name: option }).click();
    await expect(input).toHaveValue(mode === 'phone' ? '+33' : 'France');
  });

  // The field keeps focus and its selected text after Escape, so the second press lands on a selection.
  // Chromium 147 collapsed that to a caret after the click event ("+4fra4"); Chromium 158 does not, so on a
  // newer browser this passes with or without the fix and the ComboBox unit test is what holds it.
  test(`typing after a click on the focused field replaces the picked value, ${mode} mode`, async ({ page }) => {
    await page.goto(`/?path=/story/patterns-countrypicker--${story}`);
    const doc = page.frameLocator('main iframe').first();
    const input = doc.getByTestId(field);

    await input.click();
    await expect(doc.getByRole('option', { name: 'Hong Kong' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(doc.getByRole('option')).toHaveCount(0);

    await input.click();
    await expect(doc.getByRole('option', { name: 'Hong Kong' })).toBeVisible();
    await page.keyboard.type('fra');

    await expect(input).toHaveValue('fra');
    await expect(doc.getByRole('option', { name: option })).toBeVisible();
  });
}
