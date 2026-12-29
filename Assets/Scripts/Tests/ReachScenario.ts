import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {IKBodyInteractor} from "Leaf.lspkg/Interactors/interactor/ik/IKBodyInteractor"
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {WORDS} from "../WordData"
import {ButtonName, TestUser} from "./TestUser"

/**
 * A modelled right arm and hand aims at and pinches every button from the start position. Leaf fails the
 * run if the arm cannot do it.
 */
@component
export class ReachScenario extends Scenario {
  async run(): Promise<void> {
    await TestUser.run(async (user) => {
      const body = new IKBodyInteractor({fallback: new DefaultLeafInteractor()})
      await body.ready
      const press = (name: ButtonName) => body.right.trigger(findInteractableByName(name, user.cardObject, true)!)
      for (const {id} of WORDS) {
        await user.open(id)
        await press("Action")
        await user.waitPrompt("der, die or das?")
        await press("Hear again")
        await press("Choice 1")
        await user.waitPrompt("Which letters are missing?")
        await press("Choice 3")
        user.lookAway()
        await user.waitClosed(`after ${id}`)
        print(`[Reach] ${id}: all buttons pinched`)
      }
    })
  }
}
