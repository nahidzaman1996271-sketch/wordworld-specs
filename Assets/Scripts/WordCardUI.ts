import {Billboard} from "InteractionKit.lspkg/Components/Interaction/Billboard/Billboard"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexAlign, FlexDirection, FlexJustify} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {germanWithArticle, WordEntry} from "./WordData"

/** Card size in centimetres. 40 cm wide comes from the design brief. */
export const CARD_SIZE = new vec2(40, 25)
const CARD_CORNER = 2.5
const TEXT_WIDTH = 36
const LINE_GAP = 0.8
/** Shown where the German word will appear. */
const HIDDEN_GERMAN = "?"
/** Text sizes for the "?" and for the German word. */
const HIDDEN_SIZE = 380
const GERMAN_SIZE = 230

// The display is additive (black is transparent), so the backing is only a faint tint
// and the text carries the contrast.
const BACKING_COLOR = new vec4(0.13, 0.17, 0.23, 1)
const BORDER_COLOR = new vec4(0.5, 0.6, 0.7, 1)

/**
 * The one word card. Its text objects are authored in the scene; this script fills them, stacks
 * them, adds the backing and keeps the card turned to the user. WordWorld decides when and where
 * it shows. There is only one card, so two can never be open together.
 */
@component
export class WordCardUI extends BaseScriptComponent {
  @input
  @hint("Object that receives the card's rounded backing")
  backingHost!: SceneObject

  @input
  @hint("Parent of the three text lines")
  linesHost!: SceneObject

  @input
  germanText!: Text

  @input
  englishText!: Text

  @input
  banglaText!: Text

  /** Builds the card and leaves it hidden. Called once by WordWorld. */
  initialize(): void {
    this.buildBacking()
    this.buildLayout()
    this.faceUser()
    this.hide()
  }

  /** English and Bangla, with "?" in place of the German word. */
  showQuestion(word: WordEntry): void {
    this.fill(word, HIDDEN_GERMAN, HIDDEN_SIZE)
  }

  /** The full word in all three languages. For the last step of a round. */
  showAnswer(word: WordEntry): void {
    this.fill(word, germanWithArticle(word), GERMAN_SIZE)
  }

  hide(): void {
    this.getSceneObject().enabled = false
  }

  /** True if a ray from the eye passes through the card. */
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
    return Math.abs(hit.x) <= CARD_SIZE.x / 2 && Math.abs(hit.y) <= CARD_SIZE.y / 2
  }

  private fill(word: WordEntry, german: string, germanSize: number): void {
    this.germanText.size = germanSize
    this.germanText.text = german
    this.englishText.text = word.english
    this.banglaText.text = word.bangla
    this.getSceneObject().enabled = true
  }

  private buildBacking(): void {
    const backing = this.backingHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
    backing.size = CARD_SIZE
    backing.cornerRadius = CARD_CORNER
    backing.initialize()
    backing.backgroundColor = BACKING_COLOR
    backing.border = true
    backing.borderSize = 0.15
    backing.borderColor = BORDER_COLOR
  }

  private buildLayout(): void {
    this.addLine(this.germanText, 8)
    this.addLine(this.englishText, 5)
    this.addLine(this.banglaText, 6.5)

    const column = this.linesHost.createComponent(FlexLayout.getTypeName()) as FlexLayout
    column.direction = FlexDirection.Column
    column.width = CARD_SIZE.x
    column.height = CARD_SIZE.y
    column.rowGap = LINE_GAP
    column.justifyContent = FlexJustify.Center
    column.alignItems = FlexAlign.Center
  }

  private addLine(text: Text, height: number): void {
    text.layoutRect = Rect.create(-TEXT_WIDTH / 2, TEXT_WIDTH / 2, -height / 2, height / 2)
    const item = text.getSceneObject().createComponent(FlexItem.getTypeName()) as FlexItem
    item.overrideWidth = TEXT_WIDTH
    item.overrideHeight = height
  }

  private faceUser(): void {
    const billboard = this.getSceneObject().createComponent(Billboard.getTypeName()) as Billboard
    billboard.xAxisEnabled = true
    billboard.yAxisEnabled = true
    billboard.zAxisEnabled = false
  }
}
