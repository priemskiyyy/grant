/** Text that is easy to get wrong: letters that some databases call the same, text that looks like something else, and what a list has to quote. */
export const TEXTS = [
  "",
  "a",
  "A",
  "b",
  "a ",
  "ä",
  "a\u0308",
  "\u{1f600}",
  "10",
  "1",
  "true",
  "null",
  "NULL",
  "{a,b}",
  'a"b',
  "a\\b",
  "a,b",
  "a'b",
];

/** No column can have the first two. The code asks for them anyway. */
export const ASKED_TEXTS = [...TEXTS, "\ud800", "a\0b", "nobody has this"];

export const NUMBERS = [-1, 0, 1, 2, 10, 32_767, -32_768];

export const ASKED_NUMBERS = [
  ...NUMBERS,
  -0.5,
  0.1,
  0.5,
  1.5,
  16_777_217,
  2_147_483_647,
  2_147_483_648,
  -2_147_483_649,
  Number.MAX_SAFE_INTEGER,
  Number.MIN_SAFE_INTEGER,
  2 ** 53,
  -(2 ** 53),
  2 ** 53 + 2,
  1e300,
  -1e300,
  Number.MAX_VALUE,
  Number.MIN_VALUE,
];

export const UUIDS = [
  "00000000-0000-4000-8000-000000000001",
  "00000000-0000-4000-8000-00000000000a",
  "ffffffff-ffff-4fff-bfff-ffffffffffff",
];

/** The same id in another spelling is another text for the code. */
export const ASKED_UUIDS = [
  ...UUIDS,
  "00000000-0000-4000-8000-00000000000A",
  "{00000000-0000-4000-8000-000000000001}",
  "a",
  "",
];
