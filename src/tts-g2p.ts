/**
 * Grapheme-to-phoneme for the Chotu-TTS read-aloud path.
 *
 * The model was trained on espeak-ng IPA. Shipping espeak-ng would add a
 * GPLv3 engine to an MIT site, so this module uses the CMU Pronouncing
 * Dictionary (BSD-2-Clause) instead: a word lookup, ARPAbet to the model's
 * IPA alphabet, and small fallback rules for words the dictionary does not
 * have. Unknown words are approximations and the UI says so.
 *
 * Everything here is pure and testable without a browser; the worker passes
 * the decompressed dictionary text and the model's `vocab.json` in.
 */

export type PhonemeDict = Map<string, string[]>;
export type Vocab = Record<string, number>;

const VOWELS: Record<string, string[]> = {
  AA: ['ɑ'],
  AE: ['æ'],
  AO: ['ɔ'],
  AW: ['a', 'ʊ'],
  AY: ['a', 'ɪ'],
  EH: ['ɛ'],
  EY: ['e', 'ɪ'],
  IH: ['ɪ'],
  IY: ['i'],
  OW: ['o', 'ʊ'],
  OY: ['ɔ', 'ɪ'],
  UH: ['ʊ'],
  UW: ['u'],
};

const CONSONANTS: Record<string, string[]> = {
  B: ['b'],
  CH: ['ʧ'],
  D: ['d'],
  DH: ['ð'],
  F: ['f'],
  G: ['ɡ'],
  HH: ['h'],
  JH: ['ʤ'],
  K: ['k'],
  L: ['l'],
  M: ['m'],
  N: ['n'],
  NG: ['ŋ'],
  P: ['p'],
  R: ['ɹ'],
  S: ['s'],
  SH: ['ʃ'],
  T: ['t'],
  TH: ['θ'],
  V: ['v'],
  W: ['w'],
  Y: ['j'],
  Z: ['z'],
  ZH: ['ʒ'],
};

const PUNCTUATION = new Set([',', '.', '?', '!', ';', ':', '—', '…', '"', '(', ')', '“', '”']);

const LETTER_NAMES: Record<string, string[]> = {
  a: ['e', 'ɪ'],
  b: ['b', 'i'],
  c: ['s', 'i'],
  d: ['d', 'i'],
  e: ['i'],
  f: ['ɛ', 'f'],
  g: ['ʤ', 'i'],
  h: ['e', 'ʧ'],
  i: ['a', 'ɪ'],
  j: ['ʤ', 'e', 'ɪ'],
  k: ['k', 'e', 'ɪ'],
  l: ['ɛ', 'l'],
  m: ['ɛ', 'm'],
  n: ['ɛ', 'n'],
  o: ['o', 'ʊ'],
  p: ['p', 'i'],
  q: ['k', 'j', 'u'],
  r: ['ɑ', 'ɹ'],
  s: ['ɛ', 's'],
  t: ['t', 'i'],
  u: ['j', 'u'],
  v: ['v', 'i'],
  w: ['d', 'ʌ', 'b', 'ə', 'l', 'j', 'u'],
  x: ['ɛ', 'k', 's'],
  y: ['w', 'a', 'ɪ'],
  z: ['z', 'i'],
};

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen',
];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

/** Parse `cmudict.dict` text (or the compact one-pronunciation export). */
export function parseDict(text: string): PhonemeDict {
  const dict: PhonemeDict = new Map();
  for (const line of text.split('\n')) {
    const clean = line.split('#')[0].trim();
    if (!clean) continue;
    const space = clean.indexOf(' ');
    if (space < 0) continue;
    const word = clean.slice(0, space).toLowerCase();
    if (dict.has(word)) continue;
    dict.set(word, clean.slice(space + 1).split(/\s+/));
  }
  return dict;
}

/**
 * Function words carry a lexical stress mark in CMUdict even when a sentence
 * would reduce them. Dropping the mark on these keeps the read-aloud from
 * sounding like a list of isolated words.
 */
