// title: Modifiers
// description: Modify and transform your content with our collection of efficient and easy-to-use functions designed to dicipher, manipulate, and transform strings.
// lead: Bend content to your will

import * as map from './maps'

// Rule tables are built once at module load rather than on every call.
const pluralSuffixRules: ReadonlyArray<readonly [suffix: string, replacement: string]> = [
  ['ch', 'ches'],
  ['ss', 'sses'],
  ['sh', 'shes'],
  ['x', 'xes'],
  ['s', 'ses'],
  ['z', 'zes'],
  ['o', 'oes'],
  ['f', 'ves'],
  ['fe', 'ves'],
]

const singularSuffixRules: ReadonlyArray<readonly [suffix: string, transform: (value: string) => string]> = [
  ['ives', value => value.slice(0, -4) + 'ife'],
  ['ves', value => value.slice(0, -3) + 'f'],
  ['ies', (value) => {
    const beforeIes = value.slice(-4, -3)
    if (!'aeiou'.includes(beforeIes)) {
      return value.slice(0, -3) + 'y'
    }
    return value.slice(0, -2)
  }],
  ['ches', value => value.slice(0, -2)],
  ['shes', value => value.slice(0, -2)],
  ['xes', value => value.slice(0, -2)],
  ['oes', value => value.slice(0, -2)],
  ['ses', value => value.slice(0, -2)],
  ['es', value => value.slice(0, -1)],
  ['i', value => value.slice(0, -1) + 'us'],
  ['a', value => value.slice(0, -1) + 'on'],
  ['s', value => value.length > 1 ? value.slice(0, -1) : value],
]

// Reverse lookup for irregular plurals (plural → singular)
const irregularSingulars: ReadonlyMap<string, string> = new Map(
  [...map.irregularPlurals].map(([singular, plural]) => [plural, singular]),
)

const htmlEntities: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: '\'',
  nbsp: ' ',
  copy: '©',
  reg: '®',
  trade: '™',
  deg: '°',
  pound: '£',
  euro: '€',
  cent: '¢',
  sect: '§',
  para: '¶',
  middot: '·',
  bull: '•',
  ndash: '–',
  mdash: '—',
  lsquo: '\'',
  rsquo: '\'',
  ldquo: '"',
  rdquo: '"',
}

// Decode a numeric character reference, leaving invalid code points untouched.
function decodeCodePoint(match: string, codePoint: number): string {
  return Number.isInteger(codePoint) && codePoint >= 0 && codePoint <= 0x10FFFF
    ? String.fromCodePoint(codePoint)
    : match
}

const ordinalRules = new Intl.PluralRules('en-US', { type: 'ordinal' })
const ordinalSuffixes: Readonly<Partial<Record<Intl.LDMLPluralRule, string>>> = {
  one: 'st',
  two: 'nd',
  few: 'rd',
  other: 'th',
}

/**
 * Adds a prefix to a string if it doesn't already start with the prefix.
 */
export function startWith(text: string, start: string): string {
  if (text.startsWith(start)) return text
  return start + text
}

/**
 * Removes a prefix from a string if it starts with the prefix.
 */
export function startWithout(text: string, start: string): string {
  if (text.startsWith(start)) return text.slice(start.length)
  return text
}

/**
 * Adds a suffix to a string if it doesn't already end with the suffix.
 */
export function endWith(text: string, end: string): string {
  if (text.endsWith(end)) return text
  return text + end
}

/**
 * Removes a suffix from a string if it ends with the suffix.
 */
export function endWithout(text: string, end: string): string {
  if (!end || !text.endsWith(end)) return text
  return text.slice(0, -end.length)
}

/**
 * Adds a prefix and suffix to a string if it doesn't already start and end with them.
 */
export function surroundWith(text: string, start: string, end: string): string {
  if (text.startsWith(start) && text.endsWith(end)) return text
  if (text.startsWith(start)) return text + end
  if (text.endsWith(end)) return start + text
  return start + text + end
}

/**
 * Adds plurals to a string except for excluded words.
 * @info This handles most english pluralisation rules, but there are exceptions.
 */
