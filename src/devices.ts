// title: Devices
// description: Client-side detections user's machines.
// lead: Nice device you got there!

// Minimal typing for Node's `process`, so the library doesn't rely on @types/node.
// Always guard access: `process` doesn't exist in browsers unless a bundler defines it.
declare const process: {
  env: Record<string, string | undefined>
  versions?: Record<string, string | undefined> | null
}

export interface UserDevice {
  os: string
  browser: string
  device: string
}

/**
 * Check if you're a server-side user.
 */
export function isServerSide(): boolean {
  return typeof window === 'undefined'
    || (typeof process !== 'undefined'
      && typeof process.versions === 'object'
      && process.versions !== null
      && Object.hasOwn(process.versions, 'node'))
}

/**
 * Detects the user's device based on the user agent string and returns the information as an object.
 */
export function detectUserDevice(userAgent?: string): UserDevice | 'server' {
  if (isServerSide() && !userAgent) return 'server'
  const result = (userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : '')).toLowerCase()
  return {
    os: detectOS(result),
    browser: detectBrowser(result),
    device: detectDevice(result),
  }
}

/**
 * Adds detected devices as classes to your project's body class
 */
export function addDeviceClasses(userAgent?: string): void {
  if (isServerSide() && !userAgent) return

  const detected = detectUserDevice(userAgent)
  if (detected === 'server') return
  const { os, browser, device } = detected

  const classes = [os, browser, device]
    .map(value => value?.toLowerCase())
    .filter(value => value && value !== 'unknown')
  if (classes.length > 0) {
    document.body.classList.add(...classes)
  }
}

/**
 * Detect the current device type (Mobile or Desktop)
 */
export function detectDevice(userAgent?: string): string {
  const result = userAgent || navigator.userAgent
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(result) ? 'Mobile' : 'Desktop'
}

/**
 * Detect the current browser
 */
export function detectBrowser(userAgent?: string): string {
  // Handle empty string case first
  if (userAgent === '') return 'unknown'

  if (isServerSide() && !userAgent) return 'server'
  const result = userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  if (!result) return 'unknown'
  const lowerResult = result.toLowerCase()
  if (lowerResult.includes('crios')) return 'Chrome'
  if (lowerResult.includes('chrome') && !lowerResult.includes('edg')) return 'Chrome'
  if (lowerResult.includes('fxios')) return 'Firefox'
  if (lowerResult.includes('firefox')) return 'Firefox'
  if (lowerResult.includes('safari') && !lowerResult.includes('chrome') && !lowerResult.includes('crios') && !lowerResult.includes('fxios') && !lowerResult.includes('edg')) return 'Safari'
  if (lowerResult.includes('edg')) return 'Edge'
  return 'unknown'
}

/**
 * Detect the current operating system
 */
export function detectOS(userAgent?: string): string {
  if (isServerSide() && !userAgent) return 'server'
  const result = userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  if (!result) return 'unknown'
  const lowerResult = result.toLowerCase()
  if (lowerResult.includes('iphone') || lowerResult.includes('ipad')) return 'iOS'
  if (lowerResult.includes('android')) return 'Android'
  if (lowerResult.includes('windows')) return 'Windows'
  if (lowerResult.includes('mac')) return 'Mac'
  if (lowerResult.includes('linux')) return 'Linux'
  if (lowerResult.includes('x11')) return 'UNIX'
  return 'unknown'
}

/**
 * Check if you're a passionate iPhone fan.
 */
export function isIos(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  return /iPad|iPhone|iPod|iPadOS|iPhoneOS/.test(result)
}

/**
 * Check if you're a zealous Android fan.
 */
export function isAndroid(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  return /Android/.test(result)
}

/**
 * Check if you're a staunch Mac fan.
 */
export function isMac(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  // iPhones and iPads describe themselves as "like Mac OS X"
  return /Mac/.test(result) && !isIos(result)
}

/**
 * Check if you're a fervent Windows fan.
 */
export function isWindows(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  return /Win/.test(result)
}

/**
 * Check if you're a devoted Linux fan.
 * @info Fun fact, most Linux users will tell you they have Linux before the function does.
 */
export function isLinux(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  return /Linux/.test(result) && !isAndroid(result)
}

/**
 * Check if you're a die-hard Chrome fan.
 */
export function isChrome(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  // CriOS is Chrome on iOS
  return /Chrome|CriOS/.test(result) && !isEdge(result)
}

/**
 * Check if you're a dedicated Firefox fan.
 */
export function isFirefox(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  // FxiOS is Firefox on iOS
  return /Firefox|FxiOS/.test(result)
}

/**
 * Check if you're a lonely Safari fan.
 */
export function isSafari(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  // Other browsers include Safari in their user agent too
  return /Safari/.test(result) && !/Chrome|CriOS|FxiOS|Edg/.test(result)
}

/**
 * Check if you're an ardent Edge fan.
 */
export function isEdge(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  return /Edge|Edg/.test(result)
}

/**
 * Check if you're rocking a mobile
 */
export function isMobile(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  return /Mobi/.test(result)
}

/**
 * Check if you're tablet user
 */
export function isTablet(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  return /iPad|Tablet/.test(result)
}

/**
 * Check if you're pro desktop user
 */
export function isDesktop(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  return !isMobile(result) && !isTablet(result)
}

/**
 * Check if you're portrait
 * @param win Optional window-like object for testability
 */
export function isPortrait(win?: { innerWidth: number, innerHeight: number }): boolean {
  if (!win && isServerSide()) return false
  const w = win ?? window
  return w.innerHeight > w.innerWidth
}

/**
 * Check if you're landscape
 * @param win Optional window-like object for testability
 */
export function isLandscape(win?: { innerWidth: number, innerHeight: number }): boolean {
  if (!win && isServerSide()) return false
  const w = win ?? window
  return w.innerWidth > w.innerHeight
}

/**
 * Check if you're a cyborg or a bot
 */
export function isBot(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  return /bot|googlebot|crawler|spider|robot|crawling/i.test(result)
}

/**
 * Check if you're a human
 */
export function isHuman(userAgent?: string): boolean {
  if (isServerSide() && !userAgent) return false
  const result = userAgent || navigator.userAgent
  return !isBot(result)
}

/**
 * Check if you're a developer by checking the environment variable
 */
export function isDeveloper(): boolean {
  // Keep the literal `process.env.NODE_ENV` so bundlers can statically replace it;
  // without a bundler in the browser, `process` is undefined and we return false.
  try {
    return process.env.NODE_ENV === 'development'
  }
  catch {
    return false
  }
}
