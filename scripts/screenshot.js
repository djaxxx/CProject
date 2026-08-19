const puppeteer = require('puppeteer');
const path = require('path');

(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  
  // Set viewport to a narrower size so it fits perfectly on A4 PDF without being cut off
  await page.setViewport({ width: 1000, height: 900 });

  console.log('Navigating to http://localhost:3000/monitoring');
  await page.goto('http://localhost:3000/monitoring', { waitUntil: 'networkidle0' });

  // Wait a bit for animations/graphs to settle
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Hide the Next.js error overlay if it exists
  await page.evaluate(() => {
    const nextjsOverlay = document.querySelector('nextjs-portal');
    if (nextjsOverlay) {
      nextjsOverlay.remove();
    }
  });

  const outputPath = path.join(__dirname, '../../Mémoire/monitoring_scalability.png');
  await page.screenshot({ path: outputPath, fullPage: true });

  console.log('Screenshot saved to', outputPath);
  await browser.close();
})();
