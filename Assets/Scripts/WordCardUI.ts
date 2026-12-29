import {Billboard} from "InteractionKit.lspkg/Components/Interaction/Billboard/Billboard"
import Event from "InteractionKit.lspkg/Utils/Event"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexAlign, FlexDirection, FlexJustify} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {ButtonLook, CardButton, GREEN} from "./CardButton"

/** Card size in centimetres. 40 cm wide comes from the design brief. */
export const CARD_SIZE = new vec2(40, 28)
const CARD_CORNER = 2.5
const TEXT_WIDTH = 36
const LINE_GAP = 0.5
const CHOICE_SIZE = new vec2(10.5, 5)
const CHOICE_GAP = 1.5
const ACTION_SIZE = new vec2(23, 5)
const HEAR_SIZE = new vec2(4.6, 4.6)
const PROGRESS_DOT = 1.1
/** Looking this far beside the card, in cm, still counts as looking at it. */
const LOOK_MARGIN = 4
/** Where the card is laid out once at the start: far below the floor, beyond what the camera draws. */
const OUT_OF_SIGHT = new vec3(0, -100000, 0)

// The display is additive (black is transparent), so the backing is only a faint tint
// and the text carries the contrast.
const BACKING_COLOR = new vec4(0.13, 0.17, 0.23, 1)
const BORDER_COLOR = new vec4(0.5, 0.6, 0.7, 1)
const PROMPT_COLOR = new vec4(0.78, 0.84, 0.9, 1)
const PROGRESS_EMPTY = new vec4(0.3, 0.36, 0.44, 1)

/** Shown where the German word will appear. */
const HIDDEN_GERMAN = "?"
/** Text sizes for the "?" and for the German word. */
const HIDDEN_SIZE = 310
const GERMAN_SIZE = 230
/** Text size for both lines when they list words. */
const LIST_SIZE = 105

/** Everything on the card at one moment. */
export interface CardView {
  /** undefined keeps the German word hidden: the card shows "?". */
  german?: string
  english: string
  bangla: string
  /** The english and bangla lines hold a list of words instead: smaller, and both the same size. */
  isList?: boolean
  /** One short line that says what to do, or how it went. */
  prompt: string
  /** Green edge and prompt. */
  right?: boolean
  /** The three choices, or undefined to leave them out. */
  choices?: readonly {text: string; look: ButtonLook}[]
  /** Label of the single big button, or undefined to leave it out. */
  action?: string
  /** Shows the small button that plays the word again. */
  canHear?: boolean
  /** Correct rounds, 0 to 3, or undefined to hide the three dots. */
  progress?: number
}

/**
 * The one word card. Its text and button objects are authored in the scene; this script lays them
 * out, fills them and keeps the card turned to the user. It knows nothing about the practice:
 * PracticeFlow decides what it says, WordWorld where it is. There is only one card, so two can
 * never be open together.
 */
@component
export class WordCardUI extends BaseScriptComponent {
  @input
  @hint("Object that receives the card's rounded backing")
  backingHost!: SceneObject

  @input
  @hint("Parent of everything that is stacked on the card")
  linesHost!: SceneObject

  @input
  germanText!: Text

  @input
  englishText!: Text

  @input
  banglaText!: Text

  @input
  promptText!: Text

  @input
  @hint("Holds the three choices and the single button, in the same place")
  buttonsHost!: SceneObject

  @input
  choicesHost!: SceneObject

  @input
  actionHost!: SceneObject

  @input
  hearHost!: SceneObject

  @input
  hearIcon!: Texture

  @input
  @hint("Holds the three progress dots")
  progressHost!: SceneObject

  private readonly actionPressed = new Event<void>()
  private readonly choicePressed = new Event<number>()
  private readonly hearPressed = new Event<void>()
  readonly onAction = this.actionPressed.publicApi()
  readonly onChoice = this.choicePressed.publicApi()
  readonly onHear = this.hearPressed.publicApi()

  private backing!: RoundedRectangle
  private englishSize = 0
  private banglaSize = 0
  private choices: CardButton[] = []
  private action!: CardButton
  private hear!: CardButton
  private progressDots: RoundedRectangle[] = []
  private layouts: FlexLayout[] = []
  private isShown = false

  /** Builds the card and hides it as soon as it is laid out. Called once by WordWorld. */
  initialize(): void {
    this.englishSize = this.englishText.size
    this.banglaSize = this.banglaText.size
    this.buildBacking()
    this.buildButtons()
    this.buildProgress()
    this.buildLayout()
    this.faceUser()
    this.hideWhenLaidOut()
  }

  show(view: CardView): void {
    this.isShown = true
    this.getSceneObject().enabled = true
    this.germanText.size = view.german === undefined ? HIDDEN_SIZE : GERMAN_SIZE
    this.germanText.text = view.german ?? HIDDEN_GERMAN
    this.englishText.text = view.english
    this.banglaText.text = view.bangla
    this.englishText.size = view.isList ? LIST_SIZE : this.englishSize
    this.banglaText.size = view.isList ? LIST_SIZE : this.banglaSize
    this.promptText.text = view.prompt
    this.promptText.textFill.color = view.right ? GREEN : PROMPT_COLOR
    this.backing.borderColor = view.right ? GREEN : BORDER_COLOR
    this.backing.borderSize = view.right ? 0.35 : 0.15

    this.choicesHost.enabled = view.choices !== undefined
    view.choices?.forEach((choice, index) => {
      this.choices[index].text = choice.text
      this.choices[index].setLook(choice.look)
    })
    this.action.visible = view.action !== undefined
    if (view.action !== undefined) {
      this.action.text = view.action
    }
    this.hear.visible = view.canHear === true

    this.progressHost.enabled = view.progress !== undefined
    this.progressDots.forEach((dot, index) => {
      dot.backgroundColor = index < (view.progress ?? 0) ? GREEN : PROGRESS_EMPTY
    })
  }

