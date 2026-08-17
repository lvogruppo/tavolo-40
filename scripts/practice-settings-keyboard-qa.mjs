import { chromium } from "playwright";

const baseUrl = process.env.PRACTICE_QA_URL || "http://127.0.0.1:3000/play";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const activeLabel = () => page.evaluate(() => document.activeElement?.getAttribute("aria-label") || document.activeElement?.textContent?.trim());

try {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  if ((await activeLabel()) !== "Impostazioni") throw new Error("La tabulazione non raggiunge Impostazioni.");
  await page.keyboard.press("Enter");
  await page.locator("#practice-settings").waitFor();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  if ((await activeLabel()) !== "30 secondi45 secondi60 secondi90 secondi") throw new Error("La tabulazione non raggiunge il selettore durata.");
  await page.keyboard.press("ArrowDown");
  if (await page.locator("#turn-duration").inputValue() !== "90") throw new Error("La tastiera non aggiorna la durata a 90 secondi.");
  await page.getByText("01:30", { exact: true }).waitFor();
  const reducedMotion = await page.evaluate(() => {
    const panel = document.querySelector(".practice-settings");
    if (!panel) return false;
    const style = getComputedStyle(panel);
    return parseFloat(style.animationDuration) <= 0.01 && parseFloat(style.transitionDuration) <= 0.01;
  });
  if (!reducedMotion) throw new Error("Il pannello impostazioni non rispetta il movimento ridotto.");
  console.log(JSON.stringify({ passed: true, sequence: ["Tab×3", "Enter", "Tab×2", "ArrowDown"], reducedMotion }));
} finally {
  await browser.close();
}
