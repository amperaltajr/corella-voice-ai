# A6 Watchdog: Technical

| | |
|---|---|
| Runs on | Scheduled function on a **different provider** from n8n and the voice vendors |
| Why outside n8n | It must still work when n8n is the thing that broke |
| Owns | Health checks, test calls, router mode, hooks proxy target, stuck-work alerts |
| Status | Design only |

## Schedule

| Every | Check |
|---|---|
| 1 minute | `GET` router `/health`, n8n primary and standby `/healthz`, database health endpoint |
| 1 minute | Oldest `pending` outbox row and count of `dead` rows (read-only database user) |
| 10 minutes | Test call: Twilio places a call from a test number to the service number. The router tags it as a test. Pass = AI answers within 5 s and an end-of-call event arrives |

## Decisions

| Condition | Action |
|---|---|
| Primary AI fails 2 checks in a row | `POST /admin/mode backup1`, alert |
| Backup AI also failing | `POST /admin/mode human`, page on-call |
| n8n primary fails 2 checks in a row | Point the hooks proxy at the standby, alert |
| Oldest pending row over 15 minutes, or any `dead` row | Alert "automations stuck" |
| Everything healthy | Write heartbeat |

Two failures in a row stops one slow check from flipping the system.

**Fail-back is an open decision.** Option A: manual, a person confirms primary is healthy. Option B: automatic after 10 healthy checks in a row. Recommendation: manual for the pilot.

## Hooks proxy

All n8n webhooks use one address (`hooks.DOMAIN`) behind a proxy or load balancer. The watchdog switches the origin through its API. DNS changes are avoided because cached records can keep sending traffic to a dead server for minutes.

## Backups

| Level | What takes over | Trigger |
|---|---|---|
| Primary | Watchdog A, provider 1 | Normal |
| Backup 1 | Watchdog B on a second provider. Only the holder of a lease (key with 2-minute expiry) acts; the other watches A's heartbeat and takes the lease if it goes stale | Watchdog A down |
| Backup 2 | Third-party uptime monitor checking router `/health` and `hooks.DOMAIN/healthz`, paging on-call | Both watchdogs down |

## Guard rails

- The watchdog can only change router mode and proxy target. It cannot touch prompts, workflows or data.
- It calls `/admin/mode` with its own secret (`ADMIN_SECRET_WATCHDOG`).
- At most 4 switches per hour. More than that pages on-call and stops switching (flapping protection).
- Every switch is logged with the reason and check results.
- Test calls use a test number excluded from A7 reports and billing totals.

## Tests

| # | Test | Expected |
|---|---|---|
| 1 | Block the primary AI | Mode `backup1` within 2 to 3 minutes |
| 2 | Block both AIs | Mode `human`, on-call paged |
| 3 | Stop n8n primary | Proxy points at standby |
| 4 | One failed check only | No switch |
| 5 | Stop watchdog A | Watchdog B takes the lease |
| 6 | Stop both watchdogs | Uptime monitor pages on-call |
| 7 | Force 5 flips in an hour | Switching stops, on-call paged |
