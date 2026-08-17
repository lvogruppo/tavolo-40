import { chromium } from "playwright";

const baseUrl = process.env.PRACTICE_QA_URL || "http://127.0.0.1:3000/play";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

try {
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  await page.getByLabel("Pesca carta").click();
  await page.locator(".practice-hand button").first().click();
  await page.getByRole("button", { name: "Scarta", exact: true }).click();
  await page.locator(".table-notice p").filter({ hasText: "Sofia ha completato un turno." }).waitFor();

  await page.getByLabel("Prendi scarti").click();
  await page.locator(".table-notice p").filter({ hasText: "Hai raccolto l’intero monte degli scarti." }).waitFor();
  const discardCount = await page.locator(".pile-wrap").filter({ hasText: /Scarti · 0/ }).count();
  if (discardCount !== 1) throw new Error("Il pozzo non risulta vuoto dopo la raccolta.");
  await page.locator(".practice-hand button").first().click();
  await page.getByRole("button", { name: "Scarta", exact: true }).click();
  await page.locator(".table-notice p").filter({ hasText: "Carta scartata." }).waitFor();
  console.log(JSON.stringify({ passed: true, sequence: ["draw", "discard", "bots", "takeDiscardPile", "discard"] }));
} finally {
  await browser.close();
}
