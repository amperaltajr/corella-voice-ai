# n8n backup (2026-12-11)

A2 and A3 as they were published in n8n Cloud, with the demo data tables. All data is mock.

## Restore into another n8n instance

1. Create these data tables with the columns listed in `data-tables/*.json`: `corella_customers_mock`, `corella_verify_attempts`, `corella_outbox`, `corella_audit`. Add the rows from `corella_customers_mock.json`. The outbox rows are old test cases and are not needed.
2. Import `a2-customer-lookup.json` and `a3-create-case.json` (workflow menu, Import from File).
3. Data table nodes point to table IDs from the old instance. Select the new table in each one.
4. Credentials are not in the files. Create **Corella Tools Secret** (Header Auth, header `X-Corella-Secret`) and **Corella Token Signing** (Crypto, HMAC secret), then select them on the nodes. A2 and A3 must use the same signing secret.
5. Publish both workflows, then change the two tool URLs in Vapi to the new webhook addresses and send the new header secret.
6. Test with `../tools/test-http.ps1`.
