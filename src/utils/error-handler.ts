/**
 * @oxog/tui - Error Handler
 * @packageDocumentation
 *
 * Global error handling middleware for TUI applications.
 * Provides centralized error handling, error recovery, and error reporting.
 *
 * @example
 * ```typescript
 * import { tui } from '@oxog/tui'
 * import { createErrorHandler } from '@oxog/tui/utils'
 *
 * const app = tui({ plugins: standardPlugins() })
 *
 * // Setup global error handler
 * const errorHandler = createErrorHandler(app)
 *
 * errorHandler.onError((error, context) => {
 *   console.error('Error occurred:', error.message)
 *   // Log to error reporting service
 *   // Show error dialog to user
 * })
 *
 * errorHandler.onFatal((error) => {
 *   // Cleanup and exit
 *   app.quit()
 * })
 * ```
 */

// ============================================================
// Types
// ============================================================

/**
 * Error context information.
 */
export interface ErrorContext {
  /** Where the error occurred */
  source?: string
  /** Timestamp when error occurred */
  timestamp: number
  /** Whether error was fatal */
  fatal?: boolean
  /** Additional context data */
  data: Record<string, unknown>
}

/**
 * Error handler callback.
 */
export type ErrorListener = (error: Error, context: ErrorContext) => void

/**
 * Error recovery strategy.
 */
export type ErrorRecoveryStrategy =
  | 'ignore'      // Continue execution
  | 'retry'       // Retry the operation
  | 'fallback'    // Use fallback value
  | 'propagate'   // Re-throw the error
  | 'fatal'       // Fatal error, exit application

/**
 * Error recovery options.
 */
export interface ErrorRecovery {
  /** Recovery strategy */
  strategy?: ErrorRecoveryStrategy
  /** Max retry attempts (for retry strategy) */
  maxRetries?: number
  /** Fallback value (for fallback strategy) */
  fallback?: unknown
  /** Recovery function */
  recover?: () => unknown | Promise<unknown>
}

/**
 * Error handler configuration.
 */
export interface ErrorHandlerConfig {
  /** Enable debug mode */
  debug?: boolean
  /** Default error recovery strategy */
  defaultRecovery?: ErrorRecoveryStrategy
  /** Global error data */
  globalData?: Record<string, unknown>
  /** Error reporting endpoint */
  reportEndpoint?: string
  /** Custom error reporter */
  reporter?: (error: Error, context: ErrorContext) => void | Promise<void>
}

/**
 * Error handler middleware options.
 */
export interface ErrorMiddlewareOptions {
  /** Source name for errors from this middleware */
  source?: string
  /** Additional context data */
  data?: Record<string, unknown>
  /** Custom recovery options */
  recovery?: ErrorRecovery
}

// ============================================================
// Error Handler Class
// ============================================================

/**
 * Global error handler for TUI applications.
 */
export class ErrorHandler {
  private handlers: Set<ErrorListener> = new Set()
  private fatalHandlers: Set<ErrorListener> = new Set()
  private config: ErrorHandlerConfig
  private errorHistory: Array<{ error: Error; context: ErrorContext }> = []
  private maxHistorySize = 100

  constructor(config: ErrorHandlerConfig = {}) {
    this.config = {
      debug: false,
      defaultRecovery: 'propagate',
      ...config
    }

    // Setup global error handlers
    this.setupGlobalHandlers()
  }

  /**
   * Register an error handler.
   */
  onError(handler: ErrorListener): () => void {
    this.handlers.add(handler)
    return () => this.handlers.delete(handler)
  }

  /**
   * Register a fatal error handler.
   */
  onFatal(handler: ErrorListener): () => void {
    this.fatalHandlers.add(handler)
    return () => this.fatalHandlers.delete(handler)
  }

