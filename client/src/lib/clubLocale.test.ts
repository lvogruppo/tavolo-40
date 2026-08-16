import { describe, expect, it } from "vitest";
import { supportedLocales } from "@/contexts/LocaleContext";
import { clubCopy } from "./clubLocale";

describe("feedback Club localizzati", () => {
  it("fornisce esiti e fallback non tecnici per ogni lingua supportata", () => {
    for (const locale of supportedLocales) {
      const copy = clubCopy[locale];
      expect(copy.membershipUpdated).toBeTruthy();
      expect(copy.roleUpdated).toBeTruthy();
      expect(copy.ownershipTransferred).toBeTruthy();
      expect(copy.actionFailed).toBeTruthy();
      expect(copy.leave).toBeTruthy();
    }
  });
});
