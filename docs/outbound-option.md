# Outbound calls: option brief

Status: **not built, not scoped with the client** (2026-12-11). Covers outbound calls and SMS. The current build is inbound only: the customer calls, the AI answers. This brief is here so we can answer if the client asks about outbound. Check every rule below with the client's legal or compliance team before building. The telemarketing standard is being remade (see Rules).

## 1. What outbound could do

Ordered from safest to riskiest. "Service" calls are about the customer's existing account; "marketing" calls try to sell.

| # | Use case | Type | Notes |
|---|---|---|---|
| 1 | Payment due reminder (before the due date) | Service | Simple script. Good first pilot |
| 2 | Appointment or meter-access confirmation | Service | Appointment reminders are named as not telemarketing in the 2017 Regulations |
| 3 | Callback for a case the AI already logged (A3) | Service | Reuses existing cases. Urgent callbacks should stay with a person |
| 4 | Overdue bill or hardship check-in | Service, sensitive | Debt collection guideline applies. Vulnerable customers. Hand over early |
| 5 | Satisfaction survey | Research | Research call hours apply |
| 6 | Plan offers, retention, upsell | Marketing | Telemarketing: Do Not Call Register, consent, strict hours. Highest risk |

Recommendation if asked: pilot **#1 or #2** only. Keep #4 with people until the pilot is proven, and treat #6 as a separate project.

## 2. Rules to design for (Australia)

