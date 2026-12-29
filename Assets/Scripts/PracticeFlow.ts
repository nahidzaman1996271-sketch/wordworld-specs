import Event from "InteractionKit.lspkg/Utils/Event"
import {ButtonLook} from "./CardButton"
import {ARTICLES, Practice, Round, ROUNDS_TO_FINISH} from "./Practice"
import {Sounds} from "./Sounds"
import {CardView, WordCardUI} from "./WordCardUI"
import {germanWithArticle, WordEntry, WordId, WORDS} from "./WordData"

/** How long an answer stays before the next step, in seconds. A correction takes longer to read. */
const RIGHT_SECONDS = 1.6
const WRONG_SECONDS = 3

/**
 * Takes one word at a time through its steps: fills the card, plays the sounds and reacts to the
 * buttons. The rules are in Practice.ts; which card is open is up to WordWorld.
 *
 * Looking away in the middle of a round keeps the round. The next look at that object goes on at
 * the same step, so a glance away costs nothing and a wrong answer cannot be undone by leaving.
 */
export class PracticeFlow {
  private readonly leaveRequested = new Event<void>()
  /** The user pressed Next: the card should close. */
  readonly onLeave = this.leaveRequested.publicApi()

  /** Rounds that were started and not yet left as done. */
  private readonly rounds = new Map<WordId, Round>()
  private word: WordEntry | null = null
  private feedbackLeft = 0

  constructor(
    private readonly practice: Practice,
    private readonly card: WordCardUI,
    private readonly sounds: Sounds
  ) {
    card.onAction.add(() => this.act())
    card.onChoice.add((index) => this.choose(index))
    card.onHear.add(() => this.hearAgain())
  }

  /** True from Check until the full word shows. */
  get inProgress(): boolean {
    const step = this.round?.step
    return step === "article" || step === "spelling" || this.feedbackLeft > 0
  }

  /** Forgets all progress, also inside rounds. */
  restart(): void {
    this.practice.restart()
    this.rounds.clear()
    this.close()
  }

  open(word: WordEntry): void {
    this.word = word
    this.feedbackLeft = 0
    if (!this.practice.isFinished(word.id) && !this.rounds.has(word.id)) {
      this.rounds.set(word.id, this.practice.startRound(word))
    }
    this.showStep()
  }

  close(): void {
    if (this.round?.step === "done") {
      this.rounds.delete(this.round.word.id)
    }
    this.word = null
    this.feedbackLeft = 0
    this.card.hide()
  }

  /** The closing card. Its button starts everything again. */
  showEnd(): void {
    const [first, second, third, ...rest] = WORDS.map(germanWithArticle)
    this.card.show({
      german: "All five done",
      english: [first, second, third].join(" · "),
      bangla: rest.join(" · "),
      isList: true,
      prompt: "Come back whenever you like.",
      right: true,
      action: "Practise again"
    })
  }

  update(deltaTime: number): void {
    if (this.feedbackLeft > 0) {
      this.feedbackLeft -= deltaTime
      if (this.feedbackLeft <= 0) {
        this.showStep()
      }
    }
  }

  private get round(): Round | null {
    return this.word === null ? null : (this.rounds.get(this.word.id) ?? null)
  }

  private act(): void {
    if (this.word === null) {
      // Only the closing card has a button without a word.
      this.restart()
      this.leaveRequested.invoke()
    } else if (this.round?.step === "say") {
      this.round.check()
      this.sounds.playWord(this.word.id)
      this.showStep()
    } else if (this.round?.step === "done" && this.practice.next() === this.word.id) {
      this.rounds.delete(this.word.id)
      this.open(this.word)
    } else {
      this.leaveRequested.invoke()
    }
  }

  private choose(index: number): void {
    const round = this.round
    if (round === null || this.feedbackLeft > 0) {
      return
    }
    if (round.step === "article") {
      const chosen = ARTICLES[index]
      const right = round.chooseArticle(chosen)
      this.showAnswer(round.word, right, {
        prompt: right ? "Right" : `It is ${round.word.article}`,
        choices: this.marked(ARTICLES, chosen, round.word.article)
      })
    } else if (round.step === "spelling") {
      const chosen = round.choices[index]
      const right = round.chooseSpelling(chosen)
      this.practice.finishRound(round)
      this.showAnswer(round.word, right, {
        german: germanWithArticle(round.word),
        prompt: right ? "Right" : `It is ${round.word.gap.answer}`,
        choices: this.marked(round.choices, chosen, round.word.gap.answer)
      })
    }
  }

  private hearAgain(): void {
    if (this.word !== null && this.round?.step !== "say") {
      this.sounds.playWord(this.word.id)
    }
  }

  /** Shows the marked answer for a moment, with its sound. */
  private showAnswer(word: WordEntry, right: boolean, view: Pick<CardView, "german" | "prompt" | "choices">): void {
    if (right) {
      this.sounds.playRight()
    } else {
      this.sounds.playNeutral()
    }
    this.feedbackLeft = right ? RIGHT_SECONDS : WRONG_SECONDS
    this.card.show({...this.common(word), ...view, right, canHear: true})
  }

  private marked(texts: readonly string[], chosen: string, answer: string): {text: string; look: ButtonLook}[] {
    return texts.map((text) => ({
      text,
      look: text === answer ? "right" : text === chosen ? "chosen" : "quiet"
    }))
  }

  private showStep(): void {
    if (this.word !== null) {
      this.card.show({...this.common(this.word), ...this.stepView(this.word, this.round)})
    }
  }

  private common(word: WordEntry): Pick<CardView, "english" | "bangla" | "progress"> {
    return {english: word.english, bangla: word.bangla, progress: this.practice.correctRounds(word.id)}
  }

  private stepView(word: WordEntry, round: Round | null): Pick<CardView, "prompt"> & Partial<CardView> {
    const ready = (text: string) => ({text, look: "ready" as const})
    switch (round?.step) {
      case "say":
        return {prompt: "Say it in German, then check.", action: "Check"}
      case "article":
        return {prompt: "der, die or das?", choices: ARTICLES.map(ready), canHear: true}
      case "spelling":
        return {
          german: `${word.gap.before}_${word.gap.after}`,
          prompt: "Which letters are missing?",
          choices: round.choices.map(ready),
          canHear: true
        }
      case "done":
        return {
          german: germanWithArticle(word),
          prompt: this.resultPrompt(word, round),
          right: round.isRight,
          action: this.practice.next() === word.id ? "Again" : "Next",
          canHear: true
        }
      default:
        return {german: germanWithArticle(word), prompt: "Finished", right: true, canHear: true}
    }
  }

  private resultPrompt(word: WordEntry, round: Round): string {
    if (!round.isRight) {
      return "This one comes back soon."
    }
    const left = ROUNDS_TO_FINISH - this.practice.correctRounds(word.id)
    return left === 0 ? "Right. This word is finished." : `Right. ${left} more ${left === 1 ? "time" : "times"}.`
  }
}
