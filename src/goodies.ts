// title: Goodies
// description: A collection neat little functions that don't belong anywhere else.
// lead: A growing pile of treats.

import { formatDurationLabels } from './formatters'
import { escapeHtml } from './modifiers'

export interface PasswordStrength {
  score: 0 | 1 | 2 | 3 | 4
  label: string
}

type SegmentGranularity = 'grapheme' | 'word' | 'sentence'
const segmenters = new Map<SegmentGranularity, Intl.Segmenter>()

// Split text into user-perceived characters, words or sentences with Intl.Segmenter.
// https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/Segmenter
function segment(text: string, granularity: SegmentGranularity): Intl.SegmentData[] {
  let segmenter = segmenters.get(granularity)
  if (!segmenter) {
    segmenter = new Intl.Segmenter(undefined, { granularity })
    segmenters.set(granularity, segmenter)
  }
  return [...segmenter.segment(text)]
}

function countWords(text: string): number {
  return segment(text, 'word').filter(part => part.isWordLike).length
}

/**
 * Wraps each word, sentence or paragraph in a string with a tag.
 * @info Don't forget to render the HTML safely.
 */
export function splitByWords(text: string): string {
  if (!text) {
    console.warn('[MODS] Warning: No text to split')
    return ''
  }
  const sentences = text.split(/([.?!]+\s*)/)

  let wordIndex = 0
  const combinedSentences = []

  for (let i = 0; i < sentences.length; i += 2) {
    const sentence = `${sentences[i]}${sentences[i + 1] || ''}`

    if (sentence.trim() === '') continue

    const words = sentence
      .split(' ')
      .map((word) => {
        wordIndex++
        return `<span class="word word-${wordIndex}">${escapeHtml(word)}</span>`
      })
      .join(' ')

    combinedSentences.push(`<span class="sentence sentence-${combinedSentences.length + 1}">${words}</span>`)
  }

  return combinedSentences.join('')
}

/**
 * Check the strength of a password against a given policy.
 * @info Don't forget to use our Password Generator in the Generators section
 */
export function checkPasswordStrength(text: string, options: {
  length?: number
  uppercase?: number
  numbers?: number
  /** @deprecated Use `numbers` */
  number?: number
  symbols?: number
  /** @deprecated Use `symbols` */
  special?: number
} = {}): PasswordStrength {
  if (!text) {
    console.warn('[MODS] Warning: No password to check')
    return { score: 0, label: 'Very Weak' }
  }
  const length = options.length ?? 8
  const uppercase = options.uppercase ?? 1
  // Support both 'numbers' and legacy 'number' (matches generatePassword)
  const numbers = options.numbers ?? options.number ?? 1
  // Support both 'symbols' and legacy 'special' (matches generatePassword)
  const symbols = options.symbols ?? options.special ?? 1
  let strength = 0

  const counts = {
    uppercase: text.match(/[A-Z]/g)?.length ?? 0,
    numbers: text.match(/[0-9]/g)?.length ?? 0,
    symbols: text.match(/[^a-zA-Z0-9]/g)?.length ?? 0,
  }

  if (text.length < length) return { score: 1, label: `Password must be at least ${length} characters long` }
  if (counts.uppercase < uppercase) return { score: 1, label: `Password must contain ${uppercase} uppercase letter${uppercase === 1 ? '' : 's'}` }
  if (counts.numbers < numbers) return { score: 1, label: `Password must contain ${numbers} number${numbers === 1 ? '' : 's'}` }
  if (counts.symbols < symbols) return { score: 1, label: `Password must contain ${symbols} special character${symbols === 1 ? '' : 's'}` }

  strength += text.length >= 8 ? 1 : 0
  strength += counts.uppercase >= 1 ? 1 : 0
  strength += counts.numbers >= 1 ? 1 : 0
  strength += counts.symbols >= 1 ? 1 : 0

  switch (strength) {
    case 4:
      return { score: 4, label: 'Very Strong' }
    case 3:
      return { score: 3, label: 'Strong' }
    case 2:
      return { score: 2, label: 'Medium' }
    case 1:
      return { score: 1, label: 'Weak' }
    default:
      return { score: 0, label: 'Very Weak' }
  }
}

