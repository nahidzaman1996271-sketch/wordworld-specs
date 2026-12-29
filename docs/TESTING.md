# Testing

State of 2026-12-29, milestone 3. Everything here was run in Lens Studio 5.26's preview (SPECS 27, room "Colorful Home") or on the computer. **Nothing has been tested on glasses, and nobody has listened to the sounds in the Lens yet.**

## Done criteria

LEAF scenarios in `Assets/Scripts/Tests/`, all run in one go on the finished version. They turn the Lens camera and press the buttons through Interaction Kit, starting each test with no progress.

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

## Run the tests again

1. In the scene, switch on "LeafIndex (tests, remove before publishing)" and tick **Run On Start**. **Only** can hold part of a test name.
2. Refresh the preview and look for `[LeafIndex]` in the log. All seven take about 6 minutes.
3. Switch both off again.

The LEAF editor plugin is not needed and has not been approved.

## Remove before publishing

- The scene object "LeafIndex (tests, remove before publishing)". It is switched off, but its list of tests is still loaded at the start and printed to the log.
- The folder `Assets/Scripts/Tests`.
- The packages Leaf and Bitmoji 3D, and the Leaf plugin in `Plugins/`.
- The scene object "AiPreviewAgent Handler" and the packages AiPreviewAgentInspect and AiPreviewAgentInteract. Lens Studio's preview tools added them.
