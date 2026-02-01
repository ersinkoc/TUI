/**
 * @oxog/tui - Logger Utility
 * @packageDocumentation
 *
 * Centralized logging for the TUI framework.
 * Provides consistent log formatting and level-based filtering.
 *
 * @example
 * ```typescript
 * // Enable debug mode via environment variable
 * // DEBUG=tui:* node app.js
 * // DEBUG=tui:buffer,tui:layout node app.js
 *
 * // Or programmatically
 * import { debug, createLogger } from '@oxog/tui'
 *
 * const logger = createLogger('buffer')
 * logger.debug('Allocating buffer', { width: 80, height: 24 })
 * ```
 */

// ============================================================
// Log Levels
// ============================================================

/**
 * Log level enumeration.
 * Lower values are more severe.
 */
export enum LogLevel {
  /** Critical errors that may crash the application */
  ERROR = 0,
  /** Warnings about potential issues */
  WARN = 1,
  /** Informational messages */
  INFO = 2,
  /** Debug messages for development */
  DEBUG = 3,
}

// ============================================================
// ANSI Color Codes
// ============================================================

/** ANSI color codes for different log levels */
const LEVEL_COLORS = {
  [LogLevel.ERROR]: '\x1b[31m', // Red
  [LogLevel.WARN]: '\x1b[33m',  // Yellow
  [LogLevel.INFO]: '\x1b[36m',  // Cyan
  [LogLevel.DEBUG]: '\x1b[90m', // Gray
} as const

const RESET = '\x1b[0m'

// ============================================================
// Logger Configuration
// ============================================================

/** Current log level threshold */
let currentLevel: LogLevel = LogLevel.WARN

/** Whether logging is enabled */
let loggingEnabled = true

/** Whether to show timestamps */
let showTimestamps = false

/** Whether to use colored output */
let useColors = true

/** Custom log handler (for testing or custom output) */
let customHandler: ((level: LogLevel, module: string, message: string, ...args: unknown[]) => void) | null = null

/** Debug mode namespace filters */
const debugNamespaces = new Set<string>()

/** Check if DEBUG environment variable is set */
function initDebugMode(): void {
  const debugEnv = process.env.DEBUG
  if (debugEnv) {
    // Set log level to DEBUG when DEBUG is enabled
    currentLevel = LogLevel.DEBUG

    // Parse namespaces: DEBUG=tui:buffer,tui:layout
    const namespaces = debugEnv.split(',').map((ns) => ns.trim().toLowerCase())
    for (const ns of namespaces) {
      if (ns === '*') {
        // Enable all debug logs
        debugNamespaces.add('*')
      } else if (ns.endsWith(':*')) {
        // Enable all logs for a prefix (e.g., tui:*)
        const prefix = ns.slice(0, -1) // Remove the *
        debugNamespaces.add(prefix)
      } else {
        debugNamespaces.add(ns)
      }
    }
  }
}

// Initialize debug mode on load
initDebugMode()

// ============================================================
// Logger API
// ============================================================

/**
 * Set the minimum log level.
 * Messages below this level will not be logged.
 *
 * @param level - Minimum log level to display
 *
 * @example
 * ```typescript
 * import { setLogLevel, LogLevel } from '@oxog/tui'
 *
 * // Show all messages including debug
 * setLogLevel(LogLevel.DEBUG)
 *
 * // Only show errors
 * setLogLevel(LogLevel.ERROR)
 * ```
 */
export function setLogLevel(level: LogLevel): void {
  currentLevel = level
}

/**
 * Get the current log level.
 *
 * @returns Current log level
 */
export function getLogLevel(): LogLevel {
  return currentLevel
}

/**
 * Enable or disable all logging.
 *
 * @param enabled - Whether logging is enabled
 */
export function setLoggingEnabled(enabled: boolean): void {
  loggingEnabled = enabled
}

/**
 * Check if logging is enabled.
 *
 * @returns Whether logging is enabled
 */
export function isLoggingEnabled(): boolean {
  return loggingEnabled
}

/**
 * Enable or disable timestamps in log messages.
 *
 * @param enabled - Whether to show timestamps
 */
export function setShowTimestamps(enabled: boolean): void {
  showTimestamps = enabled
}

/**
 * Check if timestamps are enabled.
 *
 * @returns Whether timestamps are shown
 */
