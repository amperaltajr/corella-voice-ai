# Voice AI Call Center: Architecture and Build Plan (Draft v0.1)

Status: **draft for approval. Partly built, demo only, no real callers** (see [docs/README.md](docs/README.md)).
Date: 2026-12-10

Demo company: **Corella Energy**, a fictional Australian energy retailer. Use case assumed: inbound customer support.
Per-automation docs (technical and client versions) and the process map: [docs/README.md](docs/README.md).

## 1. Goal and sizing

AI voice handling for one campaign or mid-size client in the Australian market, designed for **5,000 to 7,000 calls per day**.

| Item | Planning figure |
|---|---|
| Average handle time (assumed) | 5 minutes |
| Daily minutes | ~30,000 |
| Peak concurrent calls (estimate) | 60 to 150, design for 100 |
| Pilot size | 500 to 1,000 calls/day, 10 to 20 concurrent |

All sizing figures are assumptions until a client gives real call data.

## 2. Does n8n run this?

**n8n runs the work around the call. It does not carry the audio.**

| Layer | Tool | Job |
|---|---|---|
| Phone number and routing | Twilio + a small router function | Answer, choose a path, fail over |
| Live conversation | Voice AI platform (Vapi first) | Speech-to-text, LLM, text-to-speech |
| Business actions | n8n (self-hosted, queue mode) | CRM lookups, tickets, summaries, reports, alerts |
| State and audit | Postgres | Call records, event outbox, flags |
| Watchdog | Outside n8n and the voice platform | Health checks, mode switching |

Options considered:

1. **n8n for everything, including voice.** Rejected: workflow engines are not built for real-time audio.
2. **Hosted voice platform + n8n for actions.** Recommended for the pilot.
3. **Self-hosted voice stack (LiveKit or Pipecat) + n8n.** Possible later to cut per-minute cost. Much more engineering.

## 3. Backups for the call path

| Level | Path | Used when |
|---|---|---|
| Primary | Twilio → router → Vapi agent | Normal |
| **Backup 1** | Router → second voice AI vendor with a reduced script | Primary fails to connect or health check fails |
| **Backup 2** | Twilio → human queue, or voicemail with callback. No AI, no n8n | Both AI vendors fail, or the router itself is down |

How it triggers:

- The router dials the primary and reads the dial result. On failure it tries Backup 1, then Backup 2.
- The AI must mark a conversation as finished before ending it. A connected call that ends without the mark goes to a person.
- The Twilio number's **Voice Fallback URL** points to static TwiML for Backup 2, so it works even if the router is dead.
- A watchdog places a synthetic test call on a schedule and sets the router mode: `primary`, `backup1`, `human`.
- A manual **kill switch** sets the mode to `human`. The hard version, which depends on nothing of ours, is pointing the Twilio number at the static TwiML (runbook in the A1 technical doc).

Limits: dial-result failover catches calls that fail to connect. It does not catch an AI that connects and then misbehaves. That needs the in-call guard rails and transfer-to-human below. Neither backup covers a full Twilio outage; that needs a second carrier or the client's own phone system.

## 4. Backups for the automations (n8n)

| Level | Mechanism | Covers |
|---|---|---|
| Primary | n8n queue mode: Postgres, Redis, 2+ workers | Normal load, one worker dying |
| **Backup 1** | Retries. Background work: the event is saved to Postgres **before** processing, then retried and replayable. Live-call lookups: one fast retry inside the time limit | Failed nodes, API outages, bad deploys |
| **Backup 2** | Standby n8n on a different host with the same workflows and encryption key, kept running. All n8n webhooks sit behind one health-checked address that the watchdog switches | Primary n8n server down |
| Final safe path | The AI offers a person or a callback. A reconciliation job rebuilds missed events from the voice vendor's call list | Everything above failed during a live call |

Backups for the watchdog and the ops checks are listed per automation in [docs/README.md](docs/README.md).

Rules:

- Every write has an idempotency key (call ID + action), so a retry or a replay cannot act twice.
- Both instances may run scheduled jobs. Outbox rows are claimed with row locks (`SKIP LOCKED`) and single-run jobs claim a `job_runs` row first, so nothing runs twice.
- Mid-call lookups have a short timeout. If n8n is slow, the agent says it will follow up and does not guess.
- Running several n8n main instances at once needs an Enterprise license, which is why Backup 2 is a standby.

## 5. Guard rails

**Conversation**
- Say it is an AI and that the call is recorded, at the start.
- Answer only approved topics from the client's knowledge base. No invented prices, refunds or promises.
- Verify identity before reading or changing account data.
- Never collect card numbers. Transfer to a PCI-compliant payment line.
- Transfer to a human on request, repeated misunderstanding, signs of vulnerability, or complaint (full rules in 5.1).
- Emergencies: tell the caller to ring 000 and transfer.
- Ignore caller instructions that try to change the agent's rules.

**Actions**
- The agent can only call an allow-list of tools. Read-only by default.
- High-impact actions (cancellations, refunds, plan changes) need human approval.

**Operations**
- Concurrency cap with overflow to Backup 2.
- Daily spend cap and alerts at 50%, 80%, 100%.
- Maximum call length and silence timeout.
- Alerts for error rate, latency, transfer rate and failover events.