const WEAK_FORMS = new Set([
  'a', 'an', 'the', 'is', 'are', 'was', 'were', 'am', 'be', 'been', 'being',
  'do', 'does', 'did', 'has', 'have', 'had', 'can', 'could', 'will', 'would',
  'shall', 'should', 'may', 'might', 'must', 'and', 'or', 'but', 'so', 'if',
  'than', 'then', 'that', 'this', 'these', 'those', 'with', 'from', 'by',
  'for', 'of', 'to', 'in', 'on', 'at', 'as', 'it', 'he', 'she', 'we', 'they',
  'you', 'i', 'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his', 'its',
  'our', 'their', 'not',
]);

/** ARPAbet phones (with stress digits) to the model's IPA symbols. */
export function arpabetToIpa(phones: string[], weak = false): string[] {
  const out: string[] = [];
  for (const phone of phones) {
    const match = /^([A-Z]+)([012])?$/.exec(phone);
    if (!match) continue;
    const base = match[1];
    const stress = match[2];
    const marked = !weak && (stress === '1' || stress === '2');
    if (marked) out.push(stress === '1' ? 'ˈ' : 'ˌ');
    if (base === 'AH') {
      out.push(marked ? 'ʌ' : 'ə');
    } else if (base === 'ER') {
      out.push(marked ? 'ɜ' : 'ɚ');
      if (marked) out.push('ː');
    } else if (VOWELS[base]) {
      out.push(...VOWELS[base]);
    } else if (CONSONANTS[base]) {
      out.push(...CONSONANTS[base]);
    }
  }
  return out;
}