export function isShowTimestamps(): boolean {
  return showTimestamps
}

/**
 * Enable or disable colored output.
 *
 * @param enabled - Whether to use colors
 */
export function setUseColors(enabled: boolean): void {
  useColors = enabled
}

/**
 * Check if colored output is enabled.
 *
 * @returns Whether colors are used
 */
export function isUseColors(): boolean {
  return useColors
}

/**
 * Set a custom log handler.
 * Useful for testing or redirecting logs to a file/service.
 *
 * @param handler - Custom handler function, or null to use default console
 *
 * @example
 * ```typescript
 * // Capture logs for testing
 * const logs: string[] = []
 * setLogHandler((level, module, message) => {
 *   logs.push(`[${module}] ${message}`)
 * })
 * ```
 */
export function setLogHandler(
  handler: ((level: LogLevel, module: string, message: string, ...args: unknown[]) => void) | null
): void {
  customHandler = handler
}

/**
 * Check if debug mode is enabled for a namespace.
 *
 * @param namespace - Namespace to check (e.g., 'tui:buffer')
 * @returns Whether debug mode is enabled for this namespace
 *
 * @example
 * ```typescript
 * import { isDebugEnabled } from '@oxog/tui'
 *
 * if (isDebugEnabled('tui:buffer')) {
 *   // Expensive debug operation
 * }
 * ```
 */
export function isDebugEnabled(namespace: string): boolean {
  if (debugNamespaces.size === 0) {
    return false
  }

  const ns = namespace.toLowerCase()

  // Wildcard matches all
  if (debugNamespaces.has('*')) {
    return true
  }

  // Exact match
  if (debugNamespaces.has(ns)) {
    return true
  }

  // Prefix match (e.g., 'tui:*' matches 'tui:buffer')
  for (const debugNs of debugNamespaces) {
    if (debugNs.endsWith(':*')) {
      const prefix = debugNs.slice(0, -2)
      if (ns.startsWith(prefix)) {
        return true
      }
    }
  }

  return false
}

/**
 * Get all active debug namespaces.
 *
 * @returns Set of active debug namespaces
 */
export function getDebugNamespaces(): Set<string> {
  return new Set(debugNamespaces)
}

/**
 * Log a message at the specified level.
 *
 * @param level - Log level
 * @param module - Module name (e.g., 'buffer', 'layout', 'router')
 * @param message - Log message
 * @param args - Additional arguments to log
 *
 * @example
 * ```typescript
 * log(LogLevel.WARN, 'buffer', 'Invalid dimensions', { width, height })
 * log(LogLevel.ERROR, 'router', 'Navigation failed', error)
 * ```
 */
export function log(level: LogLevel, module: string, message: string, ...args: unknown[]): void {
  // Skip if logging disabled or level is below threshold
  if (!loggingEnabled || level > currentLevel) {
    return
  }

  // Build formatted prefix with optional timestamp and colors
  let prefix = `[${module}]`

  if (showTimestamps) {
    const timestamp = new Date().toISOString()
    prefix = `[${timestamp}]${prefix}`
  }

  // Use custom handler if provided
  if (customHandler) {
    customHandler(level, module, message, ...args)
    return
  }

  // Default console output with colors
  if (useColors) {
    const color = LEVEL_COLORS[level]
    const levelName = LogLevel[level]
    const coloredPrefix = `${color}[${levelName}]${RESET} ${prefix}`
    switch (level) {
      case LogLevel.ERROR:
        console.error(coloredPrefix, message, ...args)
        break
      case LogLevel.WARN:
        console.warn(coloredPrefix, message, ...args)
        break
      case LogLevel.INFO:
        console.info(coloredPrefix, message, ...args)
        break
      case LogLevel.DEBUG:
        console.debug(coloredPrefix, message, ...args)
        break
    }
  } else {
    switch (level) {
      case LogLevel.ERROR:
        console.error(prefix, message, ...args)
        break
      case LogLevel.WARN:
        console.warn(prefix, message, ...args)
        break
      case LogLevel.INFO:
        console.info(prefix, message, ...args)
        break
      case LogLevel.DEBUG:
        console.debug(prefix, message, ...args)
        break
    }
  }
}

// ============================================================
// Convenience Functions
// ============================================================

/**
 * Log an error message.
 *
 * @param module - Module name
 * @param message - Error message
 * @param args - Additional arguments
 */
