export type DialOutcome = "hangup" | "try_backup" | "to_human";

export interface DialResult {
  /** Twilio DialCallStatus: completed | answered | busy | no-answer | failed | canceled */
  status: string;
  /** True when the AI asked for a person, or when the call flags could not be read. */
  handoffRequested: boolean;
  /** True when the AI marked the conversation as properly finished. */
  finishedByAi: boolean;
}

/**
 * Decide what happens to the caller after an AI call leg ends.
 *
 *   "hangup"      the AI said the conversation was finished, or the caller already hung up
 *   "try_backup"  the AI never answered; try the next AI (the router turns this into
 *                 "to_human" when the backup AI was the one that failed)
 *   "to_human"    send the caller to the contact centre line
 *
 * Rules, as in docs/automations/A1-call-router/technical.md:
 *   - a handoff request always wins
 *   - failed, busy or no-answer means the AI never answered
 *   - canceled means the caller hung up while it was ringing
 *   - a connected call ends only if the AI marked it finished. Without the mark we assume the AI
 *     crashed or ran out of time, so the caller goes to a person. (If the caller was the one who
 *     hung up, Twilio has no one left to dial and nothing happens.)
 *   - any status not listed here goes to a person, so a surprise never cuts a caller off
 */
export function decideAfterDial({ status, handoffRequested, finishedByAi }: DialResult): DialOutcome {
  if (handoffRequested) return "to_human";
  if (status === "failed" || status === "busy" || status === "no-answer") return "try_backup";
  if (status === "canceled") return "hangup";

  const connected = status === "completed" || status === "answered";
  return connected && finishedByAi ? "hangup" : "to_human";
}
