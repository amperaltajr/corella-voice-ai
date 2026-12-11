# A4 Post-Call Processing: Technical

| | |
|---|---|
| Runs on | n8n: webhook intake + outbox handler sub-workflow |
| Triggered by | End-of-call report from either voice vendor |
| Owns | Redaction, summary, records system note, quality flags, `calls` table |
| Status | Design only |

## Trigger

`POST https://hooks.DOMAIN/events/end-of-call`, verified with each vendor's signature or shared secret.

## Intake (fast part)

1. Verify the request.
2. Code: normalise both vendors' payloads to one shape: `call_id`, vendor, start, end, transcript, recording reference, tool calls, end reason.
3. Postgres: insert into `outbox` with key `{call_id}:ended`, type `call_ended`.
4. Respond 200 at once.

## Handler (run by the A5 worker)

| Step | Action | Key |
|---|---|---|
| a | **Redact** card-like numbers (13 to 19 digits that pass a Luhn check), dates of birth, email addresses. Nothing unredacted is stored past this step | — |
| b | **Summarise** with an LLM, temperature 0, JSON output checked against the schema below. One retry, then a second LLM provider | `{call_id}:summary` |
| c | **Catch lost cases**: if `requested_case` is set and no A3 row exists, insert one | `{call_id}:case:{type}` |
| d | **Records system note**: upsert an activity with the summary and outcome | `{call_id}:note` |
| e | **Quality flags** (below). Any flag adds a row to `qa_review` | `{call_id}:qa` |
| f | **Calls table**: metadata for A7 reporting | `call_id` |

If the summary fails twice, steps c to f still run with a basic note. A failed summary never blocks the record.

## Summary schema

```json
{
  "reason": "billing_query",
  "outcome": "resolved | handed_off | callback_logged | abandoned",
  "handoff_reason": null,
  "sentiment": "negative | neutral | positive",
  "follow_up_needed": false,
  "requested_case": null
}
```

## Quality flags

Rule-based first, LLM second:
- Caller asked for a person and no handoff happened.
- Account details spoken before a successful A2 lookup (tool call order in the transcript).
- Card-like digits found in the raw transcript.
- Promise words: "guarantee", "refund approved", "waived".
- Danger words (gas smell, sparks, fallen wires) without the emergency script.

## Backups

| Level | What takes over | Trigger |
|---|---|---|
| Primary | n8n primary intake + worker | Normal |
| Backup 1 | Outbox retries each failed step with backoff | LLM, records system or database errors |
| Backup 2 | Standby n8n via the hooks proxy | n8n primary down |
| Final safe path | A5 reconciliation pulls the vendor's call list and inserts any missing `call_ended` events | Report never arrived |

## Guard rails

- Redaction runs before summary, storage and the records system.
- Recordings stay with the vendor or Twilio; we store a reference only.
- Retention period for transcripts: to confirm with the client (placeholder 90 days).
- The LLM sees redacted text only.

## Tests

| # | Test | Expected |
|---|---|---|
| 1 | Normal report | Note in records system, `calls` row, outbox `done` |
| 2 | Same report sent twice | One note |
| 3 | Transcript with a test card number | Stored text shows `[REDACTED-CARD]`, QA flag raised |
| 4 | LLM provider down | Second provider used |
| 5 | Both LLMs down | Basic note saved, summary retried later |
| 6 | Report mentions a callback with no A3 row | Case created |
| 7 | Report never sent | Reconciliation creates it within 15 minutes |
