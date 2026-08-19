import { describe, expect, it } from "vitest";
import { formatPrivateInviteExpiry, privateRulesCopy, privateRuleSummary } from "./privateRulesLocale";

describe("private rules locale", () => {
  it("provides all labels required by the private-table editor in every locale", () => {
    for (const locale of ["it", "en", "es", "pt"] as const) {
      expect(privateRulesCopy[locale].title).not.toHaveLength(0);
      expect(privateRulesCopy[locale].turnDuration).not.toHaveLength(0);
      expect(privateRulesCopy[locale].inviteExpiry).not.toHaveLength(0);
      expect(privateRulesCopy[locale].chat).not.toHaveLength(0);
      expect(privateRulesCopy[locale].archiveTable).not.toHaveLength(0);
      expect(privateRulesCopy[locale].archiveConfirm).not.toHaveLength(0);
      expect(privateRulesCopy[locale].archived).not.toHaveLength(0);
    }
  });

  it("formats singular and plural invite expiry values", () => {
    expect(formatPrivateInviteExpiry(24, "it")).toBe("1 giorno");
    expect(formatPrivateInviteExpiry(72, "it")).toBe("3 giorni");
  });

  it("builds a visible three-rule recap for invitees", () => {
    expect(privateRuleSummary({ turnDurationSeconds: 45, chatEnabled: false, inviteExpiryHours: 1 }, "en")).toEqual(["Turn duration: 45s", "Table chat: Disabled", "Invite expiry: 1 hour"]);
  });
});