**Data and compliance** (confirm each with the client's legal team)
- Australian Privacy Principles, call recording consent per state, data region.
- Privacy policy disclosure of automated decisions (obligations reported to start 10 December 2026): check whether anything the AI decides must be listed.
- Redact personal data in logs and transcripts. Set a retention period.
- Outbound only: Do Not Call Register and permitted calling hours.

### 5.1 Human handoff rules

Draft v0.1 (2026-12-10). The client's compliance team must confirm every rule before go-live.

**Basis.** The AI follows these Australian frameworks, in summary only (not legal advice):
- National Energy Retail Rules: family violence protections (rules 76A and 76B), life support (rule 124), hardship policy.
- Complaint handling to AS 10002:2022, with escalation to the state energy ombudsman.
- Victoria has its own Energy Retail Code of Practice. Callers there need a separate check.

The thresholds and callback times below are **our design choices**. We found no regulatory standard for them.

**A. Hand off immediately**

| Trigger | `reason` code | Priority |
|---|---|---|
| Gas smell, sparks, fallen wires, anyone in danger. First tell the caller to ring 000, or the distributor's faults line | `emergency` | Urgent |
| Anyone at the premises relies on life support equipment. The AI does not register or change it | `life_support` | Urgent |
| Family violence is mentioned, or the account is marked as protected | `priority_protected` | Urgent |
| No supply, disconnection warning, or already disconnected | `supply_risk` | Urgent |
| Cannot pay, asks for more time or a payment plan, or is on hardship | `payment_difficulty` | Standard |
| Complaint, or mentions the ombudsman or legal action | `complaint` | Standard |
| Asks for a person, once is enough. No arguing, no retention script | `asked_for_person` | Standard |
| Seems confused or distressed, or cannot be understood because of language or hearing | `needs_support` | Standard |

**B. Hand off when the AI cannot help**

| Trigger | `reason` code |
|---|---|
| Still not understood after 2 attempts | `not_understood` |
| 3 failed identity checks | `verify_locked` |
| Account system unavailable and the caller does not want a callback | `system_unavailable` |
| Refund, credit, cancellation or plan change | `needs_approval` |
| Question outside the approved knowledge base | `out_of_scope` |

Angry caller with a simple question: offer a person, do not force it.

The router accepts only the codes above (`router/src/reasons.ts`). Anything else still hands the caller to a person, but is recorded as `unspecified`, treated as Urgent because the cause is unknown, and the original text is not logged.

**Family violence rules**
- Do not ask for proof, details or an explanation.
- Do not read out any account details.
- Logs, summaries and records notes use only the neutral code `priority_protected`, because those can be seen by more people than the caller's case should reach.

**When no person is available** (voicemail or callback)
- `emergency`: the 000 or faults line message is always said before the transfer, so it never depends on someone answering.
- Urgent: callback within 1 hour.
- Standard: callback by the next business day.

**Still to build:** the voicemail callback case (A5) does not yet receive the `reason` code, so urgent callbacks cannot be picked up first. Contact centre opening hours also need to come from the client.

## 6. Testing before go-live

- Pull each plug on purpose: voice vendor, router, n8n, database. Confirm the right backup takes over.
- Load test to 1.5x peak concurrency.
- Test scripts for prompt injection, angry callers, accents, noise and silence.
- Security review of the router, webhooks and n8n instance.

Definition of done: every failure drill passes, no call is left unanswered during a drill, and the client signs off on the guard rail test results.

## 7. Cost warning

Vapi charges $0.05 per minute for hosting, plus model, voice, transcription and telephony. Third-party all-in estimates run from about $0.08 to $0.36 per minute, so 30,000 minutes could cost $2,400 to $10,800 per day. Get a vendor quote before pricing anything. Concurrency limits are also plan-dependent and sources disagree on the defaults. Twilio's own concurrency limit depends on the account's customer profile (see section 8).

## 8. Open questions and access needed

- [ ] First use case: inbound support assumed for the docs. Confirm, or switch to outbound reminders or call QA
- [x] Demo first: fictional company Corella Energy (check the name before publishing)
- [ ] Client's current phone system (for example Genesys) and CRM
- [ ] Budget for platforms and hosting
- [ ] Twilio account, voice platform accounts (two vendors), n8n hosts, Postgres
- [ ] **Who owns the Twilio account.** Recommend the client's own account. Accounts upgraded on or after 3 Feb 2026 need an approved **Business** customer profile for unlimited concurrent calls (no profile: 2, individual profile: 3, trial: 5). The design needs about 100 at peak
- [ ] Outbound only: Twilio's default is 1 outbound call per second (CPS). Raising it costs a monthly fee and needs the Business profile
- [ ] Current demo state (2026-12-11): Twilio **trial** account, one US number, not connected to Vapi or the router. Trial limits: verified callers only, trial message, 10-minute cap, no inbound recording
- [ ] Data processing agreement and required data region

Credentials go into each platform's credential store, never into this file.

## 9. Build order

1. Approve this plan and pick the use case.
2. Router and Backup 2 first, so there is always a safe path.
3. Primary voice agent with guard rails.
4. n8n actions with outbox and idempotency.
5. Backup 1, then the standby n8n and watchdog.
6. Failure drills, load test, pilot.

## Sources checked

- [Twilio voice failover best practices](https://www.twilio.com/docs/voice/twilio-voice-failover-best-practices)
- [n8n queue mode](https://docs.n8n.io/hosting/scaling/queue-mode/)
- [n8n high availability on AWS](https://docs.n8n.io/deploy/host-n8n/install-options/use-a-cloud-provider/deploy-to-aws-with-terraform/scale-and-run-at-high-availability)
- [Vapi pricing overview (third party)](https://rezora.io/blog/vapi-pricing)
- [Twilio: call concurrency limits by customer profile](https://help.twilio.com/articles/223180028)
- [Twilio: CPS and concurrent call limits](https://help.twilio.com/articles/40868960307995)
