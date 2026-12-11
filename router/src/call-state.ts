import { DurableObject } from "cloudflare:workers";

const CALL_TTL_MS = 60 * 60 * 1000;

/** One instance per call (named by CallSid). Holds what the AI told us about that call. */
export class CallState extends DurableObject<Env> {
  async setHandoff(reason: string): Promise<void> {
    await this.ctx.storage.put("handoff_reason", reason);
    await this.ctx.storage.setAlarm(Date.now() + CALL_TTL_MS);
  }

  async getHandoff(): Promise<string | null> {
    return (await this.ctx.storage.get<string>("handoff_reason")) ?? null;
  }

  async setFinished(): Promise<void> {
    await this.ctx.storage.put("finished", true);
    await this.ctx.storage.setAlarm(Date.now() + CALL_TTL_MS);
  }

  async isFinished(): Promise<boolean> {
    return (await this.ctx.storage.get<boolean>("finished")) === true;
  }

  async alarm(): Promise<void> {
    await this.ctx.storage.deleteAll();
  }
}
