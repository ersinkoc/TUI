/**
 * @oxog/tui - i18n Utilities
 * @packageDocumentation
 *
 * Internationalization (i18n) utilities for the TUI framework.
 * Provides translation, date/number formatting, and locale handling.
 *
 * @example
 * ```typescript
 * import { t, setLocale, formatNumber, formatDate } from '@oxog/tui/utils'
 *
 * // Set up translations
 * setLocale('en', {
 *   welcome: 'Welcome',
 *   goodbye: 'Goodbye',
 *   items: '{count} items'
 * })
 *
 * // Use translations
 * const text = t('welcome')
 *
 * // Format with variables
 * const countText = t('items', { count: 5 })
 * ```
 */

// ============================================================
// Types
// ============================================================

/**
 * Locale identifier (e.g., 'en', 'en-US', 'tr-TR').
 */
export type Locale = string

/**
 * Translation dictionary.
 */
export type Translations = Record<string, string>

/**
 * Translation variables.
 */
export type TranslationVars = Record<string, string | number>

/**
 * Locale configuration.
 */
export interface LocaleConfig {
  /** Locale code */
  locale: Locale
  /** Translations */
  translations: Translations
  /** Date format locale */
  dateLocale?: string
  /** Number format locale */
  numberLocale?: string
  /** Currency */
  currency?: string
  /** Timezone */
  timezone?: string
}

/**
 * Date format options.
 */
export type DateFormat =
  | 'short'       // M/D/YY
  | 'medium'      // MMM D, YYYY
  | 'long'        // MMMM D, YYYY
  | 'full'        // dddd, MMMM D, YYYY
  | 'iso'         // ISO 8601
  | 'iso-date'    // YYYY-MM-DD
  | 'iso-time'    // HH:mm:ss
  | 'custom'      // Custom format string

/**
 * Number format options.
 */
export type NumberFormat =
  | 'decimal'     // 1,234.56
  | 'currency'    // $1,234.56
  | 'percent'     // 123%
  | 'unit'        // 1,234 m
  | 'compact'     // 1.2K

// ============================================================
// Locale State
// ============================================================

/** Current locale configuration */
let currentLocale: LocaleConfig = {
  locale: 'en',
  translations: {},
  dateLocale: 'en-US',
  numberLocale: 'en-US',
  currency: 'USD',
  timezone: 'UTC'
}

/** Available locales */
const locales: Map<Locale, LocaleConfig> = new Map()

// ============================================================
// Locale Management
// ============================================================

/**
 * Register a locale configuration.
 */
export function registerLocale(config: LocaleConfig): void {
  locales.set(config.locale, config)
}

/**
 * Set the current locale.
 */
export function setLocale(locale: Locale, translations: Translations = {}): void {
  const existing = locales.get(locale)

  if (existing) {
    // Update existing locale with provided translations
    currentLocale = {
      ...existing,
      translations: { ...existing.translations, ...translations }
    }
  } else {
    // Create new locale config
    currentLocale = {
      locale,
      translations,
      dateLocale: locale,
      numberLocale: locale,
      currency: 'USD',
      timezone: 'UTC'
    }
  }
}

/**
 * Get the current locale code.
 */
export function getLocale(): Locale {
  return currentLocale.locale
}

/**
 * Get the current locale configuration.
 */
export function getLocaleConfig(): Readonly<LocaleConfig> {
  return currentLocale
}

/**
 * Get available locales.
 */
export function getAvailableLocales(): Locale[] {
  return Array.from(locales.keys())
}

/**
 * Check if a locale is available.
 */
export function hasLocale(locale: Locale): boolean {
  return locales.has(locale)
}

/**
 * Remove a locale.
 */
export function removeLocale(locale: Locale): void {
  locales.delete(locale)
}

// ============================================================
// Translation Functions
// ============================================================

/**
 * Translate a key.
 *
 * @param key - Translation key
 * @param vars - Translation variables
 * @returns Translated string
 *
 * @example
 * ```typescript
 * t('welcome')  // Returns 'Welcome'
 * t('items', { count: 5 })  // Returns '5 items'
 * ```
 */
export function t(key: string, vars?: TranslationVars): string {
  const translation = currentLocale.translations[key]

  if (!translation) {
    // Return key if translation not found
    return key
  }

  if (!vars) {
    return translation
  }

  // Replace variables in the format {var}
  return translation.replace(/\{(\w+)\}/g, (match, varName) => {
    return vars[varName]?.toString() ?? match
  })
}

