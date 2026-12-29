import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider"
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findInScene, findSceneObjectByName, sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {ACTIVE_ROOM, ObjectPlacement} from "../RoomPlacement"
import {CARD_SIZE, WordCardUI} from "../WordCardUI"
import {findWord, WORDS} from "../WordData"

const EYE = vec3.zero()
/** Straight up: no object is near this direction. */
const NOTHING = new vec3(0, 100, -10)
/** Half the SPECS view, in degrees. */
const HALF_WIDTH = 16
const HALF_HEIGHT = 18.5

/**
 * Done criterion 1: looking at any of the five objects opens its card, with English and Bangla
 * and the German hidden. Also checks that the card is in view and near, that only its own dot
 * goes, and that looking away closes the card and brings the dot back.
 */
@component
export class LookOpensCardScenario extends Scenario {
  async run(): Promise<void> {
    const camera = WorldCameraFinderProvider.getInstance().getComponent().getSceneObject()
    const tracking = camera.getComponent("Component.DeviceTracking")
    const before = camera.getTransform().getWorldTransform()
    tracking.enabled = false
    try {
      expect(ACTIVE_ROOM.objects.length, "number of objects").toBe(5)
      this.look(camera, NOTHING)
      await waitUntil(() => !this.cardObject().enabled, 3000, () => "card closed at the start")
      for (const place of ACTIVE_ROOM.objects) {
        await this.checkObject(camera, place)
      }
    } finally {
      camera.getTransform().setWorldTransform(before)
      tracking.enabled = true
    }
  }

  private async checkObject(camera: SceneObject, place: ObjectPlacement): Promise<void> {
    const word = findWord(place.id)!
    this.look(camera, place.anchor)
    await sleep(200)
    expect(this.cardObject().enabled, `${place.id}: card waits before opening`).toBe(false)
    await waitUntil(() => this.cardObject().enabled, 2000, () => `${place.id}: card opens`)
    await sleep(300)

    const card = this.cardObject().getComponent(WordCardUI.getTypeName()) as WordCardUI
    expect(card.englishText.text, `${place.id}: English`).toBe(word.english)
    expect(card.banglaText.text, `${place.id}: Bangla`).toBe(word.bangla)
    expect(card.germanText.text, `${place.id}: German hidden`).toBe("?")
    expect(this.visibleGerman(), `${place.id}: no German word anywhere`).toBe("")
    expect(this.dotsShown(), `${place.id}: only its own dot is hidden`).toBe(
      ACTIVE_ROOM.objects.filter((other) => other.id !== place.id).map((other) => other.id).join()
    )

    const cardTransform = this.cardObject().getTransform()
    const distance = cardTransform.getWorldPosition().distance(EYE)
    expect(distance, `${place.id}: card distance`).toBeLessThan(160)
    let widest = 0
    let tallest = 0
    const toCamera = camera.getTransform().getInvertedWorldTransform()
    for (const x of [-0.5, 0.5]) {
      for (const y of [-0.5, 0.5]) {
        const corner = toCamera.multiplyPoint(
          cardTransform.getWorldTransform().multiplyPoint(new vec3(x * CARD_SIZE.x, y * CARD_SIZE.y, 0))
        )
        widest = Math.max(widest, Math.atan2(Math.abs(corner.x), -corner.z) * MathUtils.RadToDeg)
        tallest = Math.max(tallest, Math.atan2(Math.abs(corner.y), -corner.z) * MathUtils.RadToDeg)
      }
    }
    expect(widest, `${place.id}: card inside the view width`).toBeLessThan(HALF_WIDTH)
    expect(tallest, `${place.id}: card inside the view height`).toBeLessThan(HALF_HEIGHT)
    const below = Math.asin(-cardTransform.getWorldPosition().y / distance) * MathUtils.RadToDeg
    print(
      `[LookOpensCard] ${place.id}: "${card.germanText.text}" / ${card.englishText.text} / ${card.banglaText.text}, ` +
        `${distance.toFixed(0)} cm away, ${below.toFixed(1)} deg below eye level, ` +
        `corners within ${widest.toFixed(1)} x ${tallest.toFixed(1)} deg`
    )

    this.look(camera, NOTHING)
    await sleep(300)
    expect(this.cardObject().enabled, `${place.id}: card stays for a moment`).toBe(true)
    await waitUntil(() => !this.cardObject().enabled, 2000, () => `${place.id}: card closes`)
    await waitUntil(() => this.dotsShown() === ACTIVE_ROOM.objects.map((o) => o.id).join(), 500, () => "all dots back")
  }

  private look(camera: SceneObject, target: vec3): void {
    camera.getTransform().setWorldPosition(EYE)
    // The camera looks along its own -Z.
    camera.getTransform().setWorldRotation(quat.lookAt(EYE.sub(target), vec3.up()))
  }

  private cardObject(): SceneObject {
    return findSceneObjectByName("WordCard")!
  }

  private dotsShown(): string {
    return ACTIVE_ROOM.objects
      .map((place) => place.id)
      .filter((id) => findSceneObjectByName(`Dot ${id}`)!.enabled)
      .join()
  }

  /** Every German noun found in any text in the scene, or "" if there is none. */
  private visibleGerman(): string {
    const texts = findInScene<Text>((object) => {
      const text = object.isEnabledInHierarchy ? object.getComponent("Component.Text") : null
      return isNull(text) ? undefined : text!
    })
    return WORDS.map((word) => word.noun)
      .filter((noun) => texts.some((text) => text.text.includes(noun)))
      .join()
  }
}
