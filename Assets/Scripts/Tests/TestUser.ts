import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider"
import {findInteractableByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {DEFAULT_EVENT_TIMEOUT_MS, findSceneObjectByName, sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {ACTIVE_ROOM, ObjectPlacement} from "../RoomPlacement"
import {Sounds} from "../Sounds"
import {CARD_SIZE, WordCardUI} from "../WordCardUI"
import {findWord, WordEntry, WordId} from "../WordData"
import {WordWorld} from "../WordWorld"

/** The start position. */
export const EYE = vec3.zero()
/** Straight up: no object is near this direction. */
const NOTHING = new vec3(0, 100, -10)

/** Buttons by the names of their scene objects. */
export type ButtonName = "Action" | "Choice 1" | "Choice 2" | "Choice 3" | "Hear again"

/** Plays the user in the LEAF tests: turns the head, pinches buttons and reads what the card shows. */
export class TestUser {
  readonly world = findSceneObjectByName("WordWorld")!.getComponent(WordWorld.getTypeName()) as WordWorld
  readonly cardObject = findSceneObjectByName("WordCard")!
  readonly card = this.cardObject.getComponent(WordCardUI.getTypeName()) as WordCardUI
  readonly sounds = findSceneObjectByName("Sounds")!.getComponent(Sounds.getTypeName()) as Sounds
  readonly interactor = new DefaultLeafInteractor()
  private readonly camera = WorldCameraFinderProvider.getInstance().getComponent().getSceneObject()

  constructor() {
    this.interactor.eventTimeoutMs = DEFAULT_EVENT_TIMEOUT_MS
  }

  /** Runs a test with the head under test control and all progress cleared, then hands the head back. */
  static async run(test: (user: TestUser) => Promise<void>): Promise<void> {
    const user = new TestUser()
    const tracking = user.camera.getComponent("Component.DeviceTracking")
    const before = user.camera.getTransform().getWorldTransform()
    tracking.enabled = false
    try {
      await user.startAgain()
      await test(user)
    } finally {
      user.world.restart()
      user.camera.getTransform().setWorldTransform(before)
      tracking.enabled = true
    }
  }

  /** Clears all progress and looks away for a moment, so any object can open again. */
  async startAgain(): Promise<void> {
    this.lookAway()
    this.world.restart()
    await sleep(100)
    await this.waitClosed("when starting again")
  }

  get cardOpen(): boolean {
    return this.cardObject.enabled
  }

  lookAt(target: vec3): void {
    this.camera.getTransform().setWorldPosition(EYE)
    // The camera looks along its own -Z.
    this.camera.getTransform().setWorldRotation(quat.lookAt(EYE.sub(target), vec3.up()))
  }

  lookAway(): void {
    this.lookAt(NOTHING)
  }

  async waitClosed(when: string): Promise<void> {
    await waitUntil(() => !this.cardOpen, 3000, () => `card closed ${when}`)
  }

  /** Looks at an object until its card is open. */
  async open(id: WordId): Promise<WordEntry> {
    this.lookAt(placeOf(id).anchor)
    await waitUntil(() => this.cardOpen && this.card.englishText.text === findWord(id)!.english, 4000, () => `${id}: card opens`)
    // One moment for the layout and for the card to turn to the user.
    await sleep(150)
    return findWord(id)!
  }

  async press(name: ButtonName): Promise<void> {
    const button = findInteractableByName(name, this.cardObject, true)
    expect(button !== undefined, `button "${name}" is there`).toBe(true)
    await this.interactor.trigger(button!)
  }

  /** Pinches the choice with this text. */
  async choose(text: string): Promise<void> {
    const index = this.card.choiceTexts.indexOf(text)
    expect(index, `choice "${text}" is offered`).toBeGreaterThan(-1)
    await this.press(`Choice ${index + 1}` as ButtonName)
  }

  async waitPrompt(prompt: string): Promise<void> {
    await waitUntil(() => this.card.promptText.text === prompt, 5000, () => `"${prompt}", shows "${this.card.promptText.text}"`)
  }

  /** One whole round, from looking at the object to the full word. */
  async playRound(id: WordId, right = true): Promise<void> {
    const word = await this.open(id)
    await this.press("Action")
    await this.waitPrompt("der, die or das?")
    await this.choose(word.article)
    await this.waitPrompt("Which letters are missing?")
    await this.choose(right ? word.gap.answer : word.choices.find((letters) => letters !== word.gap.answer)!)
    await waitUntil(() => this.showsAction, 5000, () => `${id}: full word`)
  }

  get showsAction(): boolean {
    return findInteractableByName("Action", this.cardObject, true) !== undefined
  }

  /** How far the card, with everything on it, reaches from the middle of the view, in degrees. */
  cardReach(): vec2 {
    const toCamera = this.camera.getTransform().getInvertedWorldTransform()
    const toWorld = this.cardObject.getTransform().getWorldTransform()
    let widest = 0
    let tallest = 0
    for (const x of [-0.5, 0.5]) {
      for (const y of [-0.5, 0.5]) {
        const corner = toCamera.multiplyPoint(toWorld.multiplyPoint(new vec3(x * CARD_SIZE.x, y * CARD_SIZE.y, 0)))
        widest = Math.max(widest, Math.atan2(Math.abs(corner.x), -corner.z) * MathUtils.RadToDeg)
        tallest = Math.max(tallest, Math.atan2(Math.abs(corner.y), -corner.z) * MathUtils.RadToDeg)
      }
    }
    return new vec2(widest, tallest)
  }

  /** A point on the card, from -0.5 to 0.5 across its width and height. */
  pointOnCard(x: number, y: number): vec3 {
    return this.cardObject
      .getTransform()
      .getWorldTransform()
      .multiplyPoint(new vec3(x * CARD_SIZE.x, y * CARD_SIZE.y, 0))
  }
}

export function placeOf(id: WordId): ObjectPlacement {
  return ACTIVE_ROOM.objects.find((place) => place.id === id)!
}
