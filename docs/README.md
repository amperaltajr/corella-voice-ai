# Corella Energy Voice AI Call Center: Documentation

> **Corella Energy is a fictional Australian energy retailer** used for this demo and portfolio build. Check that the name is not a real company before publishing anything. The reference model is a large Australian BPO with Philippine operations, at a much smaller scale.

Status: **partly built, demo only, no real callers** (2026-12-10).

| Part | State |
|---|---|
| A1 Call Router | Code and tests written, not deployed |
| Primary voice agent | Reduced trial on Vapi passed one full call by browser; no phone number, no handoff |
| A2 Customer Lookup, A3 Create Case | n8n workflows built with mock data, tested with pinned inputs, published with mock data |
| A4 to A7, standby n8n, watchdog | Design only |

| | |
|---|---|
| Use case (assumed) | Inbound customer support |
| Volume | 5,000 to 7,000 calls per day, designed for 100 calls at once |
| Stack | Twilio, voice AI (Vapi plus a second vendor), self-hosted n8n in queue mode, Postgres |
| Overall design | [../ARCHITECTURE.md](../ARCHITECTURE.md) |
| Process map | [process-map.md](process-map.md) |
| Voice agent prompt | [voice-agent-prompt.md](voice-agent-prompt.md) (draft; trial results in section 5) |

## Automations

| ID | Automation | Runs on | Technical | Client |
|---|---|---|---|---|
| A1 | Call Router | Edge function + Twilio | [technical](automations/A1-call-router/technical.md) | [client](automations/A1-call-router/client.md) |
| A2 | Customer Lookup | n8n | [technical](automations/A2-customer-lookup/technical.md) | [client](automations/A2-customer-lookup/client.md) |
| A3 | Create Case | n8n | [technical](automations/A3-create-case/technical.md) | [client](automations/A3-create-case/client.md) |
| A4 | Post-Call Processing | n8n | [technical](automations/A4-post-call/technical.md) | [client](automations/A4-post-call/client.md) |
| A5 | Outbox Replay and Reconciliation | n8n | [technical](automations/A5-outbox-replay/technical.md) | [client](automations/A5-outbox-replay/client.md) |
| A6 | Watchdog | Separate provider | [technical](automations/A6-watchdog/technical.md) | [client](automations/A6-watchdog/client.md) |
| A7 | Ops Guard | n8n | [technical](automations/A7-ops-guard/technical.md) | [client](automations/A7-ops-guard/client.md) |

Technical docs are for builders. Client docs avoid jargon and can be sent to a client as they are.

## Backup model

Every automation has a primary, **two backups**, and where a live caller is involved, a final safe path.

| Automation | Backup 1 | Backup 2 | Final safe path |
|---|---|---|---|
| A1 Call Router | Second AI vendor | Client contact centre line, then voicemail | Static TwiML Bin if the router is down |
| A2 Customer Lookup | Fast retry | Standby n8n | AI offers a person or callback |
| A3 Create Case | Outbox retries | Standby n8n | Rebuilt from the end-of-call report |
| A4 Post-Call | Outbox retries | Standby n8n | Reconciliation from vendor call list |
| A5 Outbox Replay | Same worker on standby | Watchdog alert + manual runbook | — |
| A6 Watchdog | Second watchdog, other provider | Third-party uptime monitor | — |
| A7 Ops Guard | Vendor hard limits | Watchdog alert | — |

## Open decisions

- [x] Human handoff rules drafted: ARCHITECTURE.md section 5.1 (client compliance to confirm)
- [ ] Pass the handoff `reason` code to the voicemail callback case, so urgent ones go first (A5)
- [ ] Account lockout numbers: 5 failures in 24 hours is a placeholder to confirm with the client (A2)
- [ ] Before go-live: custom domain for the router, then `workers_dev: false` (A1)
- [x] An AI that stops mid-call no longer cuts the caller off: no finished mark means a person (A1)
- [ ] Confirm with test calls how `CallStatus` differs between a caller hang-up and an AI drop (A1)
- [ ] Fail-back after an outage: manual or automatic (A6)
- [ ] Use case confirmation (inbound support assumed)
- [ ] Transcript retention period (placeholder 90 days, A4)
- [ ] Vendor checks: SIP addresses, custom header passing, concurrency-limit behaviour, SIP encryption and access control (A1)
- [x] A2 to A3 over HTTP with the header secret and a real token (2026-12-10)
- [x] Voice call on Vapi: verify, balance, billing query logged (2026-12-10)
- [ ] Voice tests of the danger and transfer cases
- [ ] Replace the data-table stand-ins with Postgres before A5 (A2, A3)
- [ ] On-call alert when an account is locked (A2)

## Build standards

n8n workflows follow the `n8n-build-checklist` canvas standard (numbered section notes, per-node notes, red setup checklist). No credentials in these docs.

## Portfolio notes

- Label it **"Concept and architecture"** until it is built and tested. Do not present it as live.
- Story: Australian BPOs move high call volumes offshore to the Philippines. This design adds AI to first-line calls without risking a dropped call.
- Three decisions worth showing: n8n is kept out of the live audio path; the last backup uses no AI and no n8n; every job is saved before work starts so nothing is lost.
- Assets to capture once built: the process map, n8n canvases, a recorded failure drill (pull the plug, call still answered), the daily report.
- When it is built, run the `building-portfolio-case-studies` skill for the case study.
