import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {WORDS} from "../WordData"
import {TestUser} from "./TestUser"

/**
 * Not a done criterion, but every one leans on it: the card stays while the user looks at any part
 * of it, closes after looking away, and goes on at the same step afterwards. Aiming at a button
 * without pinching must not press it.
 */
@component
export class CardStaysScenario extends Scenario {
  async run(): Promise<void> {
    await TestUser.run(async (user) => {
      for (const {id} of WORDS) {
        const word = await user.open(id)
        await user.interactor.hover(findInteractableByName("Action", user.cardObject, true)!, 600)
        expect(user.card.promptText.text, `${id}: aiming does not press`).toBe("Say it in German, then check.")
        await user.press("Action")
        await user.waitPrompt("der, die or das?")

        for (const [x, y] of [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5], [0, -0.3]]) {
          user.lookAt(user.pointOnCard(x, y))
          await sleep(2000)
          expect(user.cardOpen, `${id}: stays when looking at ${x}, ${y}`).toBe(true)
          expect(user.card.englishText.text, `${id}: still the same word`).toBe(word.english)
        }

        user.lookAway()
        await sleep(1000)
        expect(user.cardOpen, `${id}: waits longer in the middle of a round`).toBe(true)
        await user.waitClosed(`after ${id}`)
        await user.open(id)
        expect(user.card.promptText.text, `${id}: goes on at the same step`).toBe("der, die or das?")
        user.lookAway()
        await user.waitClosed(`after ${id} again`)
        print(`[CardStays] ${id}: stays, closes and goes on`)
      }
    })
  }
}
