// Captures marketing screenshots of each tab into docs/screenshots/*.png.
// Uses the locally-installed Chrome via puppeteer-core (no Chromium download).
//
// Usage: start the app (npm run dev) then: node scripts/screenshots.mjs
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = join(__dirname, "..", "docs", "screenshots");
mkdirSync(outDir, { recursive: true });

const CHROME =
  process.env.CHROME_PATH ||
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE = process.env.BASE_URL || "http://localhost:3000";

const TABS = ["Markets", "Macro", "Risk", "Alerts", "Events"];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function clickTab(page, label) {
  await page.evaluate((lbl) => {
    const btn = [...document.querySelectorAll("nav button")].find((b) =>
      (b.textContent || "").includes(lbl),
    );
    if (btn) btn.click();
  }, label);
}

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: "new",
  args: ["--hide-scrollbars", "--force-color-profile=srgb"],
});
const page = await browser.newPage();
// iPhone-ish viewport at 2x for crisp images.
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true });
await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "dark" }]);

await page.goto(BASE, { waitUntil: "networkidle2" });
await sleep(1500); // let live data + animations settle

for (const tab of TABS) {
  await clickTab(page, tab);
  await sleep(1200); // panel transition + chart animation
  const file = join(outDir, `${tab.toLowerCase()}.png`);
  await page.screenshot({ path: file });
  console.log("saved", file);
}

await browser.close();
console.log("done");
