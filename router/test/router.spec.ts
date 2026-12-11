import { env, exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MODE_KEY, readMode } from "../src/mode";
import { computeTwilioSignature } from "../src/twilio";

const BASE = "https://router.test";
const AUTH_TOKEN = "test-auth-token";

let nextSid = 1;
function newCallSid(): string {
  return "CA" + (nextSid++).toString(16).padStart(32, "0");
}

async function twilioPost(
  path: string,
  params: Record<string, string>,
  options: { badSignature?: boolean } = {},
): Promise<Response> {
  const url = BASE + path;
  const signature = await computeTwilioSignature(AUTH_TOKEN, url, Object.entries(params));
  return exports.default.fetch(
    new Request(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "X-Twilio-Signature": options.badSignature ? "not-a-real-signature" : signature,
      },
      body: new URLSearchParams(params),
    }),
  );
}

function jsonPost(path: string, secret: string, body: unknown): Promise<Response> {
  return exports.default.fetch(
    new Request(BASE + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${secret}` },
      body: JSON.stringify(body),
    }),
  );
}

beforeEach(async () => {
  await env.ROUTER_KV.delete(MODE_KEY);
});

describe("security", () => {
  it("rejects a bad Twilio signature with 403", async () => {
    const response = await twilioPost("/voice/inbound", { CallSid: newCallSid() }, { badSignature: true });
    expect(response.status).toBe(403);
  });

  it("rejects a malformed CallSid", async () => {
    const response = await twilioPost("/voice/inbound", { CallSid: "not-a-sid" });
    expect(response.status).toBe(400);
  });

  it("rejects handoff and mode calls without the right secret", async () => {
    expect((await jsonPost("/tools/handoff", "wrong", { call_sid: newCallSid() })).status).toBe(401);
    expect((await jsonPost("/admin/mode", "wrong", { mode: "human" })).status).toBe(401);
  });

  it("answers health checks", async () => {
    const response = await exports.default.fetch(`${BASE}/health`);
    expect(response.status).toBe(200);
  });
});

describe("inbound routing by mode", () => {
  it("dials the primary AI by default, passing the CallSid header", async () => {
    const sid = newCallSid();
    const xml = await (await twilioPost("/voice/inbound", { CallSid: sid })).text();
    expect(xml).toContain("sip:primary@ai1.test?X-Corella-Call-Id=" + sid);
    expect(xml).toContain('action="/voice/after-primary"');
  });

  it("dials the backup AI in backup1 mode", async () => {
    await jsonPost("/admin/mode", "test-manual-secret", { mode: "backup1", actor: "test" });
    const xml = await (await twilioPost("/voice/inbound", { CallSid: newCallSid() })).text();
    expect(xml).toContain("sip:backup@ai2.test");
    expect(xml).toContain('action="/voice/after-backup1"');
  });

  it("goes straight to the contact centre in human mode", async () => {
    await jsonPost("/admin/mode", "test-manual-secret", { mode: "human", actor: "test" });
    const xml = await (await twilioPost("/voice/inbound", { CallSid: newCallSid() })).text();
    expect(xml).toContain("<Number>+61200000000</Number>");
    expect(xml).not.toContain("<Sip>");
  });

  it("rejects an unknown mode", async () => {
    const response = await jsonPost("/admin/mode", "test-manual-secret", { mode: "party" });
    expect(response.status).toBe(400);
  });
});

describe("after the AI leg ends", () => {
  it("hangs up after a conversation the AI marked as finished", async () => {
    const sid = newCallSid();
    expect((await jsonPost("/tools/complete", "test-handoff-secret", { call_sid: sid })).status).toBe(200);
    const xml = await (
      await twilioPost("/voice/after-primary", {
        CallSid: sid,
        DialCallStatus: "completed",
        DialCallDuration: "95",
      })
    ).text();
    expect(xml).toContain("<Hangup/>");
  });

  it("tries the backup AI when the primary never answers", async () => {
    const xml = await (
      await twilioPost("/voice/after-primary", { CallSid: newCallSid(), DialCallStatus: "failed" })
    ).text();
    expect(xml).toContain("sip:backup@ai2.test");
  });

  it("goes to a person when the backup AI also fails", async () => {
    const xml = await (
      await twilioPost("/voice/after-backup1", { CallSid: newCallSid(), DialCallStatus: "failed" })
    ).text();
    expect(xml).toContain("<Number>+61200000000</Number>");
  });

  it.each([
    ["primary", "/voice/after-primary", "5"],
    ["primary, long call", "/voice/after-primary", "900"],
    ["backup", "/voice/after-backup1", "300"],
  ])("goes to a person when the %s AI stops without finishing", async (_name, path, duration) => {
    const xml = await (
      await twilioPost(path, { CallSid: newCallSid(), DialCallStatus: "completed", DialCallDuration: duration })
    ).text();
    expect(xml).toContain("<Number>+61200000000</Number>");
  });

  it("only accepts a finished mark with the right secret and a real CallSid", async () => {
    expect((await jsonPost("/tools/complete", "wrong", { call_sid: newCallSid() })).status).toBe(401);
    expect((await jsonPost("/tools/complete", "test-handoff-secret", { call_sid: "nope" })).status).toBe(400);
  });

  it("goes to a person after the AI requests a handoff", async () => {
    const sid = newCallSid();
    const handoff = await jsonPost("/tools/handoff", "test-handoff-secret", { call_sid: sid, reason: "asked_for_person" });
    expect(handoff.status).toBe(200);

    const xml = await (
      await twilioPost("/voice/after-primary", { CallSid: sid, DialCallStatus: "completed", DialCallDuration: "95" })
    ).text();
    expect(xml).toContain("<Number>+61200000000</Number>");
  });
});

describe("handoff reason allow-list", () => {
  async function requestHandoff(reason: unknown): Promise<{ status: number; stored: string | null }> {
    const sid = newCallSid();
    const response = await jsonPost("/tools/handoff", "test-handoff-secret", { call_sid: sid, reason });
    return { status: response.status, stored: await env.CALL_STATE.getByName(sid).getHandoff() };
  }

  it("stores a listed code as it is", async () => {
    expect(await requestHandoff("life_support")).toEqual({ status: 200, stored: "life_support" });
  });

  it.each([
    ["free text", "caller says their partner is violent"],
    ["missing", undefined],
    ["not a string", 42],
  ])("still hands off when the reason is %s, stored as unspecified", async (_name, reason) => {
    expect(await requestHandoff(reason)).toEqual({ status: 200, stored: "unspecified" });
  });

  it("never logs the raw text", async () => {
    const logged = vi.spyOn(console, "log");
    await requestHandoff("caller says their partner is violent");
    const lines = logged.mock.calls.flat().join("\n");
    logged.mockRestore();

    expect(lines).toContain('"reason":"unspecified"');
    expect(lines).not.toContain("violent");
  });
});

describe("after the contact centre leg ends", () => {
  it("hangs up when a person answered", async () => {
    const xml = await (
      await twilioPost("/voice/after-human", { CallSid: newCallSid(), DialCallStatus: "completed" })
    ).text();
    expect(xml).toContain("<Hangup/>");
    expect(xml).not.toContain("<Record");
  });

  it("offers voicemail when nobody answers", async () => {
    const xml = await (
      await twilioPost("/voice/after-human", { CallSid: newCallSid(), DialCallStatus: "no-answer" })
    ).text();
    expect(xml).toContain('<Record action="/voice/after-voicemail"');
  });
});

describe("readMode", () => {
  const broken = { get: () => Promise.reject(new Error("down")) };
  const slow = { get: () => new Promise<string | null>((resolve) => setTimeout(() => resolve("backup1"), 1000)) };

  it("falls back to primary when the store throws and nothing was seen yet", async () => {
    expect(await readMode(broken, 50, {})).toBe("primary");
  });

  it("falls back to primary when the store is slow and nothing was seen yet", async () => {
    expect(await readMode(slow, 50, {})).toBe("primary");
  });

  it.each([
    ["throws", broken],
    ["is slow", slow],
  ])("keeps the kill switch on when the store %s", async (_name, store) => {
    const memory = {};
    expect(await readMode({ get: async () => "human" }, 50, memory)).toBe("human");
    expect(await readMode(store, 50, memory)).toBe("human");
  });

  it("forgets the kill switch once the key is removed", async () => {
    const memory = {};
    await readMode({ get: async () => "human" }, 50, memory);
    expect(await readMode({ get: async () => null }, 50, memory)).toBe("primary");
    expect(await readMode(broken, 50, memory)).toBe("primary");
  });

  it("ignores an invalid stored value", async () => {
    expect(await readMode({ get: async () => "party" }, 50, {})).toBe("primary");
  });
});

describe("transport and size limits", () => {
  it("refuses plain HTTP, except on localhost", async () => {
    expect((await exports.default.fetch("http://router.test/health")).status).toBe(403);
    expect((await exports.default.fetch("http://localhost/health")).status).toBe(200);
  });

  it("refuses an oversized Twilio request", async () => {
    const response = await twilioPost("/voice/inbound", { CallSid: newCallSid(), Padding: "x".repeat(40_000) });
    expect(response.status).toBe(413);
  });

  it("refuses an oversized JSON request", async () => {
    const response = await jsonPost("/admin/mode", "test-manual-secret", { mode: "human", reason: "x".repeat(5000) });
    expect(response.status).toBe(400);
  });
});

describe("mode audit log", () => {
  it.each([
    ["test-manual-secret", "manual"],
    ["test-watchdog-secret", "watchdog"],
    ["test-ops-secret", "ops_guard"],
  ])("names the actor from the secret (%s), not from the request", async (secret, actor) => {
    const reason = "audit-" + actor;
    const response = await jsonPost("/admin/mode", secret, { mode: "human", actor: "someone else", reason });
    expect(response.status).toBe(200);

    const { keys } = await env.ROUTER_KV.list({ prefix: "audit:mode:" });
    const entries = await Promise.all(keys.map((key) => env.ROUTER_KV.get(key.name)));
    const entry = entries.map((raw) => JSON.parse(raw ?? "{}")).find((item) => item.reason === reason);
    expect(entry.actor).toBe(actor);
  });
});
