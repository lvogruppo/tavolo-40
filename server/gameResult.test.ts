import { describe, expect, it } from "vitest";
import { determineWinningTeam } from "../shared/gameResult";

describe("multiplayer game result", () => {
  it("awards the result to team A when its score is higher", () => {
    expect(determineWinningTeam(180, 95)).toBe("a");
  });

  it("awards the result to team B when its score is higher", () => {
    expect(determineWinningTeam(70, 120)).toBe("b");
  });

  it("records a tie without a winning team", () => {
    expect(determineWinningTeam(100, 100)).toBeNull();
  });

  it("keeps score ordering valid when a team finishes below zero", () => {
    expect(determineWinningTeam(-45, -80)).toBe("a");
    expect(determineWinningTeam(-110, -30)).toBe("b");
  });
});
