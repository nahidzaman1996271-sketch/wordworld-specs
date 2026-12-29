import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {DefaultScenarioManager} from "Leaf.lspkg/Scenarios/scenario/manager/DefaultLeafScenarioManager"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {LookOpensCardScenario} from "./LookOpensCardScenario"

/** Lists the LEAF tests. Remove its scene object before publishing the Lens. */
@component
export class LeafIndex extends BaseScriptComponent {
  @input
  @hint("Run every test when the Lens starts and print the results. Works without the LEAF plugin.")
  runOnStart: boolean = false

  @scenariosIndex
  static scenarios: ScenarioMetadata[] = [{id: "look_opens_card", typename: LookOpensCardScenario.getTypeName()}]

  onAwake(): void {
    if (this.runOnStart) {
      this.createEvent("OnStartEvent").bind(() => this.runAll())
    }
  }

  private async runAll(): Promise<void> {
    const manager = DefaultScenarioManager.getInstance()
    for (const id of manager.listScenarioIds()) {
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
