---
status: approved
---

# Design brief: WordWorld

<!-- From the plan-lens interview with Nahid, 29 December 2026. Lines marked (default) were proposed by the AI agent, not chosen by Nahid, who asked the agent to complete the plan and then review it. -->

## The one spatial moment
I am in my room, learning German. I look at a thing in the room, such as the cat, say its German word out loud, check it, and then test myself on der / die / das and the spelling. The words come back again and again until they are muscle memory.

**Who it is for:** Nahid, who is learning German from a YouTube channel, writing in a khata and keeping practice sheets in Google Docs.

**Why these two tests:** Nahid chose "the spelling and der die das". The practice sheet shows the same problem: "der katze" for *die Katze*, "der wohnung" for *die Wohnung*, "funf" for *fünf*.

## Why it belongs on glasses
- Uses: draws in the world, and leaves your body free. (default)
- Why it's better than the phone or laptop version: the word sits on the thing itself, and you stand up, look and speak instead of reading a list. (default)

## Product or overlay
- Type: overlay. It responds to things in the room.
- What the real version would sense: which object you are looking at.
- Stand-in for the preview: the cards sit on the preview room's own furniture, such as its chair and table, at positions set by hand. Things the room lacks, such as the cat, are added as 3D models. The Lens does not recognise anything. (Nahid chose this after seeing the first card.)

## The words (default)
| Object | German | English | Bangla | Spelling gap | Three choices |
|---|---|---|---|---|---|
| Chair | der Stuhl | the chair | চেয়ার | St_hl | **u** / ü / o |
| Table | der Tisch | the table | টেবিল | Ti_ | **sch** / sh / ch |
| Cat | die Katze | the cat | বিড়াল | Ka_e | **tz** / ts / z |
| Door | die Tür | the door | দরজা | T_r | u / **ü** / o |
| Phone | das Handy | the mobile phone | মোবাইল ফোন | H_ndy | **a** / e / ä |

All except the door are in Nahid's practice sheet. The door adds a word with ü.

## The steps for one word (default)
1. Look at an object. A small dot beside it opens into a card with the English and Bangla names. The German is hidden.
2. Say the German word out loud. The Lens does not listen.
3. Pinch **Check**. The German word is spoken, so you can compare it with what you said. The spelling stays hidden.
4. Pinch **der**, **die** or **das**.
5. Pinch the missing letters.
6. The card shows the full word in German, English and Bangla, for example *die Katze*.

- Right: the card turns green with a soft sound.
- Wrong: the correct answer shows calmly, with no buzzer, and the word comes back after two other words.
- Repeating: a word is finished after three correct rounds. A row of three dots shows progress.

## Where things live
- Where the user is looking during the main task: at the object, standing about 1 to 1.5 m away. (default)
- Word card: beside the object, never covering it, a little below eye level, about 1.1 m away, 40 cm wide, always turned to face the user. (default)
- der / die / das buttons and letter buttons: three in a row under the word, each about 10 cm wide. (default)
- Objects: real size, in the "Colorful Home" preview room. The phone lies on the table and the cat sits on the floor. (default)

## Hands and input
- Check, der / die / das, letters: pinch on a big button. (default)
- Targets are big and highlight when aimed at.
- Voice (if any) and the button that does the same job: you speak for your own practice; the Check button moves things on.

## When things show
- Dot: shows on every object that still needs practice. (default)
- Word card: shows when you look at an object for about half a second, hides when you look away. Only one card is open at a time. (default)
- First hint: "Look at something. Say it in German." shows in the first five seconds, then goes. (default)
- If something needs attention out of view: a soft sound comes from the object that should be practised next. (default)

## Done criteria
Each one can be checked in Lens Studio's preview. (default)
1. Looking at any of the five objects opens its card, with English and Bangla readable and the German hidden.
2. Pinching Check plays the German word.
3. Pinching der, die or das shows clearly whether it was right, and shows the correct one if not.
4. Choosing the missing letters completes the German word, with ü shown correctly.
5. A wrong word comes back after two other words, and a word is finished after three correct rounds.

## Out of scope
- Recognising real objects, listening to your voice, writing by hand and a full keyboard.
- Remembering progress after the Lens closes.
- The numbers, time and sentences in the practice sheet.
- The 30-second quiz from the first idea: the repeating rounds replace it. (default)

## Risks and open questions
- Bangla letters may not join correctly in Lens Studio text. Test this first. If they break, use pictures of the Bangla words.
- The German voices are recordings from Wikimedia Commons (CC BY-SA), credited in CREDITS.md. They say the word without der / die / das, so they don't give away the next step.
- The positions fit one preview room. Another room needs its own positions.
- Added 3D models need a licence check.
- Comfort and real hand tracking can only be judged on real glasses.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
