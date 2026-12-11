# A5 Outbox Replay and Reconciliation: Technical

| | |
|---|---|
| Runs on | n8n scheduled workflows + Error Trigger workflow, on primary **and** standby |
| Owns | The outbox table, retries, dead letters, rebuilding missed events |
| Status | Design only |

This is Backup 1 for every background automation.

## Tables

```sql
create table outbox (
  id               bigserial primary key,
  idempotency_key  text not null unique,
  call_id          text not null,
  event_type       text not null,
  payload          jsonb not null,
  status           text not null default 'pending'
                   check (status in ('pending','processing','done','dead')),
  attempts         int not null default 0,
  next_attempt_at  timestamptz not null default now(),
  locked_by        text,
  locked_until     timestamptz,
  last_error       text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index outbox_ready on outbox (next_attempt_at) where status = 'pending';

create table job_runs (
  job_name   text not null,
  period     text not null,
  host       text not null,
  started_at timestamptz not null default now(),
  primary key (job_name, period)
);
```

## Parts

### 1. Worker (every minute)

Claim up to 50 ready rows. `SKIP LOCKED` lets primary and standby run together without taking the same row.

```sql
update outbox o
set status = 'processing', locked_by = $1,
    locked_until = now() + interval '5 minutes',
    attempts = attempts + 1, updated_at = now()
where o.id in (
  select id from outbox
  where status = 'pending' and next_attempt_at <= now()
  order by id limit 50
  for update skip locked
)
returning o.*;
```

Each row goes to the sub-workflow for its `event_type` (`case_requested`, `call_ended`, `voicemail`). Success sets `done`.

### 2. Failure and backoff

```sql
update outbox set
  status = case when attempts >= 6 then 'dead' else 'pending' end,
  next_attempt_at = now() + case attempts
    when 1 then interval '1 minute'  when 2 then interval '5 minutes'
    when 3 then interval '15 minutes' when 4 then interval '1 hour'
    else interval '6 hours' end,
  last_error = left($2, 2000), locked_by = null, locked_until = null, updated_at = now()
where id = $1;
```

A row becoming `dead` sends an alert.

### 3. Stale lock recovery (every 5 minutes)

```sql
update outbox set status = 'pending', locked_by = null, locked_until = null
where status = 'processing' and locked_until < now();
```

### 4. Error Trigger workflow

Any n8n workflow failure writes to `workflow_errors` (workflow, node, message, execution id) and alerts.

### 5. Reconciliation (every 15 minutes)

Runs once per period: it starts only if `insert into job_runs ... on conflict do nothing` returns a row.
- List the last 2 hours of calls from both voice vendors. Insert `call_ended` for any `call_id` with no outbox row (`on conflict do nothing`).
- List Twilio voicemail recordings from Backup 2. Insert a `voicemail` event, which creates a callback case.

### Voicemail intake

`POST https://hooks.DOMAIN/events/voicemail` receives Twilio's recording callback from the router's Backup 2.

1. Verify `X-Twilio-Signature` (HMAC-SHA1 with the Twilio auth token, over the exact public URL and the sorted parameters). Reject with 403 if it fails; without this anyone could create fake callbacks.
2. Insert a `voicemail` event with key `{call_id}:voicemail:{recording_sid}`. Reconciliation uses the same key, so one recording is never handled twice.
3. Respond 200.

### 6. Manual replay (runbook)

1. Fix the cause (credentials, records system, bad workflow change).
2. `update outbox set status = 'pending', attempts = 0, next_attempt_at = now() where status = 'dead' and event_type = $1;`
3. Watch the rows move to `done`.

## Backups

| Level | What takes over | Trigger |
|---|---|---|
| Primary | Worker on n8n primary | Normal |
| Backup 1 | The same worker on the standby, already running (row locks prevent doubles) | Primary down |
| Backup 2 | A6 Watchdog (outside n8n) alerts when the oldest pending row is over 15 minutes old or any row is `dead`. A person runs the runbook | Both n8n down, or a bug stops progress |

## Guard rails

- Every handler is idempotent (keys listed in A3 and A4), so a replay cannot double-act.
- `last_error` is trimmed and must not contain personal data.
- Done rows are deleted after the retention period.

## Tests

| # | Test | Expected |
|---|---|---|
| 1 | Records system down 30 minutes | Rows retry, all `done` after recovery |
| 2 | Primary and standby workers together | No row processed twice |
| 3 | Worker killed mid-row | Row back to `pending` after 5 minutes |
| 4 | Handler always fails | `dead` after 6 tries, alert |
| 5 | End-of-call report dropped | Reconciliation inserts it |
| 6 | Voicemail left on Backup 2 | Callback case created |
| 7 | Reconciliation on both instances | Runs once per period |
| 8 | Voicemail callback with a bad signature | 403, nothing saved |