  /**
   * Handle an error.
   */
  async handle(error: unknown, context: Partial<ErrorContext> = {}): Promise<void> {
    // Convert to Error object
    const err = this.normalizeError(error)

    // Merge data carefully
    const mergedData: Record<string, unknown> = {}
    if (this.config.globalData) {
      Object.assign(mergedData, this.config.globalData)
    }
    if (context.data) {
      Object.assign(mergedData, context.data)
    }

    // Build context, only including source if provided
    const ctx: ErrorContext = {
      timestamp: Date.now(),
      fatal: false,
      data: mergedData
    }
    if (context.source !== undefined) {
      ctx.source = context.source
    }
    if (context.fatal !== undefined) {
      ctx.fatal = context.fatal
    }

    // Add to history
    this.addToHistory(err, ctx)

    // Log to console if debug mode
    if (this.config.debug) {
      console.error(`[ErrorHandler] ${ctx.source || 'unknown'}:`, err)
      if (ctx.data) {
        console.error('Context:', ctx.data)
      }
    }

    // Report error if reporter configured
    if (this.config.reporter) {
      try {
        await this.config.reporter(err, ctx)
      } catch (reportError) {
        console.error('[ErrorHandler] Failed to report error:', reportError)
      }
    }

    // Notify handlers
    for (const handler of this.handlers) {
      try {
        handler(err, ctx)
      } catch (handlerError) {
        console.error('[ErrorHandler] Error in error handler:', handlerError)
      }
    }
  }

  /**
   * Handle a fatal error.
   */
  async handleFatal(error: unknown, context: Partial<ErrorContext> = {}): Promise<void> {
    const err = this.normalizeError(error)

    // Merge data carefully
    const mergedData: Record<string, unknown> = {}
    if (this.config.globalData) {
      Object.assign(mergedData, this.config.globalData)
    }
    if (context.data) {
      Object.assign(mergedData, context.data)
    }

    // Build context, only including source if provided
    const ctx: ErrorContext = {
      timestamp: Date.now(),
      fatal: true,
      data: mergedData
    }
    if (context.source !== undefined) {
      ctx.source = context.source
    }
    if (context.fatal !== undefined) {
      ctx.fatal = context.fatal
    }

    // Add to history
    this.addToHistory(err, ctx)

    // Log to console
    console.error(`[ErrorHandler] FATAL ERROR in ${ctx.source || 'unknown'}:`, err)

    // Notify fatal handlers
    for (const handler of this.fatalHandlers) {
      try {
        handler(err, ctx)
      } catch (handlerError) {
        console.error('[ErrorHandler] Error in fatal handler:', handlerError)
      }
    }

    // Notify regular handlers
    for (const handler of this.handlers) {
      try {
        handler(err, ctx)
      } catch (handlerError) {
        console.error('[ErrorHandler] Error in error handler:', handlerError)
      }
    }
  }

  /**
   * Wrap a function with error handling.
   */
  wrap<T extends (...args: unknown[]) => unknown>(
    fn: T,
    options: ErrorMiddlewareOptions = {}
  ): T {
    const { source = 'wrapped', data: optionsData, recovery } = options

    return (async (...args: unknown[]) => {
      try {
        return await fn(...args) as T
      } catch (error) {
        const strategy = recovery?.strategy ?? this.config.defaultRecovery

        // Create data object only if we have data
        const contextData: Record<string, unknown> = {}
        if (this.config.globalData) {
          Object.assign(contextData, this.config.globalData)
        }
        if (optionsData) {
          Object.assign(contextData, optionsData)
        }

        await this.handle(error, { source: source ?? 'wrapped', data: contextData })

        switch (strategy) {
          case 'ignore':
            return undefined
          case 'retry':
            const maxRetries = recovery?.maxRetries ?? 3
            for (let i = 0; i < maxRetries; i++) {
              try {
                return await fn(...args) as T
              } catch (retryError) {
                if (i === maxRetries - 1) {
                  await this.handle(retryError, { source, data: contextData })
                }
              }
            }
            return undefined
          case 'fallback':
            return recovery?.fallback
          case 'propagate':
            throw error
          case 'fatal':
            await this.handleFatal(error, { source, data: contextData })
            return undefined
          default:
            throw error
        }
      }
    }) as T
  }

