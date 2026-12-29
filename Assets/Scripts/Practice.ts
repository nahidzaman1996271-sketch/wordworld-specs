import type {Article, WordEntry, WordId} from "./WordData"

/**
 * The practice rules: what happens in one round, how rounds are scored and which word is next.
 * Plain TypeScript with no scene code, so tools/practice.test.ts can run it with node. Node only
 * strips types, so no enums and no constructor(private x) shorthand here.
 */

/** A word is finished after this many correct rounds. */
export const ROUNDS_TO_FINISH = 3
/** A word that went wrong comes back after this many different other words. */
export const WORDS_BETWEEN = 2

/** Always offered in this order. */
export const ARTICLES: readonly Article[] = ["der", "die", "das"]

/** "say" waits for Check, "done" shows the full word. */
export type RoundStep = "say" | "article" | "spelling" | "done"

/** One pass through the steps for one word. */
export class Round {
  readonly word: WordEntry
  /** The spelling choices in the order they are shown. */
  readonly choices: readonly string[]
  private currentStep: RoundStep = "say"
  private articleRight = false
  private spellingRight = false

  constructor(word: WordEntry, choices: readonly string[]) {
    this.word = word
    this.choices = choices
  }

  get step(): RoundStep {
    return this.currentStep
  }

  /** True once both steps were answered correctly. */
  get isRight(): boolean {
    return this.articleRight && this.spellingRight
  }

  check(): void {
    this.expectStep("say")
    this.currentStep = "article"
  }

  /** Returns whether the article is right. */
  chooseArticle(article: Article): boolean {
    this.expectStep("article")
    this.articleRight = article === this.word.article
    this.currentStep = "spelling"
    return this.articleRight
  }

  /** Returns whether the letters are right. */
  chooseSpelling(letters: string): boolean {
    this.expectStep("spelling")
    this.spellingRight = letters === this.word.gap.answer
    this.currentStep = "done"
    return this.spellingRight
  }

  private expectStep(step: RoundStep): void {
    if (this.currentStep !== step) {
      throw new Error(`Round for "${this.word.id}" is at "${this.currentStep}", not "${step}"`)
    }
  }
}

/** A word that went wrong and waits for other words before it comes back. */
interface Waiting {
  /** How many different other words must be practised first. */
  needed: number
  seen: Set<WordId>
}

/**
 * Keeps the score and suggests the next word. It only suggests: the user may practise any word at
 * any time, and that round counts too.
 *
 * When fewer than two other unfinished words are left, two others cannot come between. Then a wrong
 * word waits only for as many as there are: for one other word it comes back after that one, and
 * as the last word it comes back straight away. Finished words are not brought back as fillers.
 */
export class Practice {
  /** Unfinished words, longest since practised first. */
  private order: WordId[] = []
  private readonly correct = new Map<WordId, number>()
  /** In the order the words went wrong. */
  private readonly waiting = new Map<WordId, Waiting>()
  private lastAnswerPosition = -1
  private readonly words: readonly WordEntry[]
  private readonly random: () => number

  /** random returns a number from 0 up to but not including 1. */
  constructor(words: readonly WordEntry[], random: () => number = Math.random) {
    this.words = words
    this.random = random
    this.restart()
  }

  /** Forgets all progress. */
  restart(): void {
    this.order = this.words.map((word) => word.id)
    this.correct.clear()
    this.waiting.clear()
  }

  correctRounds(id: WordId): number {
    return this.correct.get(id) ?? 0
  }

  isFinished(id: WordId): boolean {
    return this.correctRounds(id) >= ROUNDS_TO_FINISH
  }

  get allFinished(): boolean {
    return this.order.length === 0
  }

  /** The word to practise next, or null when all are finished. */
  next(): WordId | null {
    for (const [id, wait] of this.waiting) {
      if (wait.seen.size >= wait.needed) {
        return id
      }
    }
    const ready = this.order.find((id) => !this.waiting.has(id))
    // If every word left is waiting, the one closest to its turn comes first.
    return ready ?? this.closestToReady()
  }

  /** A new round for a word, with the right letters in another place than last time. */
  startRound(word: WordEntry): Round {
    return new Round(word, this.arrange(word))
  }

  /** Scores a round that has reached "done". */
  finishRound(round: Round): void {
    const id = round.word.id
    if (round.step !== "done") {
      throw new Error(`Round for "${id}" is not done`)
    }
    if (this.isFinished(id)) {
      return
    }
    this.waiting.delete(id)
    this.waiting.forEach((wait) => wait.seen.add(id))
    this.order = this.order.filter((other) => other !== id)

    if (round.isRight) {
      this.correct.set(id, this.correctRounds(id) + 1)
    } else {
      this.waiting.set(id, {needed: Math.min(WORDS_BETWEEN, this.order.length), seen: new Set()})
    }
    if (!this.isFinished(id)) {
      this.order.push(id)
    }
  }

  private closestToReady(): WordId | null {
    let best: WordId | null = null
    let fewest = Infinity
    this.waiting.forEach((wait, id) => {
      const left = wait.needed - wait.seen.size
      if (left < fewest) {
        best = id
        fewest = left
      }
    })
    return best
  }

  private arrange(word: WordEntry): string[] {
    const places = word.choices.map((_, index) => index).filter((index) => index !== this.lastAnswerPosition)
    const place = places[this.pick(places.length)]
    this.lastAnswerPosition = place

    const others = word.choices.filter((choice) => choice !== word.gap.answer)
    if (this.pick(2) === 1) {
      others.reverse()
    }
    others.splice(place, 0, word.gap.answer)
    return others
  }

  private pick(count: number): number {
    return Math.floor(this.random() * count)
  }
}
