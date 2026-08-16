import { describe, expect, it } from "vitest";
import { languageOptionLabels } from "@/components/LanguageSwitcher";
import { practiceCopy } from "@/lib/practiceLocale";
import { localeDictionaries, supportedLocales } from "./LocaleContext";

describe("catalogo di localizzazione", () => {
  it("espone le etichette condivise della preview e della navigazione in tutte le lingue supportate", () => {
    for (const locale of supportedLocales) {
      const copy = localeDictionaries[locale];
      expect(copy.board.discard).toBeTruthy();
      expect(copy.board.pile).toBeTruthy();
      expect(copy.board.reserve).toBeTruthy();
      expect(copy.nav.play).toBeTruthy();
      expect(copy.nav.leaderboard).toBeTruthy();
      expect(copy.profile.save).toBeTruthy();
      expect(languageOptionLabels[locale]).toMatch(/^[A-Z]{2}$/);
      expect(practiceCopy[locale].you).toBeTruthy();
      expect(practiceCopy[locale].partner).toBeTruthy();
      expect(practiceCopy[locale].cards).toBeTruthy();
    }
  });
});
