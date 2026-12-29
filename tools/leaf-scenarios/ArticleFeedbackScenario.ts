import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {Article, WORDS} from "../WordData"
import {TestUser} from "./TestUser"

const ARTICLES: Article[] = ["der", "die", "das"]

/**
 * Done criterion 3: pinching der, die or das shows whether it was right, and the correct one if
 * not. Tries all three articles on every word.
 */
@component
export class ArticleFeedbackScenario extends Scenario {
  async run(): Promise<void> {
    await TestUser.run(async (user) => {
      for (const word of WORDS) {
        for (const chosen of ARTICLES) {
          await user.startAgain()
          await user.open(word.id)
          await user.press("Action")
          await user.waitPrompt("der, die or das?")
          expect(user.card.choiceTexts.join(), `${word.id}: order`).toBe("der,die,das")
          expect(user.card.choiceLooks.join(), `${word.id}: nothing marked yet`).toBe("ready,ready,ready")

          await user.choose(chosen)
          const right = chosen === word.article
          await user.waitPrompt(right ? "Right" : `It is ${word.article}`)
          const looks = ARTICLES.map((a) => (a === word.article ? "right" : a === chosen ? "chosen" : "quiet"))
          expect(user.card.choiceLooks.join(), `${word.id}, ${chosen}: marks`).toBe(looks.join())
          expect(user.sounds.effectPlayer.audioTrack!.name, `${word.id}, ${chosen}: sound`).toBe(right ? "right" : "neutral")
          expect(user.card.germanText.text, `${word.id}: spelling still hidden`).toBe("?")
        }
        print(`[ArticleFeedback] ${word.id}: ${word.article} right, the other two corrected`)
      }
    })
  }
}
