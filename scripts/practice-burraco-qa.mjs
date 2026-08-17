import { chromium } from "playwright";

const baseUrl = process.env.PRACTICE_QA_URL || "http://127.0.0.1:3000/play";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByLabel("Pesca carta").click();
  const hand = page.locator(".practice-hand button");
  for (let index = 0; index < 7; index += 1) await hand.nth(index).click();
  await page.locator(".meld-preview").getByText("Scala valida: puoi aprire il gioco.").waitFor();
  await page.getByRole("button", { name: "Apri gioco", exact: true }).click();
  await page.locator(".burraco-state").getByText("Burraco").waitFor();
  console.log(JSON.stringify({ passed: true, sequence: ["draw", "select-7", "preview-valid-run", "open-meld", "burraco-visible"] }));
} finally {
  await browser.close();
}