/**
 * Translate with pluralization support.
 *
 * @param key - Translation key base (without _plural suffix)
 * @param count - Count for pluralization
 * @param vars - Additional translation variables
 * @returns Translated string with correct plural form
 *
 * @example
 * ```typescript
 * // Locale config:
 * // {
 * //   item: '{count} item',
 * //   item_plural: '{count} items'
 * // }
 *
 * tp('item', 1)  // Returns '1 item'
 * tp('item', 5)  // Returns '5 items'
 * ```
 */
export function tp(key: string, count: number, vars?: TranslationVars): string {
  const pluralKey = count === 1 ? key : `${key}_plural`
  return t(pluralKey, { ...vars, count })
}

/**
 * Translate with context (e.g., gender).
 *
 * @param key - Translation key base
 * @param context - Context (e.g., 'male', 'female')
 * @param vars - Additional translation variables
 * @returns Translated string for context
 *
 * @example
 * ```typescript
 * // Locale config:
 * // {
 * //   user_male: 'He is online',
 * //   user_female: 'She is online'
 * // }
 *
 * tc('user', 'male')  // Returns 'He is online'
 * tc('user', 'female')  // Returns 'She is online'
 * ```
 */
export function tc(key: string, context: string, vars?: TranslationVars): string {
  const contextKey = `${key}_${context}`
  return t(contextKey, vars)
}

/**
 * Check if a translation exists.
 */
export function hasTranslation(key: string): boolean {
  return key in currentLocale.translations
}

/**
 * Add or update translations.
 */
export function addTranslations(translations: Translations): void {
  currentLocale.translations = {
    ...currentLocale.translations,
    ...translations
  }
}

/**
 * Get all translations.
 */
export function getTranslations(): Readonly<Translations> {
  return { ...currentLocale.translations }
}

// ============================================================
// Date Formatting
// ============================================================

/**
 * Format a date according to locale settings.
 *
 * @param date - Date to format
 * @param format - Format type or custom format string
 * @returns Formatted date string
 *
 * @example
 * ```typescript
 * const now = new Date()
 * formatDate(now, 'short')    // '1/1/24'
 * formatDate(now, 'medium')   // 'Jan 1, 2024'
 * formatDate(now, 'long')     // 'January 1, 2024'
 * formatDate(now, 'iso')       // '2024-01-01T00:00:00.000Z'
 * formatDate(now, 'custom')   // Use custom format
 * ```
 */
export function formatDate(date: Date, format: DateFormat = 'medium'): string {
  const locale = currentLocale.dateLocale ?? 'en-US'

  if (format === 'iso') {
    return date.toISOString()
  }

  if (format === 'iso-date') {
    return date.toISOString().split('T')[0] ?? date.toISOString()
  }

  if (format === 'iso-time') {
    return date.toTimeString()
  }

  // Use Intl.DateTimeFormat for standard formats
  const formatOptions: Intl.DateTimeFormatOptions = {}

  // Add timezone if specified
  if (currentLocale.timezone !== undefined) {
    formatOptions.timeZone = currentLocale.timezone
  }

  switch (format) {
    case 'short':
      formatOptions.year = '2-digit'
      formatOptions.month = 'numeric'
      formatOptions.day = 'numeric'
      break
    case 'medium':
      formatOptions.year = 'numeric'
      formatOptions.month = 'short'
      formatOptions.day = 'numeric'
      break
    case 'long':
      formatOptions.year = 'numeric'
      formatOptions.month = 'long'
      formatOptions.day = 'numeric'
      break
    case 'full':
      formatOptions.weekday = 'long'
      formatOptions.year = 'numeric'
      formatOptions.month = 'long'
      formatOptions.day = 'numeric'
      break
  }

  return new Intl.DateTimeFormat(locale, formatOptions).format(date)
}

/**
 * Format a relative time (e.g., "5 minutes ago").
 *
 * @param date - Date to format
 * @returns Relative time string
 *
 * @example
 * ```typescript
 * const now = new Date()
 * const past = new Date(now.getTime() - 5 * 60 * 1000)
 * formatRelativeTime(past)  // '5 minutes ago'
 * ```
 */
