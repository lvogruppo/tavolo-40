import { chromium } from "playwright";

const baseUrl = process.env.PRIVATE_LOBBY_QA_URL || "http://127.0.0.1:3000/lobby";
const browser = await chromium.launch({ executablePath: "/usr/bin/chromium", headless: true, args: ["--no-sandbox"] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const qaUser = { id: 9191, openId: "qa-private-lobby", name: "QA Host", email: "qa@example.test", loginMethod: "email", role: "user", createdAt: "2026-08-19T00:00:00.000Z", updatedAt: "2026-08-19T00:00:00.000Z", lastSignedIn: "2026-08-19T00:00:00.000Z" };
const qaPrivateTable = { id: "qa-private-table", invitationToken: "REp-YngTPRWwDUMiEHFm_PQxFiESh8lB", invitationExpiresAt: Date.now() + 60_000, privateRules: { turnDurationSeconds: 60, chatEnabled: true, inviteExpiryHours: 168, tableName: "Mano di prova", tableDescription: "Tavolo privato per una mano Classic Pairs con invito." } };

try {
  await page.route("**/api/trpc/**", async route => {
    const path = new URL(route.request().url()).pathname.split("/api/trpc/")[1] ?? "";
    const procedures = path.split(",");
    const body = procedures.map(procedure => {
      if (procedure === "auth.me") return { result: { data: { json: qaUser } } };
      if (procedure === "tables.myPrivate") return { result: { data: { json: [qaPrivateTable] } } };
      if (procedure === "tables.listPublic") return { result: { data: { json: [] } } };
      return { result: { data: { json: null } } };
    });
    await route.fulfill({ contentType: "application/json", body: JSON.stringify(body) });
  });
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  const fixture = page.locator(".private-table-list");
  const url = fixture.locator(".private-invite-url");
  const actions = fixture.locator("article > div:last-child");
  const [urlBox, actionBox, fixtureBox, urlStyle] = await Promise.all([url.boundingBox(), actions.boundingBox(), fixture.boundingBox(), url.evaluate(element => getComputedStyle(element).textOverflow)]);
  if (!urlBox || !actionBox || !fixtureBox) throw new Error("La scheda privata non è stata resa nel viewport mobile.");
  if (urlStyle !== "ellipsis") throw new Error("L’URL invito non usa il troncamento mobile previsto.");
  if (urlBox.x + urlBox.width > actionBox.x - 4) throw new Error("URL e azioni del tavolo privato si sovrappongono su mobile.");
  if (fixtureBox.width > 390) throw new Error("La scheda privata eccede il viewport mobile.");
  console.log(JSON.stringify({ passed: true, viewport: "390x844", urlTextOverflow: urlStyle, fixtureWidth: Math.round(fixtureBox.width) }));
} finally {
  await browser.close();
}