/**
 * Replaces placeholders in a string with values from an object.
 */
export function mergeFields(
  text: string,
  fields: Record<string | number, string | number>,
): string {
  if (!text) {
    console.warn('[MODS] Warning: No text to merge')
    return ''
  }
  const pattern = /\{\{\s*(\w+)\s*\}\}/g

  return text.replace(pattern, (match, key) => {
    if (Object.hasOwn(fields, key)) {
      return String(fields[key])
    }
    else {
      console.warn(`[MODS] Warning: Field "${key}" not found in object`)
      return `{{${key}}}`
    }
  })
}

/**
 * Returns the reading time of a string in Hours, Minutes, and Seconds.
 */
export function readingTime(
  text: string,
  wordsPerMinute = 200,
): string {
  if (!text) {
    console.warn('[MODS] Warning: No text to read')
    return '0 minutes'
  }
  const minutes = Math.ceil(countWords(text) / wordsPerMinute)
  return formatDurationLabels(minutes * 60)
}

/**
 * Count by character, word, sentence, paragraph or unique string.
 */
export function countBy(
  text: string,
  options: {
    by?: 'character' | 'word' | 'sentence' | 'paragraph' | 'unique'
    searchFor?: string
  } = {},
): number {
  if (!text) return 0

  const { by = 'character', searchFor = '' } = options

  // Handle unique string counting
  if (by === 'unique') {
    if (!searchFor) {
      console.warn('[MODS] Warning: No search string provided for unique counting')
      return 0
    }

    // Native string counting
    let count = 0
    let pos = 0
    const searchLower = searchFor.toLowerCase()
    const textLower = text.toLowerCase()

    while ((pos = textLower.indexOf(searchLower, pos)) !== -1) {
      count++
      pos += searchFor.length
    }

    return count
  }

  // Handle other counting methods
  if (by === 'paragraph') {
    // Split by one or more newlines to identify paragraphs
    const paragraphs = text.split(/\n\s*\n/)
    return paragraphs.filter(p => p.trim().length > 0).length
  }

  if (by === 'word') return countWords(text)
  if (by === 'sentence') return segment(text, 'sentence').filter(part => part.segment.trim() !== '').length

  // Count graphemes so emoji and combined characters count as one
  return segment(text, 'grapheme').length
}

/**
 * Animate text by wrapping each character in a span with a delay.
 */
export function animateText(
  text: string,
  options: {
    splitBy?: 'word' | 'character'
    time?: number
    unit?: 'ms' | 's'
    class?: string
  } = {},
): string {
  if (!text) return ''

  const { splitBy = 'character', time = 0.1, unit = 's', class: cssClass = '' } = options
  const validUnits = ['ms', 's']
  if (!validUnits.includes(unit)) throw new Error(`[MODS] Invalid animation unit: ${unit}`)

  // Split characters by grapheme so emoji and accented letters aren't broken apart
  const elements = splitBy === 'word'
    ? text.split(' ')
    : segment(text, 'grapheme').map(part => part.segment)

  const result = elements.map((element, index) => {
    const delay = `${index * time}${unit}`
    const translateStyle = `position: absolute; top: 0; left: 0; animation-delay: ${delay};`

    if (element === ' ' && splitBy === 'character') {
      return '<span class="space" style="white-space: pre;"> </span>'
    }
    else {
      const safeElement = escapeHtml(element)
      return `<span style="display: inline-block; position: relative; overflow: clip; margin-right: -0.5rem; margin-left: -0.5rem; padding-right: 0.5rem; padding-left: 0.5rem;">
                <span class="ghost" style="visibility: hidden;" aria-hidden="true">${safeElement}</span>
                <span class="translate ${escapeHtml(cssClass)}" style="${translateStyle}" aria-label="${safeElement}">${safeElement}</span>
              </span>`
    }
  })

  return splitBy === 'word' ? result.join(' ') : result.join('')
}
