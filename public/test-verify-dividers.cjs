async function verifyDividers(page) {
  const dividerCount = await page.locator('.cinematic-section-divider').count();
  console.log('Divider count:', dividerCount);

  // Scroll to #program section
  await page.locator('#program').scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);

  // Scroll to divider
  const targetDivider = page.locator('#program + .cinematic-section-divider');
  await targetDivider.scrollIntoViewIfNeeded();
  await page.waitForTimeout(600);

  const dividerMetrics = await page.evaluate(() => {
    const d = document.querySelector('#program + .cinematic-section-divider');
    if (!d) return null;
    const line = d.querySelector('.divider-gold-line');
    const aura = d.querySelector('.divider-gold-aura');
    const gem = d.querySelector('.divider-gold-gem');
    const csLine = line ? window.getComputedStyle(line) : null;
    const csGem = gem ? window.getComputedStyle(gem) : null;
    return {
      lineOpacity: csLine?.opacity,
      lineTransform: csLine?.transform,
      gemOpacity: csGem?.opacity,
      gemTransform: csGem?.transform
    };
  });

  console.log('Divider metrics:', JSON.stringify(dividerMetrics));

  await page.screenshot({ path: '.playwright-cli/gold-divider-view.png', animations: 'disabled' });
  console.log('Screenshot saved to .playwright-cli/gold-divider-view.png');
}

module.exports = verifyDividers;