export function formatRelativeTime(date: Date): string {
  const now = Date.now()
  const diff = now - date.getTime()
  const absDiff = Math.abs(diff)

  const minute = 60 * 1000
  const hour = 60 * minute
  const day = 24 * hour
  const week = 7 * day
  const month = 30 * day
  const year = 365 * day

  const rtf = new Intl.RelativeTimeFormat(currentLocale.dateLocale ?? 'en-US', {
    numeric: 'auto'
  })

  let value: number
  let unit: Intl.RelativeTimeFormatUnit

  if (absDiff < minute) {
    value = Math.floor(diff / 1000)
    unit = 'second'
  } else if (absDiff < hour) {
    value = Math.floor(diff / minute)
    unit = 'minute'
  } else if (absDiff < day) {
    value = Math.floor(diff / hour)
    unit = 'hour'
  } else if (absDiff < week) {
    value = Math.floor(diff / day)
    unit = 'day'
  } else if (absDiff < month) {
    value = Math.floor(diff / week)
    unit = 'week'
  } else if (absDiff < year) {
    value = Math.floor(diff / month)
    unit = 'month'
  } else {
    value = Math.floor(diff / year)
    unit = 'year'
  }

  return rtf.format(value, unit as Intl.RelativeTimeFormatUnit)
}

/**
 * Format a time.
 *
 * @param date - Date to format
 * @param options - Format options
 * @returns Formatted time string
 */
export function formatTime(
  date: Date,
  options: Intl.DateTimeFormatOptions & { format?: '12h' | '24h' } = {}
): string {
  const locale = currentLocale.dateLocale ?? 'en-US'

  const formatOptions: Intl.DateTimeFormatOptions = {
    hour: 'numeric',
    minute: '2-digit',
    ...options
  }

  // Add second if specified in options
  if (options.second !== undefined) {
    formatOptions.second = '2-digit'
  }

  // Add timezone if specified
  if (currentLocale.timezone !== undefined) {
    formatOptions.timeZone = currentLocale.timezone
  }

  if (options.format === '12h') {
    formatOptions.hour12 = true
  } else if (options.format === '24h') {
    formatOptions.hour12 = false
  }

  return new Intl.DateTimeFormat(locale, formatOptions).format(date)
}

// ============================================================
// Number Formatting
// ============================================================

/**
 * Format a number according to locale settings.
 *
 * @param num - Number to format
 * @param format - Format type
 * @param options - Additional Intl options
 * @returns Formatted number string
 *
 * @example
 * ```typescript
 * formatNumber(1234.56)           // '1,234.56'
 * formatNumber(0.85, 'percent')    // '85%'
 * formatNumber(1234.56, 'currency') // '$1,234.56'
 * ```
 */
export function formatNumber(
  num: number,
  format: NumberFormat = 'decimal',
  options?: Intl.NumberFormatOptions
): string {
  const locale = currentLocale.numberLocale ?? 'en-US'

  switch (format) {
    case 'decimal':
      return new Intl.NumberFormat(locale, options).format(num)
    case 'currency':
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: currentLocale.currency ?? 'USD',
        ...options
      }).format(num)
    case 'percent':
      return new Intl.NumberFormat(locale, {
        style: 'percent',
        ...options
      }).format(num)
    case 'unit':
      return new Intl.NumberFormat(locale, {
        style: 'unit',
        ...options
      }).format(num)
    case 'compact':
      return new Intl.NumberFormat(locale, {
        notation: 'compact',
        compactDisplay: 'short',
        ...options
      }).format(num)
    default:
      return new Intl.NumberFormat(locale, options).format(num)
  }
}

/**
 * Format a file size.
 *
 * @param bytes - Size in bytes
 * @param options - Format options
 * @returns Formatted file size string
 *
 * @example
 * ```typescript
 * formatFileSize(1024)           // '1 KB'
 * formatFileSize(1536)           // '1.5 KB'
 * formatFileSize(1073741824)      // '1 GB'
 * ```
 */
export function formatFileSize(
  bytes: number,
  options: {
    binary?: boolean
    decimals?: number
  } = {}
): string {
  const { binary = true, decimals = 1 } = options
  const k = binary ? 1024 : 1000
  const sizes = ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB']
  const i = bytes === 0 ? 0 : Math.floor(Math.log(bytes) / Math.log(k))

  const size = bytes / Math.pow(k, i)
  const formatted = formatNumber(size, 'decimal', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  })

  return `${formatted} ${sizes[i]}`
}

/**
 * Format a percentage.
 *
 * @param value - Value between 0 and 1
 * @param decimals - Number of decimal places
 * @returns Formatted percentage string
 *
 * @example
 * ```typescript
 * formatPercent(0.85)    // '85%'
 * formatPercent(0.8567, 2) // '85.67%'
 * ```
 */
export function formatPercent(value: number, decimals = 0): string {
  return formatNumber(value * 100, 'decimal', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }) + '%'
}

