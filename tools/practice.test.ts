/**
 * Tests for the practice rules in Assets/Scripts/Practice.ts. No Lens Studio needed.
 * Run from the project folder with Node 24:  node --test tools/practice.test.ts
 */
import assert from "node:assert/strict"
import {test} from "node:test"
import {ARTICLES, Practice, Round, ROUNDS_TO_FINISH} from "../Assets/Scripts/Practice.ts"
import {findWord, WORDS} from "../Assets/Scripts/WordData.ts"

type Id = (typeof WORDS)[number]["id"]

/** Plays one round of a word and scores it. */
function play(practice: Practice, id: Id, right = true): void {
  const word = findWord(id)!
  const round = practice.startRound(word)
  round.check()
  round.chooseArticle(word.article)
  round.chooseSpelling(right ? word.gap.answer : word.choices.find((c) => c !== word.gap.answer)!)
  practice.finishRound(round)
}

/** Follows the suggestions, answering right, and returns the words in order. */
function follow(practice: Practice, count: number): (Id | null)[] {
  const seen: (Id | null)[] = []
  for (let i = 0; i < count; i++) {
    const id = practice.next()
    seen.push(id)
    if (id !== null) play(practice, id)
  }
  return seen
}

function finish(practice: Practice, ...ids: Id[]): void {
  for (const id of ids) for (let i = 0; i < ROUNDS_TO_FINISH; i++) play(practice, id)
}

test("every word entry is consistent", () => {
  assert.equal(WORDS.length, 5)
  for (const word of WORDS) {
    assert.equal(word.gap.before + word.gap.answer + word.gap.after, word.noun)
    assert.equal(new Set(word.choices).size, 3)
    assert.ok(word.choices.includes(word.gap.answer))
    assert.ok(ARTICLES.includes(word.article))
  }
})

test("a round goes say, article, spelling, done", () => {
  const cat = findWord("cat")!
  const round = new Round(cat, cat.choices)
  assert.equal(round.step, "say")
  assert.throws(() => round.chooseArticle("die"))
  round.check()
  assert.equal(round.step, "article")
  assert.equal(round.chooseArticle("die"), true)
  assert.equal(round.step, "spelling")
  assert.equal(round.isRight, false)
  assert.equal(round.chooseSpelling("tz"), true)
  assert.equal(round.step, "done")
  assert.equal(round.isRight, true)
})

test("a round is wrong if either step is wrong", () => {
  for (const [article, letters] of [["der", "tz"], ["die", "ts"], ["das", "z"]] as const) {
    const cat = findWord("cat")!
    const round = new Round(cat, cat.choices)
    round.check()
    round.chooseArticle(article)
    round.chooseSpelling(letters)
    assert.equal(round.isRight, false, `${article} ${letters}`)
  }
})

test("a wrong word comes back after two other words", () => {
  const practice = new Practice(WORDS)
  const wrong = practice.next()!
  play(practice, wrong, false)
  assert.equal(practice.correctRounds(wrong), 0)
  const seen = follow(practice, 3)
  assert.equal(seen[2], wrong)
  assert.equal(new Set(seen).size, 3)
})

test("two wrong words in a row each come back after two others", () => {
  const practice = new Practice(WORDS)
  play(practice, "chair", false)
  play(practice, "table", false)
  assert.deepEqual(follow(practice, 4), ["cat", "chair", "table", "door"])
})

test("practising the same other word twice counts once", () => {
  const practice = new Practice(WORDS)
  play(practice, "chair", false)
  play(practice, "phone")
  play(practice, "phone")
  assert.notEqual(practice.next(), "chair")
  play(practice, "door")
  assert.equal(practice.next(), "chair")
})

test("a word is finished after three correct rounds, and wrong rounds keep earlier ones", () => {
  const practice = new Practice(WORDS)
  play(practice, "cat")
  play(practice, "cat")
  play(practice, "cat", false)
  assert.equal(practice.correctRounds("cat"), 2)
  assert.equal(practice.isFinished("cat"), false)
  play(practice, "cat")
  assert.equal(practice.isFinished("cat"), true)
  assert.ok(!follow(practice, 8).includes("cat"))
})

test("following the suggestions finishes all five in fifteen correct rounds", () => {
  const practice = new Practice(WORDS)
  const seen = follow(practice, 15)
  assert.equal(practice.allFinished, true)
  assert.equal(practice.next(), null)
  for (const word of WORDS) assert.equal(seen.filter((id) => id === word.id).length, 3)
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1])
})

test("practise again starts from nothing", () => {
  const practice = new Practice(WORDS)
  follow(practice, 15)
  practice.restart()
  assert.equal(practice.allFinished, false)
  assert.equal(practice.next(), "chair")
  for (const word of WORDS) assert.equal(practice.correctRounds(word.id), 0)
})

test("few words left: with one other word, a wrong word comes back after that one", () => {
  const practice = new Practice(WORDS)
  finish(practice, "chair", "table", "cat")
  play(practice, "door", false)
  assert.equal(practice.next(), "phone")
  play(practice, "phone")
  assert.equal(practice.next(), "door")
})

test("few words left: two left and both wrong still take turns", () => {
  const practice = new Practice(WORDS)
  finish(practice, "chair", "table", "cat")
  play(practice, "door", false)
  play(practice, "phone", false)
  assert.equal(practice.next(), "door")
  play(practice, "door", false)
  assert.equal(practice.next(), "phone")
})

test("few words left: the last word comes back straight away", () => {
  const practice = new Practice(WORDS)
  finish(practice, "chair", "table", "cat", "door")
  play(practice, "phone", false)
  assert.equal(practice.next(), "phone")
  finish(practice, "phone")
  assert.equal(practice.allFinished, true)
})

test("random answers never get stuck and always end", () => {
  for (let run = 0; run < 500; run++) {
    const practice = new Practice(WORDS)
    let rounds = 0
    while (!practice.allFinished) {
      const id = practice.next()
      assert.ok(id !== null && !practice.isFinished(id))
      play(practice, id, Math.random() < 0.6)
      assert.ok(++rounds < 1000)
    }
  }
})

test("spelling choices are complete and the right one never stays in the same place", () => {
  const practice = new Practice(WORDS)
  const places = new Set<number>()
  let last = -1
  for (let i = 0; i < 200; i++) {
    const word = WORDS[i % WORDS.length]
    const {choices} = practice.startRound(word)
    assert.deepEqual([...choices].sort(), [...word.choices].sort())
    const place = choices.indexOf(word.gap.answer)
    assert.notEqual(place, last)
    places.add((last = place))
  }
  assert.equal(places.size, 3)
})
