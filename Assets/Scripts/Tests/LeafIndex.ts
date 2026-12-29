import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {DefaultScenarioManager} from "Leaf.lspkg/Scenarios/scenario/manager/DefaultLeafScenarioManager"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {ArticleFeedbackScenario} from "./ArticleFeedbackScenario"
import {CardStaysScenario} from "./CardStaysScenario"
import {CheckPlaysWordScenario} from "./CheckPlaysWordScenario"
import {LookOpensCardScenario} from "./LookOpensCardScenario"
import {ReachScenario} from "./ReachScenario"
import {RoundsScenario} from "./RoundsScenario"
import {SpellingCompletesWordScenario} from "./SpellingCompletesWordScenario"

/**
 * Lists the LEAF tests. Its scene object is switched off, so it does nothing in normal use.
 * To run every test without the LEAF plugin, switch the object and runOnStart on, refresh the
 * preview and read the log. Remove the object before publishing the Lens.
 */
@component
export class LeafIndex extends BaseScriptComponent {
  @input
  @hint("Run every test when the Lens starts and print the results. Works without the LEAF plugin.")
  runOnStart: boolean = false

  @input
  @hint("Only run tests whose id contains this; empty runs all")
  only: string = ""

  @scenariosIndex
  static scenarios: ScenarioMetadata[] = [
    {id: "look_opens_card", typename: LookOpensCardScenario.getTypeName()},
    {id: "check_plays_word", typename: CheckPlaysWordScenario.getTypeName()},
    {id: "article_feedback", typename: ArticleFeedbackScenario.getTypeName()},
    {id: "spelling_completes_word", typename: SpellingCompletesWordScenario.getTypeName()},
    {id: "rounds", typename: RoundsScenario.getTypeName()},
    {id: "card_stays", typename: CardStaysScenario.getTypeName()},
    {id: "reach", typename: ReachScenario.getTypeName()}
  ]

  onAwake(): void {
    if (this.runOnStart) {
      this.createEvent("OnStartEvent").bind(() => this.runAll())
    }
  }

  private async runAll(): Promise<void> {
    const manager = DefaultScenarioManager.getInstance()
    for (const id of manager.listScenarioIds().filter((each) => each.includes(this.only))) {
      try {
        await manager.startScenario(id)
        print(`[LeafIndex] PASSED ${id}`)
      } catch (error) {
        print(`[LeafIndex] ${error}`)
      }
    }
    print("[LeafIndex] DONE")
  }
}
