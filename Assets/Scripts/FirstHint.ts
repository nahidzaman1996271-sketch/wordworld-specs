import WorldCameraFinderProvider from "InteractionKit.lspkg/Providers/CameraProvider/WorldCameraFinderProvider"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"

const SHOW_SECONDS = 5
const DISTANCE = 110
/** A little below eye level, in cm at that distance. */
const DROP = 6
const SIZE = new vec2(38, 13)
const BACKING_COLOR = new vec4(0.13, 0.17, 0.23, 1)

/** The first hint: shows in front of the user for five seconds at the start, then goes for good. */
@component
export class FirstHint extends BaseScriptComponent {
  @input
  @hint("Object that receives the rounded backing")
  backingHost!: SceneObject

  private endTime = 0

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.place())
    this.createEvent("UpdateEvent").bind(() => {
      if (getTime() >= this.endTime) {
        this.dismiss()
      }
    })
  }

  get isShowing(): boolean {
    return this.getSceneObject().enabled
  }

  /** Also called when the first card opens, so the hint never covers a card. */
  dismiss(): void {
    this.getSceneObject().enabled = false
  }

  private place(): void {
    const backing = this.backingHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
    backing.size = SIZE
    backing.cornerRadius = 2.5
    backing.initialize()
    backing.backgroundColor = BACKING_COLOR

    this.endTime = getTime() + SHOW_SECONDS
    const camera = WorldCameraFinderProvider.getInstance().getTransform()
    // The camera looks along its own -Z. Only the turn matters: the hint stays level.
    const look = camera.back
    const ahead = new vec3(look.x, 0, look.z).normalize()
    const transform = this.getTransform()
    transform.setWorldPosition(
      camera.getWorldPosition().add(ahead.uniformScale(DISTANCE)).add(new vec3(0, -DROP, 0))
    )
    transform.setWorldRotation(quat.lookAt(ahead.uniformScale(-1), vec3.up()))
  }
}
