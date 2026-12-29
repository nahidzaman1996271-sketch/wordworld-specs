import {Billboard} from "InteractionKit.lspkg/Components/Interaction/Billboard/Billboard"
import {FlexItem} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexItem"
import {FlexLayout} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexLayout"
import {FlexAlign, FlexDirection, FlexJustify} from "UIKit.lspkg/Scripts/Components/Layout2D/Flex/FlexTypes"
import {RoundedRectangle} from "UIKit.lspkg/Scripts/Visuals/RoundedRectangle/RoundedRectangle"
import {findWord, germanWithArticle, WordEntry} from "./WordData"

// Card size in centimetres. 40 cm wide comes from the design brief.
const CARD_WIDTH = 40
const CARD_HEIGHT = 25
const CARD_CORNER = 2.5
const TEXT_WIDTH = 36
const LINE_GAP = 0.8

// The display is additive (black is transparent), so the backing is only a faint tint
// and the text carries the contrast.
const BACKING_COLOR = new vec4(0.13, 0.17, 0.23, 1)
const BORDER_COLOR = new vec4(0.5, 0.6, 0.7, 1)

/**
 * One floating word card. The text objects are authored in the scene; this script fills them
 * from WordData, stacks them, adds the backing and keeps the card turned to the user.
 */
@component
export class WordCardUI extends BaseScriptComponent {
  @input
  @hint("Id of the word in WordData.ts: chair, table, cat, door or phone")
  wordId: string = "chair"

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

  onAwake(): void {
    this.createEvent("OnStartEvent").bind(() => this.onStart())
  }

  showWord(word: WordEntry): void {
    this.germanText.text = germanWithArticle(word)
    this.englishText.text = word.english
    this.banglaText.text = word.bangla
  }

  private onStart(): void {
    const word = findWord(this.wordId)
    if (word === null) {
      console.error(`[WordCardUI] No word with id "${this.wordId}" in WordData.ts`)
      return
    }
    this.showWord(word)
    this.buildBacking()
    this.buildLayout()
    this.faceUser()
  }

  private buildBacking(): void {
    const backing = this.backingHost.createComponent(RoundedRectangle.getTypeName()) as RoundedRectangle
    backing.size = new vec2(CARD_WIDTH, CARD_HEIGHT)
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
    column.width = CARD_WIDTH
    column.height = CARD_HEIGHT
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