| Rule | What it means for the build | Source |
|---|---|---|
| AI or pre-recorded voices on commercial calls are telemarketing calls | Any sales call by the AI is regulated telemarketing | ACMA statement of expectations |
| Telemarketing hours: weekdays 9am–8pm, Saturday 9am–5pm, no Sundays or national public holidays | Dialer only calls inside these hours, in the **customer's** time zone and state | Telemarketing and Research Calls Industry Standard 2017 |
| Research calls: weekdays 9am–8:30pm, weekends 9am–5pm, no national public holidays | Survey calls (#5) | Same standard |
| Debt contact by phone: weekdays 7:30am–9pm, weekends 9am–9pm; about 3 contacts a week or 10 a month | Frequency cap per customer for #4 (guideline, not law, but regulators enforce on it) | ACCC/ASIC debt collection guideline |
| Do Not Call Register | Wash marketing lists against the register. Service calls to existing customers are generally outside it, but confirm the call's primary purpose with legal | Do Not Call Register Act 2006 |
| Identify the caller and give a working caller ID | Say the company and purpose at the start. No hidden number | Industry standard |
| Twilio sends at most 1 outbound call per second by default (CPS) | About 3,600 calls an hour at most. Raising CPS costs a monthly fee and needs an approved Business customer profile. Outbound also counts toward the account's concurrent-call limit, so cap it to protect inbound | Twilio CPS and concurrency docs |
| Standard sunsets 1 April 2027 | ACMA consultation closes 31 January 2027. Rules may change before we build | ACMA consultation, Dec 2026 |

## 3. Safety rules carried over from inbound

- **Say it is an AI and that the call is recorded**, same as inbound.
- **Verify before disclosing.** Whoever answers may not be the account holder. Use the A2 check (account number, postcode, date of birth) before any balance or account detail.
- **Voicemail gets a generic message only**: company name, "please call us back", the number. Never a balance, a due date or the reason for the call.
- **Danger and family violence rules still apply.** If the person mentions danger, give the safety line and hand over, same as inbound.
- **Do not call customers with a family violence or safety flag.** A call or voicemail can reveal the account to the person they are escaping. Exclude them from every outbound list.
- Also exclude: life support customers for anything but their required notices, customers in a hardship program (unless the call is part of that program), and anyone who asked not to be called.
- Wrong person or "stop calling me": mark do-not-contact and end politely.

## 4. How it fits the current build

```
New A8 Campaign Scheduler (n8n)
  call list (Postgres) → eligibility filter → dialer queue
     filter: hours in customer's time zone · frequency cap · DNC wash (marketing only)
             · do-not-contact · family violence / safety / hardship / life support flags
  → Twilio outbound call → Ava (Vapi) with an outbound script
       → voicemail detected? → generic message, end
       → person answers → identify company + AI + recording → A2 verify → task
       → A3 logs the outcome (paid, promised, callback, wrong person, do-not-contact)
       → risky or unsure → hand over to a person (A1 handoff)
```

Reused as-is: A2 identity check, A3 case logging, the agent's safety rules, the audit trail. New: the scheduler and filter (A8), an outbound script, voicemail detection, outcome codes, a concurrency cap so outbound never takes lines away from inbound callers.

## 5. SMS (texts)

Same split as calls: **service texts** about the customer's own account are low risk; **marketing texts need consent**. Sending marketing texts without consent ("cold SMS") is not allowed in Australia or the US, whatever the plan or tool.

### What SMS could do

| # | Use case | Type | Notes |
|---|---|---|---|
| 1 | Case reference after a call ("Your reference is 261210-5") | Service | Natural fit for A3. Good first pilot |
| 2 | Bill due reminder, appointment or meter-access confirmation | Service | Pairs with outbound use cases #1 and #2 |
| 3 | Offers, plan changes, retention | Marketing | Needs consent, sender ID and unsubscribe. Separate project |

### Rules to design for

| Rule | Australia | US (if ever needed) |
|---|---|---|
| Consent for marketing texts | Express or inferred consent (an existing relationship). The sender must be able to prove it | Prior express written consent for marketing texts. Informational texts need lighter consent |
| Purely factual texts (bill, appointment, reference number) | Not "commercial", so no consent or unsubscribe needed, but the sender must be identified | Lower bar, still check the consent type |
| Identify the sender | Clear sender name and contact details, accurate for at least 30 days | Brand name in the message |
| Unsubscribe | Every marketing text has a free opt-out, actioned within 5 working days | "Reply STOP" honoured |
| Sender registration | Branded (alphanumeric) sender IDs must be on the ACMA **SMS Sender ID Register** (enforced from 1 July 2026). Needs an ABN | **A2P 10DLC**: register the business and campaign with carriers before sending from a US local number |
| Penalties | ACMA infringement notices and court penalties per breach | Statutory damages of $500 per text, up to $1,500 if wilful; class actions are common |

### Safety rules for texts

- **No account details in a text.** No balance, due amount or reason for contact. The phone may not be with the account holder. The reference number and "call us on…" are enough.
- **Same exclusions as calls:** never text customers with a family violence or safety flag, or anyone marked do-not-contact.
- **Only to the number on the account** (from A2), never to a number the caller reads out unless it is verified first.
- Log every text (A3 outcome or the audit trail).

### Twilio trial limits (current demo account)

- Texts and calls only to **verified numbers** (up to 5), with a trial prefix or Twilio templates. No random numbers.
- 50 messages a day. International texts need Messaging Geographic Permissions.
- Upgrading is needed before any pilot; that also unlocks call recording and Australian numbers (with regulatory documents).

## 6. What we need from the client

1. Which use case first, and is it service or marketing?
2. Their compliance team's sign-off on hours, frequency and the script.
3. The customer flags we must exclude (family violence, hardship, life support, do-not-contact) and where they live.
4. Customer time zones or state, for calling hours.
5. Their caller ID number and how callbacks to it are answered.
6. Who handles handovers during outbound hours.
7. Whether their CRM or dialer already does outbound, so we add to it instead of competing with it.
8. Whose Twilio account we use. Their own, with an approved Business customer profile, is needed for unlimited concurrent calls and a higher CPS.
9. For SMS: which texts they want, their sender name (and whether it is on the SMS Sender ID Register), and how marketing consent is recorded today.

## 7. Short answer for the client

> "The current build answers inbound calls. Outbound uses the same pieces: the identity check, the case logging and the safety rules. We would add a scheduler that only calls eligible customers, at permitted hours in their own time zone, and never calls anyone flagged for safety or hardship. I'd start with one low-risk service call, like payment reminders, and get your compliance team to sign off the script and the hours first. Texts work the same way: a case reference or a reminder is easy; marketing texts need the customer's consent and an unsubscribe."

## Sources

- [Do Not Call Register: industry standards (calling hours)](https://www.donotcall.gov.au/industry/industry-overview/industry-standards)
- [Telecommunications (Telemarketing and Research Calls) Industry Standard 2017](https://www.legislation.gov.au/F2017L00323/2017-03-28/2017-03-28/text/original/epub/OEBPS/document_1/document_1.html)
- [ACMA: remaking the telemarketing and research calls industry standard (Dec 2026)](https://www.acma.gov.au/consultations/2026-12/proposal-remake-telemarketing-industry-standard)
- [ACMA statement of expectations: use of consent in telemarketing](https://acma.gov.au/sites/default/files/2024-06/ACMA%20-%20Statement%20of%20Expectations%20-%20Use%20of%20consent%20in%20telemarketing%20~%20marketing%20FINAL_0.DOCX)
- [ACCC: debt collection rules](https://www.accc.gov.au/business/debt/debt-collection-rules)
- [ACCC/ASIC debt collection guideline (April 2021)](https://www.accc.gov.au/system/files/Debt%20collection%20guideline%20for%20collectors%20and%20creditors%20-%20April%202021.pdf)
- [Do Not Call Register Act 2006](https://legislation.gov.au/C2006A00088/asmade/2006-06-30/text/original/epub/OEBPS/document_1/document_1.html)
- [ACMA: avoid sending spam (consent, sender ID, unsubscribe)](https://www.acma.gov.au/avoid-sending-spam)
- [ACMA fact sheet: email and SMS unsubscribe rules](https://acma.gov.au/sites/default/files/2024-05/Fact%20sheet%20-%20email%20and%20SMS%20unsubscribe%20rules.pdf)
- [business.gov.au: promoting your business by email or text](https://business.gov.au/marketing-and-advertising/promoting-your-business-by-email-or-text-messages)
- [ACMA: SMS Sender ID Register rules](https://www.acma.gov.au/sms-sender-id-register-rules-telcos)
- [Infobip: Australia alphanumeric sender ID registration (dates)](https://www.infobip.com/docs/essentials/australia-registration/australia-sms-alphanumeric-sender-id-registration)
- [Nelson Mullins: mobile messaging in 2026, opt-ins and opt-outs (TCPA)](https://nelsonmullins.com/insights/alerts/fcc-download/all/mobile-messaging-in-2026-mind-your-opt-ins-and-opt-outs)
- [SimpleTexting: TCPA violations and penalties](https://simpletexting.com/sms-compliance/violations-fines-penalties/)
- [Twilio: free trial account restrictions](https://help.twilio.com/articles/360036052753)
- [Twilio: call concurrency limits by customer profile](https://help.twilio.com/articles/223180028)
- [Twilio: CPS and concurrent call limits](https://help.twilio.com/articles/40868960307995)
