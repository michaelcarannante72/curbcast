import { test, expect } from '@playwright/test';

interface TestMapHook {
  map: unknown;
  selectBlockByIndex: (index: number) => Promise<void>;
}

declare global {
  interface Window {
    __CURBCAST_MAP__?: TestMapHook;
  }
}

test('Record demo video - full click path', async ({ page }) => {
  // Start recording video
  await page.goto('http://localhost:3000');
  
  // Wait for map to load
  await page.waitForSelector('[role="application"][aria-label="Kingsbridge parking map"]', { timeout: 30000 });
  await page.waitForTimeout(3000);
  await page.waitForFunction(() => window.__CURBCAST_MAP__ !== undefined, { timeout: 10000 });
  
  // Step 1: Map loads
  await page.waitForTimeout(1000);
  
  // Step 2: Select a block
  await page.evaluate(async () => {
    const testHook = window.__CURBCAST_MAP__;
    if (testHook && testHook.selectBlockByIndex) {
      await testHook.selectBlockByIndex(1);
    }
  });
  await page.waitForTimeout(2000);
  
  // Step 3: Click "Park here" to go to destination input
  await page.click('button:has-text("Park here")');
  await page.waitForTimeout(1000);
  
  // Step 4: Use current location
  await page.click('button:has-text("Use current location")');
  await page.waitForTimeout(500);
  
  // Step 5: Click "Park here" in destination sheet
  await page.click('button:has-text("Park here")');
  await page.waitForTimeout(4000);
  
  // Step 6: Click "View details" for top pick
  await expect(page.locator('button:has-text("View details")')).toBeVisible({ timeout: 10000 });
  await page.click('button:has-text("View details")');
  await page.waitForTimeout(2000);
  
  // Final pause to show the top pick sheet
  await page.waitForTimeout(3000);
});