import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {WORDS} from "../WordData"
import {visibleGerman} from "./LookOpensCardScenario"
import {TestUser} from "./TestUser"

/**
 * Done criterion 2: pinching Check plays the German word. Checks for all five that the player got
 * the recording named after the word and is playing, that the spelling stays hidden, and that the
 * small button plays it again. It cannot check what is heard.
 */
@component
export class CheckPlaysWordScenario extends Scenario {
  async run(): Promise<void> {
    await TestUser.run(async (user) => {
      const player = user.sounds.wordPlayer
      for (const {id} of WORDS) {
        await user.open(id)
        expect(player.isPlaying(), `${id}: silent before Check`).toBe(false)
        expect(user.card.hearHost.enabled, `${id}: no hearing before Check`).toBe(false)
        await user.press("Action")
        await waitUntil(() => player.isPlaying(), 500, () => `${id}: recording starts`)
        expect(player.audioTrack!.name, `${id}: recording`).toBe(id)
        const seconds = player.duration
        expect(seconds, `${id}: length`).toBeWithinRange(0.2, 3)
        await user.waitPrompt("der, die or das?")
        expect(visibleGerman(), `${id}: spelling stays hidden`).toBe("")

        await waitUntil(() => !player.isPlaying(), 4000, () => `${id}: recording ends`)
        await user.press("Hear again")
        await waitUntil(() => player.isPlaying(), 500, () => `${id}: plays again`)
        await waitUntil(() => !player.isPlaying(), 4000, () => `${id}: recording ends again`)
        print(`[CheckPlaysWord] ${id}: played "${player.audioTrack!.name}", ${seconds.toFixed(2)} s, twice`)
        user.lookAway()
        await user.waitClosed(`after ${id}`)
      }
    })
  }
}
