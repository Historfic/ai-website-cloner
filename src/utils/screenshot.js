import { chromium } from "playwright";
import { writeFile } from "fs/promises";
import path from "path";

export async function renderHTML(html, filename = `screenshot-${Date.now()}.png`) {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.setContent(html, { waitUntil: "networkidle" });

  const outputPath = path.resolve("screenshots", filename);
  await page.screenshot({ path: outputPath, fullPage: true });

  await browser.close();

  return outputPath;
}
