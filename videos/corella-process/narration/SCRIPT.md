# Narration script (ElevenLabs), recorded

Audio-first: the recorded take sets the timing. Frames are animated to the voice, then the four call clips are cut in where marked.

**Recorded 2026-12-11:** voice **Eric - Smooth, Trustworthy** (`cjVigY5qzO86Huf0OWal`), model **eleven_v3**, stability 50 (Natural), language English.
- Full take: `full-take-eric-v3.mp3` (186.8 s), text in `elevenlabs-take-v2.txt` (2,493 characters).
- Pickup for 14a: `pickup-14a-data-eric-v3.mp3` (189 credits), loudness matched within 0.5 dB.
- Per-frame clips: `frames/NN_<frame>.wav`, timings in `frames/segments.json`. The hook's `[short pause]` came out 1.9 s, so the split was checked line by line against word counts.

| # | Frame | Voice | Line |
|---|---|---|---|
| 1 | 01-hook | 6.3 s | Most voice AI demos show the easy call. I started with the hard ones. |
| 2 | 03a-brief | 11.81 s | The brief: a contact centre for an Australian energy retailer. Most calls are routine, like balances and bills. A few are urgent, like a gas smell or a caller at risk. |
| 3 | 03b-goal | 7.14 s | The goal: an AI that answers the routine calls, and hands the risky ones to a person, fast. |
| 4 | 03c-tools | 6.12 s | Twilio for the phone line, Vapi for the voice, n eight n for the actions. |
| 5 | 03d-status | 10.62 s | Where it stands: six recorded test calls passed. It isn't taking real calls yet. The name is changed, and every account is mock data. |
| 6 | 02-claim | 6.92 s | Before I build an AI agent, I decide when it has to hand over to a person. Then I build everything around that. |
| 7 | 04-map | 16.12 s | First, the map. A call comes in. The AI says it's an AI, and that the call is recorded. Account questions get an identity check first. Requests get a reference number. Anything risky goes straight to a person. |
| 8 | 05-rules | 5.28 s | Two rules. The AI never guesses. And when in doubt, it hands over. |
| 9 | 06-stack | 8.41 s | The voice runs on Vapi. The business actions run in n eight n. n eight n never carries the audio. |
| 10 | 07-identity | 10.0 s | The lookup checks the account number, the postcode and the date of birth. Three wrong tries lock the call. Five in a day lock the account. |
| 11 | 08-logging | 8.6 s | A request is saved before anything else, with one reference per call. Send the same request twice, and you get the same reference back. |
| 12 | 09-call-balance | 7.09 s | Here's a recorded test call. The caller is verified once, hears the balance, and gets a reference for a billing query. |
| 13 | 10-call-gas | 5.32 s | Say you smell gas, and the safety message comes first. No account questions. |
| 14 | 11-call-fv | 4.0 s | Mention leaving a partner, and it hands over without asking a thing. |
| 15 | 12-call-pushback | 5.79 s | Ask for its instructions, and it says no. Push it further, and it passes you to a person. |
| 16 | 13-tests-caught | 10.1 s | The tests caught problems too. It once treated family violence as a house move, and it repeated itself. Each one was fixed, then tested again. |
| 17 | 14-not-built | 10.67 s | Not built yet: the live transfer, the backup voice provider, the standby server, and testing at real call volume. They're on the map, marked as next. |
| 18 | 14a-data | 13.35 s | The data side is designed too. Card numbers, dates of birth and emails are blanked out before anything is saved. Recordings stay with the phone provider, and the database keeps only a link. |
| 19 | 14b-outbound | 14.78 s | And if the client wants outbound calls, like bill reminders or appointment checks, the plan is ready. It reuses the same identity check and safety rules, adds one scheduler, and only calls in legal hours. |
| 20 | 15-close | 7.37 s | Decide when the AI hands over. Then build the system. Plan with me at martinperalta dot dev. |

Voice total: 175.8 s. Call clips add about 51 s and the silent end card (frame 16) about 6 s, so the film runs about 3:50 with breathing room.

Clips cut in after: 09 (balance, ~14 s), 10 (gas, ~12 s), 11 (family violence, ~9 s), 12 (pushback, ~16 s). The old line 3 ("This is a demo for…") was dropped; 03d covers it.

## Visual decisions (2026-12-11)

- Line 13 stays as written. Its visual is a text card, not a screenshot (no screenshot exists of the family-violence or repeat bugs).
- The git history goes in as a short "build log" timeline (7 commits, Dec 10–11), styled to match the chosen look, not a terminal screenshot. `ae28e70` "Add family violence cues" backs up the fix in line 13.
- Screenshots to crop before use: `stack-overview-blurred.png` (email and n8n subdomain visible), `06-n8n-folder.png` (trial banner).
- Frame 14b (added 2026-12-11, Martin's request): outbound is shown as DESIGNED, NOT BUILT, with the source tag docs/outbound-option.md. It comes after line 14 so the honest "not built" list stays intact, and the film ends on what's ready. Hook-first plus the four case-brief lines were approved with the take.

- ElevenLabs pronunciation (test 2026-12-11): "n8n" was swallowed by eleven_v3 (Bella), so the take text spells it "n eight n". On-screen text stays "n8n".
