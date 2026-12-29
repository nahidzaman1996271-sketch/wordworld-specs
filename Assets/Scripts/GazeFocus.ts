import {WordId} from "./WordData"

/** Look at an object this long, in seconds, to open its card. */
const OPEN_DELAY = 0.5
/** Look away this long, in seconds, before the card closes, so it does not flicker. */
const CLOSE_DELAY = 0.7
/** In the middle of a round the card is more patient, also when the look rests on another object. */
const BUSY_DELAY = 1.5
/** The open object keeps the look a little longer at its edges. */
const KEEP_FACTOR = 1.2

export interface GazeTarget {
  id: WordId
  /** Angle between the look direction and the object, in radians. */
  angle: number
  /** Largest angle that still counts as looking at it, in radians. */
  maxAngle: number
}

/** Decides which one object is open, from what the user looks at over time. Knows nothing about the scene. */
export class GazeFocus {
  private open: WordId | null = null
  private candidate: WordId | null = null
  /** Closed by the user; opens again only after a look somewhere else. */
  private dismissed: WordId | null = null
  private lookTime = 0
  private awayTime = 0

  /**
   * Returns the id of the object whose card should be open now, or null for none.
   * busy: the open card is in the middle of a round.
   */
  update(deltaTime: number, targets: GazeTarget[], lookingAtCard: boolean, busy: boolean): WordId | null {
    let looked = this.lookedAt(targets)
    if (this.open !== null && (lookingAtCard || looked === this.open)) {
      this.candidate = null
      this.lookTime = 0
      this.awayTime = 0
      return this.open
    }

    if (looked !== this.dismissed) {
      this.dismissed = null
    } else {
      looked = null
    }
    if (looked !== this.candidate) {
      this.candidate = looked
      this.lookTime = 0
    }
    this.lookTime += deltaTime
    this.awayTime += deltaTime

    if (looked !== null && this.lookTime >= (busy ? BUSY_DELAY : OPEN_DELAY)) {
      this.open = looked
      this.awayTime = 0
    } else if (this.open !== null && this.awayTime >= (busy ? BUSY_DELAY : CLOSE_DELAY)) {
      this.open = null
    }
    return this.open
  }

  /** Closes the open object now. */
  dismiss(): void {
    this.dismissed = this.open
    this.open = null
    this.candidate = null
    this.lookTime = 0
  }

  /** The object nearest the middle of the look, measured against its own size. */
  private lookedAt(targets: GazeTarget[]): WordId | null {
    let best: WordId | null = null
    let bestScore = 1
    for (const target of targets) {
      const limit = target.id === this.open ? target.maxAngle * KEEP_FACTOR : target.maxAngle
      const score = target.angle / limit
      if (score < bestScore) {
        best = target.id
        bestScore = score
      }
    }
    return best
  }
}