// ============================================================
// Pluralization Helpers
// ============================================================

/**
 * Get plural form index for a language.
 *
 * @param count - Count to check
 * @param locale - Locale code (defaults to current locale)
 * @returns Plural form index
 */
export function getPluralForm(count: number, locale?: Locale): number {
  // This is a simplified implementation
  // For production, use a library like Intl.PluralRules
  const n = Math.abs(count)
  const lang = locale ?? currentLocale.locale

  // English and many others have 2 forms (singular, plural)
  if (lang.startsWith('en') || lang === 'tr') {
    return n === 1 ? 0 : 1
  }

  // Add more language rules as needed
  return n === 1 ? 0 : 1
}

/**
 * Get the correct plural form of a word.
 *
 * @param singular - Singular form
 * @param plural - Plural form
 * @param count - Count
 * @returns Correct form for the count
 *
 * @example
 * ```typescript
 * plural('item', 'items', 1)   // 'item'
 * plural('item', 'items', 5)   // 'items'
 * ```
 */
export function plural(singular: string, plural: string, count: number): string {
  return getPluralForm(count) === 0 ? singular : plural
}

// ============================================================
// Utility Functions
// ============================================================

/**
 * Load translations from a JSON object.
 *
 * @param locale - Locale code
 * @param translations - Translation dictionary
 */
export function loadTranslations(locale: Locale, translations: Translations): void {
  registerLocale({ locale, translations })
  setLocale(locale, translations)
}

/**
 * Create a locale config from translations.
 */
export function createLocale(
  locale: Locale,
  translations: Translations,
  config?: Partial<LocaleConfig>
): LocaleConfig {
  return {
    locale,
    translations,
    dateLocale: config?.dateLocale ?? locale,
    numberLocale: config?.numberLocale ?? locale,
    currency: config?.currency ?? 'USD',
    timezone: config?.timezone ?? 'UTC'
  }
}

/**
 * Merge multiple locale configs.
 */
export function mergeLocales(...locales: Partial<LocaleConfig>[]): LocaleConfig {
  const base: LocaleConfig = {
    locale: 'en',
    translations: {},
    dateLocale: 'en-US',
    numberLocale: 'en-US',
    currency: 'USD',
    timezone: 'UTC',
    ...locales.reduce((acc, loc) => ({ ...acc, ...loc }), {})
  }

  // Merge translations
  const translations: Translations = {}
  for (const loc of locales) {
    if (loc.translations) {
      Object.assign(translations, loc.translations)
    }
  }

  return {
    ...base,
    translations
  }
}

// ============================================================
// Built-in Translations
// ============================================================

/**
 * Common English translations (fallback).
 */
export const enTranslations: Translations = {
  // Common
  yes: 'Yes',
  no: 'No',
  ok: 'OK',
  cancel: 'Cancel',
  confirm: 'Confirm',
  apply: 'Apply',
  save: 'Save',
  load: 'Load',
  delete: 'Delete',
  edit: 'Edit',
  add: 'Add',
  remove: 'Remove',
  search: 'Search',
  filter: 'Filter',
  sort: 'Sort',
  refresh: 'Refresh',
  close: 'Close',
  open: 'Open',
  copy: 'Copy',
  paste: 'Paste',
  cut: 'Cut',
  select: 'Select',
  clear: 'Clear',
  submit: 'Submit',
  reset: 'Reset',

  // Time
  today: 'Today',
  yesterday: 'Yesterday',
  tomorrow: 'Tomorrow',
  now: 'Now',

  // Plurals
  item: '{count} item',
  item_plural: '{count} items',
  user: '{count} user',
  user_plural: '{count} users',
  file: '{count} file',
  file_plural: '{count} files',
  folder: '{count} folder',
  folder_plural: '{count} folders',

  // Actions
  loading: 'Loading...',
  saving: 'Saving...',
  saved: 'Saved',
  deleted: 'Deleted',
  copied: 'Copied',
  moved: 'Moved',
  processed: 'Processed',
  done: 'Done',
  failed: 'Failed',
  success: 'Success',
  error: 'Error',

  // Messages
  noResults: 'No results found',
  tryAgain: 'Please try again',
  invalidInput: 'Invalid input',
  requiredField: 'This field is required',
  networkError: 'Network error. Please check your connection.',
  unexpectedError: 'An unexpected error occurred',
  operationTimedOut: 'Operation timed out'
}

// Load English as default
registerLocale({
  locale: 'en',
  translations: enTranslations
})
setLocale('en', enTranslations)