export function pluralize(text: string, count: number): string {
  if (count === 1 || !text || typeof text !== 'string') return text

  text = text.trim().toLowerCase()
  if (map.unchangingPlurals.has(text)) return text
  if (map.irregularPlurals.has(text)) return map.irregularPlurals.get(text)!

  if (text.endsWith('y')) {
    const beforeY = text.slice(-2, -1)
    if (!'aeiou'.includes(beforeY)) {
      return text.slice(0, -1) + 'ies'
    }
  }

  for (const [suffix, replacement] of pluralSuffixRules) {
    if (text.endsWith(suffix)) {
      return text.slice(0, -suffix.length) + replacement
    }
  }

  return text + 's'
}

/**
 * Removes plurals from a string.
 * @info This handles most english pluralisation rules, but there are exceptions.
 */
export function singularize(text: string): string {
  text = text.trim().toLowerCase()

  if (map.unchangingPlurals.has(text)) return text

  const irregular = irregularSingulars.get(text)
  if (irregular) return irregular

  for (const [suffix, transform] of singularSuffixRules) {
    if (text.endsWith(suffix)) {
      return transform(text)
    }
  }

  return text
}

/**
 * Converts a number to a string with ordinal suffix.
 */
export function ordinalize(number: number): string {
  // Intl.PluralRules knows the English ordinal categories (1st, 2nd, 3rd, 11th, 112th, …)
  return `${number}${ordinalSuffixes[ordinalRules.select(number)] ?? 'th'}`
}

/**
 * Strip HTML tags from a string efficiently, compatible with SSR.
 */
