import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {expect} from "Leaf.lspkg/Utils/common/Expect"
import {findInScene, findSceneObjectByName, sleep, waitUntil} from "Leaf.lspkg/Utils/common/Utils"
import {ACTIVE_ROOM, ObjectPlacement} from "../RoomPlacement"
import {findWord, WORDS} from "../WordData"
import {EYE, TestUser} from "./TestUser"

/** Half the SPECS view, in degrees. */
const HALF_WIDTH = 16
const HALF_HEIGHT = 18.5

/**
 * Done criterion 1: looking at any of the five objects opens its card, with English and Bangla
 * and the German hidden. Also checks that the card with its buttons is in view and near, that only
 * its own dot goes, and that looking away closes the card and brings the dot back.
 */
@component
export class LookOpensCardScenario extends Scenario {
  async run(): Promise<void> {
    await TestUser.run(async (user) => {
      expect(ACTIVE_ROOM.objects.length, "number of objects").toBe(5)
      for (const place of ACTIVE_ROOM.objects) {
        await this.checkObject(user, place)
      }
    })
  }

  private async checkObject(user: TestUser, place: ObjectPlacement): Promise<void> {
    const word = findWord(place.id)!
    user.lookAt(place.anchor)
    await sleep(200)
    expect(user.cardOpen, `${place.id}: card waits before opening`).toBe(false)
    await waitUntil(() => user.cardOpen, 2000, () => `${place.id}: card opens`)
    await sleep(300)

    const card = user.card
    expect(card.englishText.text, `${place.id}: English`).toBe(word.english)
    expect(card.banglaText.text, `${place.id}: Bangla`).toBe(word.bangla)
    expect(card.germanText.text, `${place.id}: German hidden`).toBe("?")
    expect(visibleGerman(), `${place.id}: no German word anywhere`).toBe("")
    expect(this.dotsShown(), `${place.id}: only its own dot is hidden`).toBe(
      ACTIVE_ROOM.objects.filter((other) => other.id !== place.id).map((other) => other.id).join()
    )

    const distance = user.cardObject.getTransform().getWorldPosition().distance(EYE)
    expect(distance, `${place.id}: card distance`).toBeLessThan(160)
    const reach = user.cardReach()
    expect(reach.x, `${place.id}: card inside the view width`).toBeLessThan(HALF_WIDTH)
    expect(reach.y, `${place.id}: card inside the view height`).toBeLessThan(HALF_HEIGHT)
    print(
      `[LookOpensCard] ${place.id}: "${card.germanText.text}" / ${card.englishText.text} / ${card.banglaText.text}, ` +
        `${distance.toFixed(0)} cm away, corners within ${reach.x.toFixed(1)} x ${reach.y.toFixed(1)} deg`
    )

    user.lookAway()
    await sleep(300)
    expect(user.cardOpen, `${place.id}: card stays for a moment`).toBe(true)
    await user.waitClosed(`after ${place.id}`)
    await waitUntil(() => this.dotsShown() === ACTIVE_ROOM.objects.map((o) => o.id).join(), 500, () => "all dots back")
  }

  private dotsShown(): string {
    return ACTIVE_ROOM.objects
      .map((place) => place.id)
      .filter((id) => findSceneObjectByName(`Dot ${id}`)!.enabled)
      .join()
  }
}

/** Every German noun found in any text in the scene, or "" if there is none. */
export function visibleGerman(): string {
  const texts = findInScene<Text>((object) => {
    const text = object.isEnabledInHierarchy ? object.getComponent("Component.Text") : null
    return isNull(text) ? undefined : text!
  })
  return WORDS.map((word) => word.noun)
    .filter((noun) => texts.some((text) => text.text.includes(noun)))
    .join()
}
