# A7 Ops Guard: Technical

| | |
|---|---|
| Runs on | n8n scheduled workflows, primary and standby (single-run via `job_runs`) |
| Owns | Spend caps, threshold alerts, daily report |
| Status | Design only |

## Schedule

| Every | Job | `job_runs` period |
|---|---|---|
| 5 minutes | Spend and threshold checks | `YYYY-MM-DDTHH:MM` rounded to 5 minutes |
| Daily 07:00 Australia/Sydney | Daily report | `YYYY-MM-DD` |

## Spend check

Minutes and estimated cost come from the `calls` table (A4) times the agreed per-minute rate, cross-checked daily against vendor usage.

| Level of daily cap | Action |
|---|---|
| 50% | Notice in chat |
| 80% | Alert to Martin and the client contact |
| 100% | Page on-call. A person decides whether to switch to `human` mode |
| 120% | Automatic `POST /admin/mode human` |

The 100% step needs a person because sending every call to humans can overload the client's team.

## Threshold alerts (15-minute window)

| Metric | Alert when |
|---|---|
| Tool error rate (A2, A3) | Over 2% |
| Handoff rate | Over 40% (AI is struggling) |
| p95 tool response time | Over 2.5 s |
| AI legs with no finished mark and no handoff (A1) | Over 5% (placeholder; includes callers who hung up first) |
| QA flags (A4) | Any card-number or before-verification flag |

## Daily report

Calls, AI-resolved %, handoff % and top reasons, average handle time, failover events, dead outbox rows, QA flags, spend vs cap. Sent by email and chat, and saved to a `daily_reports` table.

## Backups

| Level | What takes over | Trigger |
|---|---|---|
| Primary | n8n primary | Normal |
| Backup 1 | Hard limits at the vendors: concurrency limit on the voice plans and Twilio usage alerts. These work even when n8n is down | n8n down or checks not running |
| Backup 2 | A6 Watchdog alerts if no `spend_check` row in `job_runs` for 15 minutes, or no daily report by 07:30 | Ops Guard itself not running |

## Guard rails

- Test calls from A6 are excluded from all numbers.
- The 120% automatic switch is the only data-changing action, and it uses the same audited `/admin/mode` endpoint with its own secret (`ADMIN_SECRET_OPS`).
- Reports contain no personal data.

## Tests

| # | Test | Expected |
|---|---|---|
| 1 | Seed `calls` to 81% of cap | One 80% alert, not repeated each run |
| 2 | Seed to 121% | Mode switched to `human`, logged |
| 3 | Inject 3% tool errors | Error-rate alert |
| 4 | Run on both instances | One report only |
| 5 | Disable the workflow | Watchdog alert within 15 minutes |
