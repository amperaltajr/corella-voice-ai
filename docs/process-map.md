# Process Map: Corella Energy Voice AI Call Center

Corella Energy is a **fictional** Australian energy retailer used for this demo. Use case: inbound customer support, 5,000 to 7,000 calls per day.

The maps use Mermaid. They render in Obsidian, GitHub and most Markdown viewers.

Automation IDs (A1 to A7) match the folders in [automations/](automations/).

---

## 1. Client view: what happens on a call

```mermaid
flowchart TD
    A["Customer calls Corella Energy"] --> B{"Is the AI line healthy?"}
    B -- "Yes" --> C["AI answers.<br/>Says it is an AI and the call is recorded"]
    B -- "Main AI is down" --> D["Plan B: backup AI answers<br/>with a shorter script"]
    B -- "Both AIs are down" --> E["Plan C: call goes to a person,<br/>or voicemail with a callback"]
    C --> F{"What does the caller need?"}
    D --> F
    F -- "Account question" --> G["Check identity,<br/>then look up the account"]
    F -- "Moving house or<br/>wants a callback" --> H["Log a request and<br/>give a reference number"]
    F -- "Danger, outage, life support,<br/>hardship, complaint,<br/>or asks for a person" --> E
    G --> I{"Sorted?"}
    H --> I
    I -- "Yes" --> J["Call ends"]
    I -- "No" --> E
    E --> J
    J --> K["After the call: summary, note on<br/>the customer record, quality check"]
```

---

## 2. Technical view: all seven automations

```mermaid
flowchart TD
    caller(["Caller"]) --> num["Twilio number"]
    num -- "Voice URL" --> router["A1 Call Router"]
    num -. "Fallback URL<br/>router unreachable" .-> bin["Static TwiML Bin"]
    router -- "mode primary" --> ai1["Primary voice AI<br/>Vapi"]
    router -- "primary failed<br/>or mode backup1" --> ai2["Backup 1 voice AI<br/>second vendor"]
    router -- "both failed, handoff,<br/>or mode human" --> human["Backup 2<br/>client contact centre line,<br/>then voicemail"]
    bin --> human
    ai1 -- "tool calls and<br/>end-of-call events" --> hooks["hooks address<br/>health-checked proxy"]
    ai2 -- "tool calls and<br/>end-of-call events" --> hooks
    hooks --> n8nP["n8n primary<br/>A2 Lookup, A3 Case, A4 Post-call"]
    hooks -. "primary unhealthy" .-> n8nS["n8n standby<br/>same workflows"]
    n8nP --> db[("Postgres<br/>outbox, calls, job_runs")]
    n8nS --> db
    db --> crm["Customer records system"]
    replay["A5 Outbox Replay<br/>and Reconciliation"] --> db
    watchdog["A6 Watchdog<br/>outside n8n"] -. "sets router mode" .-> router
    watchdog -. "switches proxy" .-> hooks
    ops["A7 Ops Guard<br/>spend, alerts, daily report"] --> db
    watchdog -.-> alerts["On-call alerts"]
    ops -.-> alerts
```

---

## 3. When the call path breaks (A1)

```mermaid
flowchart TD
    s1["Call arrives"] --> s2{"Router reachable?"}
    s2 -- "No" --> s9["Static TwiML Bin"]
    s2 -- "Yes" --> s3{"Router mode?"}
    s3 -- "human" --> s8["Backup 2: dial client contact centre"]
    s3 -- "primary" --> s4["Dial primary AI"]
    s3 -- "backup1" --> s6["Dial backup AI"]
    s4 --> s5{"Dial result"}
    s5 -- "failed, busy,<br/>no answer" --> s6
    s5 -- "handoff flag set" --> s8
    s5 -- "ended with no<br/>finished mark" --> s8
    s5 -- "marked finished" --> s12["Hang up"]
    s6 --> s7{"Dial result"}
    s7 -- "failed" --> s8
    s7 -- "handoff flag or<br/>no finished mark" --> s8
    s7 -- "marked finished" --> s12
    s9 --> s8
    s8 --> s10{"Answered in 60 s?"}
    s10 -- "Yes" --> s12
    s10 -- "No" --> s11["Voicemail, picked up later by A5"]
    s11 --> s12
```

---

## 4. Automation safety net: the outbox (A3, A4, A5)

Every background job is saved to Postgres before any work starts. A failed job waits and tries again.

```mermaid
stateDiagram-v2
    [*] --> pending: event saved first
    pending --> processing: worker claims the row
    processing --> done: success
    processing --> pending: failed, wait 1m, 5m, 15m, 1h, 6h
    processing --> dead: failed 6 times, alert sent
    dead --> pending: manual replay after the fix
    done --> [*]
```

---

## 5. Watchdog loop (A6)

```mermaid
flowchart TD
    w1["Every minute: health checks.<br/>Every 10 minutes: test call"] --> w2{"Primary AI healthy?"}
    w2 -- "No, 2 checks in a row" --> w3["Set router mode backup1, alert"]
    w3 --> w4{"Backup AI healthy?"}
    w4 -- "No" --> w5["Set router mode human, page on-call"]
    w2 -- "Yes" --> w6{"n8n primary healthy?"}
    w4 -- "Yes" --> w6
    w6 -- "No, 2 checks in a row" --> w7["Point hooks proxy at standby, alert"]
    w6 -- "Yes" --> w8{"Oldest pending event<br/>older than 15 minutes?"}
    w7 --> w8
    w8 -- "Yes" --> w9["Alert: automations stuck"]
    w8 -- "No" --> w10["Write heartbeat"]
    w9 --> w10
```

Failing over is automatic. Failing back to primary is a decision still open (see [README](README.md)).
