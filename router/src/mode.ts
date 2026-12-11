export const MODES = ["primary", "backup1", "human"] as const;
export type RouterMode = (typeof MODES)[number];
export const MODE_KEY = "router_mode";

export interface ModeStore {
  get(key: string): Promise<string | null>;
}

/** The last mode read successfully. */
export interface ModeMemory {
  last?: RouterMode;
}

// Lives as long as this Worker isolate. A new isolate starts empty.
const isolateMemory: ModeMemory = {};

export function isRouterMode(value: unknown): value is RouterMode {
  return typeof value === "string" && (MODES as readonly string[]).includes(value);
}

/**
 * Read the router mode. A missing or invalid value means `primary`.
 *
 * A slow or failing store means "the last mode we saw", so a kill switch that was already on stays
 * on. With nothing remembered it means `primary`, and the dial fallbacks still protect the call.
 * For a switch that does not depend on the store at all, see the runbook in the A1 technical doc.
 */
export async function readMode(
  store: ModeStore,
  timeoutMs = 300,
  memory: ModeMemory = isolateMemory,
): Promise<RouterMode> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const value = await Promise.race([
      store.get(MODE_KEY),
      new Promise<never>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error("timed out")), timeoutMs);
      }),
    ]);
    memory.last = isRouterMode(value) ? value : "primary";
    return memory.last;
  } catch (error) {
    const using = memory.last ?? "primary";
    console.error(JSON.stringify({ message: "router mode read failed", using, error: String(error) }));
    return using;
  } finally {
    clearTimeout(timer ?? null);
  }
}
