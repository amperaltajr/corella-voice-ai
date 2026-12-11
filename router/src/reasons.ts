/** Handoff reason codes from ARCHITECTURE.md section 5.1. Keep the two lists in step. */
export const HANDOFF_REASONS = [
  "emergency",
  "life_support",
  "priority_protected",
  "supply_risk",
  "payment_difficulty",
  "complaint",
  "asked_for_person",
  "needs_support",
  "not_understood",
  "verify_locked",
  "system_unavailable",
  "needs_approval",
  "out_of_scope",
] as const;

export type HandoffReason = (typeof HANDOFF_REASONS)[number] | "unspecified";

/**
 * Anything outside the allow-list becomes "unspecified". The handoff itself is never refused:
 * rejecting it would leave a caller who needs a person without one. The raw value is dropped
 * because free text from the AI could carry sensitive details into the logs.
 */
export function toHandoffReason(value: unknown): HandoffReason {
  return HANDOFF_REASONS.find((reason) => reason === value) ?? "unspecified";
}
