/**
 * The five practice words, from the table in devpost/design-brief.md.
 * This is the only place word content lives: cards, tests and rounds all read it from here.
 */

export type Article = "der" | "die" | "das"

export type WordId = "chair" | "table" | "cat" | "door" | "phone"

export interface WordEntry {
  id: WordId
  article: Article
  /** German noun without its article, e.g. "Stuhl". */
  noun: string
  /** English with its article, e.g. "the chair". */
  english: string
  bangla: string
  /** The noun split around the letters to fill in: before + answer + after === noun. */
  gap: {before: string; answer: string; after: string}
  /** Three spelling choices in display order. Always contains gap.answer. */
  choices: [string, string, string]
}

export const WORDS: readonly WordEntry[] = [
  {
    id: "chair",
    article: "der",
    noun: "Stuhl",
    english: "the chair",
    bangla: "চেয়ার",
    gap: {before: "St", answer: "u", after: "hl"},
    choices: ["u", "ü", "o"]
  },
  {
    id: "table",
    article: "der",
    noun: "Tisch",
    english: "the table",
    bangla: "টেবিল",
    gap: {before: "Ti", answer: "sch", after: ""},
    choices: ["sch", "sh", "ch"]
  },
  {
    id: "cat",
    article: "die",
    noun: "Katze",
    english: "the cat",
    bangla: "বিড়াল",
    gap: {before: "Ka", answer: "tz", after: "e"},
    choices: ["tz", "ts", "z"]
  },
  {
    id: "door",
    article: "die",
    noun: "Tür",
    english: "the door",
    bangla: "দরজা",
    gap: {before: "T", answer: "ü", after: "r"},
    choices: ["u", "ü", "o"]
  },
  {
    id: "phone",
    article: "das",
    noun: "Handy",
    english: "the mobile phone",
    bangla: "মোবাইল ফোন",
    gap: {before: "H", answer: "a", after: "ndy"},
    choices: ["a", "e", "ä"]
  }
]

export function findWord(id: string): WordEntry | null {
  return WORDS.find((word) => word.id === id) ?? null
}

/** Full German word with its article, e.g. "der Stuhl". */
export function germanWithArticle(word: WordEntry): string {
  return `${word.article} ${word.noun}`
}