export function stripHtml(text: string): string {
  if (typeof text !== 'string') return ''

  // SSR-compatible HTML stripping
  const stripTags = (str: string) => {
    return str
      .split('<')
      .map((part, index) => {
        if (index === 0) return part
        const closingBracket = part.indexOf('>')
        return closingBracket >= 0 ? part.slice(closingBracket + 1) : part
      })
      .join('')
  }

  const decodeEntities = (str: string) => {
    return str
      // Handle numeric entities (fromCodePoint supports astral characters like emoji)
      .replace(/&#(\d+);/g, (match, code: string) => decodeCodePoint(match, Number(code)))
      .replace(/&#x([0-9a-f]+);/gi, (match, code: string) => decodeCodePoint(match, Number.parseInt(code, 16)))
      // Handle named entities
      .replace(/&([^;]+);/g, (match, entity: string) => Object.hasOwn(htmlEntities, entity) ? htmlEntities[entity]! : match)
  }

  return decodeEntities(stripTags(text)).trim()
}

/**
 * Strips whitespace from a string.
 */
export function stripWhitespace(text: string): string {
  return text.replace(/\s+/g, '')
}

/**
 * Strips numbers from a string.
 */
export function stripNumbers(text: string): string {
  return text.replace(/[0-9]/g, '')
}

/**
 * Strips punctuation from a string.
 */
export function stripPunctuation(text: string): string {
  return text.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, '')
}

/**
 * Strips symbols from a string.
 */
export function stripSymbols(text: string): string {
  return text.replace(/[^\w\s]|_/g, '')
}

/**
 * Strips emojis from a string, including flags, skin tones and ZWJ sequences 🦊.
 */
export function stripEmojis(text: string): string {
  // \p{RGI_Emoji} (regex `v` flag) matches whole emoji sequences; the range keeps
  // stripping text-style symbols (☀, ✂) the previous implementation removed, and a
  // trailing variation selector (U+FE0F) is removed with the emoji it modifies.
  return text.replace(/(?:\p{RGI_Emoji}|[\u{2600}-\u{27BF}])\u{FE0F}?/gv, '')
}

/**
 * Converts a string to-a-slug.
 */
export function slugify(text: string): string {
  return text
    // Decompose accented characters and drop the combining marks (é → e)
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    // Drop apostrophes so contractions stay whole (don't → dont)
    .replace(/['’]/g, '')
    // Any other run of separators or symbols becomes a single hyphen
    .replace(/[^\w]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Converts a slug to a string.
 */
export function deslugify(text: string): string {
  return text.toLowerCase().replaceAll('-', ' ')
}

/**
 * Removes spaces and capitalizes the first letter of each word except for the first word.
 */
export function camelCase(text: string): string {
  if (!text) return ''
  return text
    .trim()
    .replace(/[^\w\s-]/g, '')
    .split(/[-\s]/)
    .map((word, index) => {
      if (index === 0) return word.toLowerCase()
      return `${word.at(0)?.toUpperCase() ?? ''}${word.slice(1).toLowerCase()}`
    })
    .join('')
}

/**
 * Removes spaces and capitalizes the first letter of each word.
 */
export function pascalCase(text: string): string {
  if (!text) return ''
  return text
    .trim()
    .replace(/[^\w\s-]/g, '')
    .split(/[-\s]/)
    .map(word => `${word.at(0)?.toUpperCase() ?? ''}${word.slice(1).toLowerCase()}`)
    .join('')
}

/**
 * Replaces spaces with underscores and converts to lowercase.
 */
export function snakeCase(text: string): string {
  if (!text) return ''
  return text
    .trim()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, '_')
    .toLowerCase()
}

/**
 * Replaces spaces with hyphens and converts to lowercase.
 */
export function kebabCase(text: string): string {
  if (!text) return ''
  return text
    .trim()
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
}

/**
 * Converts to title case by capitalizing the first letter of each word.
 */
export function titleCase(text: string): string {
  return text
    .replace(/(?:^\w|[A-Z]|\b\w)/g, (word) => {
      return word.toUpperCase()
    })
    .replace(/\s+/g, ' ')
}

/**
 * Escape HTML entities in a string.
 * @info Escapes quotes too, so the result is safe inside attribute values
 */
export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\'', '&#39;')
}

/**
 * Unescape HTML entities in a string.
 */
export function unescapeHtml(text: string): string {
  return text
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', '\'')
    // Decode `&amp;` last so `&amp;lt;` becomes `&lt;`, not `<`
    .replaceAll('&amp;', '&')
}

/**
 * Truncates a string to a maximum length with an optional omission marker.
 */
export function truncate(
  text: string,
  length: number,
  options?: {
    position?: 'end' | 'start' | 'middle'
    omission?: string
  },
): string {
  if (!text || length <= 0) return ''

  // Count code points so surrogate pairs (emoji) are never split.
  const characters = [...text]
  if (characters.length <= length) return text

  const omission = options?.omission ?? '…'
  const omissionCharacters = [...omission]
  const position = options?.position ?? 'end'
  const available = Math.max(0, length - omissionCharacters.length)

  if (available === 0) return omissionCharacters.slice(0, length).join('')

  if (position === 'start') {
    return `${omission}${characters.slice(characters.length - available).join('')}`
  }

  if (position === 'middle') {
    const startLength = Math.ceil(available / 2)
    const endLength = Math.floor(available / 2)
    return `${characters.slice(0, startLength).join('')}${omission}${characters.slice(characters.length - endLength).join('')}`
  }

  return `${characters.slice(0, available).join('')}${omission}`
}

/**
 * Masks a string while keeping a configurable number of characters visible.
 */
export function mask(
  text: string,
  options?: {
    visibleStart?: number
    visibleEnd?: number
    maskChar?: string
  },
): string {
  if (!text) return ''

  const normalizeCount = (value: number | undefined, fallback: number): number => {
    const count = Math.trunc(value ?? fallback)
    return Number.isFinite(count) ? Math.max(0, count) : 0
  }

  const visibleStart = normalizeCount(options?.visibleStart, 0)
  const visibleEnd = normalizeCount(options?.visibleEnd, 4)
  // Fall back to the default so an empty maskChar can't silently remove characters.
  const maskChar = options?.maskChar || '•'

  // Count code points so surrogate pairs (emoji) are never split.
  const characters = [...text]
  if (visibleStart + visibleEnd >= characters.length) return text

  const start = characters.slice(0, visibleStart).join('')
  const end = visibleEnd > 0 ? characters.slice(-visibleEnd).join('') : ''
  const maskedLength = characters.length - visibleStart - visibleEnd

  return `${start}${maskChar.repeat(maskedLength)}${end}`
}
