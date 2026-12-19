// title: Numbers
// description: This file contains functions that are related to numbers.
// lead: Crunch crunchy numbers

import * as map from './maps'

/**
 * Calculates the sum of an array of numbers.
 */
export function sum(numbers: number[]): number {
  return numbers.reduce((a, b) => a + b, 0)
}

/**
 * Calculates the mean of an array of numbers.
 */
export function mean(numbers: number[]): number {
  if (numbers.length === 0) {
    console.warn('[MODS] mean array is empty.')
    return 0
  }
  return sum(numbers) / numbers.length
}

/**
 * Calculates the mean of an array of numbers.
 */
export function average(numbers: number[]): number {
  return mean(numbers)
}

/**
 * Calculates the margin based on a percentage.
 */
export function margin(number: number, percentage: number): number {
  return (number * percentage) / 100
}

/**
 * Adds the margin to the number.
 */
export function addMargin(number: number, percentage: number): number {
  return number + margin(number, percentage)
}

/**
 * Subtracts the margin from the number.
 */
export function subtractMargin(number: number, percentage: number): number {
  return number - margin(number, percentage)
}

/**
 * Adds the markup to the number.
 */
export function addMarkup(number: number, percentage: number): number {
  if (number === 0) {
    console.warn('[MODS] addMarkup number is 0.')
    return 0
  }
  return Math.round(number * (1 + percentage / 100) * 100) / 100
}

/**
 * Calculates the markup based on a percentage.
 */
export function subtractMarkup(number: number, percentage: number): number {
  if (number === 0) {
    console.warn('[MODS] subtractMarkup number is 0.')
    return 0
  }
  return Math.round((number / (1 + percentage / 100)) * 100) / 100
}

/**
 * Calculates the median of an array of numbers.
 */
export function median(numbers: number[]): number {
  if (numbers.length === 0) return 0
  const sorted = numbers.toSorted((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  const upper = sorted[middle]!
  return sorted.length % 2 === 0 ? (sorted[middle - 1]! + upper) / 2 : upper
}

/**
 * Calculates the mode of an array of numbers.
 */
export function mode(numbers: number[]): number[] | null {
  if (numbers.length === 0) return null
  if (numbers.length === 1) return [numbers.at(0)!]

  const frequencyMap = new Map<number, number>()
  let maxFrequency = 0

  for (const num of numbers) {
    const frequency = (frequencyMap.get(num) ?? 0) + 1
    frequencyMap.set(num, frequency)
    if (frequency > maxFrequency) {
      maxFrequency = frequency
    }
  }

  if (maxFrequency === 1) return null

  const modes = [...frequencyMap.entries()]
    .filter(([, freq]) => freq === maxFrequency)
    .map(([num]) => num)

  return modes
}

/**
 * Finds the minimum value in an array of numbers.
 */
export function min(numbers: number[]): number {
  if (numbers.length === 0) {
    console.warn('[MODS] min array is empty.')
    return 0
  }
  // Use reduce for large arrays to avoid stack overflow with spread operator
  return numbers.length > 65536
    ? numbers.reduce((a, b) => (a < b ? a : b))
    : Math.min(...numbers)
}

/**
 * Finds the maximum value in an array of numbers.
 */
export function max(numbers: number[]): number {
  if (numbers.length === 0) {
    console.warn('[MODS] max array is empty.')
    return 0
  }
  // Use reduce for large arrays to avoid stack overflow with spread operator
  return numbers.length > 65536
    ? numbers.reduce((a, b) => (a > b ? a : b))
    : Math.max(...numbers)
}

/**
 * Returns the minimum and maximum values in an array of numbers.
 */
export function minMax(numbers: number[]): [number, number] {
  if (numbers.length === 0) {
    console.warn('[MODS] minMax array is empty.')
    return [0, 0]
  }
  return [min(numbers), max(numbers)]
}

/**
 * Returns the difference between two values, expressed as a positive number.
 */
export function range(numbers: number[]): number {
  if (numbers.length === 0) {
    console.warn('[MODS] range array is empty.')
    return NaN
  }
  return max(numbers) - min(numbers)
}

/**
 * Returns the standard deviation of an array of numbers.
 */
export function standardDeviation(numbers: number[], options?: { method: 'sample' | 'population' }): number {
  if (numbers.length === 0) {
    console.warn('[MODS] standardDeviation array is empty.')
    return NaN
  }
  options ??= { method: 'population' }
  const meanValue = mean(numbers)
  const n = options.method === 'sample' ? numbers.length - 1 : numbers.length
  const sumOfSquares = numbers.reduce((acc, num) => acc + (num - meanValue) ** 2, 0)
  return Math.sqrt(sumOfSquares / n)
}

/**
 * Returns the measure of asymmetry of the probability distribution of an array of numbers. The skewness value can be positive, zero, negative, or undefined.
 */
export function skewness(numbers: number[]): number {
  const n = numbers.length
  if (n < 3) {
    console.warn('[MODS] skewness requires at least 3 numbers.')
    return NaN
  }

  const meanValue = mean(numbers)
  const stdDev = standardDeviation(numbers)
  if (stdDev === 0) return 0

  const sumCubedDeviations = numbers.reduce((acc, num) => acc + (num - meanValue) ** 3, 0)
  return (n / ((n - 1) * (n - 2))) * (sumCubedDeviations / (stdDev ** 3))
}

/**
 * Clamps a number between a minimum and maximum value.
 * @info Bounds are normalized, so the order of min and max does not matter
 */
export function clamp(value: number, min: number, max: number): number {
  const lower = Math.min(min, max)
  const upper = Math.max(min, max)
  return Math.min(Math.max(value, lower), upper)
}

/**
 * Returns the percentage change from one number to another.
 */
export function percentageChange(from: number, to: number): number {
  if (from === 0) {
    console.warn('[MODS] percentageChange from is 0.')
    return NaN
  }
  return ((to - from) / Math.abs(from)) * 100
}

/**
 * Converts a temperature from one unit to another.
 */
export function convertTemperature(number: number, from: map.TemperatureUnit, to: map.TemperatureUnit): number {
  const units: ReadonlySet<string> = new Set<map.TemperatureUnit>(['celsius', 'fahrenheit'])
  if (!units.has(from) || !units.has(to)) {
    console.warn('[MODS] Unsupported temperature unit')
    return NaN
  }
  if (from === to) return number
  return from === 'celsius' ? (number * 9 / 5) + 32 : (number - 32) * 5 / 9
}

/**
 * Converts a length from one unit to another.
 */
export function convertLength(number: number, from: map.LengthUnit, to: map.LengthUnit): number {
  const fromUnit = map.lengthUnitConversions.get(from)
  const toUnit = map.lengthUnitConversions.get(to)
  if (!fromUnit || !toUnit) {
    console.warn('[MODS] Unsupported length unit')
    return NaN
  }
  return from === to ? number : number * fromUnit.value / toUnit.value
}

/**
 * Converts a speed from one unit to another.
 */
export function convertSpeed(number: number, from: map.SpeedUnit, to: map.SpeedUnit): number {
  const fromValue = map.speedUnitConversions.get(from)
  const toValue = map.speedUnitConversions.get(to)
  if (!fromValue || !toValue) {
    console.warn('[MODS] Unsupported speed unit')
    return NaN
  }
  return from === to ? number : number * fromValue / toValue
}
