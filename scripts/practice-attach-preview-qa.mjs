import { chromium } from "playwright";

const baseUrl = process.env.PRACTICE_QA_URL || "http://127.0.0.1:3000/play";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByLabel("Pesca carta").click();
  const hand = page.locator(".practice-hand button");
  await hand.nth(0).click();
  await hand.nth(1).click();
  await hand.nth(2).click();
  await page.getByRole("button", { name: "Apri gioco", exact: true }).click();
  await page.locator(".meld-group").click();

  await page.locator(".practice-hand button").first().click();
  await page.locator(".meld-preview").getByText("Attacco valido: puoi aggiungere le carte alla scala scelta.").waitFor();
  await page.getByRole("button", { name: "Attacca", exact: true }).click();
  await page.waitForFunction(() => document.querySelectorAll(".meld-group .game-card").length === 4);
  if (await page.locator(".meld-group .game-card").count() !== 4) throw new Error("L’attacco valido non ha esteso la combinazione.");

  await page.locator(".practice-hand button").nth(3).click();
  await page.locator(".meld-preview").getByText("Attacco non valido: le carte non estendono la scala scelta.").waitFor();
  if (await page.getByRole("button", { name: "Attacca", exact: true }).isEnabled()) throw new Error("L’attacco non valido non è bloccato.");
  console.log(JSON.stringify({ passed: true, sequence: ["open-meld", "target-meld", "valid-attach-preview", "attach", "invalid-attach-preview"] }));
} finally {
  await browser.close();
}
