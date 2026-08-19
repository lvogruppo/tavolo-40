export const PRIVATE_TURN_DURATION_OPTIONS = [30, 45, 60, 90] as const;
export const PRIVATE_INVITE_EXPIRY_HOUR_OPTIONS = [1, 24, 72, 168] as const;

export type PrivateTurnDurationSeconds = (typeof PRIVATE_TURN_DURATION_OPTIONS)[number];
export type PrivateInviteExpiryHours = (typeof PRIVATE_INVITE_EXPIRY_HOUR_OPTIONS)[number];

export type PrivateTableRules = {
  turnDurationSeconds: PrivateTurnDurationSeconds;
  chatEnabled: boolean;
  inviteExpiryHours: PrivateInviteExpiryHours;
  tableName: string;
  tableDescription: string;
};

type ConfigurableTable = { mode: string; status: string; hostUserId: number | null };

export const DEFAULT_PRIVATE_TABLE_RULES: PrivateTableRules = {
  turnDurationSeconds: 60,
  chatEnabled: true,
  inviteExpiryHours: 168,
  tableName: "Tavolo privato",
  tableDescription: "",
};

export function normalizePrivateTableRules(input?: Partial<PrivateTableRules> | null): PrivateTableRules {
  const turnDurationSeconds = PRIVATE_TURN_DURATION_OPTIONS.includes(input?.turnDurationSeconds as PrivateTurnDurationSeconds)
    ? input!.turnDurationSeconds!
    : DEFAULT_PRIVATE_TABLE_RULES.turnDurationSeconds;
  const inviteExpiryHours = PRIVATE_INVITE_EXPIRY_HOUR_OPTIONS.includes(input?.inviteExpiryHours as PrivateInviteExpiryHours)
    ? input!.inviteExpiryHours!
    : DEFAULT_PRIVATE_TABLE_RULES.inviteExpiryHours;
  const tableName = typeof input?.tableName === "string" && input.tableName.trim().length >= 3 ? input.tableName.trim().slice(0, 48) : DEFAULT_PRIVATE_TABLE_RULES.tableName;
  const tableDescription = typeof input?.tableDescription === "string" ? input.tableDescription.trim().slice(0, 240) : DEFAULT_PRIVATE_TABLE_RULES.tableDescription;
  return { turnDurationSeconds, inviteExpiryHours, chatEnabled: input?.chatEnabled ?? DEFAULT_PRIVATE_TABLE_RULES.chatEnabled, tableName, tableDescription };
}

export function privateRulesFromTableState(state: Record<string, unknown> | null | undefined) {
  const raw = state?.privateRules;
  return normalizePrivateTableRules(raw && typeof raw === "object" ? raw as Partial<PrivateTableRules> : undefined);
}

export function privateRulesForTableMode(mode: string, state: Record<string, unknown> | null | undefined) {
  return mode === "private_2v2" ? privateRulesFromTableState(state) : null;
}

export function canConfigurePrivateTableRules(table: ConfigurableTable, actorUserId: number) {
  return table.mode === "private_2v2" && table.status === "waiting" && table.hostUserId === actorUserId;
}

export function canArchivePrivateTable(table: ConfigurableTable, actorUserId: number) {
  return table.mode === "private_2v2" && table.status === "waiting" && table.hostUserId === actorUserId;
}

export function canRestorePrivateTable(table: ConfigurableTable, actorUserId: number) {
  return table.mode === "private_2v2" && table.status === "cancelled" && table.hostUserId === actorUserId;
}

export function buildStartedTableState(previousState: Record<string, unknown> | null | undefined, seatsFilled: number, now = Date.now()) {
  const privateRules = previousState?.privateRules ? privateRulesFromTableState(previousState) : null;
  return {
    ...(previousState ?? {}),
    version: 0,
    seatsFilled,
    mode: "classic_pairs",
    ...(privateRules ? { turnDurationSeconds: privateRules.turnDurationSeconds, turnStartedAt: now, turnDeadlineAt: now + privateRules.turnDurationSeconds * 1000 } : {}),
  };
}
