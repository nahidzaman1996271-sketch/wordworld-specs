# Testing

State of 2026-12-29, after the clean-up for publishing. Everything here was run in Lens Studio 5.26's preview (SPECS 27, room "Colorful Home") or on the computer. **Nothing has been tested on glasses.**

Nahid tried the Lens in the preview on 2026-12-29 and said it works well.

## Done criteria

LEAF scenarios, all run in one go on the finished version, before the test tools were removed. Their sources are now in `tools/leaf-scenarios/`. They turn the Lens camera and press the buttons through Interaction Kit, starting each test with no progress.

| Done criterion | Scenario | Result | What it checks |
|---|---|---|---|
| 1. Looking opens the card | `look_opens_card` | Pass | All five objects: English and Bangla shown, German hidden as "?", whole card inside the view |
| 2. Check plays the word | `check_plays_word` | Pass | All five: the recording named after the word is in the player and starts, again with the small sound button. The spelling stays hidden |
| 3. der, die, das | `article_feedback` | Pass | All 15 combinations: right or not is marked, and the correct article is shown |
| 4. Missing letters | `spelling_completes_word` | Pass | All five, once right and once wrong: always ends with the full word, "die Tür" with ü |
| 5. Rounds | `rounds` | Pass | A wrong word comes back after two others; every word is finished after three correct rounds; closing card and Practise again. Also the sound and stronger dot at the next object |

Two more scenarios support these:

| Scenario | Result | What it checks |
|---|---|---|
| `card_stays` | Pass | The card stays while looking at any part of it, closes after looking away, goes on at the same step, and aiming alone presses nothing |
| `reach` | Pass | A modelled right arm aims at and pinches buttons from the start position, for all five objects. It uses the left and right choice, not the middle one |

How far the card reaches from the middle of the view while looking at the object. The SPECS view is about 16 x 18.5 degrees each way:

| Object | Sideways | Up |
|---|---|---|
| Chair | 12.6 | 17.0 |
| Table | 12.6 | 15.5 |
| Cat | 11.7 | 17.0 |
| Door | 8.2 | 13.7 |
| Phone | 12.7 | 16.8 |

## Rules of the practice

`node --test tools/practice.test.ts`: 14 of 14 passed. Covers the steps of a round, three correct rounds, coming back after two others, what happens with few words left, starting again, random answers always reaching the end, and the changing place of the right spelling.

## Checked by hand in the preview

- **Pictures** of every step in `docs/screenshots/m3-*.png`. Looking at them led to three fixes: button labels were too dim after an answer, the word list ran past the closing card, and "Practise again" was cut off.
- **Aim highlight:** the button gets a white edge and a lighter fill. Seen with a simulated aim and with the mouse.
- **Mouse click:** a simulated click on Check worked. The first click only moved the aim to the button; the second pressed it. This is how Interaction Kit's stand-in for the mouse behaves here.
- **Logs:** no errors in the final test run or in a normal start. The remaining warnings come from Snap's packages and the renderer (outdated calls, material batching).

## Earlier failures

`rounds` and `reach` failed on their first run. In both cases the test was wrong, not the Lens: the preview keeps reporting a spatial sound as playing after it ends, and the arm model held the head still. The tests were corrected.

## Not tested, needs glasses or a person

- How the recordings and soft sounds sound, how loud they are, and whether the next-object sound seems to come from the object. The tests only see that the right file plays.
- Real hand tracking: whether aiming and pinching feel easy at 110 to 140 cm.
- Readability on the see-through display in a bright room, and comfort over several minutes.
- The user's own room. All positions fit the preview room only.
- Speed, heat and battery.

## Clean version for publishing

Removed on 2026-12-29, after checking that nothing else in the project uses them:

- The scene objects "LeafIndex (tests, remove before publishing)" and "AiPreviewAgent Handler".
- The folder `Assets/Scripts/Tests`. The scenarios are kept in `tools/leaf-scenarios/`.
- The packages Leaf, Bitmoji 3D, AiPreviewAgentInspect and AiPreviewAgentInteract, and the Leaf plugin in `Plugins/`.
- `simple_pbr.graphShader` and `Base.png` in `Assets/Materials`, left over from the first box chair.

Checked afterwards in the preview, with simulated head turns and mouse clicks and by looking at pictures. The LEAF scenarios were not run again on this version.

| Check | Result |
|---|---|
| TypeScript compiles | Pass |
| Start after a preview reset | No errors. Only warnings from Snap's packages and the renderer |
| The five cards open | Pass: chair, table, cat, door and phone, each with English, Bangla and "?" for the German |
| One full round for the chair, all answers right | Pass: Check, "der", "u", then "der Stuhl", "Right. 2 more times." and one green dot. Next closed the card. The log shows the word recording and the "right" sound being opened |
| `node --test tools/practice.test.ts` | 14 of 14 passed |

## First card without a flash

Fixed and checked on 2026-12-29, after the clean version above. Before, the first card after the start showed one frame with text and button on top of each other, and the first Check one frame with only "das". Both were recorded again on the old code, then looked for on the new code by going through the recorded frames of the preview (about 8 to 10 per second, so a shorter flash could be missed).

| Check | Result |
|---|---|
| TypeScript compiles, no errors from our scripts | Pass |
| First card after a preview reset, with the cat, the chair and the table as the first object | Pass: everything in place in the first frame, also when the card opened in the second frame of the Lens |
| First Check, cat and chair | Pass: all three buttons in place in the first frame |
| Time from looking to the open card | 0.52 seconds in the log, of which 0.5 is the wait we set |
| The five cards open | Pass |
| One full round for the cat, all answers right, then Next | Pass |
| `node --test tools/practice.test.ts` | 14 of 14 passed |

The LEAF scenarios were not run again.

## Run the LEAF tests again

`tools/leaf-scenarios/README.md` says how to put them back.

Lens Studio's preview tools for AI agents may add "AiPreviewAgent Handler" and its two packages again. Remove them before publishing.
