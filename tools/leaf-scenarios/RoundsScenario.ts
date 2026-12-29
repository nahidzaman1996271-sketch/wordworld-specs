import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findSceneObjectByName, waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {WordId, WORDS} from "../WordData"
import {placeOf, TestUser} from "./TestUser"

/**
 * Done criterion 5: a wrong word comes back after two other words, and a word is finished after
 * three correct rounds. Goes where the Lens points, gets the first word wrong once, and plays on
 * to the closing card and Practise again. Also checks the sound that points to the next object.
 */
@component
export class RoundsScenario extends Scenario {
  async run(): Promise<void> {
    await TestUser.run(async (user) => {
      const {practice} = user.world
      const played: WordId[] = []
      while (!practice.allFinished) {
        const id = practice.next()!
        if (played.length > 0 && played.length < 4) {
          await this.checkCue(user, id)
        }
        await user.playRound(id, played.length > 0)
        played.push(id)
        expect(played.length, "rounds until the end").toBeLessThan(17)
        if (practice.next() !== id) {
          user.lookAway()
          await user.waitClosed(`after ${id}`).catch((error) => {
            // After the last word the closing card takes the place of the word card.
            if (!practice.allFinished) throw error
          })
        }
      }
      expect(played.indexOf(played[0], 1), "the wrong word comes back after two others").toBe(3)
      expect(played.length, "15 correct rounds and 1 wrong").toBe(16)
      for (const {id} of WORDS) {
        expect(played.filter((other) => other === id).length, `rounds for ${id}`).toBe(id === played[0] ? 4 : 3)
        expect(findSceneObjectByName(`Dot ${id}`)!.enabled, `${id}: no dot when finished`).toBe(false)
      }
      print(`[Rounds] ${played.join(" ")}`)

      await waitUntil(() => user.card.germanText.text === "All five done", 4000, () => "closing card")
      await user.press("Action")
      await user.waitClosed("after Practise again")
      expect(practice.correctRounds(played[0]), "score after Practise again").toBe(0)
      user.lookAt(placeOf("chair").anchor)
      await user.open("chair")
      expect(user.card.germanText.text, "German hidden again").toBe("?")
    })
  }

  private async checkCue(user: TestUser, id: WordId): Promise<void> {
    const cue = user.sounds.cuePlayer
    // The preview keeps isPlaying true after a spatial sound has ended, so the position has to move.
    const isHere = () => cue.getTransform().getWorldPosition().distance(placeOf(id).anchor) < 1
    await waitUntil(() => isHere() && cue.isPlaying(), 4000, () => `sound from ${id}`)
    const start = cue.position
    await waitUntil(() => cue.position > start + 0.2, 1000, () => `sound from ${id} runs`)
    const size = (other: WordId) => {
      const dot = findSceneObjectByName(`Dot ${other}`)!.getTransform()
      return dot.getWorldScale().x / dot.getWorldPosition().length
    }
    for (const other of WORDS) {
      if (other.id !== id) {
        expect(size(id) / size(other.id), `the dot of ${id} is stronger than ${other.id}`).toBeGreaterThan(1.3)
      }
    }
  }
}
