export const matchPositions = ["north", "east", "south", "west"] as const;

const teams = { north: "a", east: "b", south: "a", west: "b" } as const;

export function buildMatchSeatAssignments(userIds: number[]) {
  if (userIds.length !== 4) throw new Error("A 2v2 match requires exactly four players");
  if (new Set(userIds).size !== 4) throw new Error("A player cannot occupy more than one seat");
  return userIds.map((userId, index) => {
    const position = matchPositions[index]!;
    return { userId, position, team: teams[position] };
  });
}

export function queuePosition(queueUserIds: number[], userId: number) {
  const index = queueUserIds.indexOf(userId);
  return index === -1 ? null : index + 1;
}
