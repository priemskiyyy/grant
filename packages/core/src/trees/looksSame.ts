import type { Plain } from "src/types/Plain";

// What PostgreSQL takes for `true` and `false`, and what a driver may hand out as text.
const WORDS: { true: string[]; false: string[] } = {
  true: ["true", "t", "yes", "y", "on", "1"],
  false: ["false", "f", "no", "n", "off", "0"],
};

/** Text beside `true` or `false`. */
const isWord = (text: string, answer: boolean) =>
  WORDS[`${answer}`].includes(text.trim().toLowerCase());

/**
 * `1` for `true` and `"10"` for `10`: a driver without types hands them out. Nobody knows what was meant, and a `never` would be passed if they simply were not equal.
 */
export const looksSame = (one: Plain, other: Plain): boolean => {
  if (one === null || other === null || typeof one === typeof other) {
    return false;
  }

  if (typeof one === "string" && typeof other === "boolean") {
    return isWord(one, other) || Number(one) === Number(other);
  }

  if (typeof one === "boolean" && typeof other === "string") {
    return looksSame(other, one);
  }

  return Number(one) === Number(other);
};
