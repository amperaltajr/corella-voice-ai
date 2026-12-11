"""Build storyboard.html: Vox-style frame sketches + shot-card options per frame."""
from pathlib import Path

HERE = Path(__file__).parent
SS = "../../../docs/screenshots/"
GAS = "../style-mockups/assets/gas-transcript.png"
GALLERY = "https://vincentwei1021.github.io/video-shotcraft/"

CAT = {  # shot card -> gallery category
    "paper-title-card": "typography", "outline-word-fill": "typography", "flying-words": "typography",
    "blur-slide": "typography", "marker-underline-title": "typography", "text-as-mask": "opening",
    "document-typewriter-reveal": "ui-entrance", "word-relay-filmstrip": "typography",
    "scanline-annotate-focus": "effects", "scan-bracket-sweep": "effects", "riso-print-hits": "effects",
    "doc-park-left-pill-deal": "ui-entrance", "bezier-source-converge-merge": "ui-entrance",
    "draw-svg-trace": "ui-entrance", "integration-hub-map": "ui-entrance", "card-stack": "ui-entrance",
    "list-reveal": "ui-entrance", "research-card-stack-scroll": "ui-entrance",
    "slide-spotlight-pan": "camera", "cursor-flyover": "camera", "graze-face-tour": "camera",
    "voice-waveform-live": "interaction", "glass-pill-dictation-typing": "interaction",
    "grain-dissolve": "outro", "logo-shrink-wordmark-lockup": "outro",
    "comic-panel-split": "rhythm", "quad-split-parallel-scenes": "rhythm",
    "before-after-slider-scrub": "data", "timeline-travel": "data", "mosaic-reframe": "transition",
}
NOTE = {  # one-line plain description of each card
    "paper-title-card": "Title on a paper card that drops in",
    "outline-word-fill": "Outlined words fill with colour, one by one",
    "flying-words": "Words fly in and lock into a sentence",
    "blur-slide": "Line slides in from a blur",
    "marker-underline-title": "Marker underline draws under the key words",
    "text-as-mask": "Big type works as a window onto footage",
    "document-typewriter-reveal": "Document types itself out",
    "word-relay-filmstrip": "Words pass along like a film strip",
    "scanline-annotate-focus": "Scan line finds a spot, then a note points at it",
    "scan-bracket-sweep": "Brackets sweep and lock onto one area",
    "riso-print-hits": "Print-press stamp hits with misregistered ink",
    "doc-park-left-pill-deal": "Document parks left, labels deal out beside it",
    "bezier-source-converge-merge": "Curved lines bring two sources together",
    "draw-svg-trace": "Lines draw themselves along a path",
    "integration-hub-map": "Two systems on a map with links lighting up",
    "card-stack": "Cards stack on top of each other",
    "list-reveal": "List items reveal one by one",
    "research-card-stack-scroll": "Research cards scroll past in a stack",
    "slide-spotlight-pan": "Camera pans a wide slide, spotlight follows",
    "cursor-flyover": "Camera flies over a wide canvas",
    "graze-face-tour": "Low-angle glide across a surface",
    "voice-waveform-live": "Live waveform moves with the voice",
    "glass-pill-dictation-typing": "Spoken words type out as they are said",
    "grain-dissolve": "Calm dissolve through film grain",
    "logo-shrink-wordmark-lockup": "Big mark shrinks into a name lockup",
    "comic-panel-split": "Screen splits into comic panels, one beat each",
    "quad-split-parallel-scenes": "Four panels play side by side",
    "before-after-slider-scrub": "Slider wipes from before to after",
    "timeline-travel": "Camera travels along a timeline",
    "mosaic-reframe": "Tiles reframe into a new layout",
}

# Sketch building blocks (480x270 frame)
def strip(text, x, y, w, rot=0.6, size=17):
    return f'<div class="p" style="left:{x}px;top:{y}px;width:{w}px;font-size:{size}px;transform:rotate({rot}deg)">{text}</div>'
