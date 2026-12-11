# Watchdog: How It Works

**In one sentence:** the Watchdog checks every part of the system around the clock and switches to a backup when something breaks.

## What it does

- Every minute it checks that each part is answering.
- Every 10 minutes it makes a real test call to make sure the AI picks up.
- If a part fails twice in a row, it switches to the backup and alerts us.

## Why it lives somewhere else

The Watchdog runs with a different provider from the rest of the system. If the main system goes down, the Watchdog is still standing and can act.

## What it can switch

| Problem | What the Watchdog does |
|---|---|
| Main AI not answering | Switches calls to the backup AI |
| Backup AI also not answering | Sends all calls to your team and alerts us by phone |
| Main system not answering | Moves work to the backup copy |
| Jobs waiting too long | Alerts us |

## Who watches the Watchdog

| Plan | What happens |
|---|---|
| Normal | Watchdog A does the checks |
| Plan B | Watchdog B, with another provider, takes over if A goes quiet |
| Plan C | An outside monitoring service alerts us if both go quiet |

## Safety rules

- The Watchdog can only switch lines. It cannot change the AI's script, your data or the automations.
- It will not switch back and forth more than 4 times an hour. If that happens, a person takes over.
- Every switch is recorded.

## Still to decide together

When the main AI is healthy again, should calls return to it **automatically**, or only after a person checks? We suggest a person checks during the trial.

## How we prove it works

We switch off each part on purpose and show you the switch and the alert.