  /**
   * Get error history.
   */
  getHistory(): ReadonlyArray<{ error: Error; context: ErrorContext }> {
    return [...this.errorHistory]
  }

  /**
   * Clear error history.
   */
  clearHistory(): void {
    this.errorHistory = []
  }

  /**
   * Get error statistics.
   */
  getStats(): {
    total: number
    bySource: Record<string, number>
    recent: number
  } {
    const bySource: Record<string, number> = {}
    const now = Date.now()
    const oneHourAgo = now - 60 * 60 * 1000
    let recent = 0

    for (const { context } of this.errorHistory) {
      const source = context.source || 'unknown'
      bySource[source] = (bySource[source] || 0) + 1
      if (context.timestamp >= oneHourAgo) {
        recent++
      }
    }

    return {
      total: this.errorHistory.length,
      bySource,
      recent
    }
  }

  /**
   * Update configuration.
   */
  configure(config: Partial<ErrorHandlerConfig>): void {
    this.config = { ...this.config, ...config }
  }

  /**
   * Destroy the error handler.
   */
  destroy(): void {
    this.handlers.clear()
    this.fatalHandlers.clear()
    this.errorHistory = []
    this.removeGlobalHandlers()
  }

  // ============================================================
  // Private Methods
  // ============================================================

  private setupGlobalHandlers(): void {
    // Handle uncaught exceptions
    process.on('uncaughtException', async (error) => {
      await this.handleFatal(error, { source: 'uncaughtException' })
    })

    // Handle unhandled promise rejections
    process.on('unhandledRejection', async (reason) => {
      await this.handle(reason, { source: 'unhandledRejection' })
    })
  }

  private removeGlobalHandlers(): void {
    process.removeAllListeners('uncaughtException')
    process.removeAllListeners('unhandledRejection')
  }

  private normalizeError(error: unknown): Error {
    if (error instanceof Error) {
      return error
    }

    if (typeof error === 'string') {
      return new Error(error)
    }

    if (error && typeof error === 'object' && 'message' in error) {
      const err = new Error(String(error.message))
      // Copy additional properties
      for (const key in error) {
        if (key !== 'message') {
          const value = (error as Record<string, unknown>)[key]
          if (value !== undefined) {
            ;(err as unknown as Record<string, unknown>)[key] = value
          }
        }
      }
      return err
    }

    return new Error(String(error))
  }

  private addToHistory(error: Error, context: ErrorContext): void {
    this.errorHistory.push({ error, context })

    // Trim history if needed
    if (this.errorHistory.length > this.maxHistorySize) {
      this.errorHistory.shift()
    }
  }
}

// ============================================================
// Factory Functions
// ============================================================

/**
 * Create a global error handler.
 *
 * @param config - Error handler configuration
 * @returns Error handler instance
 *
 * @example
 * ```typescript
 * import { createErrorHandler } from '@oxog/tui/utils'
 *
 * const errorHandler = createErrorHandler({ debug: true })
 *
 * errorHandler.onError((error, context) => {
 *   console.error(`Error in ${context.source}:`, error.message)
 * })
 * ```
 */
export function createErrorHandler(config?: ErrorHandlerConfig): ErrorHandler {
  return new ErrorHandler(config)
}

// ============================================================
// Utility Functions
// ============================================================

/**
 * Create an error with context.
 */
export function createError(
  message: string,
  code?: string,
  data?: Record<string, unknown>
): Error {
  const error = new Error(message)
  if (code !== undefined) {
    ;(error as unknown as Record<string, unknown>).code = code
  }
  if (data !== undefined) {
    ;(error as unknown as Record<string, unknown>).data = data
  }
  return error
}

/**
 * Wrap an error with additional context.
 */