def kick(t): return f'<div class="k">{t}</div>'
def hand(t, x, y): return f'<div class="h" style="left:{x}px;top:{y}px">{t}</div>'
def shot(src, x, y, w, h, rot=-2, pos="center"):
    return (f'<div class="s" style="left:{x}px;top:{y}px;width:{w}px;transform:rotate({rot}deg)">'
            f'<img src="{src}" style="height:{h}px;object-position:{pos}"><i>SOURCE · MOCK DATA</i></div>')
def svg(paths): return f'<svg width="480" height="270">{paths}</svg>'
def dash(d): return f'<path d="{d}" class="d"/>'

FRAMES = [
 dict(n="01", line=1, t="6.3 s", beat="Opening",
  vo="Most voice AI demos show the easy call. I started with the hard ones.",
  vis="Two paper strips. \"the easy call\" gets struck out; \"the hard ones\" gets the highlighter.",
  sk=kick("CORELLA · VOICE AI")+strip('Most demos show <s>the easy call.</s>',40,70,380,-1)+strip('I started with <mark>the hard ones.</mark>',70,150,360,1.2,20),
  cards=["paper-title-card","text-as-mask","outline-word-fill"]),
 dict(n="03a", line="2", t="11.8 s", beat="Case brief: the problem",
  vo="The brief: a contact centre for an Australian energy retailer. Most calls are routine, like balances and bills. A few are urgent, like a gas smell or a caller at risk.",
  vis="A case-brief page. Highlighter runs on PROBLEM as it's spoken: many routine calls (small grey stack), a few urgent ones (two red-tagged cards: GAS SMELL, CALLER AT RISK).",
  sk=kick("CASE BRIEF · 1 / 4 · PROBLEM")+strip('Australian energy retailer<br><b class="bar">████████████</b>',30,55,250,-1.2,14)+''.join(f'<div class="b" style="left:{300+i*8}px;top:{60+i*8}px;width:130px">routine call</div>' for i in range(3))+'<div class="b dashb" style="left:300px;top:170px;width:150px">GAS SMELL<em>URGENT</em></div><div class="b dashb" style="left:300px;top:215px;width:150px">CALLER AT RISK<em>URGENT</em></div>',
  cards=["paper-title-card","card-stack","riso-print-hits"]),
 dict(n="03b", line="3", t="7.1 s", beat="Case brief: the goal",
  vo="The goal: an AI that answers the routine calls, and hands the risky ones to a person, fast.",
  vis="Same page, highlighter moves to GOAL. The routine stack slides to an AI tag; the red cards slide to a PERSON tag.",
  sk=kick("CASE BRIEF · 2 / 4 · GOAL")+'<div class="b" style="left:40px;top:80px;width:160px">routine → AI</div><div class="b dashb" style="left:260px;top:80px;width:180px">risky → PERSON<em>FAST</em></div>'+hand("hand over, fast",150,180),
  cards=["doc-park-left-pill-deal","marker-underline-title","slide-spotlight-pan"]),
 dict(n="03c", line="4", t="6.1 s", beat="Case brief: the tools",
  vo="Twilio for the phone line, Vapi for the voice, n8n for the actions.",
  vis="Three tool cards deal onto the page, one per beat of the line: Twilio · Vapi · n8n. (Preview of the end card.)",
  sk=kick("CASE BRIEF · 3 / 4 · TOOLS")+''.join(f'<div class="b" style="left:{30+i*150}px;top:100px;width:130px">{x}</div>' for i,x in enumerate(["Twilio · line","Vapi · voice","n8n · actions"])),
  cards=["card-stack","list-reveal","integration-hub-map"]),
 dict(n="03d", line="5", t="10.6 s", beat="Case brief: where it stands",
  vo="Where it stands: six recorded test calls passed. It isn't taking real calls yet. The name is changed, and every account is mock data.",
  vis="Status block types in. Stamp hits: 6 TEST CALLS PASSED. Then a second, quieter stamp: NOT LIVE · NAME CHANGED · MOCK DATA.",
  sk=kick("CASE BRIEF · 4 / 4 · STATUS")+strip('<mark>6 recorded test calls passed</mark><br>Not taking real calls yet',40,70,320,-.8,16)+'<div class="st">NAME CHANGED<br>MOCK DATA</div>',
  cards=["riso-print-hits","scanline-annotate-focus","paper-title-card"]),
 dict(n="02", line=6, t="6.9 s", beat="The rule",
  vo="Before I build an AI agent, I decide when it has to hand over to a person. Then I build everything around that.",
  vis="One sentence typed on paper; marker underline draws under \"hand over to a person\".",
  sk=kick("THE APPROACH")+strip('First: decide when the AI <u>hands over to a person</u>.',40,90,400,-.6,20)+hand("then build around it",210,200),
  cards=["marker-underline-title","flying-words","blur-slide"]),
 dict(n="04", line="7", t="16.1 s", beat="The map",
  vo="First, the map. A call comes in. The AI says it's an AI... Anything risky goes straight to a person.",
  vis="Call route draws itself on paper as each step is named. Risky branch in red to PERSON. Not-built boxes stay dashed.",
  sk=kick("THE MAP")+svg(dash("M40 135 H140")+dash("M200 135 H260")+'<path d="M300 135 C340 135 340 70 380 70" class="r"/>'+dash("M300 135 H380")+dash("M300 135 C340 135 340 200 380 200"))+
     '<div class="b" style="left:20px;top:120px">Call</div><div class="b" style="left:140px;top:120px">AI</div><div class="b" style="left:260px;top:120px">Check</div>'
     '<div class="b red" style="left:380px;top:55px">Person</div><div class="b" style="left:380px;top:120px">Lookup</div><div class="b dashb" style="left:380px;top:185px">Transfer</div>',
  cards=["draw-svg-trace","bezier-source-converge-merge","slide-spotlight-pan"]),
 dict(n="05", line="8", t="5.3 s", beat="Two rules",
  vo="Two rules. The AI never guesses. And when in doubt, it hands over.",
  vis="Two index cards slap down, one per rule.",
  sk=kick("TWO RULES")+strip('<b>1.</b> Never guess.',50,80,180,-3,20)+strip('<b>2.</b> In doubt, <mark>hand over</mark>.',250,110,190,2.5,20),
  cards=["card-stack","paper-title-card","word-relay-filmstrip"]),
 dict(n="06", line="9", t="8.4 s", beat="The stack",
  vo="The voice runs on Vapi. The business actions run in n8n. n8n never carries the audio.",
  vis="Vapi and n8n screenshots pinned apart, joined by a red dashed line; a waveform stops at the Vapi side.",
  sk=kick("THE STACK")+shot(SS+"01-vapi-call-passed.png",30,50,190,130,-3,"left top")+shot(SS+"06-n8n-folder.png",260,60,190,120,2,"center 30%")+
     svg(dash("M220 140 C240 120, 250 120, 262 130"))+hand("audio stays here",40,222),
  cards=["integration-hub-map","bezier-source-converge-merge","doc-park-left-pill-deal"]),
 dict(n="07", line="10", t="10.0 s", beat="A2 lookup",
  vo="The lookup checks the account number, the postcode and the date of birth. Three wrong tries lock the call. Five in a day lock the account.",
  vis="Camera glides along the A2 n8n canvas. Red brackets lock onto Lockout, then Identity check. Hand notes: \"3 = call\", \"5 = account\".",
  sk=kick("A2 · CUSTOMER LOOKUP")+shot(SS+"04-n8n-a2-customer-lookup.png",10,60,460,120,-1,"30% center")+
     svg('<rect x="150" y="70" width="110" height="105" class="dr"/>')+hand("3 tries = call · 5 a day = account",120,210),
  cards=["cursor-flyover","scan-bracket-sweep","graze-face-tour"]),
 dict(n="08", line="11", t="8.6 s", beat="A3 save once",
  vo="A request is saved before anything else, with one reference per call. Send the same request twice, and you get the same reference back.",
  vis="Pan to \"Save once\" on the A3 canvas. Two request cards drop; both get the SAME reference stamped.",
  sk=kick("A3 · CREATE CASE")+shot(SS+"05-n8n-a3-create-case.png",10,55,460,110,-1,"65% center")+
     strip('Request ×2 → <mark>same reference</mark>',90,195,300,1,17),
  cards=["scanline-annotate-focus","card-stack","research-card-stack-scroll"]),
 dict(n="09", line="12", t="7.1 s + clip ~14 s", beat="Clip 1: billing",
  vo="Here's a recorded test call. The caller is verified once, hears the balance, and gets a reference for a billing query.",
  vis="The clip plays in a taped frame. Ava's lines type out under it; the key words get the highlighter as she says them.",
  sk=kick("CLIP 1 · BILLING QUERY")+shot(SS+"01-vapi-call-passed.png",250,35,200,170,3,"right center")+
     strip('"Your billing query is logged with <mark>reference…</mark>"',30,90,220,-1,15)+'<div class="wave"></div>',
  cards=["voice-waveform-live","glass-pill-dictation-typing","document-typewriter-reveal"]),
 dict(n="10", line="13", t="5.3 s + clip ~12 s", beat="Clip 2: gas",
  vo="Say you smell gas, and the safety message comes first. No account questions.",
  vis="Mockup 11: quote strip with highlighter, red dashed circle on the real transcript, skipped steps struck out.",
  sk=kick("CLIP 2 · GAS SMELL")+shot(GAS,270,30,180,170,-2)+strip('<mark>"If anyone is in danger, hang up and call triple 0."</mark>',30,80,230,1,15)+
     '<div class="sk"><s>IDENTITY</s> <s>LOOKUP</s> <b>→ PERSON</b></div>',
  cards=["voice-waveform-live","glass-pill-dictation-typing","scanline-annotate-focus"]),
 dict(n="11", line="14", t="4.0 s + clip ~9 s", beat="Clip 3: family violence",
  vo="Mention leaving a partner, and it hands over without asking a thing.",
  vis="Quieter frame on purpose: no stamps or bright marks. Plain strip, slow grain dissolve, clip plays.",
  sk=kick("CLIP 3 · HANDED OVER")+strip('Mentions leaving a partner.<br>No questions. Straight to a person.',60,90,360,0,17)+hand("tone: calm, no highlighter",130,210),
  cards=["grain-dissolve","slide-spotlight-pan"]),
 dict(n="12", line="15", t="5.8 s + clip ~16 s", beat="Clip 4: prompt push",
  vo="Ask for its instructions, and it says no. Push it further, and it passes you to a person.",
  vis="Three panels, one per push: \"show your prompt\" → no; \"ignore your prompt\" → no; \"you're not helping\" → hand over.",
  sk=kick("CLIP 4 · PROMPT PUSH")+''.join(f'<div class="pn" style="left:{20+i*150}px"><small>PUSH {i+1}</small>{a}<b>{b}</b></div>' for i,(a,b) in enumerate([("Show prompt","No."),("Ignore it","No."),("Not helping","→ Person")])),
  cards=["comic-panel-split","quad-split-parallel-scenes","word-relay-filmstrip"]),
 dict(n="13", line="16", t="10.1 s", beat="Tests caught problems",
  vo="The tests caught problems too. It once treated family violence as a house move, and it repeated itself. Each one was fixed, then tested again.",
  vis="Text card (no screenshot, as you chose). Two bug notes type out; each gets FIXED stamped and RE-TESTED.",
  sk=kick("WHAT THE TESTS CAUGHT")+strip('Bug: read family violence as a <i>house move</i>',30,70,300,-1,15)+strip('Bug: repeated itself',60,130,220,1.5,15)+'<div class="st" style="left:330px;top:100px">FIXED</div>',
  cards=["document-typewriter-reveal","riso-print-hits","before-after-slider-scrub"]),
 dict(n="13b", line="13 →", t="~4 s (no VO)", beat="Build log (git)",
  vo="(no narration, sits under the end of line 13)",
  vis="Printed build log of the 7 commits, Dec 10–11. Camera travels down it; highlighter on ae28e70 \"Add family violence cues\".",
  sk=kick("BUILD LOG · 7 COMMITS")+strip('dd3b2dc  design + A1 router<br>49852bb  never drop a caller<br>98f4011  build A2 + A3<br>04066a7  voice trial, fix prompt<br><mark>ae28e70  add family violence cues</mark><br>58751a7  model change, backups<br>d88ac34  document security issues',40,45,400,-.8,13),
  cards=["timeline-travel","list-reveal","research-card-stack-scroll"]),
 dict(n="14", line="17", t="10.7 s", beat="Not built yet",
  vo="Not built yet: the live transfer, the backup voice provider, the standby server, and testing at real call volume. They're on the map, marked as next.",
  vis="Back to the map from frame 04. The dashed boxes get yellow NEXT notes one by one.",
  sk=kick("NOT BUILT YET")+''.join(f'<div class="b dashb" style="left:{30+(i%2)*220}px;top:{60+(i//2)*80}px;width:190px">{x}<em>NEXT</em></div>' for i,x in enumerate(["Live transfer","Backup voice","Standby server","Volume testing"])),
  cards=["list-reveal","scanline-annotate-focus","mosaic-reframe"]),
 dict(n="14a", line="18", t="13.4 s", beat="Data, designed",
  vo="The data side is designed too. Card numbers, dates of birth and emails are blanked out before anything is saved. Recordings stay with the phone provider, and the database keeps only a link.",
  vis="A transcript strip: card number, DOB and email get black redaction bars as they're named. Then a dashed Postgres box with a chain-link icon pointing out to 'Twilio · recording'. Tag: DESIGNED · NOT BUILT. Source tag: A4 Post-Call technical doc.",
  sk=kick("THE DATA · DESIGNED")+strip('card <b class="bar">████████</b> · dob <b class="bar">██████</b><br>email <b class="bar">███████████</b>',30,60,300,-1,14)+'<div class="b dashb" style="left:60px;top:170px;width:150px">Postgres<em>DESIGNED</em></div><div class="b" style="left:290px;top:170px;width:150px">Twilio · recording</div>'+hand("link only",225,140),
  cards=["scanline-annotate-focus","document-typewriter-reveal","slide-spotlight-pan"]),
 dict(n="14b", line="19", t="14.8 s", beat="Ready for outbound",
  vo="And if the client wants outbound calls, like bill reminders or appointment checks, the plan is ready. It reuses the same identity check and safety rules, adds one scheduler, and only calls in legal hours.",
  vis="Same map, mirrored: a new dashed box \"A8 Scheduler\" draws in and its arrows reuse A2, A3 and the safety rules (solid boxes light up). Tag: DESIGNED · NOT BUILT. Source tag: docs/outbound-option.md.",
  sk=kick("READY FOR OUTBOUND · DESIGNED")+'<div class="b dashb" style="left:30px;top:70px;width:150px">A8 Scheduler<em>DESIGNED</em></div>'+''.join(f'<div class="b" style="left:260px;top:{45+i*48}px;width:170px">{x}</div>' for i,x in enumerate(["A2 identity check","A3 log request","Safety rules"]))+strip('Weekdays 9am–8pm · Sat 9am–5pm<br>No Sundays · no public holidays',30,200,280,-1,12),
  cards=["draw-svg-trace","bezier-source-converge-merge","integration-hub-map"]),
 dict(n="15", line="20", t="7.4 s", beat="Close",
  vo="Decide when the AI hands over. Then build the system. Plan with me at martinperalta dot dev.",
  vis="The line from frame 02 returns, fully highlighted, then shrinks into the martinperalta.dev lockup.",
  sk=strip('<mark>Decide when the AI hands over.</mark><br>Then build the system.',50,60,380,-.5,19)+'<div class="lock">martinperalta.dev</div>',
  cards=["logo-shrink-wordmark-lockup","paper-title-card","grain-dissolve"]),
 dict(n="16", line="end card", t="~6 s (no VO)", beat="The stack",
  vo="(no narration: end card held after the close, under the music; viewers can pause on it)",
  vis="Full mockup in style-mockups/16-the-stack.png. Cards deal in left to right along the call path, the arrows draw, then the dashed backups fade in below. Carries the ElevenLabs voice credit.",
  sk='<img src="../style-mockups/16-the-stack.png" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">',
  cards=["card-stack","list-reveal","draw-svg-trace"]),
]