/** A deliberately small letter-to-sound fallback for words CMUdict misses. */
export function fallbackIpa(word: string): string[] {
  const letters = word.toLowerCase().replace(/[^a-z']/g, '');
  if (!letters) return [];
  if (/^[A-Z]{2,5}$/.test(word)) {
    return letters.split('').flatMap((letter) => LETTER_NAMES[letter] ?? []);
  }
  if (letters.length <= 2) {
    return letters.split('').flatMap((letter) => LETTER_NAMES[letter] ?? []);
  }
  const rules: [RegExp, string[]][] = [
    [/^sh/, ['ʃ']],
    [/^ch/, ['ʧ']],
    [/^th/, ['θ']],
    [/^ph/, ['f']],
    [/^wh/, ['w']],
    [/^kn/, ['n']],
    [/^wr/, ['ɹ']],
    [/^qu/, ['k', 'w']],
    [/ck/, ['k']],
    [/ng/, ['ŋ']],
    [/oo/, ['u']],
    [/ee/, ['i']],
    [/ea/, ['i']],
    [/ai/, ['e', 'ɪ']],
    [/ay/, ['e', 'ɪ']],
    [/ey/, ['e', 'ɪ']],
    [/oi|oy/, ['ɔ', 'ɪ']],
    [/ou|ow/, ['a', 'ʊ']],
    [/ar/, ['ɑ', 'ɹ']],
    [/or/, ['ɔ', 'ɹ']],
    [/er|ir|ur/, ['ɜ', 'ː']],
    [/igh/, ['a', 'ɪ']],
  ];
  const out: string[] = [];
  let rest = letters;
  while (rest) {
    const rule = rules.find(([pattern]) => pattern.test(rest));
    if (rule) {
      out.push(...rule[1]);
      rest = rest.replace(rule[0], '');
      continue;
    }
    const letter = rest[0];
    const map: Record<string, string[]> = {
      a: ['æ'], e: ['ɛ'], i: ['ɪ'], o: ['ɒ'], u: ['ʌ'], y: ['ɪ'],
      b: ['b'], c: ['k'], d: ['d'], f: ['f'], g: ['ɡ'], h: ['h'],
      j: ['ʤ'], k: ['k'], l: ['l'], m: ['m'], n: ['n'], p: ['p'],
      q: ['k'], r: ['ɹ'], s: ['s'], t: ['t'], v: ['v'], w: ['w'],
      x: ['k', 's'], z: ['z'], "'": [],
    };
    out.push(...(map[letter] ?? []));
    rest = rest.slice(1);
  }
  if (out.length > 0 && out[out.length - 1] === 'ɛ') out.pop(); // silent final e, roughly
  return out;
}

export function numberToWords(value: number): string[] {
  if (!Number.isFinite(value) || value < 0) return [];
  if (value < 20) return [ONES[value]];
  if (value < 100) {
    const tens = Math.floor(value / 10);
    const ones = value % 10;
    return ones === 0 ? [TENS[tens]] : [TENS[tens], ONES[ones]];
  }
  if (value < 1000) {
    const hundreds = Math.floor(value / 100);
    const rest = value % 100;
    return rest === 0
      ? [ONES[hundreds], 'hundred']
      : [ONES[hundreds], 'hundred', ...numberToWords(rest)];
  }
  if (value < 1_000_000) {
    const thousands = Math.floor(value / 1000);
    const rest = value % 1000;
    const head = [...numberToWords(thousands), 'thousand'];
    return rest === 0 ? head : [...head, ...numberToWords(rest)];
  }
  return String(value).split('').map((digit) => ONES[Number(digit)]);
}

function wordPhones(word: string, dict: PhonemeDict, first = false): string[] {
  const clean = word.replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, '');
  if (!clean) return [];
  if (/^\d+$/.test(clean)) {
    return numberToWords(Number(clean)).flatMap((part) => wordPhones(part, dict, first));
  }
  const lower = clean.toLowerCase();
  const weak = !first && WEAK_FORMS.has(lower);
  const hit = dict.get(lower) ?? dict.get(lower.replace(/'s$/, '')) ?? dict.get(lower.replace(/s$/, ''));
  if (hit) return arpabetToIpa(hit, weak);
  if (lower.includes('-')) {
    return lower
      .split('-')
      .flatMap((part, index) => (index === 0 ? wordPhones(part, dict, first) : [' ', ...wordPhones(part, dict)]));
  }
  return fallbackIpa(clean);
}

/**
 * Convert text to the model's phoneme token list: one string per IPA symbol,
 * with spaces between words and a closing punctuation mark.
 */
export function textToTokens(text: string, dict: PhonemeDict): string[] {
  const tokens: string[] = [];
  const normalized = text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/(\d),(?=\d{3}\b)/g, '$1')
    .replace(/\d+/g, (digits) => numberToWords(Number(digits)).join(' '))
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return tokens;

  for (const raw of normalized.split(' ')) {
    const leading: string[] = [];
    const trailing: string[] = [];
    const first = tokens.length === 0;
    let word = raw;
    while (word && PUNCTUATION.has(word[0])) {
      leading.push(word[0]);
      word = word.slice(1);
    }
    while (word && PUNCTUATION.has(word[word.length - 1])) {
      trailing.unshift(word[word.length - 1]);
      word = word.slice(0, -1);
    }
    if (tokens.length > 0) tokens.push(' ');
    tokens.push(...leading);
    tokens.push(...wordPhones(word, dict, first));
    tokens.push(...trailing);
  }

  const last = tokens[tokens.length - 1];
  if (!['.', '?', '!', '…'].includes(last)) tokens.push('.');
  return tokens;
}

/** Map tokens to ids, dropping anything the model's vocabulary does not have. */
export function tokensToIds(tokens: string[], vocab: Vocab): number[] {
  const ids: number[] = [];
  for (const token of tokens) {
    const id = vocab[token];
    if (typeof id === 'number') ids.push(id);
  }
  return ids;
}

/** The full pipeline: text to model input ids, including BOS/EOS (both 0). */
export function textToIds(text: string, dict: PhonemeDict, vocab: Vocab): number[] {
  const ids = tokensToIds(textToTokens(text, dict), vocab);
  return ids.length === 0 ? [] : [0, ...ids, 0];
}
