import Event from "InteractionKit.lspkg/Utils/Event"
import {Button} from "UIKit.lspkg/Scripts/Components/Button/Button"
import {ElementContent} from "UIKit.lspkg/Scripts/Components/Content/ElementContent"
import {addContentToElement} from "UIKit.lspkg/Scripts/Components/Content/ElementContentFactory"
import {RoundedRectangleVisual} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangleVisual"

/** The one accent colour: right. */
export const GREEN = new vec4(0.45, 0.95, 0.62, 1)

const TEXT_SIZE = 120
const CORNER = 1.2
const BORDER = 0.18

const WHITE = new vec4(1, 1, 1, 1)
const FILL_AIMED = new vec4(0.36, 0.48, 0.62, 1)
const FILL_PRESSED = new vec4(0.5, 0.63, 0.78, 1)
const FILL_QUIET = new vec4(0.13, 0.17, 0.23, 1)

/**
 * How a button looks:
 * "ready" can be pinched; the others cannot and only show the result of a choice.
 * "right" is the correct answer, "chosen" the wrong one that was picked, "quiet" the rest.
 */
export type ButtonLook = "ready" | "right" | "chosen" | "quiet"

const LOOKS: Record<ButtonLook, {fill: vec4; edge: vec4; text: vec4}> = {
  ready: {fill: new vec4(0.2, 0.27, 0.36, 1), edge: new vec4(0.5, 0.6, 0.7, 1), text: WHITE},
  right: {fill: new vec4(0.08, 0.36, 0.22, 1), edge: GREEN, text: WHITE},
  chosen: {fill: FILL_QUIET, edge: WHITE, text: WHITE},
  quiet: {fill: FILL_QUIET, edge: new vec4(0.25, 0.3, 0.36, 1), text: new vec4(0.55, 0.6, 0.66, 1)}
}

/** A UI Kit button in the card's colours. It lights up when aimed at and reports a pinch. */
export class CardButton {
  private readonly pressed = new Event<void>()
  readonly onPressed = this.pressed.publicApi()
  private readonly button: Button
  private readonly visual: RoundedRectangleVisual
  private readonly content: ElementContent
  private currentLook: ButtonLook = "ready"

  /** size in cm. Give a text or an icon. */
  constructor(
    private readonly host: SceneObject,
    size: vec2,
    text: string,
    icon?: Texture
  ) {
    this.button = host.createComponent(Button.getTypeName()) as Button
    this.button.setVariant({theme: "System3", shape: "Rectangle", style: "Secondary"})
    this.button.size = new vec3(size.x, size.y, 1)
    this.button.cornerRadius = CORNER
    this.button.initialize()
    // Our own soft sounds say enough; a click on top would be noise.
    this.button.playAudio = false
    this.button.onTriggerUp.add(() => this.pressed.invoke())

    this.visual = this.button.visual as RoundedRectangleVisual
    this.paintStates()

    this.content = addContentToElement(host, {text, leadingIcon: icon, textSize: TEXT_SIZE})
    if (icon !== undefined) {
      this.content.leadingIconSize = size.y * 0.55
    }
    this.content.useTextColorOverride = true
    this.setLook("ready")
  }

  set text(text: string) {
    this.content.text = text
  }

  get text(): string {
    return this.content.text
  }

  set visible(visible: boolean) {
    this.host.enabled = visible
  }

  get look(): ButtonLook {
    return this.currentLook
  }

  setLook(look: ButtonLook): void {
    this.currentLook = look
    const {fill, edge, text} = LOOKS[look]
    this.visual.baseDefaultColor = fill
    this.visual.borderDefaultColor = edge
    this.content.textColorOverride = text
    // Paused, not inactive: UI Kit fades the text of inactive buttons, also that of the right answer.
    this.button.inputPaused = look !== "ready"
  }

  private paintStates(): void {
    const visual = this.visual
    visual.defaultBaseType = visual.hoveredBaseType = visual.triggeredBaseType = "Color"
    visual.defaultBorderType = visual.hoveredBorderType = visual.triggeredBorderType = "Color"
    visual.defaultBorderSize = BORDER
    visual.hoveredBorderSize = visual.triggeredBorderSize = BORDER * 1.6
    visual.baseHoveredColor = FILL_AIMED
    visual.borderHoveredColor = WHITE
    visual.baseTriggeredColor = FILL_PRESSED
    visual.borderTriggeredColor = WHITE
  }
}