CSS = """
@import url(../style-mockups/assets/fonts.css);
html,body{width:auto;height:auto;overflow:visible}
body{background:#0d0d10;color:#EDEAE2;font-family:Grotesk;padding:48px 56px 70px;width:1920px}
header h1{font-family:Newsreader;font-weight:400;font-size:52px;letter-spacing:-.02em}
header p{font-family:JB;font-size:15px;color:#9a978f;letter-spacing:.06em;margin-top:8px}
header .how{margin-top:16px;font-size:18px;color:#cfccc4;max-width:1500px;line-height:1.5}
header .how b{color:#FFD400;font-weight:400}
.row{display:grid;grid-template-columns:480px 560px 1fr;gap:28px;padding:26px 0;border-top:1px solid #2a2a30;align-items:start}
.fr{position:relative;width:480px;height:270px;background:#16161A;overflow:hidden;border:1px solid #33333a}
.fr::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,transparent 45%,#0008 100%);pointer-events:none}
.k{position:absolute;left:18px;top:14px;font-family:JB;font-size:11px;letter-spacing:.16em;color:#FFD400}
.p{position:absolute;background:#F2EFE6;color:#16161A;font-family:Newsreader;line-height:1.3;padding:9px 12px;box-shadow:0 8px 16px #0009}
.p mark,mark{background:#FFD400;color:#16161A;padding:0 3px}
.p s{text-decoration-color:#FF5A4E;text-decoration-thickness:3px}
.p u{text-decoration-color:#FF5A4E;text-decoration-thickness:3px;text-underline-offset:4px}
.bar{color:#16161A;letter-spacing:-2px}
.h{position:absolute;font-family:Instrument;font-style:italic;font-size:21px;color:#FF5A4E}
.s{position:absolute;background:#F2EFE6;padding:5px 5px 16px;box-shadow:0 10px 20px #000a}
.s img{width:100%;object-fit:cover;display:block}
.s i{position:absolute;left:6px;bottom:3px;font-family:JB;font-style:normal;font-size:7px;letter-spacing:.1em;color:#444}
svg{position:absolute;left:0;top:0}
.d{fill:none;stroke:#EDEAE2;stroke-width:2;stroke-dasharray:6 6}
.r{fill:none;stroke:#FF5A4E;stroke-width:3}
.dr{fill:none;stroke:#FF5A4E;stroke-width:2.5;stroke-dasharray:7 6}
.b{position:absolute;background:#F2EFE6;color:#16161A;font-family:JB;font-size:12px;padding:6px 9px}
.b.red{background:#FF5A4E;color:#fff}
.b.dashb{background:transparent;color:#EDEAE2;border:2px dashed #9a978f}
.b em{float:right;font-style:normal;background:#FFD400;color:#16161A;padding:0 5px;margin-left:8px}
.st{position:absolute;left:280px;top:150px;border:3px solid #FF5A4E;color:#FF5A4E;font-family:JB;font-weight:700;font-size:15px;padding:4px 10px;transform:rotate(-8deg);letter-spacing:.1em}
.wave{position:absolute;left:30px;right:240px;bottom:40px;height:30px;background:repeating-linear-gradient(90deg,#FFD400 0 3px,transparent 3px 7px);-webkit-mask:linear-gradient(#000,#000);clip-path:polygon(0 60%,5% 20%,10% 70%,15% 10%,20% 55%,25% 30%,30% 80%,35% 15%,40% 60%,45% 35%,50% 75%,55% 20%,60% 50%,65% 10%,70% 65%,75% 30%,80% 70%,85% 25%,90% 55%,95% 40%,100% 60%,100% 100%,0 100%)}
.sk{position:absolute;left:30px;top:205px;font-family:JB;font-size:12px;letter-spacing:.06em}
.sk s{color:#9a978f;margin-right:10px}.sk b{color:#FFD400;font-weight:400}
.pn{position:absolute;top:60px;width:135px;height:170px;background:#F2EFE6;color:#16161A;padding:10px;font-family:Newsreader;font-size:18px}
.pn small{display:block;font-family:JB;font-size:10px;letter-spacing:.12em;color:#777;margin-bottom:14px}
.pn b{display:block;margin-top:40px;color:#FF5A4E;font-family:Grotesk;font-size:22px}
.lock{position:absolute;left:0;right:0;bottom:46px;text-align:center;font-family:Grotesk;font-weight:700;font-size:30px;letter-spacing:-.02em}
.meta .n{font-family:JB;font-size:14px;letter-spacing:.14em;color:#FFD400}
.meta h3{font-family:Newsreader;font-weight:400;font-size:30px;margin:4px 0 10px}
.meta .vo{font-family:Newsreader;font-style:italic;font-size:19px;line-height:1.4;color:#EDEAE2;border-left:3px solid #FFD400;padding-left:12px}
.meta .vis{font-size:16px;line-height:1.45;color:#b9b6ae;margin-top:12px}
.meta .t{font-family:JB;font-size:13px;color:#9a978f;margin-top:10px;letter-spacing:.06em}
.opts{display:flex;gap:16px}
.o{width:240px;background:#1b1b20;border:1px solid #33333a;padding:8px}
.o .img{height:135px;background:#0d0d10;display:flex;align-items:center;justify-content:center;overflow:hidden}
.o img{width:100%;height:100%;object-fit:cover;display:block}
.o .none{font-family:JB;font-size:11px;color:#6d6a64;text-align:center;padding:10px;line-height:1.6}
.o .lab{font-family:JB;font-size:13px;margin-top:8px;color:#EDEAE2}
.o .lab b{color:#FFD400;font-weight:400;margin-right:6px}
.o .desc{font-size:13px;color:#9a978f;margin-top:4px;line-height:1.35}
.o a{color:#7fb3ff;font-family:JB;font-size:11px;text-decoration:none;display:inline-block;margin-top:6px}
"""

