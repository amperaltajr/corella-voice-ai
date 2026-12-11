import { readBodyLimited } from "./body";
import { CallState } from "./call-state";
import { decideAfterDial, type DialResult } from "./decide";
import { isRouterMode, MODE_KEY, readMode } from "./mode";
import { toHandoffReason } from "./reasons";
import { hasBearer, isValidTwilioRequest } from "./twilio";
import { dialAi, dialHuman, GOODBYE, HANGUP, twiml, voicemail } from "./twiml";

export { CallState };

const CALL_SID = /^CA[0-9a-f]{32}$/i;
const MAX_JSON_BYTES = 4096;
// Twilio voice webhooks are a few KB. The headroom is deliberate: refusing a real one loses the AI path.
const MAX_TWILIO_BYTES = 32 * 1024;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1"]);

type FormParams = Array<[string, string]>;

function log(level: "info" | "error", message: string, fields: Record<string, unknown> = {}): void {
  const line = JSON.stringify({ message, ...fields });
  if (level === "error") console.error(line);
  else console.log(line);
}

function numberVar(value: string, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

async function readSmallJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await readBodyLimited(request, MAX_JSON_BYTES);
    if (text === null) return null;
    const body: unknown = JSON.parse(text);
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

type CallFlags = Pick<DialResult, "handoffRequested" | "finishedByAi">;

async function readCallFlags(env: Env, callSid: string): Promise<CallFlags> {
  try {
    const call = env.CALL_STATE.getByName(callSid);
    const [reason, finishedByAi] = await Promise.all([call.getHandoff(), call.isFinished()]);
    return { handoffRequested: reason !== null, finishedByAi };
  } catch (error) {
    // Fail safe: if the flags cannot be read, a caller still on the line goes to a person.
    log("error", "call flags read failed", { callSid, error: String(error) });
    return { handoffRequested: true, finishedByAi: false };
  }
}

async function dialResult(params: Map<string, string>, env: Env, callSid: string): Promise<DialResult> {
  return { status: params.get("DialCallStatus") ?? "failed", ...(await readCallFlags(env, callSid)) };
}

async function handleVoice(request: Request, url: URL, env: Env): Promise<Response> {
  // The signature covers the parameters, so the body has to be read first. The size cap limits that.
  const body = await readBodyLimited(request, MAX_TWILIO_BYTES);
  if (body === null) return new Response("Payload too large", { status: 413 });
  const pairs: FormParams = [...new URLSearchParams(body)];

  const signature = request.headers.get("X-Twilio-Signature");
  if (!(await isValidTwilioRequest(env.TWILIO_AUTH_TOKEN, request.url, pairs, signature))) {
    log("error", "invalid twilio signature", { path: url.pathname });
    return new Response("Forbidden", { status: 403 });
  }

  const params = new Map(pairs);
  const callSid = params.get("CallSid") ?? "";
  if (!CALL_SID.test(callSid)) return new Response("Bad request", { status: 400 });

  const aiTimeout = numberVar(env.AI_DIAL_TIMEOUT_SECONDS, 8);

  switch (url.pathname) {
    case "/voice/inbound": {
      const mode = await readMode(env.ROUTER_KV);
      log("info", "inbound call", { callSid, mode });
      if (mode === "human") return twiml(dialHuman(env.CONTACT_CENTRE_NUMBER));
      if (mode === "backup1") {
        return twiml(dialAi(env.BACKUP_SIP_URI, callSid, "/voice/after-backup1", aiTimeout));
      }
      return twiml(dialAi(env.PRIMARY_SIP_URI, callSid, "/voice/after-primary", aiTimeout));
    }

    case "/voice/after-primary":
    case "/voice/after-backup1": {
      const isBackup = url.pathname === "/voice/after-backup1";
      const result = await dialResult(params, env, callSid);
      let outcome = decideAfterDial(result);
      if (isBackup && outcome === "try_backup") outcome = "to_human";
      // callStatus and duration play no part in the decision. They are logged so that test calls can
      // show how a caller hang-up differs from an AI that stopped without finishing.
      log("info", "ai leg ended", {
        callSid,
        leg: isBackup ? "backup1" : "primary",
        ...result,
        callStatus: params.get("CallStatus") ?? "",
        durationSeconds: Number(params.get("DialCallDuration") ?? "0") || 0,
        outcome,
      });

      if (outcome === "hangup") return twiml(HANGUP);
      if (outcome === "try_backup") {
        return twiml(dialAi(env.BACKUP_SIP_URI, callSid, "/voice/after-backup1", aiTimeout, "One moment please."));
      }
      return twiml(dialHuman(env.CONTACT_CENTRE_NUMBER));
    }

    case "/voice/after-human": {
      const status = params.get("DialCallStatus") ?? "failed";
      log("info", "human leg ended", { callSid, status });
      if (status === "completed" || status === "answered" || status === "canceled") return twiml(HANGUP);
      return twiml(voicemail(env.VOICEMAIL_CALLBACK_URL));
    }

    case "/voice/after-voicemail":
      log("info", "voicemail finished", { callSid });
      return twiml(GOODBYE);

    default:
      return new Response("Not found", { status: 404 });
  }
}

async function handleHandoff(request: Request, env: Env): Promise<Response> {
  if (!(await hasBearer(request, env.HANDOFF_SECRET))) return new Response("Unauthorized", { status: 401 });
  const body = await readSmallJson(request);
  const callSid = typeof body?.call_sid === "string" ? body.call_sid : "";
  if (!CALL_SID.test(callSid)) return Response.json({ ok: false, code: "bad_request" }, { status: 400 });
  const reason = toHandoffReason(body?.reason);

  await env.CALL_STATE.getByName(callSid).setHandoff(reason);
  log("info", "handoff requested", { callSid, reason });
  return Response.json({ ok: true });
}

/** The AI calls this just before it ends a conversation that is really over. */
async function handleComplete(request: Request, env: Env): Promise<Response> {
  if (!(await hasBearer(request, env.HANDOFF_SECRET))) return new Response("Unauthorized", { status: 401 });
  const body = await readSmallJson(request);
  const callSid = typeof body?.call_sid === "string" ? body.call_sid : "";
  if (!CALL_SID.test(callSid)) return Response.json({ ok: false, code: "bad_request" }, { status: 400 });

  await env.CALL_STATE.getByName(callSid).setFinished();
  log("info", "conversation finished", { callSid });
  return Response.json({ ok: true });
}

/** Who is switching the mode, proven by which secret they hold. The request cannot claim a name. */
async function adminActor(request: Request, env: Env): Promise<"manual" | "watchdog" | "ops_guard" | null> {
  if (await hasBearer(request, env.ADMIN_SECRET_MANUAL)) return "manual";
  if (await hasBearer(request, env.ADMIN_SECRET_WATCHDOG)) return "watchdog";
  if (await hasBearer(request, env.ADMIN_SECRET_OPS)) return "ops_guard";
  return null;
}

async function handleMode(request: Request, env: Env): Promise<Response> {
  const actor = await adminActor(request, env);
  if (!actor) return new Response("Unauthorized", { status: 401 });
  const body = await readSmallJson(request);
  if (!isRouterMode(body?.mode)) return Response.json({ ok: false, code: "bad_mode" }, { status: 400 });
  const reason = typeof body?.reason === "string" ? body.reason.slice(0, 200) : "";

  const previous = await env.ROUTER_KV.get(MODE_KEY);
  await env.ROUTER_KV.put(MODE_KEY, body.mode);
  const at = new Date().toISOString();
  await env.ROUTER_KV.put(
    `audit:mode:${at}:${crypto.randomUUID()}`,
    JSON.stringify({ at, actor, reason, from: previous ?? "primary", to: body.mode }),
  );
  log("info", "router mode changed", { actor, reason, from: previous ?? "primary", to: body.mode });
  return Response.json({ ok: true, mode: body.mode, previous: previous ?? "primary" });
}

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    try {
      // Plain HTTP would expose bearer secrets and caller data. Local development is the exception.
      if (url.protocol !== "https:" && !LOCAL_HOSTS.has(url.hostname)) {
        return new Response("HTTPS required", { status: 403 });
      }
      if (request.method === "GET" && url.pathname === "/health") return Response.json({ ok: true });
      if (request.method !== "POST") return new Response("Not found", { status: 404 });
      if (url.pathname.startsWith("/voice/")) return await handleVoice(request, url, env);
      if (url.pathname === "/tools/handoff") return await handleHandoff(request, env);
      if (url.pathname === "/tools/complete") return await handleComplete(request, env);
      if (url.pathname === "/admin/mode") return await handleMode(request, env);
      return new Response("Not found", { status: 404 });
    } catch (error) {
      // A 5xx on a /voice/ path makes Twilio use the number's Fallback URL (Backup 2 TwiML Bin).
      log("error", "unhandled error", { path: url.pathname, error: error instanceof Error ? error.message : String(error) });
      return Response.json({ error: "Internal server error" }, { status: 500 });
    }
  },
} satisfies ExportedHandler<Env>;
