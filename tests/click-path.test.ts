import { test, expect, type Page } from '@playwright/test';

interface TestMapHook {
  map: unknown;
  selectBlockByIndex: (index: number) => Promise<void>;
}

declare global {
  interface Window {
    __CURBCAST_MAP__?: TestMapHook;
  }
}

test.describe('CurbCast Click Path', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:3000');
    // Wait for map to load
    await page.waitForSelector('[role="application"][aria-label="Kingsbridge parking map"]', { timeout: 30000 });
    await page.waitForTimeout(3000); // Wait for map tiles to load
    // Wait for test hook
    await page.waitForFunction(() => window.__CURBCAST_MAP__ !== undefined, { timeout: 10000 });
  });

  async function selectFirstBlock(page: Page) {
    const result = await page.evaluate(async () => {
      const testHook = window.__CURBCAST_MAP__;
      if (testHook && testHook.selectBlockByIndex) {
        const map = testHook.map as { getSource: (id: string) => unknown };
        const source = map.getSource('blocks');
        const data = await (source as { getData: () => Promise<GeoJSON.FeatureCollection> }).getData();
        // Return a summary of the data
        const summary = {
          type: data.type,
          featureCount: data.features?.length,
          firstFeature: data.features?.[0] ? {
            type: data.features[0].type,
            properties: data.features[0].properties,
            geometry: data.features[0].geometry?.type
          } : null
        };
        // Select index 1 (Broadway & W 232nd St) for consistent testing
        await testHook.selectBlockByIndex(1);
        return { success: true, ...summary };
      }
      return { success: false };
    });
    console.log('selectFirstBlock result:', JSON.stringify(result, null, 2));
    await page.waitForTimeout(1500);
  }

  test('Step 1: Map loads with colored blocks and disclaimer', async ({ page }) => {
    // Check for step indicator (first dot blue)
    await expect(page.locator('.bg-blue-600').first()).toBeVisible();
    
    // Check for disclaimer
    await expect(page.locator('text=Estimates from time of day and ticket history, not live counts')).toBeVisible();
    
    // Check for map container
    await expect(page.locator('[aria-label="Kingsbridge parking map"]')).toBeVisible();
    
    // Take screenshot
    await page.screenshot({ path: '01-map.png', fullPage: true });
  });

  test('Step 2: Tap a block - sheet shows details', async ({ page }) => {
    // Click on the first block using the test hook
    await selectFirstBlock(page);
    
    // Check for bottom sheet with block details
    await expect(page.locator('text=Broadway')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=W 232nd St')).toBeVisible();
    await expect(page.locator('p:has-text("$")').first()).toBeVisible();
    await expect(page.locator('text=Meter Hours')).toBeVisible();
    await expect(page.locator('text=Time Limit')).toBeVisible();
    await expect(page.locator('text=Parking Sign Rules')).toBeVisible();
    await expect(page.locator('text=Why:')).toBeVisible();
    
    // Take screenshot
    await page.screenshot({ path: '02-block-detail.png', fullPage: true });
  });

  test('Step 3: Enter destination and arrival time', async ({ page }) => {
    // Click on a block first to get to step 2
    await selectFirstBlock(page);
    
    // Click "Park here" button in the sheet
    await page.click('button:has-text("Park here")');
    await page.waitForTimeout(1000);
    
    // Check for destination input sheet
    await expect(page.locator('text=Where are you going?')).toBeVisible();
    await expect(page.locator('text=Arrival time')).toBeVisible();
    await expect(page.locator('text=Use current location')).toBeVisible();
    
    // Take screenshot
    await page.screenshot({ path: '03-destination.png', fullPage: true });
  });

  test('Step 4: Ranked results with top pick highlighted', async ({ page }) => {
    // Click on a block first
    await selectFirstBlock(page);
    
    // Click "Park here" to go to destination input
    await page.click('button:has-text("Park here")');
    await page.waitForTimeout(1000);
    
    // Click "Use current location" button
    await page.click('button:has-text("Use current location")');
    await page.waitForTimeout(500);
    
    // Click "Park here" in destination sheet
    await page.click('button:has-text("Park here")');
    await page.waitForTimeout(4000);
    
    // Check for results sheet
    await expect(page.locator('text=Top picks near')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('span:has-text("TOP PICK")')).toBeVisible();
    await expect(page.locator('text=min walk').first()).toBeVisible();
    
    // Take screenshot
    await page.screenshot({ path: '04-results.png', fullPage: true });
  });

  test('Step 5: Top pick details with walk time, cost, and rules', async ({ page }) => {
    // Click on a block first
    await selectFirstBlock(page);
    
    // Click "Park here" to go to destination input
    await page.click('button:has-text("Park here")');
    await page.waitForTimeout(1000);
    
    // Click "Use current location"
    await page.click('button:has-text("Use current location")');
    await page.waitForTimeout(500);
    
    // Click "Park here" in destination sheet
    await page.click('button:has-text("Park here")');
    await page.waitForTimeout(4000);
    
    // Click on "View details" for top pick
    await expect(page.locator('button:has-text("View details")')).toBeVisible({ timeout: 10000 });
    await page.click('button:has-text("View details")');
    await page.waitForTimeout(2000);
    
    // Check for top pick sheet
    await expect(page.locator('span:has-text("TOP PICK")')).toBeVisible({ timeout: 10000 });
    await expect(page.locator('text=Estimated cost')).toBeVisible();
    await expect(page.locator('text=Rules to watch')).toBeVisible();
    await expect(page.locator('text=Walk').first()).toBeVisible();
    await expect(page.locator('text=Why this block?')).toBeVisible();
    
    // Take screenshot
    await page.screenshot({ path: '05-top-pick.png', fullPage: true });
  });
});