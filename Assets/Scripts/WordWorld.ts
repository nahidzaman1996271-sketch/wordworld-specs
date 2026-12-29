import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider"
import {FirstHint} from "./FirstHint"
import {GazeFocus} from "./GazeFocus"
import {Practice} from "./Practice"
import {PracticeFlow} from "./PracticeFlow"
import {ACTIVE_ROOM, cardPosition, ObjectPlacement, offsetFromEye} from "./RoomPlacement"
import {Sounds} from "./Sounds"
import {CARD_SIZE, WordCardUI} from "./WordCardUI"
import {findWord, WordEntry, WordId, WORDS} from "./WordData"

/** Move this far, in cm, while a card is open and the card is placed again. */
const REPLACE_DISTANCE = 25
/** Dot width and line width as a share of their distance, so they look the same size anywhere. */
const DOT_SCALE = 0.014
const LINE_SCALE = 0.0015
/** The dot to look at next is this much bigger, and swells gently by this share. */
const NEXT_DOT_SCALE = 1.7
const NEXT_DOT_SWELL = 0.12
/** The "next word" sound comes this long after the last card closed, then at this interval, in seconds. */
const CUE_DELAY = 2
const CUE_INTERVAL = 12
/** The closing card: straight ahead, a little below eye level, in cm. */
const END_DISTANCE = 110
const END_DROP = 8
/** Turned further away than this from the closing card, in radians, for this long, in seconds, it comes along. */
const END_LOST_ANGLE = 0.7
const END_LOST_SECONDS = 1.5

interface WordObject {
  word: WordEntry
  place: ObjectPlacement
  dot: SceneObject
}

/**
 * Runs the Lens: puts the stand-ins and dots in the room, follows what the user looks at, opens
 * the one card beside it and points to the word to practise next. What happens on the card is up
 * to PracticeFlow.
 */
@component
export class WordWorld extends BaseScriptComponent {
  @input
  card!: WordCardUI

  @input
  firstHint!: FirstHint

  @input
  sounds!: Sounds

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

  /** The score and the order of the words. */
  readonly practice = new Practice(WORDS)
  private flow!: PracticeFlow

  private readonly focus = new GazeFocus()
  private readonly objects = new Map<WordId, WordObject>()
  private openObject: WordObject | null = null
  private placedFrom = vec3.zero()
  private camera!: Transform
  private showingEnd = false
  private endLostTime = 0
  private cueCountdown = CUE_DELAY

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart())
    this.createEvent("UpdateEvent").bind(() => this.onUpdate())
  }

  private onStart(): void {
    this.camera = WorldCameraFinderProvider.getInstance().getTransform()
    this.card.initialize()
    this.line.enabled = false
    this.flow = new PracticeFlow(this.practice, this.card, this.sounds)
    this.flow.onLeave.add(() => this.leaveCard())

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

    if (this.showingEnd) {
      this.keepEndInView(eye, look)
    } else {
      this.followLook(eye, look)
    }
    this.flow.update(getDeltaTime())
    this.objects.forEach((object) => this.updateDot(object, eye))
    this.updateCue()
  }

  private followLook(eye: vec3, look: vec3): void {
    const targets = Array.from(this.objects.values()).map(({place}) => {
      const toObject = place.anchor.sub(eye)
      return {
        id: place.id,
        angle: look.angleTo(toObject),
        maxAngle: Math.atan(place.lookRadius / Math.max(toObject.length, 1))
      }
    })
    const lookingAtCard = this.card.isLookedAt(eye, look)
    const openId = this.focus.update(getDeltaTime(), targets, lookingAtCard, this.flow.inProgress)
    this.setOpen(openId === null ? null : (this.objects.get(openId) ?? null), eye)

    if (this.openObject !== null && eye.distance(this.placedFrom) > REPLACE_DISTANCE) {
      this.placeCard(this.openObject.place, eye)
    }
    if (this.openObject === null && this.practice.allFinished) {
      this.showingEnd = true
      this.placeEnd(eye, look)
      this.flow.showEnd()
    }
  }

  private setOpen(next: WordObject | null, eye: vec3): void {
    if (next === this.openObject) {
      return
    }
    if (this.openObject !== null) {
      this.flow.close()
      this.line.enabled = false
      this.cueCountdown = CUE_DELAY
    }
    this.openObject = next
    if (next !== null) {
      this.firstHint.dismiss()
      this.placeCard(next.place, eye)
      this.flow.open(next.word)
    }
  }

  /** Closes any card and starts all five words again. */
  restart(): void {
    this.focus.dismiss()
    this.setOpen(null, this.camera.getWorldPosition())
    this.showingEnd = false
    this.flow.restart()
  }

  /** Next, or Practise again on the closing card. */
  private leaveCard(): void {
    if (this.showingEnd) {
      this.showingEnd = false
      this.flow.close()
      this.cueCountdown = CUE_DELAY
    } else {
      this.focus.dismiss()
      this.setOpen(null, this.camera.getWorldPosition())
    }
  }

  private updateDot(object: WordObject, eye: vec3): void {
    const id = object.word.id
    object.dot.enabled = object !== this.openObject && !this.practice.isFinished(id)
    let scale = DOT_SCALE
    if (id === this.practice.next()) {
      scale *= NEXT_DOT_SCALE * (1 + NEXT_DOT_SWELL * Math.sin(getTime() * 3))
    }
    const position = offsetFromEye(eye, object.place.anchor, object.place.dotOffset)
    const transform = object.dot.getTransform()
    transform.setWorldPosition(position)
    transform.setWorldScale(vec3.one().uniformScale(position.distance(eye) * scale))
  }

  /** While no card and no hint is open, a soft sound now and then comes from the next object. */
  private updateCue(): void {
    const nextId = this.practice.next()
    if (nextId === null || this.openObject !== null || this.firstHint.isShowing) {
      return
    }
    this.cueCountdown -= getDeltaTime()
    if (this.cueCountdown <= 0) {
      this.cueCountdown = CUE_INTERVAL
      this.sounds.playCue(this.objects.get(nextId)!.place.anchor)
    }
  }

  private placeEnd(eye: vec3, look: vec3): void {
    const ahead = new vec3(look.x, 0, look.z).normalize()
    const center = eye.add(ahead.uniformScale(END_DISTANCE)).add(new vec3(0, -END_DROP, 0))
    this.card.getTransform().setWorldPosition(center)
    this.card.getTransform().setWorldRotation(quat.lookAt(eye.sub(center), vec3.up()))
    this.endLostTime = 0
  }

  /** The closing card stays where it is, and only follows when the user has turned right away from it. */
  private keepEndInView(eye: vec3, look: vec3): void {
    const toCard = this.card.getTransform().getWorldPosition().sub(eye)
    this.endLostTime = look.angleTo(toCard) > END_LOST_ANGLE ? this.endLostTime + getDeltaTime() : 0
    if (this.endLostTime > END_LOST_SECONDS) {
      this.placeEnd(eye, look)
    }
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
