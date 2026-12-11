# Retry and Catch-Up: How It Works

**In one sentence:** this is the safety net that makes sure nothing is lost when another system has a bad moment.

## Why it matters

Every system goes down sometimes, including your records system and ours. Without a safety net, a request taken during an outage could disappear.

## How it works

1. Every job (a new request, a call summary, a voicemail) is saved in a safe place before any work starts.
2. A helper checks the list every minute and works through it.
3. If a job fails, it waits and tries again: after 1 minute, 5 minutes, 15 minutes, 1 hour, then 6 hours.
4. After 6 failed tries, we are alerted and fix the cause. Then the jobs are run again.
5. Every 15 minutes we also compare against the AI company's own call list and the voicemail box, and add anything we missed.

Running a job twice never creates a duplicate.

## If something goes wrong

| Plan | What happens |
|---|---|
| Normal | Jobs done within about a minute |
| Plan B | The backup copy of the system is already running and keeps working through the list |
| Plan C | An outside monitor alerts us when jobs are waiting too long, and a person steps in |

## What we need from you

Nothing extra. This runs in the background.

## How we prove it works

We switch off your test records system for 30 minutes, take calls, then switch it back on and show every request arrives once.
