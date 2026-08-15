export type ClubRole = "owner" | "officer" | "member";

export function canLeaveClub(role: ClubRole) {
  return role !== "owner";
}

export function canManageClubChallenges(role: ClubRole) {
  return role === "owner" || role === "officer";
}

export function canChangeClubRoles(role: ClubRole) {
  return role === "owner";
}

export function canTransferClubOwnership(role: ClubRole) {
  return role === "owner";
}
