# A3 Create Case: Technical

| | |
|---|---|
| Runs on | n8n (webhook workflow), primary and standby |
| Called by | Voice AI tool `create_case`, during the call |
| Owns | Logging caller requests and giving a reference number |
| Time budget | Respond within 1 s |
| Status | Built with mock data, published (n8n: `Corella \| A3 Create Case`) |

## As built (demo stand-ins)

The sections below describe the target design. The current build differs:

| Target | Built now |
|---|---|
| `https://hooks.DOMAIN/tools/create-case` | n8n path `corella/create-case` |
| Postgres `outbox` with a unique key | Data table `corella_outbox`: look up the key, then insert |

- Called by voice from the Vapi trial on 2026-12-10 with the token from A2: two billing queries saved. `caller_id` is empty on browser calls.
- Optional field `caller_id`, filled by the platform, is saved for `callback` and `new_customer_enquiry`.
- Codes: `bad_request`, `verification_required` (missing, wrong, expired or another call's token), `save_failed` (the agent says the request is noted and gives no reference).
- Card numbers (13 to 19 digits) are replaced with `[removed]` before anything is stored. `details` is limited to 2,000 characters.
- The data table has no unique constraint, so two identical requests arriving at the same moment can both be saved. Postgres fixes this.
- Tested 2026-12-10: a real A2 token was accepted (webhook input pinned).
- Successful run data is not stored; failed runs still are, and can contain caller details.
- Tested 2026-12-10 over HTTP: no secret gets 403, correct secret passes with a real token.
- Not yet tested: tests 4, 6 and 7.

## Trigger

`POST https://hooks.DOMAIN/tools/create-case`, header auth with a shared secret.

## Request

```json
{
  "call_id": "CA123",
  "verification_token": "from A2, required for account cases",
  "case_type": "move_out",
  "details": { "move_date": "2027-01-15", "new_address_postcode": "3000" },
  "callback_window": "weekday mornings"
}
```

Allowed `case_type` values:

| Type | Needs A2 token |
|---|---|
| `move_in_existing_customer`, `move_out`, `billing_query`, `meter_read` | Yes |
| `callback`, `new_customer_enquiry` | No (uses caller ID) |

## Response

```json
{ "ok": true, "reference": "CE-261210-4821" }
```

## Why the records system is not called here

A slow records system must not keep a live caller waiting. This workflow only saves the request to the outbox and answers. The outbox worker (A5) creates the case in the records system afterwards.

## Workflow

1. Webhook (header auth).
2. Code: validate fields and `case_type` against the allow-list.
3. Code: check the A2 token signature, expiry and `call_id` match when the type needs it.
4. Postgres: insert into `outbox` with `idempotency_key = {call_id}:case:{case_type}`.

```sql
insert into outbox (idempotency_key, call_id, event_type, payload)
values ($1, $2, 'case_requested', $3)
on conflict (idempotency_key) do update set updated_at = now()
returning id, created_at;
```

5. Code: build the reference from the date and outbox id. A repeat request returns the same reference.
6. Respond to Webhook.

Outbox table and worker: see [A5 technical](../A5-outbox-replay/technical.md).

## Backups

| Level | What takes over | Trigger |
|---|---|---|
| Primary | n8n primary saves the request, A5 creates the case | Normal |
| Backup 1 | Outbox retries the case creation with backoff | Records system down or erroring |
| Backup 2 | Standby n8n via the hooks proxy | n8n primary down |
| Final safe path | Agent says the request is noted. A4 or A5 rebuilds it from the end-of-call report (`requested_case`) | Both n8n instances down during the call |

## Guard rails

- Account changes need a valid A2 token.
- Allow-list of case types. No refunds, cancellations of hardship plans or price changes through the AI.
- The case is a request for a person to action. The AI never says it has been completed.

## Idempotency

`{call_id}:case:{case_type}` is unique in `outbox`. The records system write uses the same key as its external reference, so a replay updates instead of duplicating.

## Tests

| # | Test | Expected |
|---|---|---|
| 1 | Valid move-out with token | Reference returned under 1 s |
| 2 | Same request sent twice | Same reference, one outbox row |
| 3 | Move-out without token | Rejected, agent asks to verify |
| 4 | Records system down | Reference returned, case created after recovery |
| 5 | Unknown `case_type` | `bad_request` |
| 6 | n8n primary stopped mid-test | Standby answers |
| 7 | Both n8n stopped | Agent says noted, case appears after recovery |
