import { describe, expect, it } from "vitest";
import { decideAfterDial, type DialOutcome } from "../src/decide";

// name, DialCallStatus, handoff requested, marked finished, expected
const cases: Array<[string, string, boolean, boolean, DialOutcome]> = [
  ["finished conversation ends", "completed", false, true, "hangup"],
  ["answered counts as connected", "answered", false, true, "hangup"],
  ["AI stopped without finishing", "completed", false, false, "to_human"],
  ["AI asked for a person", "completed", true, false, "to_human"],
  ["handoff wins over a finished mark", "completed", true, true, "to_human"],
  ["AI never answered: failed", "failed", false, false, "try_backup"],
  ["AI never answered: busy (at its limit)", "busy", false, false, "try_backup"],
  ["AI never answered: no-answer", "no-answer", false, false, "try_backup"],
  ["caller hung up while it rang", "canceled", false, false, "hangup"],
  ["unknown status goes to a person", "something-new", false, true, "to_human"],
];

describe("decideAfterDial", () => {
  it.each(cases)("%s", (_name, status, handoffRequested, finishedByAi, expected) => {
    expect(decideAfterDial({ status, handoffRequested, finishedByAi })).toBe(expected);
  });
});