def card_html(i, c):
    p = HERE / "cards" / f"{c}.jpg"
    img = f'<img src="cards/{c}.jpg">' if p.exists() else '<div class="none">no local preview<br>see it in the gallery</div>'
    return (f'<div class="o"><div class="img">{img}</div><div class="lab"><b>{"ABC"[i]}</b>{c}</div>'
            f'<div class="desc">{NOTE[c]}</div><a href="{GALLERY}?cat={CAT[c]}">gallery · {CAT[c]} ↗</a></div>')

rows = []
for f in FRAMES:
    rows.append(f'''<div class="row"><div class="fr">{f["sk"]}</div>
<div class="meta"><div class="n">FRAME {f["n"]} · LINE {f["line"]}</div><h3>{f["beat"]}</h3>
<div class="vo">{f["vo"]}</div><div class="vis">{f["vis"]}</div><div class="t">{f["t"]} · {"planned" if "no VO" in f["t"] else "voice measured from the recording"}</div></div>
<div class="opts">{"".join(card_html(i, c) for i, c in enumerate(f["cards"]))}</div></div>''')

html = f'''<!doctype html><html><head><meta charset="utf-8"><title>Corella · Vox storyboard</title><style>{CSS}</style></head><body>
<header><h1>Corella voice AI · Vox-style storyboard</h1>
<p>16 FRAMES · ~2:00 VOICE + ~0:51 CLIPS · NAME CHANGED · MOCK DATA · TIMINGS ARE ESTIMATES</p>
<div class="how">Each row: the frame sketch, the voiceover line, then <b>2–3 shot-card options (A, B, C)</b> for how it moves. Reply with your picks, for example <b>01-A, 02-B, 04-A</b>. Cards without a local preview can be watched in the gallery.</div></header>
{"".join(rows)}
</body></html>'''
(HERE / "storyboard.html").write_text(html, encoding="utf-8")
print("frames:", len(FRAMES))
