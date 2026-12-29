# WordWorld

**Say it, check it, spell it: German practice on the things in your room.**

WordWorld is an AR Lens for SPECS. Look at a thing in the room, say its German word out loud, then check yourself on der / die / das and the spelling. English and Bangla are beside every word.

![The card for the cat after a correct round: die Katze, the cat, বিড়াল](docs/screenshots/m3-full-word.png)

Made for the [Learn AR with SPECS](https://learn-specs.devpost.com) hackathon by team Candy Crush: Nahid Ibn Zaman, Mahmuda Khanum Dristy, Farhan Ishraq Ifti and SM Kaif.

## Where it comes from

Nahid is learning German from a YouTube channel, writing words in a khata (notebook) and keeping practice sheets in Google Docs. The method is always the same: say the word out loud, check it, then write it to test the spelling. WordWorld follows that method. Its two tests are the things those sheets get wrong most: der / die / das, and spelling.

## How one word works

1. **Look** at an object with a dot beside it. Its card opens with the English and Bangla names. The German is hidden.
2. **Say** the German word out loud.
3. **Check:** pinch the button and hear a person say the word.
4. **der, die or das?** Pinch one.
5. **Which letters are missing?** For example Ka_e: ts, z or tz.
6. **See** the full word: *die Katze*, the cat, বিড়াল.

A wrong word comes back after two others. Three correct rounds finish a word. The next object to practise has a stronger dot and a soft sound.

| German | English | Bangla |
|---|---|---|
| der Stuhl | the chair | চেয়ার |
| der Tisch | the table | টেবিল |
| die Katze | the cat | বিড়াল |
| die Tür | the door | দরজা |
| das Handy | the mobile phone | মোবাইল ফোন |

## Try it

You need [Lens Studio](https://ar.snap.com/lens-studio) 5.26 or newer. No glasses are needed.

1. Clone this repo and open `WordWorld.esproj`. The first load can take a few minutes.
2. In the Preview panel, choose the interactive room **Colorful Home**. The positions fit this room only.
3. Hold the right mouse button and drag to look around. W, A, S and D walk.
4. Look at an object until its card opens. Click its buttons with the left mouse button: the first click aims, the second presses.

## What it does not do

- **It does not recognise objects.** Lens Studio's preview cannot do that, so the position of each object is set by hand for one room, in `Assets/Scripts/RoomPlacement.ts`.
- **It does not listen to you.** You compare your own voice with the recording.
- **It does not remember your progress** after it closes.
- **It has not been tried on real glasses,** only in the preview.

## How it was made

Planned with the Devpost Learn `plan-lens` skill, then built with Claude Code, Snap's CLAD and the Lens Studio MCP server.

- [Design brief](devpost/design-brief.md): the plan. Nahid gave the idea, the method and the focus, and chose to use the room's own furniture. Lines marked "(default)" were proposed by the AI agent and approved by Nahid.
- [Build log](BUILD_LOG.md): what happened, in order.
- [Testing](docs/TESTING.md): what was tested, how, and what was not.

| File in `Assets/Scripts` | What it does |
|---|---|
| `WordData.ts` | The words, gaps and spelling choices |
| `Practice.ts` | The practice rules, with no scene code |
| `PracticeFlow.ts` | Connects the rules to the card and the sounds |
| `RoomPlacement.ts` | Where each object and card is |
| `GazeFocus.ts` | Finds which object you are looking at |
| `WordCardUI.ts`, `CardButton.ts` | The card and its buttons |

Test the practice rules with Node 24: `node --test tools/practice.test.ts`

## Pre-existing work

None. The project started from Snap's SPECS Base Template on 29 December 2026.

## Licence

Our own work is under the [MIT licence](LICENSE). The German recordings are CC BY-SA, and Snap's template and packages keep their own terms. See [CREDITS.md](CREDITS.md).