  hide(): void {
    this.isShown = false
    this.getSceneObject().enabled = false
  }

  /** How each choice looks now, from left to right. */
  get choiceLooks(): ButtonLook[] {
    return this.choices.map((choice) => choice.look)
  }

  /** The three choices from left to right. */
  get choiceTexts(): string[] {
    return this.choices.map((choice) => choice.text)
  }

  /** True if a ray from the eye passes through the card or just beside it. */
  isLookedAt(eye: vec3, direction: vec3): boolean {
    if (!this.getSceneObject().enabled) {
      return false
    }
    const toLocal = this.getTransform().getInvertedWorldTransform()
    const from = toLocal.multiplyPoint(eye)
    const along = toLocal.multiplyDirection(direction)
    if (Math.abs(along.z) < 1e-4 || -from.z / along.z < 0) {
      return false
    }
    const hit = from.add(along.uniformScale(-from.z / along.z))
    return (
      Math.abs(hit.x) <= CARD_SIZE.x / 2 + LOOK_MARGIN && Math.abs(hit.y) <= CARD_SIZE.y / 2 + LOOK_MARGIN
    )
  }

  /**
   * UI Kit builds and lays out only what is switched on, and one frame late. Hidden from the start,
   * the first card and the first three choices would each show one frame with everything in the
   * wrong place. So all of it stays on, out of sight, until every layout has run once.
   */
  private hideWhenLaidOut(): void {
    this.getTransform().setWorldPosition(OUT_OF_SIGHT)
    // Hides in the frame after the last layout, so the contents of the buttons have started too.
    const settled = this.createEvent("DelayedCallbackEvent")
    settled.bind(() => {
      if (!this.isShown) {
        this.hide()
      }
    })
    const waiting = new Set(this.layouts)
    for (const layout of this.layouts) {
      layout.onLayoutComplete.add(() => {
        if (waiting.delete(layout) && waiting.size === 0) {
          settled.reset(0)
        }
      })
    }
  }

  private buildBacking(): void {
    this.backing = this.backingHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
    this.backing.size = CARD_SIZE
    this.backing.cornerRadius = CARD_CORNER
    this.backing.initialize()
    this.backing.backgroundColor = BACKING_COLOR
    this.backing.border = true
  }

  private buildButtons(): void {
    this.choices = this.choicesHost.children.map((host, index) => {
      const button = new CardButton(host, CHOICE_SIZE, "-")
      button.onPressed.add(() => this.choicePressed.invoke(index))
      this.addItem(host, CHOICE_SIZE)
      return button
    })
    this.addRow(this.choicesHost, new vec2(TEXT_WIDTH, CHOICE_SIZE.y), CHOICE_GAP)

    this.action = new CardButton(this.actionHost, ACTION_SIZE, "-")
    this.action.onPressed.add(() => this.actionPressed.invoke())
    this.hear = new CardButton(this.hearHost, HEAR_SIZE, "", this.hearIcon)
    this.hear.onPressed.add(() => this.hearPressed.invoke())
  }

  private buildProgress(): void {
    this.progressDots = this.progressHost.children.map((host) => {
      const dot = host.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
      dot.size = vec2.one().uniformScale(PROGRESS_DOT)
      dot.cornerRadius = PROGRESS_DOT / 2
      dot.initialize()
      dot.backgroundColor = PROGRESS_EMPTY
      this.addItem(host, dot.size)
      return dot
    })
    this.addRow(this.progressHost, new vec2(TEXT_WIDTH, PROGRESS_DOT), PROGRESS_DOT)
  }

  private buildLayout(): void {
    this.addLine(this.germanText, 6)
    this.addLine(this.englishText, 3.2)
    this.addLine(this.banglaText, 4.2)
    this.addLine(this.promptText, 2.2)
    this.addItem(this.buttonsHost, new vec2(TEXT_WIDTH, CHOICE_SIZE.y))
    this.addItem(this.progressHost, new vec2(TEXT_WIDTH, PROGRESS_DOT))

    const column = this.linesHost.createComponent(FlexLayout.getTypeName()) as FlexLayout
    column.direction = FlexDirection.Column
    column.width = CARD_SIZE.x
    column.height = CARD_SIZE.y
    column.rowGap = LINE_GAP
    column.justifyContent = FlexJustify.Center
    column.alignItems = FlexAlign.Center
    this.layouts.push(column)
  }

  private addLine(text: Text, height: number): void {
    text.layoutRect = Rect.create(-TEXT_WIDTH / 2, TEXT_WIDTH / 2, -height / 2, height / 2)
    this.addItem(text.getSceneObject(), new vec2(TEXT_WIDTH, height))
  }

  private addItem(host: SceneObject, size: vec2): void {
    const item = host.createComponent(FlexItem.getTypeName()) as FlexItem
    item.overrideWidth = size.x
    item.overrideHeight = size.y
  }

  private addRow(host: SceneObject, size: vec2, gap: number): void {
    const row = host.createComponent(FlexLayout.getTypeName()) as FlexLayout
    row.direction = FlexDirection.Row
    row.width = size.x
    row.height = size.y
    row.columnGap = gap
    row.justifyContent = FlexJustify.Center
    row.alignItems = FlexAlign.Center
    this.layouts.push(row)
  }

  private faceUser(): void {
    const billboard = this.getSceneObject().createComponent(Billboard.getTypeName()) as Billboard
    billboard.xAxisEnabled = true
    billboard.yAxisEnabled = true
    billboard.zAxisEnabled = false
  }
}
