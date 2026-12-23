// title: Formatters
// description: Wrangle wild data types into submission. Spruce up numbers, give strings smarts, and make complex content dazzle.
// lead: Format misbehaving content

import * as map from './maps'
import { convertTemperature } from './numbers'

type DisplayLength = 'short' | 'long'

const numberFormatCache = new Map<string, Intl.NumberFormat>()

// Intl.NumberFormat is relatively expensive to construct, so reuse instances per locale + options.
function numberFormat(locale: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`
  let formatter = numberFormatCache.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, options)
    numberFormatCache.set(key, formatter)
  }
  return formatter
}

// Count the decimal places of a number, including ones hidden by exponent notation (1e-7 → 7).
function countDecimals(value: number): number {
  if (!Number.isFinite(value)) return 0
  const [mantissa = '', exponent = '0'] = Math.abs(value).toString().split('e')
  const decimals = (mantissa.split('.').at(1) ?? '').length - Number(exponent)
  // Intl.NumberFormat accepts at most 100 fraction digits
  return Math.min(100, Math.max(0, decimals))
}

// Decimals to show when the caller doesn't choose. Uses `digits`, unless the value is so
// small it would round to zero, in which case its own decimals are kept (0.000009876).
function defaultDecimals(value: number, digits: number): number {
  if (value === 0 || Math.abs(value) >= 10 ** -digits) return digits
  // 15 significant digits hides floating point noise like 0.0010000000000000002
  return countDecimals(Number(value.toPrecision(15)))
}

/**
 * Format numbers into neat and formatted strings for people
 */
export function formatNumber(
  number: number,
  options?: {
    decimals?: number
    locale?: string
  },
): string {
  const decimalPlaces = countDecimals(number)
  const safeDecimals = Math.min(options?.decimals ?? decimalPlaces, decimalPlaces)

  const config: Intl.NumberFormatOptions = {
    style: 'decimal',
    minimumFractionDigits: safeDecimals,
    maximumFractionDigits: safeDecimals,
  }

  return numberFormat(options?.locale ?? 'en-US', config).format(number)
}

/**
 * Format numbers into local currency with extra smarts
 */
export function formatCurrency(
  number: number,
  options?: {
    decimals?: number
    locale?: string
  },
): string {
  const locale = options?.locale ?? 'en-US'
  const config: Intl.NumberFormatOptions = {
    style: 'currency',
    currencyDisplay: 'narrowSymbol',
    currency: map.currencySymbols.get(locale) ?? 'USD',
  }

  // Each currency has its own number of decimals: 2 for dollars, 0 for yen
  const currencyDigits = numberFormat(locale, config).resolvedOptions().maximumFractionDigits ?? 2
  const safeDecimals = options?.decimals === undefined
    ? defaultDecimals(Number(number), currencyDigits)
    : Math.min(options.decimals, Math.max(2, countDecimals(number)))

  return numberFormat(locale, {
    ...config,
    minimumFractionDigits: safeDecimals,
    maximumFractionDigits: safeDecimals,
  }).format(number)
}

/**
 * Format numbers into valuations displayed in thousands, millions or billions
 */
export function formatValuation(
  number: number,
  options?: {
    decimals?: number
    locale?: string
    currency?: string
  },
): string {
  // By default show one decimal once abbreviated ($1.2M), dropping it when it's zero ($5B)
  const defaultMax = Math.abs(number) >= 1000 ? 1 : 0
  const safeDecimals = Math.max(0, Math.min(options?.decimals ?? defaultMax, 20))
  const locale = options?.locale ?? 'en-US'

  const config: Intl.NumberFormatOptions = {
    style: 'currency',
    currencyDisplay: 'narrowSymbol',
    notation: 'compact',
    compactDisplay: 'short',
    minimumFractionDigits: options?.decimals === undefined ? 0 : safeDecimals,
    maximumFractionDigits: safeDecimals,
    currency: options?.currency ?? map.currencySymbols.get(locale) ?? 'USD',
  }

  return numberFormat(locale, config).format(number)
}

/**
 * Format large numbers into compact K / M / B strings
 */
export function formatCompactNumber(
  number: number,
  options?: {
    decimals?: number
    locale?: string
    trimZeros?: boolean
  },
): string {
  const safeDecimals = Math.max(0, Math.min(options?.decimals ?? 2, 20))
  const locale = options?.locale ?? 'en-US'
  const trimZeros = options?.trimZeros ?? true

  const config: Intl.NumberFormatOptions = {
    style: 'decimal',
    notation: 'compact',
    compactDisplay: 'short',
    minimumFractionDigits: trimZeros ? 0 : safeDecimals,
    maximumFractionDigits: safeDecimals,
  }

  return numberFormat(locale, config).format(number)
}

/**
 * Format a number into a your unit of choice
 */
export function formatUnit(
  number: number,
  options: {
    unit: string
    decimals?: number | undefined
    display?: DisplayLength | undefined
    locale?: string | undefined
  },
): string {
  const decimalPlaces = countDecimals(number)
  const safeDecimals = Math.min(options?.decimals ?? 21, decimalPlaces)
  const display = options?.display ?? 'long'

  const config: Intl.NumberFormatOptions = {
    unit: options.unit,
    style: 'unit',
    unitDisplay: display,
    minimumFractionDigits: safeDecimals,
    maximumFractionDigits: safeDecimals,
  }

  return numberFormat(options.locale ?? 'en-US', config).format(number)
}

/**
 * Format a number into a percentage
 */
export function formatPercentage(
  number: number,
  options?: {
    decimals?: number
    locale?: string
  },
): string {
  const decimalPlaces = countDecimals(number)
  const safeDecimals = Math.max(0, Math.min(options?.decimals ?? decimalPlaces, decimalPlaces))

  // minimumFractionDigits: 0 lets Intl drop trailing zeros using the locale's own separator
  const config: Intl.NumberFormatOptions = {
    style: 'percent',
    minimumFractionDigits: 0,
    maximumFractionDigits: safeDecimals,
  }

  return numberFormat(options?.locale ?? 'en-US', config).format(number)
}

/**
 * Format time into a human-readable string
 */
export function formatDurationLabels(
  seconds: number,
  options?: {
    display?: DisplayLength
    round?: boolean
    decimals?: number
    locale?: string
  },
): string {
  const display = options?.display ?? 'long'
  const locale = options?.locale ?? 'en-US'

  if (seconds <= 0) return formatUnit(0, { unit: 'second', decimals: 0, display, locale })

  const units = [
    { unit: 'year', value: 31536000 },
    { unit: 'day', value: 86400 },
    { unit: 'hour', value: 3600 },
    { unit: 'minute', value: 60 },
    { unit: 'second', value: 1 },
    { unit: 'millisecond', value: 1 / 1000 },
  ]

  if (options?.round) {
    for (const { unit, value } of units) {
      if (seconds >= value) {
        const unitValue = seconds / value
        const hasDecimal = unitValue % 1 !== 0
        const decimals = hasDecimal && unitValue.toFixed(1).endsWith('.0') ? 0 : hasDecimal ? 1 : 0
        return formatUnit(unitValue, { unit, decimals, display, locale })
      }
    }
  }

  const results = []

  for (const { unit, value } of units) {
    const unitValue = Math.floor(seconds / value)
    if (unitValue > 0) {
      results.push(formatUnit(unitValue, { unit, decimals: 0, display, locale }))
      seconds %= value
    }
  }

  const milliseconds = Math.floor((seconds % 1) * 1000)
  if (milliseconds > 0) results.push(formatUnit(milliseconds, { unit: 'millisecond', decimals: 0, display, locale }))
  return results.join(' ')
}

/**
 * Format time into duration 00:00:00
 */
export function formatDurationNumbers(
  seconds: number,
): string {
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = Math.floor(seconds % 60)
  const ms = Math.floor((seconds % 1) * 1000)

  const timeParts = [h, m, s].map(value => value.toString().padStart(2, '0'))

  if (ms > 0) {
    const msString = Math.floor(ms / 10).toString().padStart(2, '0')
    timeParts.push(msString)
  }

  return timeParts.join(':')
}

/**
 * Format and auto calculate file size into human-readable string
 */
export function formatFileSize(
  number: number,
  options?: {
    decimals?: number
    inputUnit?: map.FileSizeUnit
    outputUnit?: map.FileSizeUnit | 'auto'
    display?: DisplayLength
    locale?: string
  },
): string {
  const { decimals = undefined, locale = 'en-US', inputUnit = 'byte', outputUnit = 'auto' } = options ?? {}
  const display = options?.display ?? 'short'
  const valueInBytes = number * (map.bytesInUnit.get(inputUnit) ?? 1)

  const targetUnit = outputUnit === 'auto'
    ? [...map.bytesInUnit.keys()]
        .findLast(unit => valueInBytes >= (map.bytesInUnit.get(unit) ?? 0)) ?? inputUnit
    : outputUnit

  const value = valueInBytes / (map.bytesInUnit.get(targetUnit) ?? 1)
  // Round first by default so whole results don't keep trailing zeros
  const rounded = decimals === undefined ? Number(value.toFixed(defaultDecimals(value, 2))) : value

  return formatUnit(rounded, { unit: targetUnit, decimals, display, locale })
}

/**
 * Format and auto calculate length into human-readable string
 */
export function formatLength(
  number: number,
  options?: {
    decimals?: number
    inputUnit?: map.LengthUnit
    outputUnit?: map.LengthUnit | 'auto'
    display?: DisplayLength
    locale?: string
  },
): string {
  const { decimals = undefined, locale = 'en-US', inputUnit = 'millimeter', outputUnit = 'auto' } = options ?? {}
  const display = options?.display ?? 'short'
  const inputUnitValue = map.lengthUnitConversions.get(inputUnit)

  if (!inputUnitValue) {
    console.warn(`[MODS] Unsupported input unit: ${inputUnit}`)
    return String(number)
  }

  const valueInMillimeters = number * inputUnitValue.value

  const targetUnit = outputUnit === 'auto'
    ? [...map.lengthUnitConversions.keys()]
        .filter(unit => map.lengthUnitConversions.get(unit)?.system === inputUnitValue.system)
        .findLast(unit => valueInMillimeters >= (map.lengthUnitConversions.get(unit)?.value ?? 0)) ?? inputUnit
    : outputUnit

  return formatUnit(valueInMillimeters / (map.lengthUnitConversions.get(targetUnit)?.value ?? 1), { unit: targetUnit, decimals, display, locale })
}

/**
 * Format and auto calculate temperature into human-readable string
 */
export function formatTemperature(
  number: number,
  options?: {
    decimals?: number
    inputUnit?: map.TemperatureUnit | 'auto'
    outputUnit?: map.TemperatureUnit | 'auto'
    display?: DisplayLength
    locale?: string
  },
): string {
  const { decimals, locale = 'en-US', inputUnit = 'celsius', outputUnit = 'celsius' } = options ?? {}
  const display = options?.display ?? 'short'

  const validUnits: ReadonlySet<string> = new Set<map.TemperatureUnit | 'auto'>(['auto', 'celsius', 'fahrenheit'])

  if (!validUnits.has(inputUnit) || !validUnits.has(outputUnit)) {
    console.warn('[MODS] Unsupported temperature unit')
    return String(number)
  }

  if (inputUnit === outputUnit || inputUnit === 'auto' || outputUnit === 'auto') {
    return formatUnit(number, { unit: inputUnit, decimals, display, locale })
  }

  return formatUnit(convertTemperature(number, inputUnit, outputUnit), { unit: outputUnit, decimals, display, locale })
}

/**
 * Format numbers into words
 */
export function formatNumberToWords(
  number: number,
): string {
  // Numeric strings from form inputs work too
  number = Number(number)
  if (!Number.isFinite(number) || Math.abs(number) >= 1000 ** map.numberScales.length) {
    console.warn('[MODS] formatNumberToWords() expects a finite number below one sextillion')
    return String(number)
  }
  if (number < 0) return `minus ${formatNumberToWords(-number)}`

  // Read decimals digit by digit: 1.05 → "one point zero five"
  if (!Number.isInteger(number)) {
    const fraction = number.toFixed(countDecimals(number)).split('.').at(1) ?? ''
    const digits = [...fraction].map(digit => map.numberUnderTwenty[Number(digit)])
    return `${formatNumberToWords(Math.trunc(number))} point ${digits.join(' ')}`
  }

  if (number === 0) return map.numberUnderTwenty.at(0)!

  const formatGroup = (num: number): string => {
    if (num < 20) return map.numberUnderTwenty[num] ?? ''
    if (num < 100) return `${map.numberTens[Math.floor(num / 10) - 2]}${num % 10 ? `-${map.numberUnderTwenty[num % 10]}` : ''}`
    return `${map.numberUnderTwenty[Math.floor(num / 100)]} hundred${num % 100 ? ` and ${formatGroup(num % 100)}` : ''}`
  }

  let result = ''
  let scaleIndex = 0

  while (number > 0) {
    const groupValue = number % 1000
    if (groupValue > 0) {
      result = `${formatGroup(groupValue)}${map.numberScales[scaleIndex]}${result ? `, ${result}` : ''}`
    }
    number = Math.floor(number / 1000)
    scaleIndex++
  }

  return result.trim()
}

/**
 * Formats content into paragraphs with a minimum number of characters per sentence and minimum number of sentences per paragraph
 * @info Use whitespace-pre-wrap to ensure the whitespace is preserved
 */
export function formatParagraphs(
  text: string,
  options?: {
    minSentenceCount?: number
    minCharacterCount?: number
  },
): string {
  const { minSentenceCount = 3, minCharacterCount = 100 } = options ?? {}
  const isValidSentenceEnd = (text: string, index: number): boolean => {
    return text.at(index) === '.' && (index === text.length - 1 || text.at(index + 1) === ' ') && !/\d\.\d/.test(text.slice(index - 1, index + 2))
  }

  const sentences = text.split(/(?<=\.)\s+/).filter(Boolean)

  const paragraphs: string[] = []
  let currentParagraph: string[] = []
  let currentSentenceCount = 0

  for (const sentence of sentences) {
    if (sentence.length >= minCharacterCount || isValidSentenceEnd(sentence, sentence.length - 1)) {
      currentSentenceCount++
    }

    currentParagraph.push(sentence)

    if (currentSentenceCount >= minSentenceCount) {
      paragraphs.push(currentParagraph.join(' '))
      currentParagraph = []
      currentSentenceCount = 0
    }
  }

  if (currentParagraph.length > 0) {
    paragraphs.push(currentParagraph.join(' '))
  }

  return paragraphs.join('\n\n')
}

/**
 * Generate initials from any string while ignoring common titles
 */
export function formatInitials(
  text: string,
  options?: { length?: number },
): string {
  if (!text) return ''
  text = text.replace(/\b(Mrs|Mr|Ms|Dr|Jr|Sr|Prof|Hon|Snr|Jnr|St)\b\.?/g, ' ').trim()

  return text
    .split(' ')
    .filter(word => !['the', 'third'].includes(word.toLowerCase()))
    .map(word => word.at(0)?.toUpperCase() ?? '')
    .join('')
    .slice(0, options?.length ?? 2)
}

/**
 * Format Unix timestamp into a datetime string
 */
export function formatUnixTime(timestamp?: number): string {
  if (timestamp == null) {
    return ''
  }
  if (Number.isNaN(timestamp) || timestamp < 0) {
    console.warn('[MODS] Invalid Unix timestamp:', timestamp)
    return String(timestamp)
  }
  return new Date(timestamp).toISOString().replaceAll('T', ' ').replaceAll('Z', '')
}

/**
 * Create a locale-aware list string from an array, object, or string with an optional limit and conjunction.
 * Uses Intl.ListFormat for full lists; truncation (`limit` / "N more") stays custom.
 * https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/ListFormat
 */
export function formatList(
  items: string | object | string[],
  options?: {
    limit?: number
    conjunction?: string
    locale?: string
  },
): string {
  if (typeof items === 'string') items = items.split(',').map(item => item.trim())
  if (typeof items === 'object' && !Array.isArray(items)) items = Object.values(items)
  if (!Array.isArray(items) || items.length === 0) return ''

  // Default en-GB: no Oxford comma, matching historical English output.
  const locale = options?.locale ?? 'en-GB'
  const conj = options?.conjunction ?? 'and'
  const list = items.map(String)
  const effectiveLimit = options?.limit ?? list.length

  // ListFormat has no "N more" equivalent — keep truncation English-literal.
  if (list.length > effectiveLimit) {
    const listed = list.slice(0, Math.max(0, effectiveLimit))
    const remaining = list.length - listed.length
    if (listed.length === 0) return `${remaining} more`
    return `${listed.join(', ')} ${conj} ${remaining} more`
  }

  // Custom conjunctions beyond and/or cannot go through ListFormat type.
  if (conj !== 'and' && conj !== 'or') {
    if (list.length <= 2) return list.join(list.length === 2 ? ` ${conj} ` : '')
    return `${list.slice(0, -1).join(', ')} ${conj} ${list.at(-1)}`
  }

  const type: Intl.ListFormatType = conj === 'or' ? 'disjunction' : 'conjunction'
  return new Intl.ListFormat(locale, { type, style: 'long' }).format(list)
}

/**
 * Converts a string to title case following the Chicago Manual of Style rules.
 */
export function formatTitle(
  text: string,
): string {
  if (!text) return ''

  return text
    .split(' ')
    .map((word, index, wordsArray) => {
      const lowerWord = word.toLowerCase()
      if (index === 0 || index === wordsArray.length - 1 || !map.formatTitleExceptions.has(lowerWord)) {
        return `${word.at(0)?.toUpperCase() ?? ''}${word.slice(1)}`
      }
      return lowerWord
    })
    .join(' ')
}

/**
 * Format a sentence case string
 */
export function formatSentenceCase(
  text: string,
): string {
  if (!text) {
    console.warn('[MODS] Empty formatSentenceCase text')
    return ''
  }
  return text
    .split('\n\n')
    .map(paragraph =>
      paragraph
        .split('. ')
        .map(sentence => `${sentence.at(0)?.toUpperCase() ?? ''}${sentence.slice(1)}`)
        .join('. '))
    .join('\n\n')
}

/**
 * Adds a space between the last two words in a string to prevent lonely words.
 * @info Remember `text-wrap: pretty` and `text-wrap: balance` are available for most browsers.
 */
export function formatTextWrap(
  text: string,
): string {
  if (!text) {
    console.warn('[MODS] Empty formatTextWrap text')
    return ''
  }
  const space: number = text.lastIndexOf(' ')
  if (space !== -1) return `${text.slice(0, space)}&nbsp;${text.slice(space + 1)}`
  return text
}

const PHONE_EXTENSION_MARKERS = ['extension', 'ext.', 'ext', 'x', '#'] as const

// Split a trailing extension off a phone number by scanning from the end.
// Written without a backtracking regex so long inputs stay linear time.
function splitPhoneExtension(input: string): { number: string, extension: string } | undefined {
  const isDigit = (char: string | undefined): boolean => char !== undefined && char >= '0' && char <= '9'
  const isSpace = (char: string | undefined): boolean => char !== undefined && char.trim() === ''

  let digitsStart = input.length
  while (isDigit(input[digitsStart - 1])) digitsStart -= 1
  if (digitsStart === input.length) return undefined

  let markerEnd = digitsStart
  while (isSpace(input[markerEnd - 1])) markerEnd -= 1

  const beforeDigits = input.slice(0, markerEnd).toLowerCase()
  const marker = PHONE_EXTENSION_MARKERS.find(candidate => beforeDigits.endsWith(candidate))
  if (!marker) return undefined

  const number = input.slice(0, markerEnd - marker.length).trimEnd()
  if (![...number].some(isDigit)) return undefined

  return { number, extension: input.slice(digitsStart) }
}

/**
 * Format a phone number into a readable string
 * @info Use `pattern` with `#` for each digit, or omit for common US formats. Leading `+`, international grouping and extensions are kept
 */
export function formatPhone(
  phone: string | number,
  options?: {
    pattern?: string
    overflow?: 'append' | 'truncate'
  },
): string {
  let input = String(phone ?? '').trim()

  // Split off an extension such as `ext. 89`, `x89` or `#89`.
  let extension = ''
  const extensionParts = splitPhoneExtension(input)
  if (extensionParts) {
    input = extensionParts.number
    extension = ` ext. ${extensionParts.extension}`
  }

  const isInternational = /^(?:\+|00)/.test(input)
  let digits = input.replace(/\D/g, '')
  if (input.startsWith('00')) digits = digits.slice(2)
  if (!digits) return ''

  const pattern = options?.pattern
  if (pattern) {
    const slots = [...pattern].filter(char => char === '#').length

    // Skip digits the pattern already writes out, like the `1` in `+1 (###) ###-####`.
    const literalPrefix = pattern.slice(0, Math.max(0, pattern.indexOf('#'))).replace(/\D/g, '')
    if (literalPrefix && digits.length > slots && digits.startsWith(literalPrefix)) {
      digits = digits.slice(literalPrefix.length)
    }

    // Drop a national trunk `0`, like the `0` in `020 7946 0958` or `+44 (0) 20 7946 0958`.
    if (digits.length === slots + 1 && digits.startsWith('0')) {
      digits = digits.slice(1)
    }

    // Drop a country code the pattern has no room for, like the `1` in `+1 555 123 4567` under `###-###-####`.
    if (isInternational && !literalPrefix && digits.length > slots) {
      digits = digits.slice(digits.length - slots)
    }

    let index = 0
    let formatted = ''
    let lastFilled = 0

    for (const char of pattern) {
      if (char !== '#') {
        formatted += char
        continue
      }

      const digit = digits.at(index)
      index += 1
      if (digit !== undefined) {
        formatted += digit
        lastFilled = formatted.length
      }
    }

    // Cut back to the last filled digit so partial numbers don't render
    // dangling separators (e.g. `+1 (123) -`).
    formatted = lastFilled > 0 ? formatted.slice(0, lastFilled) : formatted.trim()

    // Keep digits that don't fit the pattern unless asked to drop them.
    const overflow = digits.slice(slots)
    if (overflow && options?.overflow !== 'truncate') formatted += ` ${overflow}`

    return `${formatted}${extension}`
  }

  if (digits.length === 11 && digits.startsWith('1')) {
    return `+1 (${digits.slice(1, 4)}) ${digits.slice(4, 7)}-${digits.slice(7)}${extension}`
  }

  // Keep the caller's own grouping for international numbers, since it varies by country.
  if (isInternational) {
    const grouped = input
      .replace(/^(?:\+|00)/, '')
      .replace(/[^\d\s().-]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
    return `+${grouped}${extension}`
  }

  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}${extension}`
  }

  return `${digits}${extension}`
}