export function logError(module: string, message: string, ...args: unknown[]): void {
  log(LogLevel.ERROR, module, message, ...args)
}

/**
 * Log a warning message.
 *
 * @param module - Module name
 * @param message - Warning message
 * @param args - Additional arguments
 */
export function logWarn(module: string, message: string, ...args: unknown[]): void {
  log(LogLevel.WARN, module, message, ...args)
}

/**
 * Log an info message.
 *
 * @param module - Module name
 * @param message - Info message
 * @param args - Additional arguments
 */
export function logInfo(module: string, message: string, ...args: unknown[]): void {
  log(LogLevel.INFO, module, message, ...args)
}

/**
 * Log a debug message.
 *
 * @param module - Module name
 * @param message - Debug message
 * @param args - Additional arguments
 */
export function logDebug(module: string, message: string, ...args: unknown[]): void {
  log(LogLevel.DEBUG, module, message, ...args)
}

// ============================================================
// Module-Specific Loggers
// ============================================================

/**
 * Create a logger bound to a specific module.
 * Useful for creating module-level loggers.
 *
 * @param module - Module name
 * @returns Logger object with level-specific methods
 *
 * @example
 * ```typescript
 * const logger = createLogger('buffer')
 * logger.warn('Invalid dimensions', { width, height })
 * logger.error('Buffer overflow')
 * ```
 */
export function createLogger(module: string) {
  return {
    error: (message: string, ...args: unknown[]) => logError(module, message, ...args),
    warn: (message: string, ...args: unknown[]) => logWarn(module, message, ...args),
    info: (message: string, ...args: unknown[]) => logInfo(module, message, ...args),
    debug: (message: string, ...args: unknown[]) => logDebug(module, message, ...args),
  }
}

// ============================================================
// Debug Mode (Namespace-based Logging)
// ============================================================

/**
 * Create a debug logger for a specific namespace.
 * Only logs when the namespace matches DEBUG environment variable.
 *
 * @param namespace - Debug namespace (e.g., 'tui:buffer')
 * @returns Debug function that only logs when enabled
 *
 * @example
 * ```typescript
 * // Set DEBUG environment variable:
 * // DEBUG=tui:* node app.js
 * // DEBUG=tui:buffer,tui:layout node app.js
 *
 * import { debug } from '@oxog/tui'
 * const log = debug('tui:buffer')
 * log('Allocating buffer') // Only logs when DEBUG=tui:buffer
 * ```
 */
export function debug(namespace: string): (message: string, ...args: unknown[]) => void {
  return (message: string, ...args: unknown[]) => {
    if (!isDebugEnabled(namespace)) {
      return
    }

    // Format: [namespace] message
    const timestamp = showTimestamps ? `[${new Date().toISOString()}] ` : ''
    const ns = useColors ? `\x1b[90m[${namespace}]\x1b[0m` : `[${namespace}]`
    const formatted = `${timestamp}${ns} ${message}`

    if (customHandler) {
      customHandler(LogLevel.DEBUG, namespace, message, ...args)
    } else {
      console.debug(formatted, ...args)
    }
  }
}

/**
 * Create a debug logger object with extended formatting.
 *
 * @param namespace - Debug namespace
 * @returns Debug logger object with utility methods
 *
 * @example
 * ```typescript
 * import { createDebug } from '@oxog/tui'
 * const log = createDebug('tui:buffer')
 *
 * log('Simple message')
 * log.extend('alloc')('Allocating') // Creates tui:buffer:alloc
 * log.enabled // Check if debug is enabled
 * ```
 */
export function createDebug(namespace: string) {
  const logFn = debug(namespace)

  return {
    /**
     * Log a debug message
     */
    log: logFn,

    /**
     * Create an extended namespace
     * @example debug.extend('buffer') -> 'tui:buffer'
     */
    extend: (subNamespace: string) => debug(`${namespace}:${subNamespace}`),

    /**
     * Check if this debug logger is enabled
     */
    get enabled(): boolean {
      return isDebugEnabled(namespace)
    },

    /**
     * Get the namespace
     */
    get namespace(): string {
      return namespace
    }
  }
}

// ============================================================
// Re-exports for CommonJS compatibility
// ============================================================

/**
 * Shorthand for creating a debug logger
 */
export { createDebug as createDebugger }
