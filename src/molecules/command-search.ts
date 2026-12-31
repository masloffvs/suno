import type { ReactNode } from "react";

export type Command = {
  id: string;
  title: string;
  /** Commands with the same group stand together under it; it is searched too. */
  group?: string;
  /** Other words it can be found by, such as synonyms or another language. */
  keywords?: string | readonly string[];
  icon?: ReactNode;
  /** A short note at the end of the row, such as its own shortcut. */
  hint?: string;
  run: () => void;
};

export type CommandHit = {
  command: Command;
  /** The title as it was searched, in the composed Unicode form. */
  title: string;
  /** Which characters of `title` matched. */
  positions: ReadonlySet<number>;
};

type Match = { score: number; positions: number[] };

/** How far a subsequence may skip inside a word. */
const MAX_SKIP = 3;

const latin = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`";
const cyrillic = "йцукенгшщзхъфывапролджэячсмитьбюё";

/** The same keys in the other layout: "ghbdtn" is "привет". */
const otherLayout = (text: string) =>
  Array.from(text, (char) => {
    const en = latin.indexOf(char);
    if (en >= 0) return cyrillic[en];
    const ru = cyrillic.indexOf(char);
    return ru >= 0 ? latin[ru] : char;
  }).join("");

/**
 * Lower case, without accents on Latin letters and with "ё" as "е". One
 * character stays one, so positions in the result are positions in the text.
 */
function fold(text: string, code: string) {
  let result = "";
  for (let i = 0; i < text.length; i++) {
    const char = text[i].toLocaleLowerCase(code)[0];
    const base = char.normalize("NFD")[0];
    result += char === "ё" ? "е" : /[a-z]/.test(base) ? base : char;
  }
  return result;
}

const startsWord = (text: string, at: number) =>
  at === 0 || !/[\p{L}\p{N}]/u.test(text[at - 1]);

const run = (from: number, length: number) =>
  Array.from({ length }, (_, i) => from + i);

/**
 * The letters of `word` in their order, the first one at the start of a word.
 * Every next one is close behind or starts a word itself, so "exprt" finds
 * "export" and "нз" finds "новый заказ", but letters are not picked at random.
 */
function subsequence(text: string, word: string): number[] | null {
  const failed = new Set<string>();
  const positions: number[] = [];
  function step(index: number, previous: number): boolean {
    if (index === word.length) return true;
    const state = `${index}:${previous}`;
    if (failed.has(state)) return false;
    for (let at = previous + 1; at < text.length; at++) {
      if (text[at] !== word[index]) continue;
      const start = startsWord(text, at);
      if (index === 0 ? !start : !start && at - previous - 1 > MAX_SKIP)
        continue;
      positions[index] = at;
      if (step(index + 1, at)) return true;
    }
    failed.add(state);
    return false;
  }
  return step(0, -1) ? positions : null;
}

/** How well one word of the query fits a text; both are folded. */
function match(text: string, word: string): Match | null {
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + 1))
    if (startsWord(text, at))
      return { score: at ? 80 : 100, positions: run(at, word.length) };
  // A single letter in the middle of a word would match nearly everything.
  if (word.length < 2) return null;
  const inside = text.indexOf(word);
  if (inside >= 0) return { score: 45, positions: run(inside, word.length) };
  const positions = subsequence(text, word);
  if (!positions) return null;
  const initials = positions.every((at) => startsWord(text, at));
  const gaps = positions.filter((at, i) => i && at !== positions[i - 1] + 1);
  return {
    score: initials ? 60 : Math.max(10, 40 - gaps.length * 5),
    positions,
  };
}

function hit(
  command: Command,
  words: readonly string[],
  phrase: string,
  code: string,
) {
  const title = command.title.normalize("NFC");
  const folded = fold(title, code);
  const extra = [command.keywords ?? []]
    .flat()
    .map((text) => ({ text, weight: 0.6 }));
  if (command.group) extra.push({ text: command.group, weight: 0.4 });
  const others = extra.map(({ text, weight }) => ({
    text: fold(text.normalize("NFC"), code),
    weight,
  }));

  const positions = new Set<number>();
  let score = folded.startsWith(phrase) ? 20 : 0;
  for (const word of words) {
    const own = match(folded, word);
    let best = own?.score ?? 0;
    for (const other of others)
      best = Math.max(
        best,
        (match(other.text, word)?.score ?? 0) * other.weight,
      );
    if (!best) return null;
    score += best;
    own?.positions.forEach((at) => positions.add(at));
  }
  return { command, title, positions, score };
}

/**
 * Every word of the query has to fit the title, a keyword or the group: as the
 * start of a word, a part of one, or letters in order ("нзк", "exprt"). The
 * best fit is first; among equal ones the recently used go first. Nothing found
 * means the query is tried again in the other keyboard layout (ru ↔ en).
 */
export function searchCommands(
  commands: readonly Command[],
  query: string,
  {
    code = "en",
    recent = [],
  }: {
    /** BCP 47 tag, for the letter case. */
    code?: string;
    /** Ids, the latest first. */
    recent?: readonly string[];
  } = {},
): CommandHit[] {
  const typed = query.normalize("NFC").trim().toLocaleLowerCase(code);
  if (!typed)
    return commands.map((command) => ({
      command,
      title: command.title.normalize("NFC"),
      positions: new Set<number>(),
    }));

  const boost = (id: string) => {
    const at = recent.indexOf(id);
    return at < 0 ? 0 : Math.max(1, 10 - at);
  };
  for (const text of [typed, otherLayout(typed)]) {
    const phrase = fold(text, code);
    const words = phrase.split(/\s+/).filter(Boolean);
    const found = commands.flatMap((command) => {
      const result = hit(command, words, phrase, code);
      return result
        ? [{ ...result, score: result.score + boost(command.id) }]
        : [];
    });
    if (found.length) return found.sort((a, b) => b.score - a.score);
  }
  return [];
}
