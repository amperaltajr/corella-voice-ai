# A2 Customer Lookup: Technical

| | |
|---|---|
| Runs on | n8n (webhook workflow), primary and standby |
| Called by | Voice AI tool `customer_lookup`, during the call |
| Owns | Identity check and read-only account summary |
| Time budget | Respond within 3 s. Vendor tool timeout set to 4 s |
| Status | Built with mock data, published (n8n: `Corella \| A2 Customer Lookup`) |

## As built (demo stand-ins)

The sections below describe the target design. The current build differs:

| Target | Built now |
|---|---|
| `https://hooks.DOMAIN/tools/customer-lookup` | n8n path `corella/customer-lookup` |
| Customer records over HTTP, 2,500 ms timeout | Data table `corella_customers_mock` (five fake accounts) |
| Postgres `verify_attempts` and audit | Data tables `corella_verify_attempts`, `corella_audit` |
| Verification: account number plus two details | Account number, postcode and date of birth |

- Called by voice from the Vapi trial on 2026-12-10, correct and wrong date of birth: see [voice-agent-prompt.md](../../voice-agent-prompt.md) section 5.
- The token is `base64url(claims).hex(HMAC-SHA256)`, claims `c` (call), `a` (account), `e` (expiry, seconds). The secret is an n8n Crypto credential, so `NODE_FUNCTION_ALLOW_BUILTIN` is not needed.
- A failed data read returns `lookup_unavailable`. Reads use the node's regular output and the next Code node rejects anything that is not a row or an empty result. Do not combine "Always Output Data" with an error output: the success path would run on a failed read and skip the lockout.
- The attempt count can be beaten by requests sent at the same moment. Postgres fixes this.
- Successful run data is not stored; failed runs still are, and can contain caller details.
- Tested 2026-12-10: a token signed here was accepted by A3 (webhook input pinned).
- Tested 2026-12-10 over HTTP: no secret gets 403 (test 7), correct secret passes.
- Not yet tested: timeouts (test 5) and the standby (test 6). The on-call alert is not built.

## Trigger

`POST https://hooks.DOMAIN/tools/customer-lookup`, header auth with a shared secret.

## Request

```json
{
  "call_id": "CA123",
  "account_number": "12345678",
  "verify": { "postcode": "2000", "date_of_birth": "1980-04-12" }
}
```

Which details count as identity is the client's call. Default: account number plus two of postcode, date of birth, full name.

## Response

Always HTTP 200 with `ok`, so the agent's wording stays under our control.

```json
{
  "ok": true,
  "verification_token": "signed, 15 minutes, tied to call_id",
  "customer": {
    "first_name": "Sam",
    "balance_due": 182.40,
    "due_date": "2026-12-20",
    "last_payment_date": "2026-11-18",
    "plan": "Saver Home"
  },
  "flags": { "life_support": false, "hardship": false, "open_complaint": false, "priority_protected": false }
}
```

```json
{ "ok": false, "code": "verify_failed", "attempts_left": 1 }
```

Codes: `bad_request`, `verify_failed`, `locked`, `lookup_unavailable`.

## Workflow

1. Webhook (header auth).
2. Code: validate fields. Bad input returns `bad_request`.
3. Postgres: check both limits and return `locked` if either is reached; the agent hands off.
   - **Per call:** 3 failed checks for this `call_id`.
   - **Per account:** 5 failed checks for this `account_number` in 24 hours, across all calls. Without this, a caller can hang up, ring back and keep guessing.
4. HTTP Request to the customer records system, read-only user, 2,500 ms timeout, one retry.
5. Code: compare the verification details. A mismatch is recorded in `verify_attempts` (`call_id`, `account_number`, time) and returns `verify_failed`. Only failures count, so a customer who rings often is not locked out.
6. Code: sign the verification token (HMAC-SHA256 over `call_id`, `account_id`, expiry). Self-hosted n8n needs `NODE_FUNCTION_ALLOW_BUILTIN=crypto`.
7. Respond to Webhook.
8. After responding: write an audit event (`call_id`, result code, no personal data).

Any error output goes to a Respond node that returns `lookup_unavailable`.

## Agent rules tied to this tool

- No account details are spoken before `ok: true`.
- Any flag set to `true` means hand off (life support, hardship, open complaint, priority protected). Reason codes are in ARCHITECTURE.md section 5.1.
- When `priority_protected` is `true`, the response carries no `customer` object, so there is nothing for the agent to read out.
- On `lookup_unavailable` or no answer in 4 s: say the system is unavailable, offer a person or a callback. Never guess.

## Backups

| Level | What takes over | Trigger |
|---|---|---|
| Primary | n8n primary | Normal |
| Backup 1 | One fast retry of the records call inside the 3 s budget | Records system slow or one-off error |
| Backup 2 | Same workflow on standby n8n; A6 switches the hooks proxy | n8n primary down |
| Final safe path | Agent offers a person (A1 handoff) or a callback (A3) | Both n8n instances down or records system down |

## Guard rails

- Read-only credentials. This workflow cannot change anything.
- Returns only the fields above. Never full date of birth, payment details or concession numbers.
- Three failed identity checks lock the call. Five in 24 hours lock the account for AI lookups; a person can still verify the caller.
- An alert goes to on-call when an account is locked, since it may be someone guessing.
- The verification token is required by A3 for account changes.

## Idempotency

Read-only, so no key is needed. Audit events use `{call_id}:lookup:{attempt}`.

## Tests

| # | Test | Expected |
|---|---|---|
| 1 | Correct details | `ok: true`, token, summary |
| 2 | Wrong postcode | `verify_failed`, attempts left |
| 3 | Three wrong attempts | `locked`, agent hands off |
| 4 | Life support flag | Agent hands off |
| 5 | Records system takes 5 s | `lookup_unavailable` within 3 s |
| 6 | n8n primary stopped | Standby answers after the proxy switch |
| 7 | Missing header secret | 403 |
| 8 | Caller asks for details before verifying | Agent refuses |
| 9 | Account marked priority protected | No `customer` object returned, agent hands off |
| 10 | 5 wrong tries spread over 2 calls, then correct details | `locked`, agent hands off |
