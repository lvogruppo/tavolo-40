import { describe, expect, it } from "vitest";
import { createDemoState, drawCard } from "./classicPairs";
import { TURN_DURATION_OPTIONS, TURN_DURATION_SECONDS, canSelectPracticeCards, expirePracticeTurn, formatTurnSeconds, isUrgentTurn } from "./practiceDynamics";

describe("practice dynamics", () => {
  it("formats a bounded turn countdown", () => {
    expect(formatTurnSeconds(TURN_DURATION_SECONDS)).toBe("01:00");
    expect(formatTurnSeconds(7)).toBe("00:07");
    expect(formatTurnSeconds(-2)).toBe("00:00");
    expect(formatTurnSeconds(99)).toBe("01:00");
    expect(formatTurnSeconds(90, 90)).toBe("01:30");
    expect(TURN_DURATION_OPTIONS).toEqual([30, 45, 60, 90]);
  });

  it("flags only the final ten seconds as urgent", () => {
    expect(isUrgentTurn(11)).toBe(false);
    expect(isUrgentTurn(10)).toBe(true);
    expect(isUrgentTurn(0)).toBe(true);
  });

  it("allows cards to be prepared before drawing but never during another player turn", () => {
    expect(canSelectPracticeCards(true, "choose")).toBe(true);
    expect(canSelectPracticeCards(true, "play")).toBe(true);
    expect(canSelectPracticeCards(false, "choose")).toBe(false);
    expect(canSelectPracticeCards(true, "complete")).toBe(false);
  });

  it("draws and discards deterministically when time expires in choice phase", () => {
    const state = createDemoState();
    const next = expirePracticeTurn(state);
    expect(next.activePosition).toBe("east");
    expect(next.discardPile.length).toBe(state.discardPile.length + 1);
    expect(next.drawPile.length).toBe(state.drawPile.length - 1);
  });

  it("discards without drawing when time expires in play phase", () => {
    const state = drawCard(createDemoState());
    const next = expirePracticeTurn(state);
    expect(next.activePosition).toBe("east");
    expect(next.discardPile.length).toBe(state.discardPile.length + 1);
    expect(next.drawPile.length).toBe(state.drawPile.length);
  });
});