export function wrapError(
  error: unknown,
  message: string,
  data?: Record<string, unknown>
): Error {
  const original = error instanceof Error ? error : new Error(String(error))
  const wrapped = new Error(`${message}: ${original.message}`, { cause: original })
  ;(wrapped as unknown as Record<string, unknown>).original = original
  if (data !== undefined) {
    ;(wrapped as unknown as Record<string, unknown>).data = data
  }
  return wrapped
}

/**
 * Create a typed error class.
 */
export function createErrorClass(name: string) {
  return class extends Error {
    constructor(message: string, public code?: string) {
      super(message)
      this.name = name
    }
  } as new (message: string, code?: string) => Error
}

// ============================================================
// Common Error Types
// ============================================================

/**
 * Network error.
 */
export const NetworkError = createErrorClass('NetworkError')

/**
 * Validation error (alias for TUI ValidationError).
 */
export const InputValidationError = createErrorClass('InputValidationError')

/**
 * Timeout error.
 */
export const TimeoutError = createErrorClass('TimeoutError')

/**
 * Not found error.
 */
export const NotFoundError = createErrorClass('NotFoundError')

/**
 * Permission error.
 */
export const PermissionError = createErrorClass('PermissionError')

// ============================================================
// Error Boundary for Widgets
// ============================================================

/**
 * Error boundary for widget rendering.
 */
export class ErrorBoundary {
  private fallback: (() => unknown) | undefined
  private errorHandler: ((error: Error) => void) | undefined

  constructor(options?: {
    fallback?: () => unknown
    onError?: (error: Error) => void
  }) {
    this.fallback = options?.fallback
    this.errorHandler = options?.onError
  }

  /**
   * Execute a function with error boundary.
   */
  async execute<T>(fn: () => T): Promise<T | undefined> {
    try {
      return await fn()
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error))

      if (this.errorHandler) {
        this.errorHandler(err)
      }

      if (this.fallback) {
        return this.fallback() as T
      }

      throw err
    }
  }

  /**
   * Wrap a function with error boundary.
   */
  wrap<T extends (...args: unknown[]) => unknown>(fn: T): T {
    return (async (...args: unknown[]) => {
      return this.execute(() => fn(...args))
    }) as T
  }
}

/**
 * Create an error boundary.
 */
export function createErrorBoundary(options?: {
  fallback?: () => unknown
  onError?: (error: Error) => void
}): ErrorBoundary {
  return new ErrorBoundary(options)
}

// ============================================================
// Async Error Utilities
// ============================================================

/**
 * Create a promise that rejects after timeout.
 */
export function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  timeoutError?: string
): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new TimeoutError(timeoutError || `Operation timed out after ${timeoutMs}ms`)), timeoutMs)
    )
  ])
}

/**
 * Retry a function with exponential backoff.
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: {
    maxAttempts?: number
    baseDelay?: number
    maxDelay?: number
    backoffFactor?: number
    retryIf?: (error: Error) => boolean
  } = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    baseDelay = 100,
    maxDelay = 5000,
    backoffFactor = 2,
    retryIf = () => true
  } = options

  let lastError: Error | undefined
  let delay = baseDelay

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error))

      if (attempt === maxAttempts || !retryIf(lastError)) {
        throw lastError
      }

      await new Promise(resolve => setTimeout(resolve, delay))
      delay = Math.min(delay * backoffFactor, maxDelay)
    }
  }

  throw lastError!
}

/**
 * Run multiple promises concurrently, continuing on error.
 */
export async function allSettledWithErrors<T>(
  promises: Array<() => Promise<T>>
): Promise<Array<{ success: true; value: T } | { success: false; error: Error }>> {
  const results = await Promise.allSettled(promises.map(p => p()))

  return results.map(result => {
    if (result.status === 'fulfilled') {
      return { success: true, value: result.value }
    } else {
      return { success: false, error: result.reason instanceof Error ? result.reason : new Error(String(result.reason)) }
    }
  })
}
