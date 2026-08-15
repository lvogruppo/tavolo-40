export type BracketSlot = {
  roundNumber: number;
  slotNumber: number;
  participantAId: string | null;
  participantBId: string | null;
  status: "ready" | "bye" | "pending";
};

export function buildEliminationBracket(participantIds: string[]): { size: number; rounds: number; slots: BracketSlot[] } {
  if (participantIds.length < 2) throw new Error("At least two teams are required for a bracket");
  const size = 2 ** Math.ceil(Math.log2(participantIds.length));
  const rounds = Math.log2(size);
  const slots: BracketSlot[] = [];
  for (let roundNumber = 1; roundNumber <= rounds; roundNumber += 1) {
    const matches = size / 2 ** roundNumber;
    for (let slotNumber = 1; slotNumber <= matches; slotNumber += 1) {
      const participantAId = roundNumber === 1 ? participantIds[(slotNumber - 1) * 2] ?? null : null;
      const participantBId = roundNumber === 1 ? participantIds[(slotNumber - 1) * 2 + 1] ?? null : null;
      slots.push({ roundNumber, slotNumber, participantAId, participantBId, status: participantAId && participantBId ? "ready" : participantAId ? "bye" : "pending" });
    }
  }
  return { size, rounds, slots };
}
