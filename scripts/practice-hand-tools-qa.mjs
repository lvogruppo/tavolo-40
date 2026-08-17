import { chromium } from "playwright";

const baseUrl = process.env.PRACTICE_QA_URL || "http://127.0.0.1:3000/play";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByLabel("Pesca carta").click();
  const hand = page.locator(".practice-hand button");
  await hand.nth(0).click();
  await hand.nth(2).click();
  await hand.nth(3).click();
  await page.locator(".meld-preview").getByText("Scala valida: puoi aprire il gioco.").waitFor();

  await hand.nth(0).click();
  await hand.nth(3).click();
  await page.getByRole("button", { name: "Manuale", exact: true }).click();
  const before = await hand.allTextContents();
  await page.getByRole("button", { name: "Sposta a destra", exact: true }).click();
  const after = await hand.allTextContents();
  if (before[1] === after[1]) throw new Error("Lo spostamento manuale non riordina la carta selezionata.");
  await page.locator(".meld-preview").getByText("Per chiudere servono pozzetto, Burraco e uno scarto naturale.").waitFor();
  console.log(JSON.stringify({ passed: true, sequence: ["draw", "preview-valid-run", "manual-move-right", "close-requirements"] }));
} finally {
  await browser.close();
}
