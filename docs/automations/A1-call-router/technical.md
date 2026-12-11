# A1 Call Router: Technical

| | |
|---|---|
| Runs on | Small HTTP function on a global edge platform, plus Twilio number settings. **Not n8n.** |
| Why not n8n | It sits in the live call path. It must answer in under a second and keep working when n8n is down. |
| Owns | Choosing who answers, failover between AIs, the handoff to humans, router mode |
| Status | Code in `router/` (Cloudflare Worker), tested locally. Not deployed |

## Trigger

Inbound call to the Twilio number. Twilio sends `POST /voice/inbound` (the number's Voice URL).

## Endpoints

| Endpoint | Caller | Purpose |
|---|---|---|
| `POST /voice/inbound` | Twilio | First routing decision |
| `POST /voice/after-primary` | Twilio (Dial action) | Read the primary dial result |
| `POST /voice/after-backup1` | Twilio (Dial action) | Read the backup dial result |
| `POST /voice/after-human` | Twilio (Dial action) | Hang up after a person answered, otherwise voicemail |
| `POST /voice/after-voicemail` | Twilio (Record action) | Say goodbye and hang up |
| `POST /tools/handoff` | Voice AI tool | Mark a call for human handoff (bearer secret) |
| `POST /tools/complete` | Voice AI tool | Mark a conversation as properly finished (same secret) |
| `POST /admin/mode` | A6 Watchdog, A7 Ops Guard, kill switch (each with its own secret) | Set `primary`, `backup1` or `human` |
| `GET /health` | A6, uptime monitor | Liveness |

## Steps

1. Reject plain HTTP (403) and bodies over 32 KB (413). Check `X-Twilio-Signature`. Reject with 403 if it fails.
2. Read `router_mode` from the edge key-value store (timeout 300 ms). On error use the last mode this instance read, so a kill switch that was on stays on. With nothing remembered, use `primary`; the dial fallbacks still protect the call.
3. Route by mode:
   - `human`: return the Backup 2 TwiML.
   - `backup1`: dial the backup vendor.
   - `primary`: dial the primary vendor.

```xml
<Response>
  <Dial action="/voice/after-primary" timeout="8" answerOnBridge="true">
    <Sip>sip:PRIMARY_SIP_ADDRESS?X-Corella-Call-Id={CallSid}</Sip>
  </Dial>
</Response>
```

4. `after-primary` decides from `DialCallStatus` and the flags the AI set:

```text
if handoff flag exists for CallSid          -> Backup 2 TwiML
if status in (failed, busy, no-answer)      -> say "One moment", dial backup vendor
if status == canceled                       -> <Hangup/>        (caller hung up while ringing)
if status in (completed, answered)
   and the AI marked the call finished      -> <Hangup/>
otherwise                                   -> Backup 2 TwiML   (AI stopped without finishing, or unknown status)
```

5. `after-backup1` uses the same rules, except a failed dial goes to Backup 2.
6. Backup 2 TwiML: dial the client's existing contact centre line for 60 s. `after-human` hangs up if a person answered, otherwise plays the voicemail prompt.

```xml
<Response>
  <Say>Connecting you to our team.</Say>
  <Dial action="/voice/after-human" timeout="60"><Number>CLIENT_CONTACT_CENTRE_NUMBER</Number></Dial>
</Response>
```

Both action URLs are required. Without the Dial action, a caller whose conversation with a person ended normally would hear the voicemail prompt. Without the Record action, Twilio posts the recording back to the current URL and loops.

## Human handoff

The AI never transfers the call itself. It calls `/tools/handoff` with `{call_sid, reason}` and ends its leg. The router stores the flag in a **Durable Object** named by the CallSid (1 hour expiry), and the Dial action sends the caller to Backup 2. All human routing stays in one place and works the same for both vendors.

Why not KV: the AI vendor writes the flag and Twilio reads it seconds later, possibly through a different Cloudflare location. KV is eventually consistent and could miss it, so the caller would be hung up instead of transferred. If the flag cannot be read at all, the router assumes a handoff (fail safe).

The rules for **when** to hand off, and the allowed `reason` codes, are in ARCHITECTURE.md section 5.1. The router logs `reason`, so only those neutral codes may be sent, never free text.

## Finished mark

Before it ends a conversation that is really over, the AI calls `/tools/complete` with `{call_sid}`. **No mark means the caller goes to a person**, whether the AI crashed, hit the maximum call length or lost its connection. A silent ending is never treated as success.

- Both vendors must call it, including the reduced Backup 1 script. If one does not, every one of its calls ends up with a person.
- A forgotten mark costs agent time. It never drops a caller.
- A caller who hangs up first also leaves no mark. Nothing happens, because there is no one left to dial.

## Backups

| Level | What takes over | Trigger |
|---|---|---|
| Primary | Primary voice AI (Vapi) | Normal |
| Backup 1 | Second voice AI vendor, reduced script | Primary dial fails, primary at its concurrency limit, or mode `backup1` |
| Backup 2 | Client contact centre line, then voicemail | Backup fails, handoff, AI ends without the finished mark, or mode `human` |
| Last resort | Twilio **Voice Fallback URL** points to a static TwiML Bin with the Backup 2 TwiML | Router unreachable or returns an error |

Limits:
- Twilio gives one fallback URL, so the router itself has one backup (the TwiML Bin). That is why it runs on a global edge platform rather than one server.
- A Twilio outage is not covered. That needs a second carrier.
- The static bin cannot call n8n. Its voicemails are collected by A5 reconciliation.
- The static bin has no logic, so it cannot tell "a person answered" from "nobody answered". Recommended bin: dial the contact centre line with `action` pointing to a second bin that only offers voicemail, and accept that in this last-resort mode a caller may hear the voicemail prompt after a person hangs up first.

## Guard rails

- Signature check on every Twilio request. Shared secret on `/tools/handoff` and `/tools/complete`.
- `/admin/mode` has one secret per actor (`manual`, `watchdog`, `ops_guard`). The audit log entry (who, when, old mode, new mode) takes the name from the secret, not from the request.
- HTTPS only. Request bodies are size-capped. Preview URLs are off.
- SIP to the AI vendors must be encrypted and closed to strangers (see below).
- Overflow is handled by the vendors' concurrency limits: a full primary rejects the dial and the caller moves on.
- No personal data in router logs beyond the CallSid.

## SIP security

Twilio sends SIP over UDP unless told otherwise, and callers say account numbers and birth dates on these calls.

- **Encryption:** end each SIP URI with `;transport=tls;secure=true`.
- **Access:** the vendor's SIP address must not accept calls from just anyone, or a stranger could reach the AI directly, skip the router and send any CallSid. Use SIP username and password (needs a router change to add them to `<Sip>`) or a vendor-side allow-list for Twilio.
- Both depend on what each vendor supports. A vendor that supports neither is a reason to reject it.

## Runbook: hard kill switch

`/admin/mode human` is the normal switch. Its store takes up to a minute to spread, and a new router instance that cannot read it uses `primary`. If the AI is misbehaving and must stop **now**, change the Twilio number's **Voice URL** to the static TwiML Bin. Change it back after the fix.

## Configuration

Stored as platform environment variables and secrets, never in this file: primary and backup SIP addresses, client contact centre number, shared secrets.

## Tests

| # | Test | Expected |
|---|---|---|
| 1 | Normal call | Primary AI answers |
| 2 | Primary SIP address unreachable | Backup AI answers within 10 s |
| 3 | Both AIs unreachable | Contact centre line rings |
| 4 | Router returns 500 | TwiML Bin runs, contact centre line rings |
| 5 | Mode set to `human` | Contact centre line rings, no AI |
| 6 | AI calls handoff | Contact centre line rings |
| 7 | AI leg drops without the finished mark, early or late | Contact centre line rings |
| 8 | Bad Twilio signature | 403 |
| 9 | Mode store down while mode is `human` | Still routes to people on an instance that saw the mode |
| 10 | Plain HTTP request, or oversized body | 403, 413 |
| 11 | SIP call to a vendor from outside Twilio | Rejected by the vendor |
| 12 | AI marks the call finished, then ends it | Call hangs up |

## To verify with vendors

- Each vendor's SIP inbound address and whether it passes `X-Corella-Call-Id` to the agent.
- That `DialCallStatus` reports a rejected call at the concurrency limit as `failed` or `busy`.
- That each vendor supports TLS with SRTP, and SIP authentication or a Twilio allow-list.
