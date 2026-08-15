import { describe, expect, it } from "vitest";
import { canChangeClubRoles, canLeaveClub, canManageClubChallenges, canTransferClubOwnership } from "../shared/clubPermissions";

describe("Club permissions", () => {
  it("allows only owner and officer to manage Club challenges", () => {
    expect(canManageClubChallenges("owner")).toBe(true);
    expect(canManageClubChallenges("officer")).toBe(true);
    expect(canManageClubChallenges("member")).toBe(false);
  });

  it("preserves owner safeguards for leaving and ownership actions", () => {
    expect(canLeaveClub("owner")).toBe(false);
    expect(canLeaveClub("officer")).toBe(true);
    expect(canLeaveClub("member")).toBe(true);
    expect(canChangeClubRoles("owner")).toBe(true);
    expect(canChangeClubRoles("officer")).toBe(false);
    expect(canTransferClubOwnership("owner")).toBe(true);
    expect(canTransferClubOwnership("member")).toBe(false);
  });

  it("keeps the role hierarchy consistent across every management action", () => {
    expect(canChangeClubRoles("owner")).toBe(true);
    expect(canChangeClubRoles("officer")).toBe(false);
    expect(canChangeClubRoles("member")).toBe(false);
    expect(canTransferClubOwnership("owner")).toBe(true);
    expect(canTransferClubOwnership("officer")).toBe(false);
    expect(canTransferClubOwnership("member")).toBe(false);
    expect(canManageClubChallenges("owner")).toBe(true);
    expect(canManageClubChallenges("officer")).toBe(true);
    expect(canManageClubChallenges("member")).toBe(false);
  });
});
