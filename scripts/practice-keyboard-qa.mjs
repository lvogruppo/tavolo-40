import { chromium } from "playwright";

const baseUrl = process.env.PRACTICE_QA_URL || "http://127.0.0.1:3000/play";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  headless: true,
  args: ["--no-sandbox"],
});

const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const activeLabel = () => page.evaluate(() => {
  const active = document.activeElement;
  return active?.getAttribute("aria-label") || active?.textContent?.trim();
});

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.keyboard.press("Tab");
  if ((await activeLabel()) !== "Tavolo 40") throw new Error("Il primo Tab non focalizza il ritorno a Tavolo 40.");
  await page.keyboard.press("Tab");
  if ((await activeLabel()) !== "Regole") throw new Error("Il secondo Tab non focalizza Regole.");
  await page.keyboard.press("Tab");
  if ((await activeLabel()) !== "Reimposta") throw new Error("Il terzo Tab non focalizza Reimposta.");
  await page.keyboard.press("Tab");
  if ((await activeLabel()) !== "Pesca carta") throw new Error("Il quarto Tab non focalizza Pesca carta.");
  await page.keyboard.press("Enter");
  await page.locator(".table-notice p").filter({ hasText: "Carta pescata." }).waitFor();

  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  const cardLabel = await activeLabel();
  if (!cardLabel || !/[♣♦♥♠★]/.test(cardLabel)) throw new Error("La tabulazione non raggiunge la prima carta della mano.");
  await page.keyboard.press("Enter");
  await page.locator(".hand-toolbar > span").filter({ hasText: "1 selezionate" }).waitFor();
  await page.keyboard.press("Shift+Tab");
  if ((await activeLabel()) !== "Scarta") throw new Error("Shift+Tab dalla carta selezionata non focalizza Scarta.");
  await page.keyboard.press("Space");
  await page.locator(".table-notice p").filter({ hasText: "Carta scartata." }).waitFor();

  console.log(JSON.stringify({ passed: true, sequence: ["Tab", "Tab", "Tab", "Tab", "Enter", "Tab×4", "Enter", "Shift+Tab", "Space"] }));
} finally {
  await browser.close();
}
