import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {germanWithArticle, WORDS} from "../WordData"
import {TestUser} from "./TestUser"

/**
 * Done criterion 4: choosing the missing letters completes the German word, with ü. Tries the
 * right letters and one wrong choice on every word; both must end with the full correct word.
 */
@component
export class SpellingCompletesWordScenario extends Scenario {
  async run(): Promise<void> {
    await TestUser.run(async (user) => {
      const {card} = user
      for (const word of WORDS) {
        for (const right of [true, false]) {
          await user.startAgain()
          await user.open(word.id)
          await user.press("Action")
          await user.waitPrompt("der, die or das?")
          await user.choose(word.article)
          await user.waitPrompt("Which letters are missing?")
          expect(card.germanText.text, `${word.id}: gap`).toBe(`${word.gap.before}_${word.gap.after}`)
          expect([...card.choiceTexts].sort().join(), `${word.id}: letters`).toBe([...word.choices].sort().join())

          const chosen = right ? word.gap.answer : word.choices.find((letters) => letters !== word.gap.answer)!
          await user.choose(chosen)
          await user.waitPrompt(right ? "Right" : `It is ${word.gap.answer}`)
          const looks = card.choiceTexts.map((t) => (t === word.gap.answer ? "right" : t === chosen ? "chosen" : "quiet"))
          expect(card.choiceLooks.join(), `${word.id}, ${chosen}: marks`).toBe(looks.join())

          await waitUntil(() => user.showsAction, 5000, () => `${word.id}: full word`)
          expect(card.germanText.text, `${word.id}: full word`).toBe(germanWithArticle(word))
          expect(card.englishText.text, `${word.id}: English`).toBe(word.english)
          expect(card.banglaText.text, `${word.id}: Bangla`).toBe(word.bangla)
          expect(card.promptText.text, `${word.id}: result`).toBe(right ? "Right. 2 more times." : "This one comes back soon.")
          expect(user.world.practice.correctRounds(word.id), `${word.id}: score`).toBe(right ? 1 : 0)
        }
        print(`[SpellingCompletesWord] ${word.id}: ${word.gap.before}_${word.gap.after} -> ${card.germanText.text}`)
      }
    })
  }
}
