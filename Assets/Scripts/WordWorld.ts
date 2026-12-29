import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider"
import Event from "InteractionKit.lspkg/Utils/Event"
import {FirstHint} from "./FirstHint"
import {GazeFocus} from "./GazeFocus"
import {ACTIVE_ROOM, cardPosition, ObjectPlacement, offsetFromEye} from "./RoomPlacement"
import {CARD_SIZE, WordCardUI} from "./WordCardUI"
import {findWord, WordEntry, WordId} from "./WordData"

/** Move this far, in cm, while a card is open and the card is placed again. */
const REPLACE_DISTANCE = 25
/** Dot width and line width as a share of their distance, so they look the same size anywhere. */
const DOT_SCALE = 0.014
const LINE_SCALE = 0.0015

interface WordObject {
  word: WordEntry
  place: ObjectPlacement
  dot: SceneObject
}

/**
 * Runs the Lens: puts the stand-ins and dots in the room, follows what the user looks at and
 * opens the one card beside it. Sound, tests and rounds can listen to onCardOpened and
 * onCardClosed, and drive the card through WordCardUI.
 */
@component
export class WordWorld extends BaseScriptComponent {
  @input
  card!: WordCardUI

  @input
  firstHint!: FirstHint

  @input
  @hint("One dot; copied for every object")
  dot!: SceneObject

  @input
  @hint("Thin box, 1 cm in every direction, stretched from the card to its object")
  line!: SceneObject

  @input
  cat!: SceneObject

  @input
  door!: SceneObject

  @input
  phone!: SceneObject

  private readonly cardOpened = new Event<WordEntry>()
  private readonly cardClosed = new Event<WordEntry>()
  readonly onCardOpened = this.cardOpened.publicApi()
  readonly onCardClosed = this.cardClosed.publicApi()

  private readonly focus = new GazeFocus()
  private readonly objects = new Map<WordId, WordObject>()
  private openObject: WordObject | null = null
  private placedFrom = vec3.zero()
  private camera!: Transform

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart())
    this.createEvent("UpdateEvent").bind(() => this.onUpdate())
  }

  private onStart(): void {
    this.camera = WorldCameraFinderProvider.getInstance().getTransform()
    this.card.initialize()
    this.line.enabled = false

    const standIns: {[id: string]: SceneObject} = {cat: this.cat, door: this.door, phone: this.phone}
    for (const place of ACTIVE_ROOM.objects) {
      const word = findWord(place.id)
      if (word === null) {
        console.error(`[WordWorld] No word with id "${place.id}" in WordData.ts`)
        continue
      }
      this.placeStandIn(standIns[place.id], place)
      const dot = this.getSceneObject().copyWholeHierarchy(this.dot)
      dot.name = `Dot ${place.id}`
      this.objects.set(place.id, {word, place, dot})
    }
    this.dot.enabled = false
  }

  private placeStandIn(model: SceneObject | undefined, place: ObjectPlacement): void {
    if (model === undefined) {
      return
    }
    model.enabled = place.standIn !== undefined
    if (place.standIn !== undefined) {
      model.getTransform().setWorldPosition(place.standIn.position)
      model.getTransform().setWorldRotation(quat.angleAxis(place.standIn.yaw * MathUtils.DegToRad, vec3.up()))
    }
  }

  private onUpdate(): void {
    const eye = this.camera.getWorldPosition()
    // The camera looks along its own -Z.
    const look = this.camera.back

    const targets = Array.from(this.objects.values()).map(({place}) => {
      const toObject = place.anchor.sub(eye)
      return {
        id: place.id,
        angle: look.angleTo(toObject),
        maxAngle: Math.atan(place.lookRadius / Math.max(toObject.length, 1))
      }
    })
    const openId = this.focus.update(getDeltaTime(), targets, this.card.isLookedAt(eye, look))
    this.setOpen(openId === null ? null : (this.objects.get(openId) ?? null), eye)

    if (this.openObject !== null && eye.distance(this.placedFrom) > REPLACE_DISTANCE) {
      this.placeCard(this.openObject.place, eye)
    }
    this.objects.forEach((object) => this.updateDot(object, eye))
  }

  private setOpen(next: WordObject | null, eye: vec3): void {
    const previous = this.openObject
    if (next === previous) {
      return
    }
    this.openObject = next
    if (previous !== null) {
      this.card.hide()
      this.line.enabled = false
      this.cardClosed.invoke(previous.word)
    }
    if (next !== null) {
      this.firstHint.dismiss()
      this.placeCard(next.place, eye)
      this.card.showQuestion(next.word)
      this.cardOpened.invoke(next.word)
    }
  }

  private updateDot(object: WordObject, eye: vec3): void {
    object.dot.enabled = object !== this.openObject
    const position = offsetFromEye(eye, object.place.anchor, object.place.dotOffset)
    const transform = object.dot.getTransform()
    transform.setWorldPosition(position)
    transform.setWorldScale(vec3.one().uniformScale(position.distance(eye) * DOT_SCALE))
  }

  private placeCard(place: ObjectPlacement, eye: vec3): void {
    this.placedFrom = eye
    const center = cardPosition(eye, place, CARD_SIZE)
    this.card.getTransform().setWorldPosition(center)
    this.card.getTransform().setWorldRotation(quat.lookAt(eye.sub(center), vec3.up()))

    // The line runs from the edge of the card facing the object to the object's nearest edge.
    const toCard = {above: new vec2(0, 1), left: new vec2(-1, 0), right: new vec2(1, 0)}[place.cardSide]
    const halfCard = new vec2((-toCard.x * CARD_SIZE.x) / 2, (-toCard.y * CARD_SIZE.y) / 2)
    const start = offsetFromEye(eye, center, halfCard)
    const end = offsetFromEye(eye, place.anchor, toCard.uniformScale(place.edge))
    const along = end.sub(start)
    const width = LINE_SCALE * end.distance(eye)
    const transform = this.line.getTransform()
    transform.setWorldPosition(start.add(along.uniformScale(0.5)))
    transform.setWorldRotation(quat.lookAt(along, vec3.up()))
    transform.setWorldScale(new vec3(width, width, along.length))
    this.line.enabled = true
  }
}
